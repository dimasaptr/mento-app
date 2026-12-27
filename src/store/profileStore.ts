import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { ThemeMode } from '@/constants/theme';
import {
  findProgramById,
  postponeRun,
  replaceStepExercise,
  startProgram,
  swapStepExercises,
} from '@/lib/program';
import { addCalendarDays } from '@/lib/streak';
import { resolveProgramId } from '@/lib/profile';
import { isThemeMode } from '@/lib/theme';
import type { ProfileFormValues, UserProfile } from '@/types/profile';
import type { ProgramDef, WeightGoal } from '@/types/weightGoal';

interface ProfileStore extends UserProfile {
  completeOnboarding: (values: ProfileFormValues) => void;
  updateProfile: (values: ProfileFormValues) => void;
  setGoal: (goal?: WeightGoal) => void;
  setTargetBeratKg: (target?: number) => void;
  setProgramId: (programId?: string) => void;
  activateCustomProgram: (program: ProgramDef) => void;
  postponeStep: (index: number) => void;
  replaceProgramStep: (stepIndex: number, fromExerciseId: string, toExerciseId: string) => void;
  swapProgramSteps: (firstIndex: number, secondIndex: number) => void;
  repeatProgram: (updatedProgram?: ProgramDef) => void;
  dismissHabitPrompt: (signature: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setGelarAktif: (gelar?: string) => void;
  resetProfile: () => void;
}

const INITIAL_PROFILE: UserProfile = {
  tinggiCm: 0,
  beratKg: 0,
  targetKaloriHarian: undefined,
  targetMenitMingguan: 150,
  goal: undefined,
  targetBeratKg: undefined,
  programId: undefined,
  programRun: undefined,
  customPrograms: [],
  dismissedHabitSignature: undefined,
  themeMode: 'dark',
  gelarAktif: undefined,
  onboardingDone: false,
};

function selection(state: UserProfile, programId?: string, customPrograms = state.customPrograms ?? []) {
  const programRun = programId && state.programRun?.programId === programId
    ? state.programRun : startProgram(programId, Date.now(), 1, customPrograms);
  return { programId, programRun };
}

export const useProfileStore = create<ProfileStore>()(
  persist(
    (set) => ({
      ...INITIAL_PROFILE,
      completeOnboarding: (values) => {
        set((state) => ({
          ...values,
          ...selection(state, resolveProgramId(values.goal, values.programId)),
          themeMode: state.themeMode,
          onboardingDone: true,
        }));
      },
      updateProfile: (values) => {
        set((state) => ({
          ...values,
          ...selection(state, resolveProgramId(values.goal, values.programId)),
          onboardingDone: state.onboardingDone,
        }));
      },
      setGoal: (goal) => {
        set((state) => {
          if (goal === state.goal) {
            return state;
          }
          return {
            goal,
            ...selection(state, resolveProgramId(goal, state.programId)),
          };
        });
      },
      setTargetBeratKg: (target) => {
        set({ targetBeratKg: target });
      },
      setProgramId: (programId) => {
        set((state) => {
          const customPrograms = state.customPrograms ?? [];
          const program = findProgramById(programId, customPrograms);
          if (!programId || !program) {
            return { programId: undefined, programRun: undefined };
          }
          return { ...selection(state, program.id, customPrograms) };
        });
      },
      activateCustomProgram: (program) => {
        set((state) => {
          const existing = state.customPrograms ?? [];
          const customPrograms = [
            ...existing.filter((item) => item.id !== program.id),
            program,
          ];
          return {
            customPrograms,
            ...selection(state, program.id, customPrograms),
          };
        });
      },
      postponeStep: (index) => set(({ programRun }) => ({
        programRun: programRun && postponeRun(programRun, index, Date.now()),
      })),
      replaceProgramStep: (stepIndex, fromExerciseId, toExerciseId) => set((state) => ({
        programRun: state.programRun
          ? replaceStepExercise(state.programRun, stepIndex, fromExerciseId, toExerciseId)
          : undefined,
      })),
      swapProgramSteps: (firstIndex, secondIndex) => set((state) => {
        if (!state.programRun) return {};
        const program = findProgramById(state.programRun.programId, state.customPrograms ?? []);
        if (!program) return {};
        return { programRun: swapStepExercises(state.programRun, firstIndex, secondIndex, program) };
      }),
      repeatProgram: (updatedProgram) => set((state) => {
        const { programRun } = state;
        if (!programRun) return {};
        const existing = state.customPrograms ?? [];
        const customPrograms = updatedProgram
          ? [...existing.filter((item) => item.id !== updatedProgram.id), updatedProgram]
          : existing;
        const targetProgramId = updatedProgram?.id ?? programRun.programId;
        const start = Math.max(Date.now(), addCalendarDays(programRun.dates[0]!, 7),
          addCalendarDays(programRun.dates[programRun.dates.length - 1]!, 1));
        return {
          customPrograms,
          programId: targetProgramId,
          programRun: startProgram(targetProgramId, start, programRun.week + 1, customPrograms),
        };
      }),
      dismissHabitPrompt: (signature) => set({ dismissedHabitSignature: signature }),
      setThemeMode: (mode) => {
        if (isThemeMode(mode)) {
          set({ themeMode: mode });
        }
      },
      setGelarAktif: (gelar) => {
        set({ gelarAktif: gelar });
      },
      resetProfile: () => {
        set({ ...INITIAL_PROFILE });
      },
    }),
    {
      name: 'mento-profile',
      storage: createJSONStorage(() => AsyncStorage),
      version: 3,
      migrate: (stored) => {
        const previous = (stored ?? {}) as Partial<ProfileStore>;
        const customPrograms = Array.isArray(previous.customPrograms) ? previous.customPrograms : [];
        const existingProgram = findProgramById(previous.programId, customPrograms);
        const validProgramId = existingProgram?.id ?? resolveProgramId(previous.goal, previous.programId);
        const programRun =
          validProgramId && previous.programRun?.programId === validProgramId
            ? previous.programRun
            : startProgram(validProgramId, Date.now(), 1, customPrograms);
        return {
          ...INITIAL_PROFILE,
          ...previous,
          customPrograms,
          programId: validProgramId,
          programRun,
          targetMenitMingguan: Math.max(150, previous.targetMenitMingguan || 150),
        };
      },
    },
  ),
);

export function getProfileSnapshot(): UserProfile {
  const state = useProfileStore.getState();
  return {
    tinggiCm: state.tinggiCm,
    beratKg: state.beratKg,
    targetKaloriHarian: state.targetKaloriHarian,
    targetMenitMingguan: state.targetMenitMingguan,
    goal: state.goal,
    targetBeratKg: state.targetBeratKg,
    programId: state.programId,
    programRun: state.programRun,
    customPrograms: state.customPrograms,
    dismissedHabitSignature: state.dismissedHabitSignature,
    themeMode: state.themeMode,
    gelarAktif: state.gelarAktif,
    onboardingDone: state.onboardingDone,
  };
}

export function getGoalSnapshot(): WeightGoal | undefined {
  return getProfileSnapshot().goal;
}
