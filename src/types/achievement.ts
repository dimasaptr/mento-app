import type { ExerciseCategory, ExerciseTag } from '@/types/exercise';

export type AchievementTier = 'bronze' | 'silver' | 'gold';

export type AchievementCategory =
  | 'durasi'
  | 'sesi'
  | 'kehadiran'
  | 'streak'
  | 'olahraga'
  | 'kalori'
  | 'poin';

export interface AchievementDef {
  id: string;
  judul: string;
  deskripsi: string;
  kategori: AchievementCategory;
  tier: AchievementTier;
  target: number;
  ikon: string;
  bonusPoin: number;
  gelar?: string;
}

export interface AchievementStats {
  totalMinutes: number;
  totalSessions: number;
  attendanceDays: number;
  currentStreak: number;
  longestStreak: number;
  totalCalories: number;
  totalPoints: number;
  sessionsByExercise: Record<string, number>;
  sessionsByCategory: Partial<Record<ExerciseCategory, number>>;
  sessionsByTag: Partial<Record<ExerciseTag, number>>;
  runningDays: number;
  maxMinutesInDay: number;
  maxMinutesInWeek: number;
}

export interface AchievementProgress {
  current: number;
  target: number;
  ratio: number;
}

export interface UnlockedAchievement {
  unlockedAt: number;
  sessionId?: string;
}
