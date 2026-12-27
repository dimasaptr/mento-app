import { describe, expect, it } from 'vitest';

import {
  WEEKDAY_LABELS,
  buildMonthCalendar,
  buildWeekStrip,
  dateKeyToTimestamp,
  describeStreakGuidance,
  formatMonthTitle,
  getMutationTitle,
  getStreakVisualState,
  isFutureMonth,
  shiftMonth,
  sortLedgerNewestFirst,
  startOfLocalWeek,
  summarizeMonth,
} from '@/lib/attendance';
import { computeAttendance, computeStreak, dateKey } from '@/lib/streak';
import type { PointMutation } from '@/types/progress';
import type { WorkoutSession } from '@/types/session';

const day = (dayOfMonth: number, monthIndex = 11, hour = 12): number =>
  new Date(2026, monthIndex, dayOfMonth, hour).getTime();

const attendance = (...keys: string[]): Set<string> => new Set(keys);

const makeSession = (
  dayOfMonth: number,
  minutes: number,
  monthIndex = 11,
): WorkoutSession => ({
  id: `sesi-${monthIndex}-${dayOfMonth}-${minutes}`,
  exerciseId: 'lari_outdoor',
  mode: 'timer',
  startedAt: day(dayOfMonth, monthIndex) - minutes * 60 * 1000,
  endedAt: day(dayOfMonth, monthIndex),
  durationSeconds: minutes * 60,
  calories: minutes * 10,
});

const makeMutation = (
  overrides: Partial<PointMutation> & Pick<PointMutation, 'id' | 'reason'>,
): PointMutation => ({
  amount: 10,
  occurredAt: day(25),
  dateKey: '2026-12-25',
  weekKey: '2026-12-21',
  ...overrides,
});

describe('week strip', () => {
  it('mulai Senin dan menampilkan 7 hari', () => {
    const now = day(25);
    expect(startOfLocalWeek(now)).toBe(new Date(2026, 11, 21).getTime());
    const strip = buildWeekStrip(
      now,
      attendance('2026-12-23', '2026-12-24', '2026-12-25'),
    );

    expect(strip).toHaveLength(7);
    expect(strip.map((item) => item.dayLabel)).toEqual([...WEEKDAY_LABELS]);
    expect(strip.map((item) => item.dateNumber)).toEqual([21, 22, 23, 24, 25, 26, 27]);
    expect(strip[4]).toMatchObject({
      key: '2026-12-25',
      isToday: true,
      attended: true,
    });
    expect(strip[2]?.attended).toBe(true);
    expect(strip[0]?.attended).toBe(false);
    expect(strip[6]?.isToday).toBe(false);
  });

  it('menangani minggu yang melewati batas bulan', () => {
    const strip = buildWeekStrip(
      new Date(2027, 0, 1, 12).getTime(),
      attendance('2026-12-29'),
    );
    expect(strip[0]?.key).toBe('2026-12-28');
    expect(strip[2]?.key).toBe('2026-12-30');
    expect(strip[3]?.key).toBe('2026-12-31');
    expect(strip[4]?.key).toBe('2027-01-01');
    expect(strip[6]?.key).toBe('2027-01-03');
    expect(strip[1]?.attended).toBe(true);
  });
});

describe('month calendar', () => {
  it('menyusun 42 sel Senin–Minggu dengan tanggal hadir dan hari ini', () => {
    const cells = buildMonthCalendar(
      2026,
      11,
      attendance('2026-12-01', '2026-12-25'),
      day(25),
    );

    expect(cells).toHaveLength(42);
    expect(cells[0]?.key).toBeNull();
    expect(cells[1]).toMatchObject({
      key: '2026-12-01',
      day: 1,
      inMonth: true,
      attended: true,
    });
    expect(cells.filter((cell) => cell.inMonth)).toHaveLength(31);
    const today = cells.find((cell) => cell.key === '2026-12-25');
    expect(today).toMatchObject({ isToday: true, attended: true });
    expect(cells.find((cell) => cell.key === '2026-12-24')?.attended).toBe(false);
    expect(cells.filter((cell) => cell.isToday)).toHaveLength(1);
  });

  it('menandai hari yang akan datang dan tahun kabisat', () => {
    const cells = buildMonthCalendar(
      2028,
      1,
      attendance(),
      new Date(2028, 1, 15, 12).getTime(),
    );
    const days = cells.filter((cell) => cell.inMonth);
    expect(days).toHaveLength(29);
    expect(cells.find((cell) => cell.key === '2028-02-29')?.inMonth).toBe(true);
    expect(cells.find((cell) => cell.key === '2028-02-16')?.isFuture).toBe(true);
    expect(cells.find((cell) => cell.key === '2028-02-15')?.isFuture).toBe(false);
  });

  it('navigasi bulan dan larangan bulan masa depan', () => {
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, monthIndex: 11 });
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, monthIndex: 0 });
    expect(formatMonthTitle(2026, 11)).toBe('Desember 2026');
    expect(isFutureMonth(2026, 11, day(25))).toBe(false);
    expect(isFutureMonth(2027, 0, day(25))).toBe(true);
    expect(isFutureMonth(2026, 10, day(25))).toBe(false);
  });
});

describe('ringkasan bulanan', () => {
  it('menghitung hari hadir, sesi, menit, dan longest streak bulan itu', () => {
    const sessions = [
      makeSession(1, 30),
      makeSession(2, 30),
      makeSession(3, 30),
      makeSession(20, 10),
      makeSession(30, 50, 10),
    ];

    const summary = summarizeMonth(sessions, 2026, 11);
    expect(summary).toEqual({
      year: 2026,
      monthIndex: 11,
      attendanceDays: 4,
      sessionCount: 4,
      totalMinutes: 100,
      longestStreak: 3,
    });
  });

  it('bulan kosong menghasilkan nol', () => {
    const summary = summarizeMonth([makeSession(25, 30)], 2026, 10);
    expect(summary.attendanceDays).toBe(0);
    expect(summary.sessionCount).toBe(0);
    expect(summary.totalMinutes).toBe(0);
    expect(summary.longestStreak).toBe(0);
  });
});

describe('guidance streak', () => {
  it('belum ada absensi', () => {
    const streak = computeStreak(new Set(), day(25));
    const guidance = describeStreakGuidance(streak, day(25));
    expect(guidance.statusLabel).toBe('Belum mulai');
    expect(guidance.tone).toBe('neutral');
    expect(guidance.daysLeft).toBeUndefined();
  });

  it('streak aman menyebut sisa hari tenggang', () => {
    const streak = computeStreak(
      attendance('2026-12-23', '2026-12-24', '2026-12-25'),
      day(25),
    );
    const guidance = describeStreakGuidance(streak, day(25));
    expect(guidance.statusLabel).toBe('Streak aman');
    expect(guidance.tone).toBe('safe');
    expect(guidance.daysLeft).toBe(7);
    expect(guidance.statusDetail).toContain('Jum, 25 Des');
    expect(guidance.statusDetail).toContain('7 hari');
  });

  it('tenggang kritis menyebut batas tanggal', () => {
    const streak = computeStreak(
      attendance('2026-12-01', '2026-12-02', '2026-12-03'),
      day(25),
    );
    expect(streak.status).toBe('habis');

    const critical = computeStreak(
      attendance('2026-12-01', '2026-12-02', '2026-12-03'),
      day(10),
    );
    expect(critical.status).toBe('kritis');
    const guidance = describeStreakGuidance(critical, day(10));
    expect(guidance.statusLabel).toBe('Tenggang kritis');
    expect(guidance.tone).toBe('danger');
    expect(guidance.graceDeadline).toBe(day(10));
    expect(guidance.daysLeft).toBe(0);
    expect(guidance.statusDetail).toContain('Batas tenggang');
  });

  it('grace aktif ditampilkan sebagai sisa hari', () => {
    const keySet = computeAttendance([
      { endedAt: day(1) },
      { endedAt: day(2) },
      { endedAt: day(3) },
    ]);
    const graceUntil = day(17);
    const streak = computeStreak(keySet, day(11), graceUntil);
    const guidance = describeStreakGuidance(streak, day(11));
    expect(streak.status).toBe('aman');
    expect(guidance.tone).toBe('safe');
    expect(guidance.statusLabel).toBe('Streak aman');
    expect(guidance.graceDeadline).toBe(graceUntil);
    expect(guidance.daysLeft).toBe(6);
    expect(guidance.statusDetail).toContain('Tenggang aktif sampai');
    expect(guidance.statusDetail).toContain('sisa 6 hari');
  });

  it('streak terputus mempertahankan longest', () => {
    const streak = computeStreak(
      attendance('2026-12-01', '2026-12-02', '2026-12-03'),
      day(11),
    );
    const guidance = describeStreakGuidance(streak, day(11));
    expect(guidance.statusLabel).toBe('Streak terputus');
    expect(guidance.tone).toBe('danger');
    expect(guidance.statusDetail).toContain('3 hari');
  });

  it('memetakan 4 state visual ikon streak (menyala, dingin, kritis, padam)', () => {
    const empty = computeStreak(new Set(), day(5));
    expect(getStreakVisualState(empty)).toBe('extinguished');

    const lit = computeStreak(attendance('2026-12-05'), day(5));
    expect(getStreakVisualState(lit)).toBe('lit');

    const cold = computeStreak(attendance('2026-12-03'), day(5));
    expect(getStreakVisualState(cold)).toBe('cold');

    const critical = computeStreak(attendance('2026-12-03'), day(10));
    expect(getStreakVisualState(critical)).toBe('critical');

    const broken = computeStreak(attendance('2026-12-03'), day(11));
    expect(getStreakVisualState(broken)).toBe('extinguished');
  });
});

describe('ledger', () => {
  it('memberi label alasan mutasi yang jelas', () => {
    expect(
      getMutationTitle(makeMutation({ id: 'a', reason: 'session_minutes' })),
    ).toBe('Poin dasar sesi');
    expect(
      getMutationTitle(makeMutation({ id: 'b', reason: 'daily_first' })),
    ).toBe('Bonus harian');
    expect(
      getMutationTitle(makeMutation({ id: 'c', reason: 'weekly_150' })),
    ).toBe('Bonus mingguan 150 menit');
    expect(
      getMutationTitle(
        makeMutation({
          id: 'd',
          reason: 'achievement',
          refId: 'langkah-pertama',
        }),
      ),
    ).toBe('Bonus medali · Langkah Pertama');
    expect(
      getMutationTitle(
        makeMutation({ id: 'e', reason: 'achievement', refId: 'tidak-ada' }),
      ),
    ).toBe('Bonus medali');
  });

  it('mengurutkan mutasi terbaru dulu secara stabil', () => {
    const sorted = sortLedgerNewestFirst([
      makeMutation({ id: 'lama', reason: 'session_minutes', occurredAt: 100 }),
      makeMutation({ id: 'baru-a', reason: 'daily_first', occurredAt: 200 }),
      makeMutation({ id: 'baru-b', reason: 'weekly_150', occurredAt: 200 }),
    ]);
    expect(sorted.map((item) => item.id)).toEqual([
      'baru-b',
      'baru-a',
      'lama',
    ]);
  });

  it('mengonversi dateKey lokal ke timestamp valid', () => {
    expect(dateKeyToTimestamp('2026-12-25')).toBe(
      new Date(2026, 11, 25, 12).getTime(),
    );
    expect(dateKeyToTimestamp('2026-02-30')).toBeUndefined();
    expect(dateKeyToTimestamp('bukan-tanggal')).toBeUndefined();
    expect(dateKey(new Date(2026, 11, 25, 1).getTime())).toBe('2026-12-25');
  });
});
