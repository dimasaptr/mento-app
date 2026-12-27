import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type {
  AchievementDef,
  UnlockedAchievement,
} from '@/types/achievement';

interface AchievementStore {
  unlocked: Record<string, UnlockedAchievement>;
  gelarAktif?: string;
  unlockAchievements: (
    achievements: readonly AchievementDef[],
    sessionId: string,
    unlockedAt?: number,
  ) => void;
  setGelarAktif: (gelar?: string) => void;
  resetAchievements: () => void;
}

export const useAchievementStore = create<AchievementStore>()(
  persist(
    (set, get) => ({
      unlocked: {},
      gelarAktif: undefined,
      unlockAchievements: (
        achievements,
        sessionId,
        unlockedAt = Date.now(),
      ) => {
        const current = get();
        const next = { ...current.unlocked };
        let changed = false;

        for (const achievement of achievements) {
          if (next[achievement.id] === undefined) {
            next[achievement.id] = { unlockedAt, sessionId };
            changed = true;
          }
        }

        if (changed) {
          set({ unlocked: next });
        }
      },
      setGelarAktif: (gelar) => {
        set({ gelarAktif: gelar });
      },
      resetAchievements: () => {
        set({ unlocked: {}, gelarAktif: undefined });
      },
    }),
    {
      name: 'mento-achievements',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);
