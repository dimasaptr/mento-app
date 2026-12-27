import { ACHIEVEMENTS } from '@/data/achievements';
import type {
  AchievementDef,
  AchievementProgress,
  AchievementStats,
} from '@/types/achievement';
import type { ExerciseTag } from '@/types/exercise';

function uniqueExerciseCount(stats: AchievementStats): number {
  return Object.values(stats.sessionsByExercise).filter((count) => count > 0)
    .length;
}

function uniqueCategoryCount(stats: AchievementStats): number {
  return Object.values(stats.sessionsByCategory).filter((count) => count > 0)
    .length;
}

function maxSessionsPerExercise(stats: AchievementStats): number {
  return Math.max(0, ...Object.values(stats.sessionsByExercise));
}

function tagSessions(stats: AchievementStats, tag: ExerciseTag): number {
  return stats.sessionsByTag[tag] ?? 0;
}

export function getAchievementMetric(
  achievement: AchievementDef,
  stats: AchievementStats,
): number {
  switch (achievement.id) {
    case 'langkah-pertama':
    case 'rajin':
    case 'sesi-15':
    case 'sesi-50':
      return stats.totalSessions;
    case 'pemanasan':
    case 'semangat-100':
    case 'menit-500':
    case 'menit-1000':
    case 'menit-5000':
      return stats.totalMinutes;
    case 'mulai-konsisten':
    case 'sepekan':
    case 'streak-30':
    case 'streak-100':
      return stats.longestStreak;
    case 'coba-coba':
    case 'jenis-5':
    case 'jenis-12':
      return uniqueExerciseCount(stats);
    case 'target-who':
      return stats.maxMinutesInWeek;
    case 'menit-100-sehari':
      return stats.maxMinutesInDay;
    case 'hari-hadir-10':
    case 'hari-hadir-50':
    case 'hari-hadir-100':
    case 'setahun-aktif':
      return stats.attendanceDays;
    case 'kalori-5000':
    case 'kalori-10000':
    case 'kalori-50000':
      return stats.totalCalories;
    case 'fokus':
      return maxSessionsPerExercise(stats);
    case 'poin-1000':
      return stats.totalPoints;
    case 'jelajah':
      return uniqueCategoryCount(stats);
    case 'ratu-pilates':
      return tagSessions(stats, 'pilates');
    case 'sultan-gym':
      return stats.sessionsByCategory.gym ?? 0;
    case 'pelari-sejati':
      return tagSessions(stats, 'lari');
    case 'hari-lari-100':
      return stats.runningDays;
    default:
      return 0;
  }
}

function toUnlockedSet(
  unlockedIds: ReadonlySet<string> | readonly string[],
): Set<string> {
  return new Set(unlockedIds);
}

export function evaluateAchievements(
  stats: AchievementStats,
  unlockedIds: ReadonlySet<string> | readonly string[],
): AchievementDef[] {
  const unlocked = toUnlockedSet(unlockedIds);

  return ACHIEVEMENTS.filter(
    (achievement) =>
      !unlocked.has(achievement.id) &&
      getAchievementMetric(achievement, stats) >= achievement.target,
  );
}

export function achievementProgress(
  achievement: AchievementDef,
  stats: AchievementStats,
): AchievementProgress {
  const raw = getAchievementMetric(achievement, stats);
  const safe = Number.isFinite(raw) ? Math.max(0, raw) : 0;
  const current = Math.min(achievement.target, safe);

  return {
    current,
    target: achievement.target,
    ratio: achievement.target > 0 ? current / achievement.target : 0,
  };
}

export interface NearestAchievement {
  achievement: AchievementDef;
  progress: AchievementProgress;
}

export function findNearestAchievement(
  stats: AchievementStats,
  unlockedIds: ReadonlySet<string> | readonly string[],
): NearestAchievement | undefined {
  const unlocked = toUnlockedSet(unlockedIds);
  let nearest: NearestAchievement | undefined;

  for (const achievement of ACHIEVEMENTS) {
    if (unlocked.has(achievement.id)) {
      continue;
    }

    const progress = achievementProgress(achievement, stats);
    if (
      nearest === undefined ||
      progress.ratio > nearest.progress.ratio ||
      (progress.ratio === nearest.progress.ratio &&
        progress.target < nearest.progress.target)
    ) {
      nearest = { achievement, progress };
    }
  }

  return nearest;
}
