import { describe, expect, it } from 'vitest';

import {
  applyRescue,
  computeAttendance,
  computeStreak,
  dateKey,
  evaluateGrace,
  graceDays,
  rescueCost,
  rescueExtensionDays,
  weekKey,
} from '@/lib/streak';

const day = (dayOfMonth: number, hour = 12): number =>
  new Date(2026, 0, dayOfMonth, hour).getTime();

const attendance = (...days: number[]): Set<string> =>
  new Set(days.map((dayOfMonth) => dateKey(day(dayOfMonth))));

describe('dateKey', () => {
  it('memakai tanggal lokal dengan padding', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(dateKey(new Date(2026, 11, 22, 0, 1).getTime())).toBe('2026-12-22');
  });

  it('mengembalikan string kosong untuk timestamp tidak valid', () => {
    expect(dateKey(Number.NaN)).toBe('');
  });
});

describe('weekKey', () => {
  it('memakai Senin sebagai awal minggu', () => {
    expect(weekKey(day(5))).toBe('2026-01-05');
    expect(weekKey(day(11))).toBe('2026-01-05');
    expect(weekKey(day(12))).toBe('2026-01-12');
  });

  it('menangani pergantian bulan dan tahun', () => {
    expect(weekKey(new Date(2025, 11, 28, 12).getTime())).toBe('2025-12-22');
    expect(weekKey(new Date(2026, 0, 1, 12).getTime())).toBe('2025-12-29');
  });
});

describe('computeAttendance', () => {
  it('menggabungkan sesi pada tanggal yang sama dan mengabaikan invalid', () => {
    const result = computeAttendance([
      { endedAt: day(1, 8) },
      { endedAt: day(1, 20) },
      { endedAt: day(2, 9) },
      { endedAt: Number.NaN },
    ]);

    expect([...result].sort()).toEqual(['2026-01-01', '2026-01-02']);
  });
});

describe('evaluateGrace', () => {
  it('aman sampai hari ke-6 tanpa sesi', () => {
    const result = evaluateGrace(attendance(1, 2, 3), day(9));

    expect(result.status).toBe('aman');
    expect(result.daysSinceLastAttendance).toBe(6);
    expect(result.canRescue).toBe(false);
  });

  it('kritis pada hari ke-7 tanpa sesi', () => {
    const result = evaluateGrace(attendance(1, 2, 3), day(10));

    expect(result.status).toBe('kritis');
    expect(result.daysSinceLastAttendance).toBe(7);
    expect(result.canRescue).toBe(true);
    expect(result.rescueCost).toBe(rescueCost);
  });

  it('habis pada hari ke-8 tanpa sesi', () => {
    const result = evaluateGrace(attendance(1, 2, 3), day(11));

    expect(result.status).toBe('habis');
    expect(result.daysSinceLastAttendance).toBe(8);
    expect(result.canRescue).toBe(false);
  });

  it('tanpa absensi berstatus aman dan tidak butuh rescue', () => {
    const result = evaluateGrace(new Set(), day(10));

    expect(result.status).toBe('aman');
    expect(result.daysSinceLastAttendance).toBeNull();
    expect(result.canRescue).toBe(false);
  });
});

describe('computeStreak', () => {
  it('menghitung hari hadir berurutan', () => {
    const result = computeStreak(attendance(1, 2, 3), day(3));

    expect(result.current).toBe(3);
    expect(result.longest).toBe(3);
    expect(result.status).toBe('aman');
    expect(result.lastAttendanceKey).toBe('2026-01-03');
  });

  it('jeda 7 hari masih menyambung streak', () => {
    const result = computeStreak(attendance(1, 8), day(8));

    expect(result.current).toBe(2);
    expect(result.longest).toBe(2);
  });

  it('jeda 8 hari memutus streak tanpa rescue', () => {
    const result = computeStreak(attendance(1, 9), day(9));

    expect(result.current).toBe(1);
    expect(result.longest).toBe(1);
  });

  it('streak saat kritis belum reset', () => {
    const result = computeStreak(attendance(1, 2, 3), day(10));

    expect(result.current).toBe(3);
    expect(result.longest).toBe(3);
    expect(result.status).toBe('kritis');
  });

  it('streak reset setelah tenggang habis tetapi longest tetap', () => {
    const result = computeStreak(attendance(1, 2, 3), day(11));

    expect(result.current).toBe(0);
    expect(result.longest).toBe(3);
    expect(result.status).toBe('habis');
  });

  it('longest tetap menyimpan rangkaian terpanjang', () => {
    const result = computeStreak(attendance(1, 2, 3, 15), day(15));

    expect(result.current).toBe(1);
    expect(result.longest).toBe(3);
  });
});

describe('rescue', () => {
  it('memperpanjang tenggang 7 hari dari waktu rescue', () => {
    const result = applyRescue(day(10));

    expect(result.graceUntil).toBe(day(17));
    expect(result.cost).toBe(rescueCost);
    expect(result.extensionDays).toBe(rescueExtensionDays);
  });

  it('memperpanjang dari graceUntil aktif bila lebih lama', () => {
    const result = applyRescue(day(10), day(17));

    expect(result.graceUntil).toBe(day(24));
  });

  it('grace aktif mencegah reset dan mengembalikan status aman', () => {
    const result = evaluateGrace(attendance(1, 2, 3), day(11), day(17));

    expect(result.status).toBe('aman');
    expect(result.graceUntil).toBe(day(17));
    expect(result.canRescue).toBe(false);
  });

  it('hari terakhir grace berstatus kritis', () => {
    const result = evaluateGrace(attendance(1, 2, 3), day(17), day(17));

    expect(result.status).toBe('kritis');
    expect(result.canRescue).toBe(true);
  });

  it('setelah grace aktif habis streak reset', () => {
    const result = computeStreak(attendance(1, 2, 3), day(18), day(17));

    expect(result.current).toBe(0);
    expect(result.longest).toBe(3);
    expect(result.status).toBe('habis');
  });

  it('grace aktif menyambungkan jeda yang lebih dari 7 hari', () => {
    const result = computeStreak(attendance(1, 3, 11), day(11), day(17));

    expect(result.current).toBe(3);
    expect(result.longest).toBe(3);
    expect(result.status).toBe('aman');
  });

  it('tanpa grace jeda 8 hari tetap memutus streak', () => {
    const result = computeStreak(attendance(1, 3, 11), day(11));

    expect(result.current).toBe(1);
    expect(result.longest).toBe(2);
  });

  it('konstanta grace bernilai 7 hari', () => {
    expect(graceDays).toBe(7);
  });
});
