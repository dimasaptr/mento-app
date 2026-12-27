import { ACHIEVEMENTS } from '@/data/achievements';
import { achievementProgress } from '@/lib/achievements';
import { formatAngka } from '@/lib/format';
import type {
  AchievementDef,
  AchievementProgress,
  AchievementStats,
  AchievementTier,
  UnlockedAchievement,
} from '@/types/achievement';

export type CollectionFilter = 'semua' | 'terbuka' | 'terkunci';

export const COLLECTION_FILTERS: readonly {
  key: CollectionFilter;
  label: string;
}[] = [
  { key: 'semua', label: 'Semua' },
  { key: 'terbuka', label: 'Terbuka' },
  { key: 'terkunci', label: 'Terkunci' },
];

export const TIER_LABELS: Record<AchievementTier, string> = {
  bronze: 'Perunggu',
  silver: 'Perak',
  gold: 'Emas',
};

export interface CollectionMedal {
  achievement: AchievementDef;
  unlocked: boolean;
  unlockedAt?: number;
  progress: AchievementProgress;
}

export interface CollectionSummary {
  total: number;
  unlocked: number;
  locked: number;
  ratio: number;
}

export interface CollectionResult {
  all: CollectionMedal[];
  visible: CollectionMedal[];
  summary: CollectionSummary;
}

function finiteUnlockTime(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

function toMedal(
  achievement: AchievementDef,
  unlockedMap: Readonly<Record<string, UnlockedAchievement>>,
  stats: AchievementStats,
): CollectionMedal {
  const entry = unlockedMap[achievement.id];
  const unlocked = entry !== undefined;
  const progress: AchievementProgress = unlocked
    ? {
        current: achievement.target,
        target: achievement.target,
        ratio: 1,
      }
    : achievementProgress(achievement, stats);

  return {
    achievement,
    unlocked,
    unlockedAt: unlocked ? finiteUnlockTime(entry?.unlockedAt) : undefined,
    progress,
  };
}

export function buildCollection(
  stats: AchievementStats,
  unlockedMap: Readonly<Record<string, UnlockedAchievement>>,
  filter: CollectionFilter = 'semua',
  achievements: readonly AchievementDef[] = ACHIEVEMENTS,
): CollectionResult {
  const all = achievements.map((achievement) =>
    toMedal(achievement, unlockedMap, stats),
  );
  const unlockedCount = all.filter((medal) => medal.unlocked).length;
  const total = all.length;
  const summary: CollectionSummary = {
    total,
    unlocked: unlockedCount,
    locked: total - unlockedCount,
    ratio: total > 0 ? unlockedCount / total : 0,
  };
  const visible =
    filter === 'terbuka'
      ? all.filter((medal) => medal.unlocked)
      : filter === 'terkunci'
        ? all.filter((medal) => !medal.unlocked)
        : all;

  return { all, visible, summary };
}

export function formatAchievementProgress(
  progress: AchievementProgress,
): string {
  const rawCurrent = Number.isFinite(progress.current)
    ? Math.max(0, Math.floor(progress.current))
    : 0;
  const rawTarget = Number.isFinite(progress.target)
    ? Math.max(0, Math.floor(progress.target))
    : 0;
  return `${formatAngka(rawCurrent)}/${formatAngka(rawTarget)}`;
}

export interface GelarOption {
  gelar: string;
  achievementId: string;
  achievementTitle: string;
  tier: AchievementTier;
  unlockedAt?: number;
}

export function listUnlockedGelar(
  unlockedMap: Readonly<Record<string, UnlockedAchievement>>,
  achievements: readonly AchievementDef[] = ACHIEVEMENTS,
): GelarOption[] {
  const options: GelarOption[] = [];
  const seen = new Set<string>();

  for (const achievement of achievements) {
    if (achievement.gelar === undefined) {
      continue;
    }
    const entry = unlockedMap[achievement.id];
    if (entry === undefined) {
      continue;
    }
    const gelar = achievement.gelar.trim();
    if (gelar.length === 0 || seen.has(gelar)) {
      continue;
    }
    seen.add(gelar);
    options.push({
      gelar,
      achievementId: achievement.id,
      achievementTitle: achievement.judul,
      tier: achievement.tier,
      unlockedAt: finiteUnlockTime(entry.unlockedAt),
    });
  }

  return options;
}

export function isGelarUnlocked(
  gelar: string,
  unlockedMap: Readonly<Record<string, UnlockedAchievement>>,
  achievements: readonly AchievementDef[] = ACHIEVEMENTS,
): boolean {
  const target = gelar.trim();
  if (target.length === 0) {
    return false;
  }
  return listUnlockedGelar(unlockedMap, achievements).some(
    (option) => option.gelar === target,
  );
}

function cleanGelar(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function resolveGelarAktif(
  profileGelar: string | undefined,
  achievementGelar: string | undefined,
): string | undefined {
  return cleanGelar(profileGelar) ?? cleanGelar(achievementGelar);
}
