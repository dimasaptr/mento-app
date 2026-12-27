import { useSyncExternalStore } from 'react';

import { useAchievementStore } from '@/store/achievementStore';
import { useActiveSessionStore } from '@/store/activeSessionStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

interface PersistedStoreHandle {
  hasHydrated: () => boolean;
  onFinishHydration: (callback: () => void) => () => void;
}

const PERSISTED_STORES: readonly PersistedStoreHandle[] = [
  {
    hasHydrated: () => useProfileStore.persist.hasHydrated(),
    onFinishHydration: (callback) =>
      useProfileStore.persist.onFinishHydration(callback),
  },
  {
    hasHydrated: () => useSessionStore.persist.hasHydrated(),
    onFinishHydration: (callback) =>
      useSessionStore.persist.onFinishHydration(callback),
  },
  {
    hasHydrated: () => useProgressStore.persist.hasHydrated(),
    onFinishHydration: (callback) =>
      useProgressStore.persist.onFinishHydration(callback),
  },
  {
    hasHydrated: () => useAchievementStore.persist.hasHydrated(),
    onFinishHydration: (callback) =>
      useAchievementStore.persist.onFinishHydration(callback),
  },
  {
    hasHydrated: () => useActiveSessionStore.persist.hasHydrated(),
    onFinishHydration: (callback) =>
      useActiveSessionStore.persist.onFinishHydration(callback),
  },
];

function subscribe(callback: () => void): () => void {
  const unsubscribers = PERSISTED_STORES.map((store) =>
    store.onFinishHydration(callback),
  );
  return () => {
    for (const unsubscribe of unsubscribers) {
      unsubscribe();
    }
  };
}

function getSnapshot(): boolean {
  return PERSISTED_STORES.every((store) => store.hasHydrated());
}

function getServerSnapshot(): boolean {
  return false;
}

export function useStoresHydrated(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
