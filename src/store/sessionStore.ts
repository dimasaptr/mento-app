import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { WorkoutSession } from '@/types/session';

interface SessionStore {
  sessions: WorkoutSession[];
  addSession: (session: WorkoutSession) => void;
  setSessions: (sessions: WorkoutSession[]) => void;
  clearSessions: () => void;
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set, get) => ({
      sessions: [],
      addSession: (session) => {
        if (get().sessions.some((item) => item.id === session.id)) {
          return;
        }
        set({ sessions: [...get().sessions, session] });
      },
      setSessions: (sessions) => {
        set({ sessions });
      },
      clearSessions: () => {
        set({ sessions: [] });
      },
    }),
    {
      name: 'mento-sessions',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);
