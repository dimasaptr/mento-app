import { describe, expect, it } from 'vitest';

import {
  buildHistory,
  buildSessionDetail,
  buildWeeklyHistoryStats,
  filterHistorySessions,
  formatHistoryDayLabel,
  getSessionMutations,
  sortSessionsNewestFirst,
  sumSessionPoints,
} from '@/lib/history';
import { dateKey, weekKey } from '@/lib/streak';
import type { PointMutation } from '@/types/progress';
import type { WorkoutSession } from '@/types/session';

const NOW = new Date(2026, 11, 25, 10, 0, 0).getTime();

const at = (dayOfMonth: number, hour: number, minute = 0): number =>
  new Date(2026, 11, dayOfMonth, hour, minute, 0).getTime();

function makeSession(
  id: string,
  exerciseId: string,
  endedAt: number,
  minutes: number,
  options: Partial<WorkoutSession> & { calories?: number } = {},
): WorkoutSession {
  const { calories, ...rest } = options;
  return {
    id,
    exerciseId,
    mode: 'timer',
    startedAt: endedAt - minutes * 60 * 1000,
    endedAt,
    durationSeconds: minutes * 60,
    calories: calories ?? minutes * 10,
    ...rest,
  };
}

function makeMutation(
  overrides: Partial<PointMutation> &
    Pick<PointMutation, 'id' | 'reason' | 'amount' | 'occurredAt'>,
): PointMutation {
  const timestamp = overrides.occurredAt;
  return {
    dateKey: dateKey(timestamp),
    weekKey: weekKey(timestamp),
    ...overrides,
  };
}

const sessions: WorkoutSession[] = [
  makeSession('lari-pagi', 'lari_outdoor', at(25, 8, 30), 30, {
    calories: 320,
    catatan: '  Sesi pagi  ',
    tags: ['  lari ', '', '   '],
  }),
  makeSession('gym-sore-kemarin', 'angkat_beban_umum', at(24, 18), 45),
  makeSession('lari-lama', 'lari_outdoor', at(22, 17), 60),
  makeSession('gym-pagi', 'angkat_beban_umum', at(25, 7), 20),
  makeSession('renang-minggu-lalu', 'renang_gaya_bebas', at(20, 9), 40),
];

const ledger: PointMutation[] = [
  makeMutation({
    id: 'm-lari-dasar',
    sessionId: 'lari-pagi',
    reason: 'session_minutes',
    amount: 30,
    occurredAt: at(25, 8, 30),
  }),
  makeMutation({
    id: 'm-lari-harian',
    sessionId: 'lari-pagi',
    reason: 'daily_first',
    amount: 10,
    occurredAt: at(25, 8, 30),
  }),
  makeMutation({
    id: 'm-gym-pagi',
    sessionId: 'gym-pagi',
    reason: 'session_minutes',
    amount: 20,
    occurredAt: at(25, 7),
  }),
  makeMutation({
    id: 'm-lama',
    sessionId: 'gym-sore-kemarin',
    reason: 'session_minutes',
    amount: 45,
    occurredAt: at(24, 18),
  }),
  makeMutation({
    id: 'm-negatif',
    sessionId: 'lari-pagi',
    reason: 'session_minutes',
    amount: -5,
    occurredAt: at(25, 8, 30),
  }),
];

describe('formatHistoryDayLabel', () => {
  it('memberi label Hari ini, Kemarin, lalu tanggal lengkap', () => {
    expect(formatHistoryDayLabel('2026-12-25', NOW)).toBe('Hari ini');
    expect(formatHistoryDayLabel('2026-12-24', NOW)).toBe('Kemarin');
    expect(formatHistoryDayLabel('2026-12-22', NOW)).toBe('Selasa, 22 Des 2026');
    expect(formatHistoryDayLabel('2026-12-01', NOW)).toBe('Selasa, 1 Des 2026');
  });

  it('tetap aman untuk label kemarin di awal bulan dan tahun', () => {
    expect(formatHistoryDayLabel('2026-11-30', at(1, 9))).toBe('Kemarin');
    expect(formatHistoryDayLabel('2026-12-31', new Date(2027, 0, 1, 9).getTime())).toBe(
      'Kemarin',
    );
    expect(formatHistoryDayLabel('tidak-valid', NOW)).toBe('tidak-valid');
  });
});

describe('sortSessionsNewestFirst', () => {
  it('mengurutkan terbaru dulu dan mengabaikan endedAt tidak valid', () => {
    const sorted = sortSessionsNewestFirst([
      sessions[3]!,
      {
        ...makeSession('rusak', 'yoga', at(25, 9), 15),
        endedAt: Number.NaN,
      },
      sessions[0]!,
      sessions[1]!,
    ]);

    expect(sorted.map((session) => session.id)).toEqual([
      'lari-pagi',
      'gym-pagi',
      'gym-sore-kemarin',
    ]);
  });
});

describe('buildHistory', () => {
  it('mengelompokkan sesi per tanggal dari yang terbaru', () => {
    const history = buildHistory(sessions, ledger, NOW);

    expect(history.totalSessions).toBe(5);
    expect(history.groups.map((group) => group.key)).toEqual([
      '2026-12-25',
      '2026-12-24',
      '2026-12-22',
      '2026-12-20',
    ]);
    expect(history.groups.map((group) => group.label)).toEqual([
      'Hari ini',
      'Kemarin',
      'Selasa, 22 Des 2026',
      'Minggu, 20 Des 2026',
    ]);
    expect(history.groups[0]).toMatchObject({
      isToday: true,
      sessionCount: 2,
      totalMinutes: 50,
      totalCalories: 520,
      totalPoints: 60,
    });
    expect(history.groups[0]?.entries.map((entry) => entry.session.id)).toEqual([
      'lari-pagi',
      'gym-pagi',
    ]);
    expect(history.groups[1]).toMatchObject({
      isToday: false,
      sessionCount: 1,
      totalMinutes: 45,
      totalPoints: 45,
    });
    expect(history.sortedEntries[4]?.session.id).toBe('renang-minggu-lalu');
  });

  it('melengkapi metadata olahraga, durasi, dan poin per sesi', () => {
    const history = buildHistory(sessions, ledger, NOW);
    const entry = history.sortedEntries[0]!;

    expect(entry.exerciseName).toBe('Lari Outdoor');
    expect(entry.categoryLabel).toBe('Lari & Jalan');
    expect(entry.exerciseIkon).toBe('speedometer-outline');
    expect(entry.modeLabel).toBe('Timer');
    expect(entry.timeLabel).toBe('08.30');
    expect(entry.durationSeconds).toBe(1800);
    expect(entry.durationLabel).toBe('30:00');
    expect(entry.calories).toBe(320);
    expect(entry.points).toBe(40);
    expect(history.groups[0]?.entries[1]?.points).toBe(20);
  });

  it('mengembalikan riwayat kosong tanpa error', () => {
    const history = buildHistory([], [], NOW);

    expect(history).toEqual({ groups: [], sortedEntries: [], totalSessions: 0 });
  });

  it('memakai fallback untuk olahraga tidak dikenal dan data tidak valid', () => {
    const history = buildHistory(
      [
        makeSession('aneh', 'tidak_ada', at(23, 12), 15, {
          calories: Number.NaN,
          durationSeconds: Number.NaN,
        }),
      ],
      [],
      NOW,
    );

    expect(history.sortedEntries[0]).toMatchObject({
      exerciseName: 'Olahraga lainnya',
      categoryLabel: undefined,
      durationSeconds: 0,
      durationLabel: '00:00',
      calories: 0,
      points: 0,
    });
  });
});

describe('mutasi poin sesi', () => {
  it('hanya menghitung mutasi positif milik sesi terkait', () => {
    expect(getSessionMutations(ledger, 'lari-pagi').map((item) => item.id)).toEqual([
      'm-lari-dasar',
      'm-lari-harian',
    ]);
    expect(sumSessionPoints(ledger, 'lari-pagi')).toBe(40);
    expect(sumSessionPoints(ledger, 'tidak-ada')).toBe(0);
  });
});

describe('buildWeeklyHistoryStats', () => {
  it('menghitung total minggu berjalan, hari hadir, dan progres target', () => {
    const weekly = buildWeeklyHistoryStats(sessions, NOW, 200);

    expect(weekly.weekStart).toBe(new Date(2026, 11, 21).getTime());
    expect(weekly.weekEnd).toBe(new Date(2026, 11, 28).getTime());
    expect(weekly.rangeLabel).toBe('Sen, 21 Des – Min, 27 Des');
    expect(weekly.totalSeconds).toBe(155 * 60);
    expect(weekly.totalMinutes).toBe(155);
    expect(weekly.sessionCount).toBe(4);
    expect(weekly.attendanceDays).toBe(3);
    expect(weekly.targetMinutes).toBe(200);
    expect(weekly.remainingMinutes).toBe(45);
    expect(weekly.progressRatio).toBeCloseTo(155 / 200, 6);
    expect(weekly.reachedTarget).toBe(false);
  });

  it('menandai target tercapai dan tidak menyisakan sisa negatif', () => {
    const weekly = buildWeeklyHistoryStats(sessions, NOW, 100);

    expect(weekly.reachedTarget).toBe(true);
    expect(weekly.remainingMinutes).toBe(0);
    expect(weekly.progressRatio).toBeCloseTo(155 / 150, 6);
    expect(weekly.targetMinutes).toBe(150);
  });

  it('memakai target bawaan 150 dan fallback target tidak valid', () => {
    expect(buildWeeklyHistoryStats([], NOW).targetMinutes).toBe(150);
    expect(buildWeeklyHistoryStats([], NOW, 0).targetMinutes).toBe(150);
    expect(buildWeeklyHistoryStats([], NOW, Number.NaN).targetMinutes).toBe(150);
  });

  it('kosong: semua nilai nol dan hari ini tidak terhitung hadir', () => {
    const weekly = buildWeeklyHistoryStats([], NOW);

    expect(weekly).toMatchObject({
      totalSeconds: 0,
      totalMinutes: 0,
      sessionCount: 0,
      attendanceDays: 0,
      remainingMinutes: 150,
      progressRatio: 0,
      reachedTarget: false,
    });
  });
});

describe('buildSessionDetail', () => {
  it('menyusun detail sesi, poin, catatan, tag, dan pemulihan', () => {
    const detail = buildSessionDetail(sessions[0]!, ledger, NOW);

    expect(detail.exerciseName).toBe('Lari Outdoor');
    expect(detail.categoryLabel).toBe('Lari & Jalan');
    expect(detail.modeLabel).toBe('Timer');
    expect(detail.dateTimeLabel).toBe('Jum, 25 Des • 08.30');
    expect(detail.timeRangeLabel).toBe('08.00–08.30');
    expect(detail.durationSeconds).toBe(1800);
    expect(detail.durationLabel).toBe('30:00');
    expect(detail.calories).toBe(320);
    expect(detail.caloriesLabel).toBe('320 kkal');
    expect(detail.points).toBe(40);
    expect(detail.pointsLabel).toBe('+40 poin');
    expect(detail.pointLines).toEqual([
      {
        id: 'm-lari-dasar',
        title: 'Poin dasar sesi',
        amount: 30,
        amountLabel: '+30 poin',
      },
      {
        id: 'm-lari-harian',
        title: 'Bonus harian',
        amount: 10,
        amountLabel: '+10 poin',
      },
    ]);
    expect(detail.note).toBe('Sesi pagi');
    expect(detail.tags).toEqual(['lari']);
    expect(detail.recovery).toMatchObject({
      score: 90,
      status: 'istirahat',
      statusLabel: 'Utamakan istirahat',
    });
    expect(detail.recovery?.tips).toHaveLength(1);
  });

  it('mengosongkan catatan/tag kosong dan memakai label mode manual', () => {
    const session = makeSession('manual', 'pilates_mat', at(24, 18), 45, {
      mode: 'manual',
      catatan: '   ',
      tags: ['  ', ''],
    });
    const detail = buildSessionDetail(session, [], NOW);

    expect(detail.modeLabel).toBe('Manual');
    expect(detail.note).toBeUndefined();
    expect(detail.tags).toEqual([]);
    expect(detail.points).toBe(0);
    expect(detail.pointsLabel).toBe('+0 poin');
    expect(detail.pointLines).toEqual([]);
  });

  it('memperbarui status pemulihan mengikuti waktu sekarang', () => {
    const halfway = at(25, 20, 30);
    const recovered = at(26, 8, 31);

    expect(buildSessionDetail(sessions[0]!, [], halfway).recovery?.status).toBe(
      'istirahat',
    );
    expect(buildSessionDetail(sessions[0]!, [], halfway).recovery?.statusLabel).toBe(
      'Utamakan istirahat',
    );
    expect(buildSessionDetail(sessions[0]!, [], recovered).recovery?.status).toBe(
      'normal',
    );
    expect(buildSessionDetail(sessions[0]!, [], recovered).recovery?.statusLabel).toBe(
      'Aktivitas seperti biasa',
    );
  });

  it('mengembalikan fallback aman untuk olahraga tidak dikenal', () => {
    const detail = buildSessionDetail(
      makeSession('aneh', 'tidak_ada', at(24, 12), 20, {
        calories: -10,
      }),
      [],
      NOW,
    );

    expect(detail.exercise).toBeUndefined();
    expect(detail.exerciseName).toBe('Olahraga lainnya');
    expect(detail.categoryLabel).toBeUndefined();
    expect(detail.calories).toBe(0);
    expect(detail.recovery).toBeUndefined();
  });
});

describe('filterHistorySessions', () => {
  it('memfilter riwayat berdasarkan olahraga dan periode', () => {
    const now = new Date(2026, 11, 27, 10, 0, 0).getTime();
    const sessions = [
      makeSession('hari-ini', 'lari_outdoor', now - 3_600_000, 1200, { calories: 150 }),
      makeSession('awal-bulan', 'yoga', new Date(2026, 11, 2, 10, 0, 0).getTime(), 1800, { calories: 90 }),
      makeSession('bulan-lalu', 'lari_outdoor', new Date(2026, 10, 15, 10, 0, 0).getTime(), 1800, { calories: 200 }),
    ];

    expect(filterHistorySessions(sessions, { period: 'semua' }, now)).toHaveLength(3);
    expect(filterHistorySessions(sessions, { period: 'minggu_ini' }, now).map((s) => s.id)).toEqual(['hari-ini']);
    expect(filterHistorySessions(sessions, { period: 'bulan_ini' }, now).map((s) => s.id)).toEqual(['hari-ini', 'awal-bulan']);
    expect(filterHistorySessions(sessions, { period: 'semua', exerciseId: 'lari_outdoor' }, now).map((s) => s.id)).toEqual(['hari-ini', 'bulan-lalu']);
  });
});
