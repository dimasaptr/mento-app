import { EXERCISES } from '@/data/exercises';
import { computeAttendance, computeStreak, dateKey, weekKey } from '@/lib/streak';
import type { AchievementStats } from '@/types/achievement';
import type { ExerciseCategory, ExerciseDef, ExerciseTag } from '@/types/exercise';
import type { WorkoutSession } from '@/types/session';

const exerciseById = new Map<string, ExerciseDef>(
  EXERCISES.map((exercise) => [exercise.id, exercise]),
);

export interface AchievementStatsInput {
  sessions: readonly WorkoutSession[];
  now: number;
  graceUntil?: number;
  totalPoints?: number;
}

function safeSeconds(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function totalEarnedPoints(
  ledger: readonly { amount: number }[],
): number {
  return ledger.reduce((total, mutation) => {
    if (!Number.isFinite(mutation.amount) || mutation.amount <= 0) {
      return total;
    }
    return total + mutation.amount;
  }, 0);
}

export function buildAchievementStats(
  input: AchievementStatsInput,
): AchievementStats {
  const attendance = computeAttendance(input.sessions);
  const streak = computeStreak(attendance, input.now, input.graceUntil);

  const sessionsByExercise: Record<string, number> = {};
  const sessionsByCategory: Partial<Record<ExerciseCategory, number>> = {};
  const sessionsByTag: Partial<Record<ExerciseTag, number>> = {};
  const secondsByDay = new Map<string, number>();
  const secondsByWeek = new Map<string, number>();
  const runningDays = new Set<string>();

  let totalSeconds = 0;
  let totalCalories = 0;
  let totalSessions = 0;

  for (const session of input.sessions) {
    if (!Number.isFinite(session.endedAt)) {
      continue;
    }

    totalSessions += 1;
    const durationSeconds = safeSeconds(session.durationSeconds);
    totalSeconds += durationSeconds;
    if (Number.isFinite(session.calories) && session.calories > 0) {
      totalCalories += session.calories;
    }

    sessionsByExercise[session.exerciseId] =
      (sessionsByExercise[session.exerciseId] ?? 0) + 1;

    const exercise = exerciseById.get(session.exerciseId);
    if (exercise !== undefined) {
      sessionsByCategory[exercise.kategori] =
        (sessionsByCategory[exercise.kategori] ?? 0) + 1;

      for (const tag of exercise.tags ?? []) {
        sessionsByTag[tag] = (sessionsByTag[tag] ?? 0) + 1;
      }

      if (exercise.tags?.includes('lari')) {
        runningDays.add(dateKey(session.endedAt));
      }
    }

    const day = dateKey(session.endedAt);
    const week = weekKey(session.endedAt);
    secondsByDay.set(day, (secondsByDay.get(day) ?? 0) + durationSeconds);
    secondsByWeek.set(week, (secondsByWeek.get(week) ?? 0) + durationSeconds);
  }

  let maxMinutesInDay = 0;
  for (const seconds of secondsByDay.values()) {
    maxMinutesInDay = Math.max(maxMinutesInDay, seconds / 60);
  }

  let maxMinutesInWeek = 0;
  for (const seconds of secondsByWeek.values()) {
    maxMinutesInWeek = Math.max(maxMinutesInWeek, seconds / 60);
  }

  const totalPoints =
    input.totalPoints !== undefined &&
    Number.isFinite(input.totalPoints) &&
    input.totalPoints > 0
      ? input.totalPoints
      : 0;

  return {
    totalMinutes: totalSeconds / 60,
    totalSessions,
    attendanceDays: attendance.size,
    currentStreak: streak.current,
    longestStreak: streak.longest,
    totalCalories,
    totalPoints,
    sessionsByExercise,
    sessionsByCategory,
    sessionsByTag,
    runningDays: runningDays.size,
    maxMinutesInDay,
    maxMinutesInWeek,
  };
}
