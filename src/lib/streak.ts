import type {
  AttendanceSession,
  GraceEvaluation,
  GraceStatus,
  RescueResult,
  StreakSummary,
} from '@/types/progress';

export const graceDays = 7;
export const rescueCost = 50;
export const rescueExtensionDays = 7;
export const GRACE_DAYS = graceDays;
export const RESCUE_COST = rescueCost;
export const RESCUE_EXTENSION_DAYS = rescueExtensionDays;

const MS_PER_DAY = 86_400_000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function isValidTimestamp(timestamp: number): boolean {
  return Number.isFinite(timestamp);
}

export function dateKey(timestamp: number): string {
  if (!isValidTimestamp(timestamp)) {
    return '';
  }
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function weekKey(timestamp: number): string {
  if (!isValidTimestamp(timestamp)) {
    return '';
  }
  const date = new Date(timestamp);
  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  const monday = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + offset,
  );
  return dateKey(monday.getTime());
}

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function parseDateKey(value: string): DateParts | null {
  if (!DATE_KEY_PATTERN.test(value)) {
    return null;
  }

  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return { year, month, day };
}

function isDateKey(value: string): boolean {
  return parseDateKey(value) !== null;
}

function dayNumber(key: string): number {
  const parts = parseDateKey(key);
  if (parts === null) {
    return 0;
  }
  return Date.UTC(parts.year, parts.month - 1, parts.day) / MS_PER_DAY;
}

function calendarDayDiff(fromKey: string, toKey: string): number {
  return dayNumber(toKey) - dayNumber(fromKey);
}

function sortedValidKeys(
  attendance: ReadonlySet<string>,
  todayKey: string,
): string[] {
  return [...attendance]
    .filter((key) => isDateKey(key) && key <= todayKey)
    .sort((left, right) => left.localeCompare(right));
}

export function addCalendarDays(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

export function computeAttendance(
  sessions: readonly AttendanceSession[],
): Set<string> {
  const attendance = new Set<string>();

  for (const session of sessions) {
    if (!isValidTimestamp(session.endedAt)) {
      continue;
    }
    const key = dateKey(session.endedAt);
    if (isDateKey(key)) {
      attendance.add(key);
    }
  }

  return attendance;
}

function emptyGraceEvaluation(): GraceEvaluation {
  return {
    status: 'aman',
    daysSinceLastAttendance: null,
    canRescue: false,
    rescueCost,
  };
}

function evaluateKeys(
  keys: readonly string[],
  now: number,
  graceUntil?: number,
): GraceEvaluation {
  const lastKey = keys[keys.length - 1];
  if (lastKey === undefined) {
    return emptyGraceEvaluation();
  }

  const todayKey = dateKey(now);
  const daysSinceLastAttendance = Math.max(
    0,
    calendarDayDiff(lastKey, todayKey),
  );

  let status: GraceStatus;
  let activeGraceUntil: number | undefined;

  if (daysSinceLastAttendance <= 6) {
    status = 'aman';
  } else if (graceUntil !== undefined && isValidTimestamp(graceUntil) &&
      calendarDayDiff(lastKey, dateKey(graceUntil)) >= graceDays) {
    const daysUntilDeadline = calendarDayDiff(todayKey, dateKey(graceUntil));
    if (daysUntilDeadline >= 0) {
      activeGraceUntil = graceUntil;
      status = daysUntilDeadline === 0 ? 'kritis' : 'aman';
    } else {
      status = 'habis';
    }
  } else if (daysSinceLastAttendance === graceDays) {
    status = 'kritis';
  } else {
    status = 'habis';
  }

  return {
    status,
    daysSinceLastAttendance,
    graceUntil: activeGraceUntil,
    canRescue: status === 'kritis',
    rescueCost,
  };
}

export function evaluateGrace(
  attendance: ReadonlySet<string>,
  now: number = Date.now(),
  graceUntil?: number,
): GraceEvaluation {
  const keys = sortedValidKeys(attendance, dateKey(now));
  return evaluateKeys(keys, now, graceUntil);
}

function longestStandardRun(keys: readonly string[]): number {
  if (keys.length === 0) {
    return 0;
  }

  let longest = 1;
  let run = 1;

  for (let index = 1; index < keys.length; index += 1) {
    const previous = keys[index - 1];
    const current = keys[index];
    if (previous === undefined || current === undefined) {
      continue;
    }
    const gap = calendarDayDiff(previous, current);
    run = gap <= graceDays ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  return longest;
}

function currentRun(
  keys: readonly string[],
  bridgeLastGap: boolean,
): number {
  if (keys.length === 0) {
    return 0;
  }

  let run = 1;
  for (let index = keys.length - 1; index > 0; index -= 1) {
    const previous = keys[index - 1];
    const current = keys[index];
    if (previous === undefined || current === undefined) {
      break;
    }
    const gap = calendarDayDiff(previous, current);
    const isFinalGap = index === keys.length - 1;
    if (gap <= graceDays || (bridgeLastGap && isFinalGap)) {
      run += 1;
    } else {
      break;
    }
  }

  return run;
}

export function computeStreak(
  attendance: ReadonlySet<string>,
  now: number = Date.now(),
  graceUntil?: number,
): StreakSummary {
  const todayKey = dateKey(now);
  const keys = sortedValidKeys(attendance, todayKey);
  const grace = evaluateKeys(keys, now, graceUntil);

  if (keys.length === 0) {
    return {
      ...grace,
      current: 0,
      longest: 0,
    };
  }

  const longest = longestStandardRun(keys);
  const activeGrace = graceUntil !== undefined && dateKey(graceUntil) >= todayKey;
  const run = activeGrace ? currentRun(keys, true) : currentRun(keys, false);
  const current = grace.status === 'habis' ? 0 : run;

  return {
    ...grace,
    current,
    longest: Math.max(longest, current),
    lastAttendanceKey: keys[keys.length - 1],
  };
}

export function applyRescue(
  now: number = Date.now(),
  graceUntil?: number,
): RescueResult {
  const base =
    graceUntil !== undefined &&
    isValidTimestamp(graceUntil) &&
    graceUntil > now
      ? graceUntil
      : now;

  return {
    graceUntil: addCalendarDays(base, rescueExtensionDays),
    cost: rescueCost,
    extensionDays: rescueExtensionDays,
  };
}

export function rescueAvailableAt(lastRescueAt?: number, graceUntil?: number): number {
  // Older profiles only persisted the end of their seven-day extension.
  if (lastRescueAt !== undefined) return addCalendarDays(lastRescueAt, 30);
  return graceUntil === undefined ? 0 : addCalendarDays(graceUntil, 30 - rescueExtensionDays);
}
