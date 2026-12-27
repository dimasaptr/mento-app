import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useSessionStore } from './sessionStore';
import { computeAttendance, evaluateGrace, applyRescue, rescueCost, rescueAvailableAt } from '@/lib/streak';
import type { PointMutation, SessionAwardsPlan } from '@/types/progress';

interface ProgressStore {
  saldo: number;
  ledger: PointMutation[];
  awardedKeys: string[];
  graceUntil?: number;
  rescueCount: number;
  lastRescueAt?: number;
  applyAwardPlan: (plan: SessionAwardsPlan) => void;
  recordRescue: () => boolean;
  setGraceUntil: (graceUntil?: number) => void;
  resetProgress: () => void;
}

const INITIAL_PROGRESS = {
  saldo: 0,
  ledger: [] as PointMutation[],
  awardedKeys: [] as string[],
  graceUntil: undefined,
  rescueCount: 0,
  lastRescueAt: undefined,
};

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_PROGRESS,
      applyAwardPlan: (plan) => {
        const current = get();
        const existingKeys = new Set(current.awardedKeys);
        const newMutations = plan.mutations.filter(
          (mutation) => !existingKeys.has(mutation.id),
        );

        const newKeys = plan.addedKeys.filter((key) => !existingKeys.has(key));
        if (newKeys.length === 0) {
          return;
        }

        const addedPoints = newMutations.reduce(
          (total, mutation) => total + mutation.amount,
          0,
        );

        set({
          ledger: [...current.ledger, ...newMutations],
          awardedKeys: [
            ...current.awardedKeys,
            ...newKeys,
          ],
          saldo: current.saldo + addedPoints,
        });
      },
      recordRescue: () => {
        const current = get();
        const now = Date.now();
        const attendance = computeAttendance(useSessionStore.getState().sessions);
        if (current.saldo < rescueCost ||
            now < rescueAvailableAt(current.lastRescueAt, current.graceUntil) ||
            !evaluateGrace(attendance, now, current.graceUntil).canRescue) return false;
        set({
          saldo: current.saldo - rescueCost,
          graceUntil: applyRescue(now, current.graceUntil).graceUntil,
          lastRescueAt: now,
          rescueCount: current.rescueCount + 1,
        });
        return true;
      },
      setGraceUntil: (graceUntil) => {
        set({ graceUntil });
      },
      resetProgress: () => {
        set({ ...INITIAL_PROGRESS });
      },
    }),
    {
      name: 'mento-progress',
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
    },
  ),
);
