import { dateKey, weekKey } from '@/lib/streak';
import type {
  PointMutation,
  PointReason,
  SessionAwardInput,
  SessionAwardsPlan,
} from '@/types/progress';

export const dailyFirstBonus = 1;
export const weekly150Bonus = 5;
export const weeklyTargetMinutes = 150;
export const WEEKLY_TARGET_SECONDS = weeklyTargetMinutes * 60;

export function calcBasePoints(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds < 60) {
    return 0;
  }
  return Math.floor(durationSeconds / 300);
}

function validBalance(balance: number): number {
  return Number.isFinite(balance) ? balance : 0;
}

function emptyPlan(
  accepted: boolean,
  alreadyProcessed: boolean,
  currentBalance: number,
): SessionAwardsPlan {
  return {
    accepted,
    alreadyProcessed,
    mutations: [],
    addedKeys: [],
    totalPoints: 0,
    balanceAfter: currentBalance,
  };
}

function weeklySecondsBefore(
  sessions: readonly { endedAt: number; durationSeconds: number }[],
  currentWeekKey: string,
): number {
  return sessions.reduce((total, session) => {
    if (
      !Number.isFinite(session.endedAt) ||
      !Number.isFinite(session.durationSeconds) ||
      session.durationSeconds <= 0 ||
      weekKey(session.endedAt) !== currentWeekKey
    ) {
      return total;
    }
    return total + session.durationSeconds;
  }, 0);
}

export function planSessionAwards(input: SessionAwardInput): SessionAwardsPlan {
  const currentBalance = validBalance(input.currentBalance);

  if (
    !input.sessionId ||
    !Number.isFinite(input.durationSeconds) ||
    !Number.isFinite(input.endedAt) ||
    input.durationSeconds < 60
  ) {
    return emptyPlan(false, false, currentBalance);
  }

  const awardedKeys = new Set(input.awardedKeys);
  const baseKey = `base:${input.sessionId}`;

  if (awardedKeys.has(baseKey)) {
    return emptyPlan(true, true, currentBalance);
  }

  const sessionDateKey = dateKey(input.endedAt);
  const sessionWeekKey = weekKey(input.endedAt);
  const mutations: PointMutation[] = [];

  const addMutation = (
    key: string,
    reason: PointReason,
    amount: number,
    refId?: string,
  ): void => {
    if (amount <= 0 || awardedKeys.has(key)) {
      return;
    }

    awardedKeys.add(key);
    mutations.push({
      id: key,
      sessionId: input.sessionId,
      reason,
      amount,
      refId,
      occurredAt: input.endedAt,
      dateKey: sessionDateKey,
      weekKey: sessionWeekKey,
    });
  };

  const todayBefore = (input.previousSessions ?? []).reduce((total, session) =>
    dateKey(session.endedAt) === sessionDateKey && Number.isFinite(session.durationSeconds)
      ? total + Math.max(0, session.durationSeconds) : total, 0);
  const todayAfter = todayBefore + input.durationSeconds;
  addMutation(
    baseKey,
    'session_minutes',
    calcBasePoints(todayAfter) - calcBasePoints(todayBefore),
    input.sessionId,
  );
  if (todayAfter >= 600) addMutation(
    `daily:${sessionDateKey}`,
    'daily_first',
    dailyFirstBonus,
    sessionDateKey,
  );

  const secondsBefore = weeklySecondsBefore(
    input.previousSessions ?? [],
    sessionWeekKey,
  );
  if (secondsBefore + input.durationSeconds >= WEEKLY_TARGET_SECONDS) {
    addMutation(
      `weekly:${sessionWeekKey}`,
      'weekly_150',
      weekly150Bonus,
      sessionWeekKey,
    );
  }

  const totalPoints = mutations.reduce(
    (total, mutation) => total + mutation.amount,
    0,
  );

  return {
    accepted: true,
    alreadyProcessed: false,
    mutations,
    addedKeys: Array.from(new Set([baseKey, ...mutations.map((item) => item.id)])),
    totalPoints,
    balanceAfter: currentBalance + totalPoints,
  };
}
