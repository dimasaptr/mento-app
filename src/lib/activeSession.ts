import { calcCalories, calcCaloriesPerMinute, roundCalories } from '@/lib/calories';
import { calcTargetProgress, formatMenitDetik } from '@/lib/format';
import { planSessionAwards } from '@/lib/points';
import { dateKey, weekKey } from '@/lib/streak';
import type { ExerciseDef } from '@/types/exercise';
import type { ActiveSession, WorkoutSession } from '@/types/session';

export const FALLBACK_WEEKLY_TARGET_MINUTES = 150;

export interface ActiveSessionSummaryInput {
  activeSession: ActiveSession;
  exercise: ExerciseDef;
  beratKg: number;
  now: number;
  sessions: readonly WorkoutSession[];
  saldo: number;
  awardedKeys: readonly string[];
  targetMenitMingguan: number;
  targetKaloriHarian?: number;
}

export interface ActiveSessionSummary {
  elapsedMs: number;
  elapsedSeconds: number;
  durationLabel: string;
  calories: number;
  caloriesPerMinute: number;
  dailyCaloriesBefore: number;
  dailyCaloriesWithActive: number;
  dailyCalorieTarget: number;
  dailyCalorieProgress: number;
  weeklySecondsBefore: number;
  weeklySecondsWithActive: number;
  weeklyMinutes: number;
  weeklyTargetMinutes: number;
  weeklyTargetSeconds: number;
  weeklyProgress: number;
  weeklyPercent: number;
  weeklyRemainingSeconds: number;
  weeklyRemainingMinutes: number;
  pointsBase: number;
  pointsDaily: number;
  pointsWeekly: number;
  pointsTotal: number;
  minDurationMet: boolean;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(1, value));
}

function normalizeSuffix(suffix: string): string {
  const cleaned = suffix
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8);
  return cleaned.length > 0 ? cleaned : 'sesi';
}

export function createSessionId(
  now: number = Date.now(),
  suffix: string = Math.random().toString(36).slice(2, 8),
): string {
  const stamp = Number.isFinite(now) ? Math.max(0, Math.floor(now)) : 0;
  return `sesi-${stamp}-${normalizeSuffix(suffix)}`;
}

export function elapsedActiveMs(active: ActiveSession, now: number): number {
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const startedAt = Number.isFinite(active.startedAt)
    ? active.startedAt
    : safeNow;
  const accumulatedPausedMs = safeNonNegative(active.accumulatedPausedMs);
  const end =
    active.status === 'paused' && Number.isFinite(active.pausedAt)
      ? (active.pausedAt as number)
      : safeNow;

  return Math.max(0, end - startedAt - accumulatedPausedMs);
}

export function elapsedActiveSeconds(
  active: ActiveSession,
  now: number,
): number {
  return Math.floor(elapsedActiveMs(active, now) / 1000);
}

export function buildActiveSessionSummary(
  input: ActiveSessionSummaryInput,
): ActiveSessionSummary {
  const now = Number.isFinite(input.now) ? input.now : Date.now();
  const elapsedMs = elapsedActiveMs(input.activeSession, now);
  const elapsedSeconds = Math.floor(elapsedMs / 1000);
  const calories = roundCalories(
    calcCalories(input.exercise.met, input.beratKg, elapsedSeconds),
  );
  const caloriesPerMinute = roundCalories(
    calcCaloriesPerMinute(input.exercise.met, input.beratKg),
  );

  const todayKey = dateKey(now);
  const currentWeekKey = weekKey(now);
  let dailyCaloriesBefore = 0;
  let weeklySecondsBefore = 0;

  for (const session of input.sessions) {
    if (!Number.isFinite(session.endedAt)) {
      continue;
    }
    if (dateKey(session.endedAt) === todayKey) {
      dailyCaloriesBefore += safeNonNegative(session.calories);
    }
    if (weekKey(session.endedAt) === currentWeekKey) {
      weeklySecondsBefore += safeNonNegative(session.durationSeconds);
    }
  }

  const dailyCaloriesWithActive = dailyCaloriesBefore + calories;
  const dailyCalorieTarget = safeNonNegative(input.targetKaloriHarian ?? 0);
  const dailyCalorieProgress = clamp01(
    dailyCalorieTarget > 0
      ? dailyCaloriesWithActive / dailyCalorieTarget
      : 0,
  );

  const weeklyTargetMinutes =
    Number.isFinite(input.targetMenitMingguan) &&
    input.targetMenitMingguan >= FALLBACK_WEEKLY_TARGET_MINUTES
      ? input.targetMenitMingguan
      : FALLBACK_WEEKLY_TARGET_MINUTES;
  const weeklyTargetSeconds = weeklyTargetMinutes * 60;
  const weeklySecondsWithActive = weeklySecondsBefore + elapsedSeconds;
  const weeklyTargetStats = calcTargetProgress(
    weeklySecondsWithActive,
    weeklyTargetSeconds,
  );
  const weeklyMinutes = weeklySecondsWithActive / 60;
  const weeklyProgress = clamp01(
    weeklyTargetSeconds > 0
      ? weeklySecondsWithActive / weeklyTargetSeconds
      : 0,
  );
  const weeklyRemainingSeconds = weeklyTargetStats.remainingSeconds;
  const weeklyRemainingMinutes = Math.ceil(weeklyRemainingSeconds / 60);

  const awardPlan = planSessionAwards({
    sessionId: input.activeSession.sessionId,
    durationSeconds: elapsedSeconds,
    endedAt: now,
    currentBalance: input.saldo,
    awardedKeys: input.awardedKeys,
    previousSessions: input.sessions,
  });
  const pointsBase = awardPlan.mutations
    .filter((mutation) => mutation.reason === 'session_minutes')
    .reduce((total, mutation) => total + mutation.amount, 0);
  const pointsDaily = awardPlan.mutations
    .filter((mutation) => mutation.reason === 'daily_first')
    .reduce((total, mutation) => total + mutation.amount, 0);
  const pointsWeekly = awardPlan.mutations
    .filter((mutation) => mutation.reason === 'weekly_150')
    .reduce((total, mutation) => total + mutation.amount, 0);

  return {
    elapsedMs,
    elapsedSeconds,
    durationLabel: formatMenitDetik(elapsedSeconds),
    calories,
    caloriesPerMinute,
    dailyCaloriesBefore,
    dailyCaloriesWithActive,
    dailyCalorieTarget,
    dailyCalorieProgress,
    weeklySecondsBefore,
    weeklySecondsWithActive,
    weeklyMinutes,
    weeklyTargetMinutes,
    weeklyTargetSeconds,
    weeklyProgress,
    weeklyPercent: weeklyTargetStats.percent,
    weeklyRemainingSeconds,
    weeklyRemainingMinutes,
    pointsBase,
    pointsDaily,
    pointsWeekly,
    pointsTotal: awardPlan.totalPoints,
    minDurationMet:
      elapsedSeconds >= 60 &&
      Number.isFinite(input.activeSession.startedAt) &&
      input.activeSession.sessionId.length > 0,
  };
}
