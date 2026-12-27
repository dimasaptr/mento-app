import { describe, expect, it } from 'vitest';

import {
  COLLECTION_FILTERS,
  TIER_LABELS,
  buildCollection,
  formatAchievementProgress,
  isGelarUnlocked,
  listUnlockedGelar,
  resolveGelarAktif,
} from '@/lib/collection';
import type {
  AchievementDef,
  AchievementStats,
  UnlockedAchievement,
} from '@/types/achievement';

const UNLOCKED_AT = new Date(2026, 11, 25, 10).getTime();

function makeStats(
  overrides: Partial<AchievementStats> = {},
): AchievementStats {
  return {
    totalMinutes: 0,
    totalSessions: 0,
    attendanceDays: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalCalories: 0,
    totalPoints: 0,
    sessionsByExercise: {},
    sessionsByCategory: {},
    sessionsByTag: {},
    runningDays: 0,
    maxMinutesInDay: 0,
    maxMinutesInWeek: 0,
    ...overrides,
  };
}

const unlocked = (
  ...ids: string[]
): Record<string, UnlockedAchievement> => {
  const result: Record<string, UnlockedAchievement> = {};
  for (const [index, id] of ids.entries()) {
    result[id] = { unlockedAt: UNLOCKED_AT + index * 1000, sessionId: 'sesi-1' };
  }
  return result;
};

describe('buildCollection', () => {
  it('memuat semua 32 medali dengan ringkasan awal', () => {
    const result = buildCollection(makeStats(), {});
    expect(result.summary).toEqual({
      total: 32,
      unlocked: 0,
      locked: 32,
      ratio: 0,
    });
    expect(result.all).toHaveLength(32);
    expect(result.visible).toHaveLength(32);
    expect(result.all[0]).toMatchObject({
      unlocked: false,
      progress: { current: 0, target: 1, ratio: 0 },
    });
    expect(result.all[0]?.achievement.id).toBe('langkah-pertama');
  });

  it('menghitung progress terkunci secara akurat (42/100)', () => {
    const result = buildCollection(
      makeStats({ totalMinutes: 42.8, totalSessions: 2 }),
      {},
    );
    const semangat = result.visible.find(
      (medal) => medal.achievement.id === 'semangat-100',
    );
    expect(semangat?.unlocked).toBe(false);
    expect(semangat?.progress.current).toBeCloseTo(42.8);
    expect(semangat?.progress.target).toBe(100);
    expect(formatAchievementProgress(semangat!.progress)).toBe('42/100');
    expect(semangat?.unlockedAt).toBeUndefined();
  });

  it('menghitung ringkasan, tanggal, dan filter terbuka/terkunci', () => {
    const result = buildCollection(
      makeStats({ totalMinutes: 42, sessionsByTag: { pilates: 3 } }),
      unlocked('langkah-pertama', 'ratu-pilates'),
    );

    expect(result.summary).toEqual({
      total: 32,
      unlocked: 2,
      locked: 30,
      ratio: 2 / 32,
    });

    const opened = result.visible.filter((medal) => medal.unlocked);
    expect(opened.map((medal) => medal.achievement.id)).toEqual([
      'langkah-pertama',
      'ratu-pilates',
    ]);
    const first = opened[0];
    expect(first?.progress).toEqual({ current: 1, target: 1, ratio: 1 });
    expect(first?.unlockedAt).toBe(UNLOCKED_AT);
    const ratu = opened[1];
    expect(ratu?.progress).toEqual({ current: 25, target: 25, ratio: 1 });
    expect(ratu?.unlockedAt).toBe(UNLOCKED_AT + 1000);

    const openOnly = buildCollection(
      makeStats(),
      unlocked('langkah-pertama', 'ratu-pilates'),
      'terbuka',
    );
    expect(openOnly.visible).toHaveLength(2);
    expect(openOnly.all).toHaveLength(32);
    expect(openOnly.summary.unlocked).toBe(2);

    const lockedOnly = buildCollection(
      makeStats(),
      unlocked('langkah-pertama', 'ratu-pilates'),
      'terkunci',
    );
    expect(lockedOnly.visible).toHaveLength(30);
    expect(
      lockedOnly.visible.some((medal) =>
        ['langkah-pertama', 'ratu-pilates'].includes(medal.achievement.id),
      ),
    ).toBe(false);
  });

  it('mengabaikan id asing dan tanggal unlock tidak valid', () => {
    const customUnlocked: Record<string, UnlockedAchievement> = {
      'langkah-pertama': { unlockedAt: Number.NaN },
      'id-tidak-ada': { unlockedAt: UNLOCKED_AT },
    };
    const result = buildCollection(makeStats(), customUnlocked);
    expect(result.summary.unlocked).toBe(1);
    expect(result.summary.total).toBe(32);
    expect(result.all[0]?.unlockedAt).toBeUndefined();
  });

  it('mendukung definisi achievement kustom', () => {
    const defs: AchievementDef[] = [
      {
        id: 'langkah-pertama',
        judul: 'A',
        deskripsi: 'A',
        kategori: 'sesi',
        tier: 'bronze',
        target: 2,
        ikon: 'flag-outline',
        bonusPoin: 25,
      },
    ];
    const result = buildCollection(
      makeStats({ totalSessions: 1 }),
      {},
      'semua',
      defs,
    );
    expect(result.summary).toEqual({
      total: 1,
      unlocked: 0,
      locked: 1,
      ratio: 0,
    });
    expect(result.all[0]?.progress.ratio).toBe(0.5);
    const empty = buildCollection(makeStats(), {}, 'semua', []);
    expect(empty.summary.ratio).toBe(0);
    expect(empty.visible).toHaveLength(0);
  });
});

describe('formatAchievementProgress', () => {
  it('membulatkan ke bawah dan memformat ribuan', () => {
    expect(
      formatAchievementProgress({ current: 999.9, target: 1000, ratio: 1 }),
    ).toBe('999/1.000');
    expect(
      formatAchievementProgress({ current: 0, target: 5000, ratio: 0 }),
    ).toBe('0/5.000');
    expect(
      formatAchievementProgress({ current: 42.9, target: 100, ratio: 0.429 }),
    ).toBe('42/100');
    expect(
      formatAchievementProgress({
        current: Number.NaN,
        target: Number.NaN,
        ratio: 0,
      }),
    ).toBe('0/0');
    expect(
      formatAchievementProgress({ current: -4, target: -1, ratio: 0 }),
    ).toBe('0/0');
  });
});

describe('gelar', () => {
  it('hanya mendaftar gelar dari achievement yang terbuka', () => {
    const map = unlocked('langkah-pertama', 'pemanasan', 'ratu-pilates');
    const options = listUnlockedGelar(map);
    expect(options.map((option) => option.gelar)).toEqual([
      'Atlet Baru',
      'Ratu Pilates',
    ]);
    expect(options[0]).toMatchObject({
      achievementId: 'langkah-pertama',
      achievementTitle: 'Langkah Pertama',
      tier: 'bronze',
      unlockedAt: UNLOCKED_AT,
    });
    expect(options[1]).toMatchObject({
      achievementId: 'ratu-pilates',
      tier: 'gold',
      unlockedAt: UNLOCKED_AT + 2000,
    });
    expect(listUnlockedGelar({})).toEqual([]);
    expect(listUnlockedGelar({ 'id-asing': { unlockedAt: UNLOCKED_AT } })).toEqual(
      [],
    );
  });

  it('memvalidasi apakah gelar sudah terbuka', () => {
    const map = unlocked('langkah-pertama');
    expect(isGelarUnlocked('Atlet Baru', map)).toBe(true);
    expect(isGelarUnlocked('  Atlet Baru  ', map)).toBe(true);
    expect(isGelarUnlocked('Ratu Pilates', map)).toBe(false);
    expect(isGelarUnlocked('Atlet Mento', map)).toBe(false);
    expect(isGelarUnlocked('   ', map)).toBe(false);
  });

  it('menghapus duplikat gelar pada definisi kustom', () => {
    const base = {
      deskripsi: 'x',
      kategori: 'sesi' as const,
      tier: 'bronze' as const,
      target: 1,
      ikon: 'flag-outline',
      bonusPoin: 25,
      gelar: 'Gelar Sama',
    };
    const defs: AchievementDef[] = [
      { ...base, id: 'a', judul: 'A' },
      { ...base, id: 'b', judul: 'B' },
    ];
    const options = listUnlockedGelar(unlocked('a', 'b'), defs);
    expect(options).toHaveLength(1);
    expect(options[0]?.achievementId).toBe('a');
  });

  it('menentukan gelar aktif dari profil lalu achievement store', () => {
    expect(resolveGelarAktif('Atlet Baru', 'Ratu Pilates')).toBe(
      'Atlet Baru',
    );
    expect(resolveGelarAktif(undefined, 'Ratu Pilates')).toBe(
      'Ratu Pilates',
    );
    expect(resolveGelarAktif('   ', 'Ratu Pilates')).toBe('Ratu Pilates');
    expect(resolveGelarAktif(undefined, undefined)).toBeUndefined();
    expect(resolveGelarAktif('  ', '')).toBeUndefined();
    expect(resolveGelarAktif(' Atlet Baru ', undefined)).toBe('Atlet Baru');
  });
});

describe('konstanta koleksi', () => {
  it('menyediakan label filter dan tier', () => {
    expect(COLLECTION_FILTERS.map((item) => item.key)).toEqual([
      'semua',
      'terbuka',
      'terkunci',
    ]);
    expect(TIER_LABELS).toEqual({
      bronze: 'Perunggu',
      silver: 'Perak',
      gold: 'Emas',
    });
  });
});
