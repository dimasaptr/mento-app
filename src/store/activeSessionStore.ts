import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ActiveSession } from '@/types/session';

interface ActiveSessionStore {
  activeSession: ActiveSession | null;
  startSession: (
    sessionId: string,
    exerciseId: string,
    startedAt?: number,
    programStep?: string,
    subOption?: string,
  ) => void;
  pauseSession: (now?: number) => void;
  resumeSession: (now?: number) => void;
  clearActiveSession: () => void;
}

export const useActiveSessionStore = create<ActiveSessionStore>()(
  persist(
    (set, get) => ({
      activeSession: null,
      startSession: (sessionId, exerciseId, startedAt = Date.now(), programStep, subOption) => {
        set({
          activeSession: {
            sessionId,
            programStep,
            subOption,
            exerciseId,
            startedAt,
            accumulatedPausedMs: 0,
            status: 'running',
          },
        });
      },
      pauseSession: (now = Date.now()) => {
        const current = get().activeSession;
        if (current === null || current.status !== 'running') {
          return;
        }
        set({
          activeSession: {
            ...current,
            status: 'paused',
            pausedAt: now,
          },
        });
      },
      resumeSession: (now = Date.now()) => {
        const current = get().activeSession;
        if (current === null || current.status !== 'paused') {
          return;
        }
        const pausedAt = current.pausedAt ?? now;
        set({
          activeSession: {
            programStep: current.programStep,
            subOption: current.subOption,
            sessionId: current.sessionId,
            exerciseId: current.exerciseId,
            startedAt: current.startedAt,
            accumulatedPausedMs:
              current.accumulatedPausedMs + Math.max(0, now - pausedAt),
            status: 'running',
          },
        });
      },
      clearActiveSession: () => {
        set({ activeSession: null });
      },
    }),
    {
      name: 'mento-active-session',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);
