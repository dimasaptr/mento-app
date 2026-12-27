import { ACHIEVEMENTS } from '@/data/achievements';
import { EXERCISE_CATEGORIES, getExerciseById } from '@/data/exercises';
import { formatMonthTitle } from '@/lib/attendance';
import { computeAttendance, computeStreak } from '@/lib/streak';
import type {
  AchievementTier,
  UnlockedAchievement,
} from '@/types/achievement';
import type { PointMutation } from '@/types/progress';
import type { WorkoutSession } from '@/types/session';

const CATEGORY_LABELS = new Map<string, string>(
  EXERCISE_CATEGORIES.map((category) => [category.id, category.label]),
);

export interface SportRankItem {
  exerciseId: string;
  exerciseName: string;
  exerciseIkon: string;
  categoryLabel?: string;
  totalSeconds: number;
  minutes: number;
  sessionCount: number;
  calories: number;
  share: number;
}

export interface MonthlyMetrics {
  totalSeconds: number;
  totalMinutes: number;
  totalCalories: number;
  sessionCount: number;
  attendanceDays: number;
  longestStreak: number;
  averageMinutesPerActiveDay: number;
}

export interface MonthlyMedal {
  id: string;
  judul: string;
  deskripsi: string;
  tier: AchievementTier;
  ikon: string;
  bonusPoin: number;
  gelar?: string;
  unlockedAt: number;
  sessionId?: string;
}

export interface WeeklyBar {
  weekNumber: number;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  startKey: string;
  endKey: string;
  totalSeconds: number;
  totalMinutes: number;
  calories: number;
  sessions: number;
  attendanceDays: number;
}

export type ComparisonDirection = 'naik' | 'turun' | 'sama';

export interface MetricComparison {
  current: number;
  previous: number;
  delta: number;
  percentChange: number | null;
  direction: ComparisonDirection;
}

export interface MonthlyComparison {
  previousYear: number;
  previousMonthIndex: number;
  previousTitle: string;
  minutes: MetricComparison;
  calories: MetricComparison;
  sessions: MetricComparison;
  attendanceDays: MetricComparison;
}

export interface MonthlyReport {
  year: number;
  monthIndex: number;
  title: string;
  monthStart: number;
  monthEnd: number;
  daysInMonth: number;
  isEmpty: boolean;
  metrics: MonthlyMetrics;
  sportRanking: SportRankItem[];
  topSports: SportRankItem[];
  pointsEarned: number;
  newMedals: MonthlyMedal[];
  comparison: MonthlyComparison;
  weeklyBars: WeeklyBar[];
}

export interface MonthlyReportOptions {
  ledger?: readonly PointMutation[];
  unlocked?: Readonly<Record<string, UnlockedAchievement>>;
}

interface MonthWindow {
  year: number;
  monthIndex: number;
  daysInMonth: number;
  start: number;
  end: number;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function monthWindow(year: number, monthIndex: number): MonthWindow {
  const start = new Date(year, monthIndex, 1, 0, 0, 0, 0).getTime();
  const end = new Date(year, monthIndex + 1, 1, 0, 0, 0, 0).getTime();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return { year, monthIndex, daysInMonth, start, end };
}

function previousMonthOf(year: number, monthIndex: number): {
  year: number;
  monthIndex: number;
} {
  const date = new Date(year, monthIndex - 1, 1, 0, 0, 0, 0);
  return { year: date.getFullYear(), monthIndex: date.getMonth() };
}

function sessionsInMonth(
  sessions: readonly WorkoutSession[],
  window: MonthWindow,
): WorkoutSession[] {
  return sessions.filter(
    (session) =>
      Number.isFinite(session.endedAt) &&
      session.endedAt >= window.start &&
      session.endedAt < window.end,
  );
}

function computeMetrics(
  monthSessions: readonly WorkoutSession[],
  window: MonthWindow,
): MonthlyMetrics {
  let totalSeconds = 0;
  let totalCalories = 0;
  for (const session of monthSessions) {
    totalSeconds += safeNonNegative(session.durationSeconds);
    totalCalories += safeNonNegative(session.calories);
  }
  const totalMinutes = totalSeconds / 60;
  const attendance = computeAttendance(monthSessions);
  const attendanceDays = attendance.size;
  const longestStreak = computeStreak(attendance, window.end - 1).longest;
  return {
    totalSeconds,
    totalMinutes,
    totalCalories,
    sessionCount: monthSessions.length,
    attendanceDays,
    longestStreak,
    averageMinutesPerActiveDay:
      attendanceDays > 0 ? totalMinutes / attendanceDays : 0,
  };
}

export function computeSportRanking(
  monthSessions: readonly WorkoutSession[],
): SportRankItem[] {
  const byExercise = new Map<
    string,
    { totalSeconds: number; sessionCount: number; calories: number }
  >();
  let monthSeconds = 0;

  for (const session of monthSessions) {
    const seconds = safeNonNegative(session.durationSeconds);
    monthSeconds += seconds;
    const current = byExercise.get(session.exerciseId) ?? {
      totalSeconds: 0,
      sessionCount: 0,
      calories: 0,
    };
    current.totalSeconds += seconds;
    current.sessionCount += 1;
    current.calories += safeNonNegative(session.calories);
    byExercise.set(session.exerciseId, current);
  }

  const ranking: SportRankItem[] = [];
  for (const [exerciseId, totals] of byExercise) {
    const exercise = getExerciseById(exerciseId);
    ranking.push({
      exerciseId,
      exerciseName: exercise?.nama ?? 'Olahraga lainnya',
      exerciseIkon: exercise?.ikon ?? 'fitness-outline',
      categoryLabel:
        exercise !== undefined
          ? CATEGORY_LABELS.get(exercise.kategori)
          : undefined,
      totalSeconds: totals.totalSeconds,
      minutes: totals.totalSeconds / 60,
      sessionCount: totals.sessionCount,
      calories: totals.calories,
      share: monthSeconds > 0 ? totals.totalSeconds / monthSeconds : 0,
    });
  }

  return ranking.sort((left, right) => {
    if (right.totalSeconds !== left.totalSeconds) {
      return right.totalSeconds - left.totalSeconds;
    }
    if (right.sessionCount !== left.sessionCount) {
      return right.sessionCount - left.sessionCount;
    }
    if (right.calories !== left.calories) {
      return right.calories - left.calories;
    }
    return left.exerciseId.localeCompare(right.exerciseId);
  });
}

export function sumPointsInMonth(
  ledger: readonly PointMutation[],
  year: number,
  monthIndex: number,
): number {
  const window = monthWindow(year, monthIndex);
  return ledger.reduce((total, mutation) => {
    if (
      !Number.isFinite(mutation.occurredAt) ||
      mutation.occurredAt < window.start ||
      mutation.occurredAt >= window.end ||
      !Number.isFinite(mutation.amount) ||
      mutation.amount <= 0
    ) {
      return total;
    }
    return total + mutation.amount;
  }, 0);
}

function buildNewMedals(
  unlocked: Readonly<Record<string, UnlockedAchievement>> | undefined,
  window: MonthWindow,
): MonthlyMedal[] {
  if (unlocked === undefined) {
    return [];
  }

  const medals: MonthlyMedal[] = [];
  for (const achievement of ACHIEVEMENTS) {
    const entry = unlocked[achievement.id];
    if (
      entry === undefined ||
      !Number.isFinite(entry.unlockedAt) ||
      entry.unlockedAt < window.start ||
      entry.unlockedAt >= window.end
    ) {
      continue;
    }
    medals.push({
      id: achievement.id,
      judul: achievement.judul,
      deskripsi: achievement.deskripsi,
      tier: achievement.tier,
      ikon: achievement.ikon,
      bonusPoin: achievement.bonusPoin,
      gelar: achievement.gelar,
      unlockedAt: entry.unlockedAt,
      sessionId: entry.sessionId,
    });
  }

  return medals.sort((left, right) => {
    if (right.unlockedAt !== left.unlockedAt) {
      return right.unlockedAt - left.unlockedAt;
    }
    return left.id.localeCompare(right.id);
  });
}

export function compareMetric(
  current: number,
  previous: number,
): MetricComparison {
  const safeCurrent = Number.isFinite(current) ? current : 0;
  const safePrevious = Number.isFinite(previous) ? previous : 0;
  const delta = safeCurrent - safePrevious;
  const direction: ComparisonDirection =
    delta > 0 ? 'naik' : delta < 0 ? 'turun' : 'sama';
  let percentChange: number | null;
  if (safePrevious === 0) {
    percentChange = delta === 0 ? 0 : null;
  } else {
    percentChange = (delta / safePrevious) * 100;
  }
  return {
    current: safeCurrent,
    previous: safePrevious,
    delta,
    percentChange,
    direction,
  };
}

function buildWeeklyBars(
  monthSessions: readonly WorkoutSession[],
  window: MonthWindow,
): WeeklyBar[] {
  const weekCount = Math.ceil(window.daysInMonth / 7);
  const bars: WeeklyBar[] = [];
  for (let index = 0; index < weekCount; index += 1) {
    const startDay = index * 7 + 1;
    const endDay = Math.min(window.daysInMonth, startDay + 6);
    const startKey = `${window.year}-${String(window.monthIndex + 1).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`;
    const endKey = `${window.year}-${String(window.monthIndex + 1).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
    let totalSeconds = 0;
    let calories = 0;
    let sessions = 0;
    const attendedDays = new Set<number>();
    for (const session of monthSessions) {
      const day = new Date(session.endedAt).getDate();
      if (day < startDay || day > endDay) {
        continue;
      }
      sessions += 1;
      totalSeconds += safeNonNegative(session.durationSeconds);
      calories += safeNonNegative(session.calories);
      attendedDays.add(day);
    }
    bars.push({
      weekNumber: index + 1,
      label: `Pekan ${index + 1}`,
      shortLabel: `P${index + 1}`,
      rangeLabel: `${startDay}–${endDay}`,
      startKey,
      endKey,
      totalSeconds,
      totalMinutes: totalSeconds / 60,
      calories,
      sessions,
      attendanceDays: attendedDays.size,
    });
  }
  return bars;
}

export function buildMonthlyReport(
  sessions: readonly WorkoutSession[],
  year: number,
  monthIndex: number,
  options: MonthlyReportOptions = {},
): MonthlyReport {
  const window = monthWindow(year, monthIndex);
  const monthSessions = sessionsInMonth(sessions, window);
  const metrics = computeMetrics(monthSessions, window);
  const sportRanking = computeSportRanking(monthSessions);

  const previous = previousMonthOf(year, monthIndex);
  const previousWindow = monthWindow(previous.year, previous.monthIndex);
  const previousSessions = sessionsInMonth(sessions, previousWindow);
  const previousMetrics = computeMetrics(previousSessions, previousWindow);

  const pointsEarned = sumPointsInMonth(options.ledger ?? [], year, monthIndex);
  const newMedals = buildNewMedals(options.unlocked, window);
  const weeklyBars = buildWeeklyBars(monthSessions, window);

  return {
    year,
    monthIndex,
    title: formatMonthTitle(year, monthIndex),
    monthStart: window.start,
    monthEnd: window.end,
    daysInMonth: window.daysInMonth,
    isEmpty: monthSessions.length === 0,
    metrics,
    sportRanking,
    topSports: sportRanking.slice(0, 3),
    pointsEarned,
    newMedals,
    comparison: {
      previousYear: previous.year,
      previousMonthIndex: previous.monthIndex,
      previousTitle: formatMonthTitle(previous.year, previous.monthIndex),
      minutes: compareMetric(metrics.totalMinutes, previousMetrics.totalMinutes),
      calories: compareMetric(metrics.totalCalories, previousMetrics.totalCalories),
      sessions: compareMetric(metrics.sessionCount, previousMetrics.sessionCount),
      attendanceDays: compareMetric(
        metrics.attendanceDays,
        previousMetrics.attendanceDays,
      ),
    },
    weeklyBars,
  };
}
