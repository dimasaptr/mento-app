import { useAchievementStore } from '@/store/achievementStore';
import { useActiveSessionStore } from '@/store/activeSessionStore';
import { useLastFinalizeStore } from '@/store/lastFinalizeStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

export function resetAllStores(): void {
  useActiveSessionStore.getState().clearActiveSession();
  useSessionStore.getState().clearSessions();
  useProgressStore.getState().resetProgress();
  useAchievementStore.getState().resetAchievements();
  useLastFinalizeStore.getState().clearLatest();
  useProfileStore.getState().resetProfile();
}
