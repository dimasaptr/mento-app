import { getAchievementById } from '@/data/achievements';
import { getExerciseById } from '@/data/exercises';
import { evaluateAchievements } from '@/lib/achievements';
import { calcCalories, roundCalories } from '@/lib/calories';
import { planSessionAwards } from '@/lib/points';
import { buildRecoveryPlan } from '@/lib/recovery';
import { buildAchievementStats, totalEarnedPoints } from '@/lib/stats';
import type { AchievementDef, UnlockedAchievement } from '@/types/achievement';
import type { ExerciseDef } from '@/types/exercise';
import type { PointMutation, SessionAwardsPlan } from '@/types/progress';
import type { RecoveryPlan } from '@/types/recovery';
import type { WorkoutSession } from '@/types/session';

export const MIN_SESSION_SECONDS = 60;
export const MAX_MANUAL_MINUTES = 1440;
export const MIN_SESSION_MESSAGE = 'Sesi minimal 1 menit';

export const MAX_NOTE_LENGTH = 200;
export const MAX_TAG_COUNT = 10;
export const MAX_TAG_LENGTH = 30;

export type SessionMode = 'timer' | 'manual';

export type FinalizeRejectReason =
  | 'too_short'
  | 'invalid_session'
  | 'exercise_not_found'
  | 'invalid_time';

export interface FinalizeRequest {
  sessionId: string;
  exerciseId: string;
  subOption?: string;
  mode: SessionMode;
  programStep?: string;
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  catatan?: string;
  tags?: readonly string[];
}

export interface FinalizeState {
  beratKg: number;
  sessions: readonly WorkoutSession[];
  saldo: number;
  ledger: readonly PointMutation[];
  awardedKeys: readonly string[];
  unlocked: Readonly<Record<string, UnlockedAchievement>>;
  graceUntil?: number;
  now?: number;
}

export interface FinalizeAchievementBonus {
  achievement: AchievementDef;
  points: number;
}

export interface FinalizePointsBreakdown {
  base: number;
  daily: number;
  weekly: number;
  achievements: FinalizeAchievementBonus[];
  total: number;
}

export interface FinalizeRejected {
  accepted: false;
  alreadyProcessed: false;
  reason: FinalizeRejectReason;
  message: string;
  balanceBefore: number;
  balanceAfter: number;
}

export interface FinalizeCompleted {
  accepted: true;
  alreadyProcessed: boolean;
  session: WorkoutSession;
  exercise: ExerciseDef;
  recovery: RecoveryPlan;
  points: FinalizePointsBreakdown;
  balanceBefore: number;
  balanceAfter: number;
  newAchievements: AchievementDef[];
  newUnlocked: Record<string, UnlockedAchievement>;
  plan: SessionAwardsPlan;
}

export type FinalizeResult = FinalizeRejected | FinalizeCompleted;

export type ManualMinutesParse =
  | { ok: true; minutes: number }
  | { ok: false; error: string };

function safeBalance(saldo: number): number {
  return Number.isFinite(saldo) ? saldo : 0;
}

function safeNow(now: number | undefined, fallback: number): number {
  return now !== undefined && Number.isFinite(now) ? now : fallback;
}

function normalizeTag(value: string): string {
  return value.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH).trim();
}

function sanitizeNote(note: string | undefined): string | undefined {
  if (typeof note !== 'string') {
    return undefined;
  }
  const cleaned = note
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, MAX_NOTE_LENGTH)
    .trim();
  return cleaned.length > 0 ? cleaned : undefined;
}

function sanitizeTags(
  tags: readonly string[] | undefined,
): string[] | undefined {
  if (tags === undefined) {
    return undefined;
  }

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of tags) {
    if (typeof raw !== 'string') {
      continue;
    }
    const tag = normalizeTag(raw);
    if (tag.length === 0) {
      continue;
    }
    const key = tag.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(tag);
    if (result.length >= MAX_TAG_COUNT) {
      break;
    }
  }

  return result.length > 0 ? result : undefined;
}

export function parseSessionTags(raw: string): string[] {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return [];
  }
  return sanitizeTags(raw.split(',')) ?? [];
}

export function parseManualMinutes(raw: string): ManualMinutesParse {
  const text = typeof raw === 'string' ? raw.trim() : '';
  if (text.length === 0) {
    return { ok: false, error: 'Masukkan durasi dalam menit.' };
  }
  if (!/^\d+$/.test(text)) {
    return { ok: false, error: 'Gunakan angka bulat tanpa koma atau huruf.' };
  }

  const minutes = Number(text);
  if (!Number.isFinite(minutes) || minutes < 1) {
    return { ok: false, error: 'Minimal 1 menit.' };
  }
  if (minutes > MAX_MANUAL_MINUTES) {
    return { ok: false, error: 'Maksimal 1.440 menit (24 jam).' };
  }

  return { ok: true, minutes };
}

function rejected(
  reason: FinalizeRejectReason,
  message: string,
  balance: number,
): FinalizeRejected {
  return {
    accepted: false,
    alreadyProcessed: false,
    reason,
    message,
    balanceBefore: balance,
    balanceAfter: balance,
  };
}

function summarizeMutations(
  mutations: readonly PointMutation[],
  achievementDefs: readonly AchievementDef[],
): FinalizePointsBreakdown {
  let base = 0;
  let daily = 0;
  let weekly = 0;
  let total = 0;
  const achievementAmounts = new Map<string, number>();

  for (const mutation of mutations) {
    if (!Number.isFinite(mutation.amount) || mutation.amount <= 0) {
      continue;
    }
    total += mutation.amount;
    switch (mutation.reason) {
      case 'session_minutes':
        base += mutation.amount;
        break;
      case 'daily_first':
        daily += mutation.amount;
        break;
      case 'weekly_150':
        weekly += mutation.amount;
        break;
      case 'achievement': {
        const achievementId = mutation.refId ?? '';
        if (achievementId.length > 0) {
          achievementAmounts.set(
            achievementId,
            (achievementAmounts.get(achievementId) ?? 0) + mutation.amount,
          );
        }
        break;
      }
    }
  }

  const achievements: FinalizeAchievementBonus[] = [];
  for (const achievement of achievementDefs) {
    const points = achievementAmounts.get(achievement.id);
    if (points !== undefined && points > 0) {
      achievements.push({ achievement, points });
    }
  }

  return { base, daily, weekly, achievements, total };
}

function existingAchievementDefs(
  mutations: readonly PointMutation[],
): AchievementDef[] {
  const defs: AchievementDef[] = [];
  const seen = new Set<string>();

  for (const mutation of mutations) {
    if (mutation.reason !== 'achievement') {
      continue;
    }
    const achievementId = mutation.refId ?? '';
    if (achievementId.length === 0 || seen.has(achievementId)) {
      continue;
    }
    const definition = getAchievementById(achievementId);
    if (definition === undefined) {
      continue;
    }
    seen.add(achievementId);
    defs.push(definition);
  }

  return defs;
}

function summarizeExistingSession(
  session: WorkoutSession,
  exercise: ExerciseDef,
  state: FinalizeState,
): FinalizeCompleted {
  const sessionMutations = state.ledger.filter(
    (mutation) => mutation.sessionId === session.id,
  );
  const points = summarizeMutations(
    sessionMutations,
    existingAchievementDefs(sessionMutations),
  );
  const saldo = safeBalance(state.saldo);
  const recovery = buildRecoveryPlan(
    [...state.sessions.filter((item) => item.id !== session.id), session],
    safeNow(state.now, session.endedAt),
  );

  return {
    accepted: true,
    alreadyProcessed: true,
    session,
    exercise,
    recovery,
    points,
    balanceBefore: Math.max(0, saldo - points.total),
    balanceAfter: saldo,
    newAchievements: [],
    newUnlocked: {},
    plan: {
      accepted: true,
      alreadyProcessed: true,
      mutations: [],
      addedKeys: [],
      totalPoints: points.total,
      balanceAfter: saldo,
    },
  };
}

function buildSession(
  request: FinalizeRequest,
  exercise: ExerciseDef,
  durationSeconds: number,
  beratKg: number,
  catatan: string | undefined,
  tags: string[] | undefined,
): WorkoutSession {
  const cleanSubOption =
    typeof request.subOption === 'string' && request.subOption.trim().length > 0
      ? request.subOption.trim().slice(0, MAX_TAG_LENGTH)
      : undefined;
  const session: WorkoutSession = {
    id: request.sessionId,
    programStep: request.programStep,
    exerciseId: exercise.id,
    mode: request.mode,
    startedAt: request.startedAt,
    endedAt: request.endedAt,
    durationSeconds,
    calories: roundCalories(
      calcCalories(exercise.met, beratKg, durationSeconds),
    ),
  };
  if (cleanSubOption !== undefined) {
    session.subOption = cleanSubOption;
  }
  if (catatan !== undefined) {
    session.catatan = catatan;
  }
  if (tags !== undefined) {
    session.tags = tags;
  }
  return session;
}

export function planSessionFinalization(
  request: FinalizeRequest,
  state: FinalizeState,
): FinalizeResult {
  const balance = safeBalance(state.saldo);

  if (
    typeof request.sessionId !== 'string' ||
    request.sessionId.trim().length === 0
  ) {
    return rejected('invalid_session', 'Sesi tidak valid.', balance);
  }

  const exercise = getExerciseById(request.exerciseId);
  if (exercise === undefined) {
    return rejected(
      'exercise_not_found',
      'Olahraga tidak ditemukan.',
      balance,
    );
  }

  if (!Number.isFinite(request.durationSeconds)) {
    return rejected('invalid_session', 'Durasi sesi tidak valid.', balance);
  }

  const durationSeconds = Math.floor(request.durationSeconds);
  if (durationSeconds < MIN_SESSION_SECONDS) {
    return rejected('too_short', MIN_SESSION_MESSAGE, balance);
  }

  if (
    !Number.isFinite(request.startedAt) ||
    !Number.isFinite(request.endedAt) ||
    request.endedAt < request.startedAt
  ) {
    return rejected('invalid_time', 'Waktu sesi tidak valid.', balance);
  }

  const catatan = sanitizeNote(request.catatan);
  const tags = sanitizeTags(request.tags);
  const awardedKeys = new Set(state.awardedKeys);
  const baseKey = `base:${request.sessionId}`;

  if (awardedKeys.has(baseKey) || state.sessions.some((s) => s.id === request.sessionId)) {
    const existing =
      state.sessions.find((session) => session.id === request.sessionId) ??
      buildSession(
        request,
        exercise,
        durationSeconds,
        state.beratKg,
        catatan,
        tags,
      );
    return summarizeExistingSession(existing, exercise, state);
  }

  const session = buildSession(
    request,
    exercise,
    durationSeconds,
    state.beratKg,
    catatan,
    tags,
  );
  const previousSessions = state.sessions.filter(
    (item) => item.id !== session.id,
  );
  const history = [...previousSessions, session];

  const prePlan = planSessionAwards({
    sessionId: session.id,
    durationSeconds,
    endedAt: request.endedAt,
    currentBalance: balance,
    awardedKeys: state.awardedKeys,
    previousSessions,
  });
  const stats = buildAchievementStats({
    sessions: history,
    now: request.endedAt,
    graceUntil: state.graceUntil,
    totalPoints: totalEarnedPoints(state.ledger) + prePlan.totalPoints,
  });
  const newAchievements = evaluateAchievements(
    stats,
    Object.keys(state.unlocked),
  );

  const plan = prePlan;

  if (!plan.accepted) {
    return rejected('invalid_session', 'Sesi tidak dapat diproses.', balance);
  }

  const points = summarizeMutations(plan.mutations, newAchievements);
  const newUnlocked: Record<string, UnlockedAchievement> = {};
  for (const achievement of newAchievements) {
    newUnlocked[achievement.id] = {
      unlockedAt: request.endedAt,
      sessionId: session.id,
    };
  }
  const recovery = buildRecoveryPlan(history, safeNow(state.now, request.endedAt));

  return {
    accepted: true,
    alreadyProcessed: false,
    session,
    exercise,
    recovery,
    points,
    balanceBefore: balance,
    balanceAfter: plan.balanceAfter,
    newAchievements,
    newUnlocked,
    plan,
  };
}

export function buildStoredSessionSummary(
  session: WorkoutSession,
  state: FinalizeState,
): FinalizeCompleted | undefined {
  const exercise = getExerciseById(session.exerciseId);
  if (exercise === undefined) {
    return undefined;
  }
  return summarizeExistingSession(session, exercise, state);
}
