import { describe, expect, it } from 'vitest';

import { ACHIEVEMENTS } from '@/data/achievements';
import { dateKey } from '@/lib/streak';
import {
  MAX_MANUAL_MINUTES,
  MIN_SESSION_MESSAGE,
  buildStoredSessionSummary,
  parseManualMinutes,
  parseSessionTags,
  planSessionFinalization,
  type FinalizeRequest,
  type FinalizeState,
} from '@/lib/finalize';
import type { UnlockedAchievement } from '@/types/achievement';

const NOW = new Date(2026, 0, 7, 12, 0, 0).getTime();

const state = (overrides: Partial<FinalizeState> = {}): FinalizeState => ({
  beratKg: 60,
  sessions: [],
  saldo: 0,
  ledger: [],
  awardedKeys: [],
  unlocked: {},
  ...overrides,
});

const request = (overrides: Partial<FinalizeRequest> = {}): FinalizeRequest => ({
  sessionId: 'sesi-1',
  exerciseId: 'lari_outdoor',
  mode: 'timer',
  startedAt: NOW - 30 * 60_000,
  endedAt: NOW,
  durationSeconds: 30 * 60,
  ...overrides,
});

const allUnlocked = (): Record<string, UnlockedAchievement> => {
  const unlocked: Record<string, UnlockedAchievement> = {};
  for (const achievement of ACHIEVEMENTS) {
    unlocked[achievement.id] = { unlockedAt: NOW - 1_000_000, sessionId: 'seed' };
  }
  return unlocked;
};

describe('planSessionFinalization — penolakan', () => {
  it('menolak sesi di bawah 60 detik tanpa simpan atau poin', () => {
    const result = planSessionFinalization(
      request({ durationSeconds: 59 }),
      state({ saldo: 42 }),
    );

    expect(result.accepted).toBe(false);
    expect(result).toMatchObject({
      accepted: false,
      alreadyProcessed: false,
      reason: 'too_short',
      message: MIN_SESSION_MESSAGE,
      balanceBefore: 42,
      balanceAfter: 42,
    });
  });

  it('menolak durasi pecahan yang terpotong di bawah 60 detik', () => {
    const result = planSessionFinalization(
      request({ durationSeconds: 59.9 }),
      state(),
    );

    expect(result).toMatchObject({
      accepted: false,
      reason: 'too_short',
      message: 'Sesi minimal 1 menit',
    });
  });

  it('menerima tepat 60 detik', () => {
    const result = planSessionFinalization(
      request({
        durationSeconds: 60,
        startedAt: NOW - 60_000,
      }),
      state(),
    );

    expect(result.accepted).toBe(true);
    if (result.accepted) {
      expect(result.points.base).toBe(0);
    }
  });

  it('menolak input sesi yang tidak valid', () => {
    const nanDuration = planSessionFinalization(
      request({ durationSeconds: Number.NaN }),
      state({ saldo: 7 }),
    );
    const missingExercise = planSessionFinalization(
      request({ exerciseId: 'tidak_ada' }),
      state({ saldo: 7 }),
    );
    const emptyId = planSessionFinalization(
      request({ sessionId: '   ' }),
      state({ saldo: 7 }),
    );
    const reversedTime = planSessionFinalization(
      request({ startedAt: NOW + 60_000, endedAt: NOW }),
      state({ saldo: 7 }),
    );

    expect(nanDuration).toMatchObject({
      accepted: false,
      reason: 'invalid_session',
      balanceBefore: 7,
      balanceAfter: 7,
    });
    expect(missingExercise).toMatchObject({
      accepted: false,
      reason: 'exercise_not_found',
      balanceBefore: 7,
      balanceAfter: 7,
    });
    expect(emptyId).toMatchObject({ accepted: false, reason: 'invalid_session' });
    expect(reversedTime).toMatchObject({ accepted: false, reason: 'invalid_time' });
  });
});

describe('planSessionFinalization — sesi pertama', () => {
  it('menghitung poin dasar, bonus harian, dan achievement baru', () => {
    const result = planSessionFinalization(
      request({
        durationSeconds: 60,
        startedAt: NOW - 60_000,
      }),
      state(),
    );

    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }

    expect(result.alreadyProcessed).toBe(false);
    expect(result.session).toMatchObject({
      id: 'sesi-1',
      exerciseId: 'lari_outdoor',
      mode: 'timer',
      startedAt: NOW - 60_000,
      endedAt: NOW,
      durationSeconds: 60,
      calories: 10,
    });
    expect(result.points).toMatchObject({ base: 0, daily: 0, weekly: 0, achievements: [], total: 0 });
    expect(result.balanceBefore).toBe(0);
    expect(result.balanceAfter).toBe(0);
    expect(result.newAchievements.map((item) => item.id)).toEqual([
      'langkah-pertama',
    ]);
    expect(result.newUnlocked['langkah-pertama']).toEqual({
      unlockedAt: NOW,
      sessionId: 'sesi-1',
    });
    expect(result.plan.addedKeys).toEqual(['base:sesi-1']);
    expect(result.plan.mutations).toEqual([]);
    expect(result.recovery.score).toBe(3);
    expect(result.recovery.status).toBe('normal');
  });

  it('menyimpan catatan dan tag terpangkas serta terdeduplikasi', () => {
    const result = planSessionFinalization(
      request({
        mode: 'manual',
        durationSeconds: 30 * 60,
        startedAt: NOW - 30 * 60_000,
        catatan: '  bench press 3x10   squat  ',
        tags: [' bench press ', 'squat', 'BENCH PRESS', '', '   ', 'squat'],
      }),
      state(),
    );

    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }

    expect(result.session.mode).toBe('manual');
    expect(result.session.catatan).toBe('bench press 3x10 squat');
    expect(result.session.tags).toEqual(['bench press', 'squat']);
  });

  it('membuka beberapa medali tanpa menambahkan poin untuk medali', () => {
    const result = planSessionFinalization(
      request({
        durationSeconds: 30 * 60,
        startedAt: NOW - 30 * 60_000,
      }),
      state({ saldo: 100 }),
    );

    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }

    expect(result.newAchievements.map((item) => item.id)).toEqual([
      'langkah-pertama',
      'pemanasan',
    ]);
    expect(result.points).toMatchObject({
      base: 6,
      daily: 1,
      weekly: 0,
      total: 7,
    });
    expect(result.points.achievements).toHaveLength(0);
    expect(result.plan.mutations.map((mutation) => mutation.reason)).toEqual([
      'session_minutes',
      'daily_first',
    ]);
    expect(result.balanceBefore).toBe(100);
    expect(result.balanceAfter).toBe(107);
    expect(result.plan.balanceAfter).toBe(107);
    expect(result.recovery.score).toBe(90);
  });

  it('tidak memberi ulang bonus untuk achievement yang sudah terbuka', () => {
    const result = planSessionFinalization(
      request({
        durationSeconds: 30 * 60,
        startedAt: NOW - 30 * 60_000,
      }),
      state({
        unlocked: {
          'langkah-pertama': { unlockedAt: NOW - 10_000, sessionId: 'lama' },
        },
      }),
    );

    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }

    expect(result.newAchievements.map((item) => item.id)).toEqual(['pemanasan']);
    expect(result.points.total).toBe(7);
  });
});

describe('planSessionFinalization — idempotensi & batas bonus', () => {
  it('submit ganda dengan sessionId sama tidak menggandakan sesi atau poin', () => {
    const first = planSessionFinalization(
      request({ durationSeconds: 60, startedAt: NOW - 60_000 }),
      state(),
    );
    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }

    const second = planSessionFinalization(
      request({
        durationSeconds: 300,
        startedAt: NOW - 300_000,
      }),
      state({
        sessions: [first.session],
        saldo: first.balanceAfter,
        ledger: first.plan.mutations,
        awardedKeys: first.plan.addedKeys,
        unlocked: first.newUnlocked,
      }),
    );

    expect(second.accepted).toBe(true);
    if (!second.accepted) {
      return;
    }
    expect(second.alreadyProcessed).toBe(true);
    expect(second.session.durationSeconds).toBe(60);
    expect(second.points.total).toBe(0);
    expect(second.balanceBefore).toBe(0);
    expect(second.balanceAfter).toBe(0);
    expect(second.newAchievements).toHaveLength(0);
    expect(second.plan.mutations).toHaveLength(0);
    expect(second.plan.totalPoints).toBe(0);
  });

  it('bonus harian hanya sekali per tanggal', () => {
    const first = planSessionFinalization(
      request({ durationSeconds: 60, startedAt: NOW - 60_000 }),
      state(),
    );
    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }

    const later = NOW + 30 * 60_000;
    const second = planSessionFinalization(
      request({
        sessionId: 'sesi-2',
        durationSeconds: 600,
        startedAt: later - 600_000,
        endedAt: later,
      }),
      state({
        sessions: [first.session],
        saldo: first.balanceAfter,
        ledger: first.plan.mutations,
        awardedKeys: first.plan.addedKeys,
        unlocked: first.newUnlocked,
      }),
    );

    expect(second.accepted).toBe(true);
    if (!second.accepted) {
      return;
    }
    expect(first.points.daily).toBe(0);
    expect(second.points.daily).toBe(1);
    expect(second.points.base).toBe(2);
    expect(second.points.total).toBe(3);
    expect(second.plan.mutations.map((mutation) => mutation.id)).toEqual([
      'base:sesi-2', 'daily:2026-01-07',
    ]);
    expect(second.balanceAfter).toBe(first.balanceAfter + 3);
  });

  it('bonus mingguan diberikan sekali saat menembus 150 menit', () => {
    const previousEndedAt = new Date(2026, 0, 5, 10).getTime();
    const previousSession = {
      id: 'sesi-lama',
      exerciseId: 'jalan_cepat',
      mode: 'timer' as const,
      startedAt: previousEndedAt - 149 * 60_000,
      endedAt: previousEndedAt,
      durationSeconds: 149 * 60,
      calories: 500,
    };
    const baseAwardedKeys = [
      `daily:${dateKey(previousEndedAt)}`,
      `daily:${dateKey(NOW)}`,
    ];
    const crossing = planSessionFinalization(
      request({
        durationSeconds: 60,
        startedAt: NOW - 60_000,
      }),
      state({
        sessions: [previousSession],
        saldo: 500,
        awardedKeys: baseAwardedKeys,
        unlocked: allUnlocked(),
      }),
    );

    expect(crossing.accepted).toBe(true);
    if (!crossing.accepted) {
      return;
    }
    expect(crossing.points).toMatchObject({
      base: 0,
      daily: 0,
      weekly: 5,
      total: 5,
    });
    expect(crossing.points.achievements).toHaveLength(0);
    expect(crossing.plan.mutations.map((mutation) => mutation.id)).toEqual([
      'weekly:2026-01-05',
    ]);
    expect(crossing.balanceBefore).toBe(500);
    expect(crossing.balanceAfter).toBe(505);

    const later = NOW + 60 * 60_000;
    const afterCrossing = planSessionFinalization(
      request({
        sessionId: 'sesi-2',
        durationSeconds: 600,
        startedAt: later - 600_000,
        endedAt: later,
      }),
      state({
        sessions: [previousSession, crossing.session],
        saldo: crossing.balanceAfter,
        ledger: crossing.plan.mutations,
        awardedKeys: [
          ...baseAwardedKeys,
          ...crossing.plan.addedKeys,
          `daily:${dateKey(later)}`,
        ],
        unlocked: allUnlocked(),
      }),
    );

    expect(afterCrossing.accepted).toBe(true);
    if (!afterCrossing.accepted) {
      return;
    }
    expect(afterCrossing.points.weekly).toBe(0);
    expect(afterCrossing.points.base).toBe(2);
    expect(afterCrossing.points.total).toBe(2);
    expect(afterCrossing.plan.mutations.map((mutation) => mutation.id)).not.toContain(
      'weekly:2026-01-05',
    );
  });

  it('menit minggu sebelumnya tidak dihitung untuk bonus mingguan', () => {
    const previousSunday = new Date(2025, 11, 28, 12).getTime();
    const previousSession = {
      id: 'sesi-minggu-lalu',
      exerciseId: 'jalan_cepat',
      mode: 'timer' as const,
      startedAt: previousSunday - 200 * 60_000,
      endedAt: previousSunday,
      durationSeconds: 200 * 60,
      calories: 700,
    };
    const result = planSessionFinalization(
      request({
        durationSeconds: 60,
        startedAt: NOW - 60_000,
      }),
      state({
        sessions: [previousSession],
        awardedKeys: [`daily:${dateKey(NOW)}`],
        unlocked: allUnlocked(),
      }),
    );

    expect(result.accepted).toBe(true);
    if (!result.accepted) {
      return;
    }
    expect(result.points.weekly).toBe(0);
    expect(result.points.total).toBe(0);
  });
});

describe('parseManualMinutes', () => {
  it('menerima angka bulat 1 sampai batas maksimum', () => {
    expect(parseManualMinutes('1')).toEqual({ ok: true, minutes: 1 });
    expect(parseManualMinutes(' 30 ')).toEqual({ ok: true, minutes: 30 });
    expect(parseManualMinutes(String(MAX_MANUAL_MINUTES))).toEqual({
      ok: true,
      minutes: MAX_MANUAL_MINUTES,
    });
  });

  it('menolak input kosong, nol, pecahan, negatif, huruf, dan terlalu besar', () => {
    expect(parseManualMinutes('')).toMatchObject({ ok: false });
    expect(parseManualMinutes('   ')).toMatchObject({ ok: false });
    expect(parseManualMinutes('0')).toEqual({
      ok: false,
      error: 'Minimal 1 menit.',
    });
    expect(parseManualMinutes('1,5')).toMatchObject({ ok: false });
    expect(parseManualMinutes('-3')).toMatchObject({ ok: false });
    expect(parseManualMinutes('abc')).toMatchObject({ ok: false });
    expect(parseManualMinutes('1441')).toEqual({
      ok: false,
      error: 'Maksimal 1.440 menit (24 jam).',
    });
  });
});

describe('parseSessionTags', () => {
  it('memecah tag berdasarkan koma, merapikan, dan membuang duplikat', () => {
    expect(parseSessionTags(' bench press , squat, BENCH PRESS,, ')).toEqual([
      'bench press',
      'squat',
    ]);
    expect(parseSessionTags('')).toEqual([]);
    expect(parseSessionTags('   ')).toEqual([]);
  });

  it('membatasi jumlah dan panjang tag', () => {
    const many = Array.from({ length: 15 }, (_, index) => `gerakan-${index}`);
    const parsed = parseSessionTags(many.join(','));
    expect(parsed).toHaveLength(10);

    const long = parseSessionTags('a'.repeat(80));
    expect(long[0]).toHaveLength(30);
  });
});

describe('buildStoredSessionSummary', () => {
  it('membangun ulang ringkasan dari sesi dan ledger tersimpan', () => {
    const first = planSessionFinalization(
      request({ durationSeconds: 60, startedAt: NOW - 60_000 }),
      state(),
    );
    expect(first.accepted).toBe(true);
    if (!first.accepted) {
      return;
    }

    const stored = buildStoredSessionSummary(
      first.session,
      state({
        sessions: [first.session],
        saldo: first.balanceAfter,
        ledger: first.plan.mutations,
        awardedKeys: first.plan.addedKeys,
        unlocked: first.newUnlocked,
        now: NOW + 2 * 3_600_000,
      }),
    );

    expect(stored).toBeDefined();
    expect(stored).toMatchObject({
      accepted: true,
      alreadyProcessed: true,
      balanceBefore: 0,
      balanceAfter: 0,
    });
    expect(stored?.points.total).toBe(0);
    expect(stored?.points.base).toBe(0);
    expect(stored?.points.daily).toBe(0);
    expect(stored?.points.achievements).toEqual([]);
    expect(stored?.newAchievements).toHaveLength(0);
    expect(stored?.newUnlocked).toEqual({});
    expect(stored?.recovery.score).toBe(3);
  });

  it('mengembalikan undefined untuk olahraga yang tidak ada di katalog', () => {
    const stored = buildStoredSessionSummary(
      {
        id: 'sesi-x',
        exerciseId: 'tidak_ada',
        mode: 'timer',
        startedAt: NOW - 60_000,
        endedAt: NOW,
        durationSeconds: 60,
        calories: 1,
      },
      state(),
    );

    expect(stored).toBeUndefined();
  });
});
