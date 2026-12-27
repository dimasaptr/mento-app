import { getExerciseById } from '@/data/exercises';
import { buildRecoveryPlan } from '@/lib/recovery';
import { computeAttendance, computeStreak, dateKey, weekKey } from '@/lib/streak';
import type { ExerciseDef } from '@/types/exercise';
import type { StreakSummary } from '@/types/progress';
import type { RecoveryPlan } from '@/types/recovery';
import type { WorkoutSession } from '@/types/session';

export interface HomeRecoverySummary {
  exercise: ExerciseDef;
  plan: RecoveryPlan;
}

export interface HomeSummary {
  todayKey: string;
  currentWeekKey: string;
  caloriesToday: number;
  weeklySeconds: number;
  weeklyMinutes: number;
  weeklySessions: number;
  weeklyAttendanceDays: number;
  streak: StreakSummary;
  sortedSessions: WorkoutSession[];
  latestSession?: WorkoutSession;
  recovery?: HomeRecoverySummary;
}

export interface HomeSummaryInput {
  sessions: readonly WorkoutSession[];
  now: number;
  graceUntil?: number;
}

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function buildHomeSummary(input: HomeSummaryInput): HomeSummary {
  const now = Number.isFinite(input.now) ? input.now : Date.now();
  const todayKey = dateKey(now);
  const currentWeekKey = weekKey(now);

  let caloriesToday = 0;
  let weeklySeconds = 0;
  let weeklySessions = 0;
  const weeklyDays = new Set<string>();

  const sortedSessions = [...input.sessions]
    .filter((session) => Number.isFinite(session.endedAt))
    .sort((left, right) => right.endedAt - left.endedAt);

  for (const session of sortedSessions) {
    if (dateKey(session.endedAt) === todayKey) {
      caloriesToday += safeNonNegative(session.calories);
    }

    if (weekKey(session.endedAt) === currentWeekKey) {
      weeklySessions += 1;
      weeklySeconds += safeNonNegative(session.durationSeconds);
      weeklyDays.add(dateKey(session.endedAt));
    }
  }

  const attendance = computeAttendance(input.sessions);
  const streak = computeStreak(attendance, now, input.graceUntil);

  const latestSession = sortedSessions[0];
  let recovery: HomeRecoverySummary | undefined;
  if (latestSession !== undefined) {
    const exercise = getExerciseById(latestSession.exerciseId);
    if (exercise !== undefined) {
      recovery = {
        exercise,
        plan: buildRecoveryPlan(sortedSessions, now),
      };
    }
  }

  return {
    todayKey,
    currentWeekKey,
    caloriesToday,
    weeklySeconds,
    weeklyMinutes: weeklySeconds / 60,
    weeklySessions,
    weeklyAttendanceDays: weeklyDays.size,
    streak,
    sortedSessions,
    latestSession,
    recovery,
  };
}

// Offer a manageable next step, never a catch-up quota on a rest day.
export function weeklySuggestion(left: number, now: number, rest: boolean): string {
  if (left <= 0) return 'Target tercapai. Ambil waktu istirahat sesuai kebutuhanmu.';
  const available = 8 - (new Date(now).getDay() || 7) - Number(rest);
  if (available <= 0) return 'Istirahat hari ini. Mulai lagi minggu depan tanpa mengejar sisa menit.';
  const days = Math.min(Math.ceil(left / 30), available);
  if (left > days * 30) {
    return 'Jika sudah siap, coba satu sesi ringan. Tidak perlu mengejar semua sisa menit sekaligus.';
  }
  const minutes = Math.ceil(left / days);
  const idea = days === 1 ? 'coba satu sesi ' : 'bagi sisa latihan menjadi ' + days + ' sesi sekitar ';
  return (rest ? 'Setelah istirahat, ' + idea : idea.charAt(0).toUpperCase() + idea.slice(1)) + minutes + ' menit.';
}

export type HomeFocusKind =
  | 'active_session'
  | 'program_rest'
  | 'program_workout'
  | 'new_user'
  | 'habit_suggestion'
  | 'weekly_reached'
  | 'exercised_today'
  | 'no_program';

export interface HomeFocusInput {
  hasActiveSession: boolean;
  hasSchedule: boolean;
  isProgramRestOrRecover: boolean;
  hasAnySession: boolean;
  exercisedToday: boolean;
  weeklyReached: boolean;
  hasHabitSuggestion: boolean;
}

export function resolveHomeFocus(input: HomeFocusInput): HomeFocusKind {
  if (input.hasActiveSession) return 'active_session';
  if (input.hasSchedule) {
    return input.isProgramRestOrRecover ? 'program_rest' : 'program_workout';
  }
  if (!input.hasAnySession) return 'new_user';
  if (input.weeklyReached) return 'weekly_reached';
  if (input.exercisedToday) return 'exercised_today';
  if (input.hasHabitSuggestion) return 'habit_suggestion';
  return 'no_program';
}
