import { create } from 'zustand';

import type { FinalizeCompleted } from '@/lib/finalize';

interface LastFinalizeStore {
  latest: FinalizeCompleted | null;
  setLatest: (result: FinalizeCompleted) => void;
  markAchievementsSeen: () => void;
  clearLatest: () => void;
}

export const useLastFinalizeStore = create<LastFinalizeStore>()((set, get) => ({
  latest: null,
  setLatest: (result) => {
    set({ latest: result });
  },
  markAchievementsSeen: () => {
    const current = get().latest;
    if (current === null || current.newAchievements.length === 0) {
      return;
    }
    set({ latest: { ...current, newAchievements: [] } });
  },
  clearLatest: () => {
    set({ latest: null });
  },
}));
