import { describe, expect, it } from 'vitest';

import {
  buildMonthlyReport,
  compareMetric,
  computeSportRanking,
  sumPointsInMonth,
} from '@/lib/report';
import { dateKey, weekKey } from '@/lib/streak';
import type { UnlockedAchievement } from '@/types/achievement';
import type { PointMutation } from '@/types/progress';
import type { WorkoutSession } from '@/types/session';

const at = (
  dayOfMonth: number,
  monthIndex: number,
  hour = 9,
  year = 2026,
): number => new Date(year, monthIndex, dayOfMonth, hour, 0, 0).getTime();

function makeSession(
  id: string,
  exerciseId: string,
  endedAt: number,
  minutes: number,
  calories: number,
  overrides: Partial<WorkoutSession> = {},
): WorkoutSession {
  return {
    id,
    exerciseId,
    mode: 'timer',
    startedAt: endedAt - minutes * 60 * 1000,
    endedAt,
    durationSeconds: minutes * 60,
    calories,
    ...overrides,
  };
}

function makeMutation(
  id: string,
  amount: number,
  occurredAt: number,
  overrides: Partial<PointMutation> = {},
): PointMutation {
  return {
    id,
    reason: 'session_minutes',
    amount,
    occurredAt,
    dateKey: dateKey(occurredAt),
    weekKey: weekKey(occurredAt),
    ...overrides,
  };
}

const NOVEMBER_SESSIONS: WorkoutSession[] = [
  makeSession('lari-30', 'lari_outdoor', at(1, 10, 8), 30, 300),
  makeSession('lari-20', 'lari_outdoor', at(1, 10, 17), 20, 200),
  makeSession('gym-45', 'angkat_beban_umum', at(3, 10, 18), 45, 300),
  makeSession('pilates-30', 'pilates_mat', at(20, 10, 9), 30, 120),
  makeSession('renang-15', 'renang_gaya_bebas', at(21, 10, 16), 15, 80),
];

const OCTOBER_SESSIONS: WorkoutSession[] = [
  makeSession('okt-1', 'lari_outdoor', at(3, 9, 8), 30, 100),
  makeSession('okt-2', 'lari_outdoor', at(4, 9, 8), 30, 100),
];

const LEDGER: PointMutation[] = [
  makeMutation('nov-dasar', 140, at(21, 10, 17)),
  makeMutation('nov-harian', 25, at(1, 10, 18), { reason: 'daily_first' }),
  makeMutation('nov-mingguan', 50, at(8, 10, 19), { reason: 'weekly_150' }),
  makeMutation('okt-lalu', 30, at(31, 9, 12)),
  makeMutation('des-depan', 10, at(1, 11, 12)),
  makeMutation('negatif', -99, at(3, 10, 12)),
  makeMutation('rusak', 500, Number.NaN),
];

const UNLOCKED: Record<string, UnlockedAchievement> = {
  'langkah-pertama': {
    unlockedAt: at(1, 10, 8),
    sessionId: 'lari-30',
  },
  pemanasan: {
    unlockedAt: at(20, 10, 9),
    sessionId: 'pilates-30',
  },
  'semangat-100': {
    unlockedAt: at(30, 9, 12),
    sessionId: 'okt-2',
  },
  rajin: {
    unlockedAt: at(1, 11, 10),
    sessionId: 'des-1',
  },
  'tidak-dikenal': {
    unlockedAt: at(15, 10, 10),
    sessionId: 'x',
  },
};

const ALL_SESSIONS = [...NOVEMBER_SESSIONS, ...OCTOBER_SESSIONS];

const buildNovember = () =>
  buildMonthlyReport(ALL_SESSIONS, 2026, 10, {
    ledger: LEDGER,
    unlocked: UNLOCKED,
  });

describe('buildMonthlyReport — bulan berisi data', () => {
  it('menyusun identitas bulan dan metrik utama', () => {
    const report = buildNovember();

    expect(report.year).toBe(2026);
    expect(report.monthIndex).toBe(10);
    expect(report.title).toBe('November 2026');
    expect(report.monthStart).toBe(at(1, 10, 0));
    expect(report.monthEnd).toBe(at(1, 11, 0));
    expect(report.daysInMonth).toBe(30);
    expect(report.isEmpty).toBe(false);
    expect(report.metrics).toEqual({
      totalSeconds: 140 * 60,
      totalMinutes: 140,
      totalCalories: 1000,
      sessionCount: 5,
      attendanceDays: 4,
      longestStreak: 2,
      averageMinutesPerActiveDay: 35,
    });
  });

  it('mengurutkan peringkat olahraga dan mengambil tiga teratas', () => {
    const report = buildNovember();

    expect(report.sportRanking.map((item) => item.exerciseId)).toEqual([
      'lari_outdoor',
      'angkat_beban_umum',
      'pilates_mat',
      'renang_gaya_bebas',
    ]);
    expect(report.topSports).toHaveLength(3);
    expect(report.topSports[0]).toMatchObject({
      exerciseId: 'lari_outdoor',
      exerciseName: 'Lari Outdoor',
      categoryLabel: 'Lari & Jalan',
      minutes: 50,
      totalSeconds: 3000,
      sessionCount: 2,
      calories: 500,
    });
    expect(report.topSports[0]?.share).toBeCloseTo(50 / 140, 6);
    expect(report.topSports[1]).toMatchObject({
      exerciseId: 'angkat_beban_umum',
      minutes: 45,
      sessionCount: 1,
      calories: 300,
    });
    expect(report.topSports[2]).toMatchObject({
      exerciseId: 'pilates_mat',
      minutes: 30,
      calories: 120,
    });
    expect(report.topSports.map((item) => item.exerciseId)).not.toContain(
      'renang_gaya_bebas',
    );
  });

  it('menghitung poin bulan itu saja dari ledger', () => {
    const report = buildNovember();

    expect(report.pointsEarned).toBe(215);
    expect(sumPointsInMonth(LEDGER, 2026, 10)).toBe(215);
    expect(sumPointsInMonth([], 2026, 10)).toBe(0);
  });

  it('mendaftar medali baru bulan itu dari yang terbaru', () => {
    const report = buildNovember();

    expect(report.newMedals.map((medal) => medal.id)).toEqual([
      'pemanasan',
      'langkah-pertama',
    ]);
    expect(report.newMedals[0]).toMatchObject({
      id: 'pemanasan',
      judul: 'Pemanasan',
      tier: 'bronze',
      bonusPoin: 0,
      unlockedAt: at(20, 10, 9),
      sessionId: 'pilates-30',
    });
    expect(report.newMedals[1]).toMatchObject({
      id: 'langkah-pertama',
      judul: 'Langkah Pertama',
      gelar: 'Atlet Baru',
      bonusPoin: 0,
    });
    expect(report.newMedals[1]?.deskripsi).toContain('pertamamu');
    expect(report.newMedals[1]?.ikon).toBe('flag-outline');
  });

  it('membandingkan dengan bulan sebelumnya', () => {
    const comparison = buildNovember().comparison;

    expect(comparison.previousYear).toBe(2026);
    expect(comparison.previousMonthIndex).toBe(9);
    expect(comparison.previousTitle).toBe('Oktober 2026');
    expect(comparison.minutes).toMatchObject({
      current: 140,
      previous: 60,
      delta: 80,
      direction: 'naik',
    });
    expect(comparison.minutes.percentChange).toBeCloseTo(133.333, 2);
    expect(comparison.calories).toMatchObject({
      current: 1000,
      previous: 200,
      delta: 800,
      direction: 'naik',
    });
    expect(comparison.calories.percentChange).toBe(400);
    expect(comparison.sessions).toMatchObject({
      current: 5,
      previous: 2,
      delta: 3,
      direction: 'naik',
    });
    expect(comparison.sessions.percentChange).toBe(150);
    expect(comparison.attendanceDays).toMatchObject({
      current: 4,
      previous: 2,
      delta: 2,
      direction: 'naik',
    });
    expect(comparison.attendanceDays.percentChange).toBe(100);
  });

  it('membagi bulan menjadi bar mingguan 1–7, 8–14, dst.', () => {
    const bars = buildNovember().weeklyBars;

    expect(bars).toHaveLength(5);
    expect(bars[0]).toMatchObject({
      weekNumber: 1,
      label: 'Pekan 1',
      shortLabel: 'P1',
      rangeLabel: '1–7',
      startKey: '2026-11-01',
      endKey: '2026-11-07',
      totalSeconds: 95 * 60,
      totalMinutes: 95,
      calories: 800,
      sessions: 3,
      attendanceDays: 2,
    });
    expect(bars[1]).toMatchObject({
      weekNumber: 2,
      label: 'Pekan 2',
      rangeLabel: '8–14',
      startKey: '2026-11-08',
      endKey: '2026-11-14',
      totalMinutes: 0,
      sessions: 0,
      attendanceDays: 0,
    });
    expect(bars[2]).toMatchObject({
      weekNumber: 3,
      rangeLabel: '15–21',
      totalMinutes: 45,
      calories: 200,
      sessions: 2,
      attendanceDays: 2,
    });
    expect(bars[4]).toMatchObject({
      weekNumber: 5,
      rangeLabel: '29–30',
      startKey: '2026-11-29',
      endKey: '2026-11-30',
      totalMinutes: 0,
    });
    expect(bars.reduce((total, bar) => total + bar.totalMinutes, 0)).toBe(140);
  });
});

describe('buildMonthlyReport — bulan kosong dan batas aman', () => {
  it('bukan bulan berjalan tetap bisa dibuat dan bulan kosong bernilai nol', () => {
    const report = buildMonthlyReport(ALL_SESSIONS, 2026, 8);

    expect(report.title).toBe('September 2026');
    expect(report.daysInMonth).toBe(30);
    expect(report.isEmpty).toBe(true);
    expect(report.metrics).toEqual({
      totalSeconds: 0,
      totalMinutes: 0,
      totalCalories: 0,
      sessionCount: 0,
      attendanceDays: 0,
      longestStreak: 0,
      averageMinutesPerActiveDay: 0,
    });
    expect(report.sportRanking).toEqual([]);
    expect(report.topSports).toEqual([]);
    expect(report.pointsEarned).toBe(0);
    expect(report.newMedals).toEqual([]);
    expect(report.weeklyBars).toHaveLength(5);
    expect(report.weeklyBars.every((bar) => bar.totalMinutes === 0)).toBe(true);
    expect(report.comparison.minutes).toMatchObject({
      current: 0,
      previous: 0,
      delta: 0,
      percentChange: 0,
      direction: 'sama',
    });
  });

  it('bulan berjalan dengan data sesi terhitung lengkap', () => {
    const current = new Date(2026, 11, 25, 10, 0, 0);
    const sessions = [
      makeSession('des-1', 'lari_outdoor', at(25, 11, 7), 20, 150),
      makeSession('des-2', 'yoga', at(24, 11, 19), 30, 90),
    ];
    const report = buildMonthlyReport(sessions, current.getFullYear(), current.getMonth());

    expect(report.title).toBe('Desember 2026');
    expect(report.isEmpty).toBe(false);
    expect(report.metrics).toMatchObject({
      totalMinutes: 50,
      totalCalories: 240,
      sessionCount: 2,
      attendanceDays: 2,
      averageMinutesPerActiveDay: 25,
    });
    expect(report.weeklyBars).toHaveLength(5);
  });

  it('memakai nol aman saat bulan lalu kosong (pembagian nol)', () => {
    const currentOnly = buildMonthlyReport(NOVEMBER_SESSIONS, 2026, 10);
    expect(currentOnly.comparison.minutes).toEqual({
      current: 140,
      previous: 0,
      delta: 140,
      percentChange: null,
      direction: 'naik',
    });
    expect(currentOnly.comparison.calories.percentChange).toBeNull();
    expect(currentOnly.comparison.sessions.percentChange).toBeNull();
    expect(currentOnly.comparison.attendanceDays.percentChange).toBeNull();
  });

  it('menangani bulan ini kosong sedangkan bulan lalu berisi', () => {
    const augustSessions = [
      makeSession('agu', 'lari_outdoor', at(3, 7, 8), 30, 100),
    ];
    const previousOnly = buildMonthlyReport(augustSessions, 2026, 8);
    expect(previousOnly.isEmpty).toBe(true);
    expect(previousOnly.comparison.minutes).toMatchObject({
      current: 0,
      previous: 30,
      delta: -30,
      percentChange: -100,
      direction: 'turun',
    });
  });

  it('bulan kosong tanpa data bulan lalu tetap sama dan aman', () => {
    const empty = buildMonthlyReport([], 2026, 8);
    expect(empty.comparison.minutes).toMatchObject({
      current: 0,
      previous: 0,
      delta: 0,
      percentChange: 0,
      direction: 'sama',
    });
  });

  it('membersihkan sesi dengan endedAt tidak valid', () => {
    const sessions: WorkoutSession[] = [
      makeSession('rusak', 'yoga', at(3, 10), 20, 100, {
        endedAt: Number.NaN,
      }),
      makeSession('minus', 'yoga', at(4, 10), 20, 100, {
        durationSeconds: -120,
        calories: Number.NaN,
      }),
    ];
    const report = buildMonthlyReport(sessions, 2026, 10);

    expect(report.isEmpty).toBe(false);
    expect(report.metrics).toMatchObject({
      totalMinutes: 0,
      totalCalories: 0,
      sessionCount: 1,
      attendanceDays: 1,
      averageMinutesPerActiveDay: 0,
    });
  });
});

describe('compareMetric', () => {
  it('menghitung naik, turun, dan sama', () => {
    expect(compareMetric(120, 80)).toEqual({
      current: 120,
      previous: 80,
      delta: 40,
      percentChange: 50,
      direction: 'naik',
    });
    expect(compareMetric(40, 80)).toEqual({
      current: 40,
      previous: 80,
      delta: -40,
      percentChange: -50,
      direction: 'turun',
    });
    expect(compareMetric(80, 80)).toEqual({
      current: 80,
      previous: 80,
      delta: 0,
      percentChange: 0,
      direction: 'sama',
    });
  });

  it('aman terhadap pembagian nol dan nilai tidak valid', () => {
    expect(compareMetric(15, 0)).toMatchObject({
      delta: 15,
      percentChange: null,
      direction: 'naik',
    });
    expect(compareMetric(0, 15)).toMatchObject({
      delta: -15,
      percentChange: -100,
      direction: 'turun',
    });
    expect(compareMetric(0, 0)).toMatchObject({
      delta: 0,
      percentChange: 0,
      direction: 'sama',
    });
    expect(compareMetric(Number.NaN, Number.NaN)).toMatchObject({
      current: 0,
      previous: 0,
      percentChange: 0,
      direction: 'sama',
    });
  });
});

describe('batas tahun dan jumlah pekan', () => {
  it('Januari membandingkan dengan Desember tahun sebelumnya', () => {
    const sessions = [
      makeSession('des', 'lari_outdoor', at(28, 11, 8, 2026), 40, 250),
      makeSession('jan', 'lari_outdoor', at(2, 0, 8, 2027), 20, 120),
    ];
    const report = buildMonthlyReport(sessions, 2027, 0);

    expect(report.title).toBe('Januari 2027');
    expect(report.comparison.previousTitle).toBe('Desember 2026');
    expect(report.comparison.minutes).toMatchObject({
      current: 20,
      previous: 40,
      delta: -20,
      percentChange: -50,
      direction: 'turun',
    });
  });

  it('bulan 28 hari menghasilkan 4 bar mingguan', () => {
    const report = buildMonthlyReport([], 2027, 1);

    expect(report.daysInMonth).toBe(28);
    expect(report.weeklyBars).toHaveLength(4);
    expect(report.weeklyBars[3]?.rangeLabel).toBe('22–28');
  });

  it('bulan 31 hari menghasilkan 5 bar mingguan dengan pekan terakhir 29–31', () => {
    const report = buildMonthlyReport([], 2026, 11);

    expect(report.weeklyBars).toHaveLength(5);
    expect(report.weeklyBars[4]).toMatchObject({
      rangeLabel: '29–31',
      startKey: '2026-12-29',
      endKey: '2026-12-31',
    });
  });

  it('tahun kabisat Februari tetap 5 bar dan 29 hari', () => {
    const report = buildMonthlyReport([], 2028, 1);

    expect(report.daysInMonth).toBe(29);
    expect(report.weeklyBars).toHaveLength(5);
    expect(report.weeklyBars[4]?.rangeLabel).toBe('29–29');
  });
});

describe('computeSportRanking', () => {
  it('mengisi fallback olahraga tidak dikenal dan berbagi proporsi', () => {
    const sessions = [
      makeSession('a', 'olahraga_baru', at(3, 10), 30, 100),
      makeSession('b', 'yoga', at(4, 10), 30, 50),
    ];
    const ranking = computeSportRanking(sessions);

    expect(ranking).toHaveLength(2);
    expect(ranking[0]).toMatchObject({
      exerciseId: 'olahraga_baru',
      exerciseName: 'Olahraga lainnya',
      minutes: 30,
      share: 0.5,
    });
    expect(ranking[0]?.categoryLabel).toBeUndefined();
    expect(ranking[1]).toMatchObject({
      exerciseId: 'yoga',
      exerciseName: 'Yoga',
      minutes: 30,
      share: 0.5,
    });
  });
});

describe('buildMonthlyReport — opsi kosong', () => {
  it('tanpa ledger dan unlocked menghasilkan poin nol dan tanpa medali', () => {
    const report = buildMonthlyReport(NOVEMBER_SESSIONS, 2026, 10);

    expect(report.pointsEarned).toBe(0);
    expect(report.newMedals).toEqual([]);
  });
});
