import { EXERCISE_CATEGORIES, getExerciseById } from '@/data/exercises';
import {
  dateKeyToTimestamp,
  getMutationTitle,
  startOfLocalWeek,
} from '@/lib/attendance';
import {
  calcTargetProgress,
  formatAngka,
  formatJam,
  formatMenitDetik,
  formatTanggal,
  formatTanggalJam,
  formatTanggalSingkat,
} from '@/lib/format';
import { weeklyTargetMinutes } from '@/lib/points';
import { buildRecoveryPlan, RECOVERY_LABELS } from '@/lib/recovery';
import { dateKey } from '@/lib/streak';
import type { ExerciseDef } from '@/types/exercise';
import type { PointMutation } from '@/types/progress';
import type { RecoveryStatus } from '@/types/recovery';
import type { WorkoutSession } from '@/types/session';

const MS_PER_DAY = 86_400_000;

const CATEGORY_LABELS = new Map<string, string>(
  EXERCISE_CATEGORIES.map((category) => [category.id, category.label]),
);

export interface HistorySessionEntry {
  session: WorkoutSession;
  exercise?: ExerciseDef;
  exerciseName: string;
  exerciseIkon: string;
  categoryLabel?: string;
  modeLabel: string;
  timeLabel: string;
  durationSeconds: number;
  durationLabel: string;
  calories: number;
  points: number;
}

export interface HistoryGroup {
  key: string;
  label: string;
  isToday: boolean;
  sessionCount: number;
  totalMinutes: number;
  totalCalories: number;
  totalPoints: number;
  entries: HistorySessionEntry[];
}

export interface HistoryData {
  groups: HistoryGroup[];
  sortedEntries: HistorySessionEntry[];
  totalSessions: number;
}

export interface SessionPointLine {
  id: string;
  title: string;
  amount: number;
  amountLabel: string;
}

export interface SessionRecoveryDetail {
  score: number;
  status: RecoveryStatus;
  statusLabel: string;
  tips: readonly string[];
}

export interface SessionDetail {
  session: WorkoutSession;
  exercise?: ExerciseDef;
  exerciseName: string;
  exerciseIkon: string;
  categoryLabel?: string;
  modeLabel: string;
  dateTimeLabel: string;
  timeRangeLabel: string;
  durationSeconds: number;
  durationLabel: string;
  calories: number;
  caloriesLabel: string;
  points: number;
  pointsLabel: string;
  pointLines: readonly SessionPointLine[];
  recovery?: SessionRecoveryDetail;
  note?: string;
  tags: readonly string[];
}

export interface WeeklyHistoryStats {
  weekStart: number;
  weekEnd: number;
  rangeLabel: string;
  targetMinutes: number;
  targetSeconds: number;
  totalSeconds: number;
  totalMinutes: number;
  sessionCount: number;
  attendanceDays: number;
  remainingSeconds: number;
  remainingMinutes: number;
  progressPercent: number;
  progressRatio: number;
  reachedTarget: boolean;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function safeNow(value: number): number {
  return Number.isFinite(value) ? value : Date.now();
}

function finiteEndedAt(session: WorkoutSession): boolean {
  return Number.isFinite(session.endedAt);
}

function previousDateKey(timestamp: number): string {
  const date = new Date(timestamp);
  date.setDate(date.getDate() - 1);
  return dateKey(date.getTime());
}

function addDays(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export function formatHistoryDayLabel(key: string, now: number): string {
  const safeTimestamp = safeNow(now);
  if (key === dateKey(safeTimestamp)) {
    return 'Hari ini';
  }
  if (key === previousDateKey(safeTimestamp)) {
    return 'Kemarin';
  }
  const parsed = dateKeyToTimestamp(key);
  return parsed !== undefined ? formatTanggal(parsed) : key;
}

export function getSessionMutations(
  ledger: readonly PointMutation[],
  sessionId: string,
): PointMutation[] {
  return ledger.filter(
    (mutation) =>
      mutation.sessionId === sessionId &&
      Number.isFinite(mutation.amount) &&
      mutation.amount > 0,
  );
}

export function sumSessionPoints(
  ledger: readonly PointMutation[],
  sessionId: string,
): number {
  return getSessionMutations(ledger, sessionId).reduce(
    (total, mutation) => total + mutation.amount,
    0,
  );
}

function formatExerciseDisplayName(
  exercise: ExerciseDef | undefined,
  subOption: string | undefined,
): string {
  const baseName = exercise?.nama ?? 'Olahraga lainnya';
  const cleanOption = subOption?.trim();
  return cleanOption ? `${baseName} · ${cleanOption}` : baseName;
}

function toHistoryEntry(
  session: WorkoutSession,
  ledger: readonly PointMutation[],
): HistorySessionEntry {
  const exercise = getExerciseById(session.exerciseId);
  const durationSeconds = safeNonNegative(session.durationSeconds);
  return {
    session,
    exercise,
    exerciseName: formatExerciseDisplayName(exercise, session.subOption),
    exerciseIkon: exercise?.ikon ?? 'fitness-outline',
    categoryLabel:
      exercise !== undefined
        ? CATEGORY_LABELS.get(exercise.kategori)
        : undefined,
    modeLabel: session.mode === 'manual' ? 'Manual' : 'Timer',
    timeLabel: formatJam(session.endedAt),
    durationSeconds,
    durationLabel: formatMenitDetik(durationSeconds),
    calories: safeNonNegative(session.calories),
    points: sumSessionPoints(ledger, session.id),
  };
}

export function sortSessionsNewestFirst(
  sessions: readonly WorkoutSession[],
): WorkoutSession[] {
  return sessions
    .map((session, index) => ({ session, index }))
    .filter((entry) => finiteEndedAt(entry.session))
    .sort((left, right) => {
      const diff = right.session.endedAt - left.session.endedAt;
      return diff !== 0 ? diff : left.index - right.index;
    })
    .map((entry) => entry.session);
}

export type HistoryPeriod = 'semua' | 'minggu_ini' | 'bulan_ini' | '30_hari';

export interface HistoryFilterOptions {
  period?: HistoryPeriod;
  exerciseId?: string;
}

export function filterHistorySessions(
  sessions: readonly WorkoutSession[],
  options: HistoryFilterOptions = {},
  now: number = Date.now(),
): WorkoutSession[] {
  const safeTimestamp = safeNow(now);
  const period = options.period ?? 'semua';
  const exerciseId = options.exerciseId;

  let startAt = Number.NEGATIVE_INFINITY;
  let endAt = Number.POSITIVE_INFINITY;

  if (period === 'minggu_ini') {
    startAt = startOfLocalWeek(safeTimestamp);
    endAt = addDays(startAt, 7);
  } else if (period === 'bulan_ini') {
    const current = new Date(safeTimestamp);
    startAt = new Date(current.getFullYear(), current.getMonth(), 1).getTime();
    endAt = new Date(current.getFullYear(), current.getMonth() + 1, 1).getTime();
  } else if (period === '30_hari') {
    startAt = safeTimestamp - 30 * MS_PER_DAY;
    endAt = safeTimestamp + MS_PER_DAY;
  }

  return sessions.filter((session) => {
    if (!finiteEndedAt(session)) return false;
    if (exerciseId && session.exerciseId !== exerciseId) return false;
    return session.endedAt >= startAt && session.endedAt < endAt;
  });
}

export function buildHistory(
  sessions: readonly WorkoutSession[],
  ledger: readonly PointMutation[] = [],
  now: number = Date.now(),
): HistoryData {
  const sortedSessions = sortSessionsNewestFirst(sessions);
  const entries = sortedSessions.map((session) =>
    toHistoryEntry(session, ledger),
  );
  const groups: HistoryGroup[] = [];
  const groupByKey = new Map<string, HistoryGroup>();

  for (const entry of entries) {
    const key = dateKey(entry.session.endedAt);
    let group = groupByKey.get(key);
    if (group === undefined) {
      group = {
        key,
        label: formatHistoryDayLabel(key, now),
        isToday: key === dateKey(safeNow(now)),
        sessionCount: 0,
        totalMinutes: 0,
        totalCalories: 0,
        totalPoints: 0,
        entries: [],
      };
      groupByKey.set(key, group);
      groups.push(group);
    }
    group.entries.push(entry);
    group.sessionCount += 1;
    group.totalMinutes += entry.durationSeconds / 60;
    group.totalCalories += entry.calories;
    group.totalPoints += entry.points;
  }

  return {
    groups,
    sortedEntries: entries,
    totalSessions: entries.length,
  };
}

export function buildWeeklyHistoryStats(
  sessions: readonly WorkoutSession[],
  now: number = Date.now(),
  targetMinutes: number = weeklyTargetMinutes,
): WeeklyHistoryStats {
  const safeTimestamp = safeNow(now);
  const weekStart = startOfLocalWeek(safeTimestamp);
  const weekEnd = addDays(weekStart, 7);
  const safeTarget =
    Number.isFinite(targetMinutes) && targetMinutes >= weeklyTargetMinutes
      ? targetMinutes
      : weeklyTargetMinutes;

  let totalSeconds = 0;
  let sessionCount = 0;
  const attendanceDays = new Set<string>();

  for (const session of sessions) {
    if (
      !finiteEndedAt(session) ||
      session.endedAt < weekStart ||
      session.endedAt >= weekEnd
    ) {
      continue;
    }
    sessionCount += 1;
    totalSeconds += safeNonNegative(session.durationSeconds);
    attendanceDays.add(dateKey(session.endedAt));
  }

  const targetSeconds = safeTarget * 60;
  const progress = calcTargetProgress(totalSeconds, targetSeconds);
  const totalMinutes = progress.completedMinutes;
  const remainingSeconds = progress.remainingSeconds;
  const remainingMinutes = Math.ceil(remainingSeconds / 60);
  const progressRatio = targetSeconds > 0 ? totalSeconds / targetSeconds : 0;

  return {
    weekStart,
    weekEnd,
    rangeLabel: `${formatTanggalSingkat(weekStart)} – ${formatTanggalSingkat(weekEnd - MS_PER_DAY)}`,
    targetMinutes: safeTarget,
    targetSeconds,
    totalSeconds,
    totalMinutes,
    sessionCount,
    attendanceDays: attendanceDays.size,
    remainingSeconds,
    remainingMinutes,
    progressPercent: progress.percent,
    progressRatio,
    reachedTarget: progress.reached,
  };
}

export function buildSessionDetail(
  session: WorkoutSession,
  ledger: readonly PointMutation[] = [],
  now: number = Date.now(),
  sessions: readonly WorkoutSession[] = [session],
): SessionDetail {
  const exercise = getExerciseById(session.exerciseId);
  const durationSeconds = safeNonNegative(session.durationSeconds);
  const calories = safeNonNegative(session.calories);
  const mutations = getSessionMutations(ledger, session.id);
  const pointLines: SessionPointLine[] = mutations.map((mutation, index) => ({
    id: mutation.id.length > 0 ? mutation.id : `${session.id}-line-${index}`,
    title: getMutationTitle(mutation),
    amount: mutation.amount,
    amountLabel: `+${formatAngka(mutation.amount)} poin`,
  }));
  const points = pointLines.reduce((total, line) => total + line.amount, 0);
  const safeTimestamp = safeNow(now);

  let recovery: SessionRecoveryDetail | undefined;
  if (exercise !== undefined) {
    const plan = buildRecoveryPlan(sessions, safeTimestamp);
    recovery = {
      score: plan.score,
      status: plan.status,
      statusLabel: RECOVERY_LABELS[plan.status],
      tips: plan.saran,
    };
  }

  const note = session.catatan?.trim();
  const tags = (session.tags ?? [])
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  return {
    session,
    exercise,
    exerciseName: formatExerciseDisplayName(exercise, session.subOption),
    exerciseIkon: exercise?.ikon ?? 'fitness-outline',
    categoryLabel:
      exercise !== undefined
        ? CATEGORY_LABELS.get(exercise.kategori)
        : undefined,
    modeLabel: session.mode === 'manual' ? 'Manual' : 'Timer',
    dateTimeLabel: formatTanggalJam(session.endedAt),
    timeRangeLabel: `${formatJam(session.startedAt)}–${formatJam(session.endedAt)}`,
    durationSeconds,
    durationLabel: formatMenitDetik(durationSeconds),
    calories,
    caloriesLabel: `${formatAngka(calories)} kkal`,
    points,
    pointsLabel: `+${formatAngka(points)} poin`,
    pointLines,
    recovery,
    note: note !== undefined && note.length > 0 ? note : undefined,
    tags,
  };
}
