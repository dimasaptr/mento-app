import type { ThemeMode } from '@/constants/theme';
import type { WeightGoal } from '@/types/weightGoal';

export interface UserProfile {
  tinggiCm: number;
  beratKg: number;
  targetKaloriHarian?: number;
  targetMenitMingguan: number;
  goal?: WeightGoal;
  targetBeratKg?: number;
  programId?: string;
  programRun?: import('./weightGoal').ProgramRun;
  customPrograms?: import('./weightGoal').ProgramDef[];
  dismissedHabitSignature?: string;
  themeMode: ThemeMode;
  gelarAktif?: string;
  onboardingDone: boolean;
}

export interface ProfileFormValues {
  tinggiCm: number;
  beratKg: number;
  targetKaloriHarian?: number;
  targetMenitMingguan: number;
  goal?: WeightGoal;
  targetBeratKg?: number;
  programId?: string;
}

export interface ProfileDraft {
  tinggiCm: string;
  beratKg: string;
  targetKaloriHarian: string;
  targetMenitMingguan: string;
  targetBeratKg: string;
}
