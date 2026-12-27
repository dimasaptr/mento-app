import { describe, expect, it } from 'vitest';

import { ACHIEVEMENTS, getAchievementById } from '@/data/achievements';
import {
  achievementProgress,
  evaluateAchievements,
  getAchievementMetric,
} from '@/lib/achievements';
import type {
  AchievementDef,
  AchievementStats,
} from '@/types/achievement';

const EMPTY_STATS: AchievementStats = {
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
};

const stats = (overrides: Partial<AchievementStats> = {}): AchievementStats => ({
  ...EMPTY_STATS,
  ...overrides,
});

const ALL_CATEGORIES: AchievementStats['sessionsByCategory'] = {
  lari_jalan: 30,
  gym: 30,
  kardio: 30,
  renang_air: 30,
  mind_body: 30,
  bola_raket: 30,
  bela_diri: 30,
  outdoor_rekreasi: 30,
};

const SEVEN_CATEGORIES: AchievementStats['sessionsByCategory'] = {
  lari_jalan: 30,
  gym: 30,
  kardio: 30,
  renang_air: 30,
  mind_body: 30,
  bola_raket: 30,
  bela_diri: 30,
};

const manyExercises = (count: number): Record<string, number> =>
  Object.fromEntries(
    Array.from({ length: count }, (_, index) => [`olahraga-${index}`, 30]),
  );

const hugeStats = stats({
  totalMinutes: 6000,
  totalSessions: 100,
  attendanceDays: 400,
  currentStreak: 100,
  longestStreak: 100,
  totalCalories: 60000,
  totalPoints: 5000,
  sessionsByExercise: manyExercises(12),
  sessionsByCategory: ALL_CATEGORIES,
  sessionsByTag: { lari: 30, jalan: 30, pilates: 30 },
  runningDays: 100,
  maxMinutesInDay: 200,
  maxMinutesInWeek: 500,
});

const findAchievement = (id: string): AchievementDef => {
  const achievement = getAchievementById(id);
  if (achievement === undefined) {
    throw new Error(`Achievement tidak ditemukan: ${id}`);
  }
  return achievement;
};

const unlockedIds = (achievements: readonly AchievementDef[]): string[] =>
  achievements.map((achievement) => achievement.id);

describe('katalog achievement', () => {
  it('berisi 32 achievement dengan id unik', () => {
    expect(ACHIEVEMENTS).toHaveLength(32);
    expect(new Set(ACHIEVEMENTS.map((achievement) => achievement.id)).size).toBe(
      32,
    );
    expect(new Set(ACHIEVEMENTS.map((achievement) => achievement.judul)).size).toBe(
      32,
    );
  });

  it('komposisi tier Bronze 6, Silver 10, Gold 16', () => {
    expect(ACHIEVEMENTS.filter((achievement) => achievement.tier === 'bronze'))
      .toHaveLength(6);
    expect(ACHIEVEMENTS.filter((achievement) => achievement.tier === 'silver'))
      .toHaveLength(10);
    expect(ACHIEVEMENTS.filter((achievement) => achievement.tier === 'gold'))
      .toHaveLength(16);
  });

  it('mencakup 7 kategori achievement', () => {
    const categories = new Set(
      ACHIEVEMENTS.map((achievement) => achievement.kategori),
    );
    expect(categories.size).toBe(7);
  });

  it('medali dan gelar tidak menambah saldo poin', () => {
    for (const achievement of ACHIEVEMENTS) {
      expect(achievement.bonusPoin).toBe(0);
      expect(achievement.target, achievement.id).toBeGreaterThan(0);
      expect(achievement.ikon.length, achievement.id).toBeGreaterThan(0);
      expect(achievement.deskripsi.length, achievement.id).toBeGreaterThan(0);
    }
  });

  it('memiliki 8 gelar pada achievement terpilih', () => {
    const gelar = ACHIEVEMENTS.flatMap((achievement) =>
      achievement.gelar === undefined ? [] : [achievement.gelar],
    );

    expect(gelar).toHaveLength(8);
    expect(new Set(gelar).size).toBe(8);
    expect(gelar).toEqual(
      expect.arrayContaining([
        'Atlet Baru',
        'Konsisten 100 Hari',
        'Si Paling Lari',
        'Ratu Pilates',
        'Sultan Gym',
        'Pelari Sejati',
        'Master 5.000 Menit',
        'Legenda Setahun',
      ]),
    );
  });
});

describe('evaluateAchievements', () => {
  it('tidak membuka achievement apa pun dengan statistik kosong', () => {
    expect(evaluateAchievements(EMPTY_STATS, [])).toEqual([]);
  });

  it('membuka seluruh 32 achievement dengan statistik maksimal', () => {
    const unlocked = evaluateAchievements(hugeStats, []);

    expect(unlocked).toHaveLength(32);
    expect(unlockedIds(unlocked)).toEqual(
      ACHIEVEMENTS.map((achievement) => achievement.id),
    );
  });

  it('tidak membuka achievement yang sudah dimiliki', () => {
    const unlocked = evaluateAchievements(
      stats({ totalMinutes: 30 }),
      ['pemanasan'],
    );

    expect(unlockedIds(unlocked)).not.toContain('pemanasan');
  });

  it('menerima unlockedIds sebagai Set', () => {
    const unlocked = evaluateAchievements(
      stats({ totalMinutes: 30 }),
      new Set(['pemanasan']),
    );

    expect(unlockedIds(unlocked)).not.toContain('pemanasan');
  });

  it('membuka tepat saat target tercapai', () => {
    expect(unlockedIds(evaluateAchievements(stats({ totalMinutes: 29 }), [])))
      .not.toContain('pemanasan');
    expect(unlockedIds(evaluateAchievements(stats({ totalMinutes: 30 }), [])))
      .toContain('pemanasan');

    expect(
      unlockedIds(evaluateAchievements(stats({ maxMinutesInWeek: 149 }), [])),
    ).not.toContain('target-who');
    expect(
      unlockedIds(evaluateAchievements(stats({ maxMinutesInWeek: 150 }), [])),
    ).toContain('target-who');

    expect(
      unlockedIds(evaluateAchievements(stats({ maxMinutesInDay: 99 }), [])),
    ).not.toContain('menit-100-sehari');
    expect(
      unlockedIds(evaluateAchievements(stats({ maxMinutesInDay: 100 }), [])),
    ).toContain('menit-100-sehari');
  });

  it('Fokus memakai sesi terbanyak pada satu olahraga', () => {
    expect(
      unlockedIds(
        evaluateAchievements(
          stats({ sessionsByExercise: { lari_outdoor: 9 } }),
          [],
        ),
      ),
    ).not.toContain('fokus');
    expect(
      unlockedIds(
        evaluateAchievements(
          stats({ sessionsByExercise: { lari_outdoor: 10 } }),
          [],
        ),
      ),
    ).toContain('fokus');
  });

  it('aturan lari tidak menghitung jalan', () => {
    const jalanSaja = stats({
      sessionsByTag: { jalan: 100, lari: 24 },
    });

    expect(unlockedIds(evaluateAchievements(jalanSaja, []))).not.toContain(
      'pelari-sejati',
    );
    expect(
      unlockedIds(
        evaluateAchievements(stats({ sessionsByTag: { lari: 25 } }), []),
      ),
    ).toContain('pelari-sejati');
  });

  it('Ratu Pilates memakai tag pilates, bukan kategori mind_body', () => {
    expect(
      unlockedIds(
        evaluateAchievements(
          stats({ sessionsByCategory: { mind_body: 25 } }),
          [],
        ),
      ),
    ).not.toContain('ratu-pilates');
    expect(
      unlockedIds(
        evaluateAchievements(stats({ sessionsByTag: { pilates: 25 } }), []),
      ),
    ).toContain('ratu-pilates');
  });

  it('Sultan Gym memakai kategori gym', () => {
    expect(
      unlockedIds(
        evaluateAchievements(stats({ sessionsByCategory: { gym: 24 } }), []),
      ),
    ).not.toContain('sultan-gym');
    expect(
      unlockedIds(
        evaluateAchievements(stats({ sessionsByCategory: { gym: 25 } }), []),
      ),
    ).toContain('sultan-gym');
  });

  it('100 Hari Lari memakai jumlah hari dengan sesi lari', () => {
    expect(
      unlockedIds(
        evaluateAchievements(
          stats({ sessionsByTag: { lari: 100 }, runningDays: 99 }),
          [],
        ),
      ),
    ).not.toContain('hari-lari-100');
    expect(
      unlockedIds(evaluateAchievements(stats({ runningDays: 100 }), [])),
    ).toContain('hari-lari-100');
  });

  it('Jelajah membutuhkan semua 8 kategori', () => {
    expect(
      unlockedIds(
        evaluateAchievements(
          stats({ sessionsByCategory: SEVEN_CATEGORIES }),
          [],
        ),
      ),
    ).not.toContain('jelajah');
    expect(
      unlockedIds(
        evaluateAchievements(stats({ sessionsByCategory: ALL_CATEGORIES }), []),
      ),
    ).toContain('jelajah');
  });

  it('Setahun Aktif terbuka di 365 hari hadir', () => {
    expect(
      unlockedIds(evaluateAchievements(stats({ attendanceDays: 364 }), [])),
    ).not.toContain('setahun-aktif');
    expect(
      unlockedIds(evaluateAchievements(stats({ attendanceDays: 365 }), [])),
    ).toContain('setahun-aktif');
  });

  it('streak memakai longestStreak', () => {
    expect(
      unlockedIds(
        evaluateAchievements(stats({ currentStreak: 30, longestStreak: 29 }), []),
      ),
    ).not.toContain('streak-30');
    expect(
      unlockedIds(
        evaluateAchievements(stats({ currentStreak: 0, longestStreak: 30 }), []),
      ),
    ).toContain('streak-30');
  });
});

describe('achievementProgress', () => {
  it('mengembalikan progress 0–target dan rasio', () => {
    const pemanasan = findAchievement('pemanasan');

    expect(achievementProgress(pemanasan, stats({ totalMinutes: 15 }))).toEqual({
      current: 15,
      target: 30,
      ratio: 0.5,
    });
    expect(achievementProgress(pemanasan, stats({ totalMinutes: 40 }))).toEqual({
      current: 30,
      target: 30,
      ratio: 1,
    });
  });

  it('menjaga nilai negatif atau tidak valid menjadi nol', () => {
    const pemanasan = findAchievement('pemanasan');

    expect(
      achievementProgress(pemanasan, stats({ totalMinutes: -10 })),
    ).toEqual({ current: 0, target: 30, ratio: 0 });
    expect(
      achievementProgress(pemanasan, stats({ totalMinutes: Number.NaN })),
    ).toEqual({ current: 0, target: 30, ratio: 0 });
  });

  it('memakai metrik yang tepat untuk target mingguan', () => {
    const targetWho = findAchievement('target-who');

    expect(
      achievementProgress(targetWho, stats({ maxMinutesInWeek: 75 })),
    ).toEqual({ current: 75, target: 150, ratio: 0.5 });
  });

  it('semua achievement memiliki metrik yang dikenali', () => {
    for (const achievement of ACHIEVEMENTS) {
      expect(
        getAchievementMetric(achievement, hugeStats),
        achievement.id,
      ).toBeGreaterThanOrEqual(achievement.target);
    }
  });
});
