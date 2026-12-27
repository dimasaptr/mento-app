export type PointReason =
  | 'session_minutes'
  | 'daily_first'
  | 'weekly_150'
  | 'achievement';

export interface PointMutation {
  id: string;
  sessionId?: string;
  reason: PointReason;
  amount: number;
  refId?: string;
  occurredAt: number;
  dateKey: string;
  weekKey: string;
}

export interface AchievementBonus {
  id: string;
  bonusPoin: number;
}

export interface CompletedSessionLike {
  endedAt: number;
  durationSeconds: number;
}

export interface SessionAwardInput {
  sessionId: string;
  durationSeconds: number;
  endedAt: number;
  currentBalance: number;
  awardedKeys: ReadonlySet<string> | readonly string[];
  previousSessions?: readonly CompletedSessionLike[];
  achievements?: readonly AchievementBonus[];
}

export interface SessionAwardsPlan {
  accepted: boolean;
  alreadyProcessed: boolean;
  mutations: PointMutation[];
  addedKeys: string[];
  totalPoints: number;
  balanceAfter: number;
}

export interface AttendanceSession {
  endedAt: number;
}

export type GraceStatus = 'aman' | 'kritis' | 'habis';

export interface GraceEvaluation {
  status: GraceStatus;
  daysSinceLastAttendance: number | null;
  graceUntil?: number;
  canRescue: boolean;
  rescueCost: number;
}

export interface StreakSummary extends GraceEvaluation {
  current: number;
  longest: number;
  lastAttendanceKey?: string;
}

export interface RescueResult {
  graceUntil: number;
  cost: number;
  extensionDays: number;
}
