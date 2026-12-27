import { getAchievementById } from '@/data/achievements';
import { formatTanggal, formatTanggalSingkat } from '@/lib/format';
import {
  computeAttendance,
  computeStreak,
  dateKey,
  graceDays,
} from '@/lib/streak';
import type { PointMutation, StreakSummary } from '@/types/progress';
import type { WorkoutSession } from '@/types/session';

export const WEEKDAY_LABELS = [
  'Sen',
  'Sel',
  'Rab',
  'Kam',
  'Jum',
  'Sab',
  'Min',
] as const;

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const MS_PER_DAY = 86_400_000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface WeekStripDay {
  key: string;
  dayLabel: string;
  dateNumber: number;
  isToday: boolean;
  attended: boolean;
  timestamp: number;
}

export function startOfLocalDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export function startOfLocalWeek(timestamp: number): number {
  const date = new Date(startOfLocalDay(timestamp));
  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + offset);
  return date.getTime();
}

export function buildWeekStrip(
  now: number,
  attendance: ReadonlySet<string>,
): WeekStripDay[] {
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const todayKey = dateKey(safeNow);
  const monday = new Date(startOfLocalWeek(safeNow));
  const days: WeekStripDay[] = [];

  for (let index = 0; index < 7; index += 1) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    const timestamp = date.getTime();
    const key = dateKey(timestamp);
    days.push({
      key,
      dayLabel: WEEKDAY_LABELS[index] ?? '',
      dateNumber: date.getDate(),
      isToday: key === todayKey,
      attended: attendance.has(key),
      timestamp,
    });
  }

  return days;
}

export function getMonthTimestamp(year: number, monthIndex: number): number {
  return new Date(year, monthIndex, 1, 0, 0, 0, 0).getTime();
}

export function shiftMonth(
  year: number,
  monthIndex: number,
  delta: number,
): { year: number; monthIndex: number } {
  const date = new Date(year, monthIndex + delta, 1, 0, 0, 0, 0);
  return { year: date.getFullYear(), monthIndex: date.getMonth() };
}

export function isSameMonth(
  year: number,
  monthIndex: number,
  now: number,
): boolean {
  const date = new Date(now);
  return date.getFullYear() === year && date.getMonth() === monthIndex;
}

export function isFutureMonth(
  year: number,
  monthIndex: number,
  now: number,
): boolean {
  const current = new Date(now);
  const currentIndex = current.getFullYear() * 12 + current.getMonth();
  return year * 12 + monthIndex > currentIndex;
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex] ?? ''} ${year}`;
}

export interface MonthCalendarCell {
  key: string | null;
  day: number | null;
  inMonth: boolean;
  isToday: boolean;
  isFuture: boolean;
  attended: boolean;
}

export function buildMonthCalendar(
  year: number,
  monthIndex: number,
  attendance: ReadonlySet<string>,
  now: number,
): MonthCalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1, 0, 0, 0, 0);
  const leading = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const todayKey = dateKey(now);
  const cells: MonthCalendarCell[] = [];

  for (let index = 0; index < 42; index += 1) {
    const day = index - leading + 1;
    if (day < 1 || day > daysInMonth) {
      cells.push({
        key: null,
        day: null,
        inMonth: false,
        isToday: false,
        isFuture: false,
        attended: false,
      });
      continue;
    }

    const key = dateKey(new Date(year, monthIndex, day, 12).getTime());
    cells.push({
      key,
      day,
      inMonth: true,
      isToday: key === todayKey,
      isFuture: key > todayKey,
      attended: attendance.has(key),
    });
  }

  return cells;
}

export interface MonthSummary {
  year: number;
  monthIndex: number;
  attendanceDays: number;
  sessionCount: number;
  totalMinutes: number;
  longestStreak: number;
}

export function summarizeMonth(
  sessions: readonly WorkoutSession[],
  year: number,
  monthIndex: number,
): MonthSummary {
  const start = getMonthTimestamp(year, monthIndex);
  const end = getMonthTimestamp(year, monthIndex + 1);
  const monthSessions = sessions.filter(
    (session) =>
      Number.isFinite(session.endedAt) &&
      session.endedAt >= start &&
      session.endedAt < end,
  );
  const attendance = computeAttendance(monthSessions);
  const streak = computeStreak(attendance, end - 1);
  const totalSeconds = monthSessions.reduce((total, session) => {
    return Number.isFinite(session.durationSeconds) &&
      session.durationSeconds > 0
      ? total + session.durationSeconds
      : total;
  }, 0);

  return {
    year,
    monthIndex,
    attendanceDays: attendance.size,
    sessionCount: monthSessions.length,
    totalMinutes: totalSeconds / 60,
    longestStreak: streak.longest,
  };
}

export function dateKeyToTimestamp(key: string): number | undefined {
  const match = DATE_KEY_PATTERN.exec(key);
  if (match === null) {
    return undefined;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }
  return date.getTime();
}

export type GuidanceTone = 'safe' | 'warning' | 'danger' | 'neutral';

export type StreakVisualState = 'lit' | 'cold' | 'critical' | 'extinguished';

export function getStreakVisualState(streak: StreakSummary): StreakVisualState {
  if (streak.daysSinceLastAttendance === null || streak.status === 'habis') {
    return 'extinguished';
  }
  if (streak.status === 'kritis') {
    return 'critical';
  }
  if (streak.daysSinceLastAttendance >= 1) {
    return 'cold';
  }
  return 'lit';
}

export interface StreakGuidance {
  statusLabel: string;
  statusDetail: string;
  tone: GuidanceTone;
  graceDeadline?: number;
  daysLeft?: number;
}

function calendarDayDiff(fromKey: string, toKey: string): number {
  const from = dateKeyToTimestamp(fromKey);
  const to = dateKeyToTimestamp(toKey);
  if (from === undefined || to === undefined) {
    return 0;
  }
  return Math.round(
    (startOfLocalDay(to) - startOfLocalDay(from)) / MS_PER_DAY,
  );
}

export function describeStreakGuidance(
  streak: StreakSummary,
  now: number,
): StreakGuidance {
  const todayKey = dateKey(now);

  if (streak.daysSinceLastAttendance === null) {
    return {
      statusLabel: 'Belum mulai',
      statusDetail:
        'Selesaikan sesi pertamamu untuk mulai mengisi absensi dan streak.',
      tone: 'neutral',
    };
  }

  if (streak.status === 'habis') {
    return {
      statusLabel: 'Streak terputus',
      statusDetail:
        streak.longest > 0
          ? `Rangkaian terpanjang ${streak.longest} hari tetap tersimpan. Mulai rangkaian baru hari ini.`
          : 'Mulai rangkaian baru hari ini.',
      tone: 'danger',
    };
  }

  if (streak.status === 'kritis') {
    const deadline =
      streak.graceUntil ??
      (streak.lastAttendanceKey !== undefined
        ? (() => {
            const last = dateKeyToTimestamp(streak.lastAttendanceKey);
            if (last === undefined) {
              return undefined;
            }
            const date = new Date(last);
            date.setDate(date.getDate() + graceDays);
            return date.getTime();
          })()
        : undefined);
    const daysLeft =
      deadline !== undefined
        ? Math.max(0, calendarDayDiff(todayKey, dateKey(deadline)))
        : undefined;
    return {
      statusLabel: 'Tenggang kritis',
      statusDetail:
        deadline !== undefined
          ? `Batas tenggang ${formatTanggal(deadline)} — latihan atau rescue hari ini.`
          : 'Hari ke-7 tanpa latihan — latihan atau rescue hari ini.',
      tone: 'danger',
      graceDeadline: deadline,
      daysLeft,
    };
  }

  if (
    streak.graceUntil !== undefined &&
    streak.status === 'aman' &&
    calendarDayDiff(todayKey, dateKey(streak.graceUntil)) >= 0
  ) {
    const daysLeft = Math.max(
      0,
      calendarDayDiff(todayKey, dateKey(streak.graceUntil)),
    );
    return {
      statusLabel: 'Streak aman',
      statusDetail: `Tenggang aktif sampai ${formatTanggal(streak.graceUntil)} · sisa ${daysLeft} hari.`,
      tone: 'safe',
      graceDeadline: streak.graceUntil,
      daysLeft,
    };
  }

  const daysLeft = Math.max(
    0,
    graceDays - (streak.daysSinceLastAttendance ?? 0),
  );
  const lastTimestamp =
    streak.lastAttendanceKey !== undefined
      ? dateKeyToTimestamp(streak.lastAttendanceKey)
      : undefined;
  return {
    statusLabel: 'Streak aman',
    statusDetail:
      lastTimestamp !== undefined
        ? `Terakhir hadir ${formatTanggalSingkat(lastTimestamp)} · sisa ${daysLeft} hari sebelum tenggang kritis.`
        : `Sisa ${daysLeft} hari sebelum tenggang kritis.`,
    tone: 'safe',
    daysLeft,
  };
}

export function sortLedgerNewestFirst(
  ledger: readonly PointMutation[],
): PointMutation[] {
  return ledger
    .map((mutation, index) => ({ mutation, index }))
    .sort((left, right) => {
      const diff = right.mutation.occurredAt - left.mutation.occurredAt;
      return diff !== 0 ? diff : right.index - left.index;
    })
    .map((entry) => entry.mutation);
}

export function getMutationTitle(mutation: PointMutation): string {
  switch (mutation.reason) {
    case 'session_minutes':
      return 'Poin dasar sesi';
    case 'daily_first':
      return 'Bonus harian';
    case 'weekly_150':
      return 'Bonus mingguan 150 menit';
    case 'achievement': {
      const definition =
        mutation.refId !== undefined
          ? getAchievementById(mutation.refId)
          : undefined;
      return definition !== undefined
        ? `Bonus medali · ${definition.judul}`
        : 'Bonus medali';
    }
    default:
      return 'Mutasi poin';
  }
}
