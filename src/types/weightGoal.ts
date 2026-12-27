export type WeightGoal = 'lose' | 'gain' | 'maintain';

export type ProgramIntensity = 'ringan' | 'sedang' | 'tinggi';

export type BmiCategory = 'kurang' | 'ideal' | 'kelebihan' | 'obesitas';

export type WeightDirection = 'turun' | 'naik' | 'tetap';

export interface HealthyWeightRange {
  minKg: number;
  maxKg: number;
}

export interface EstimatedWeeks {
  min: number;
  max: number;
}

export interface WeightTargetInput {
  tinggiCm: number;
  beratKg: number;
  goal?: WeightGoal;
  targetBeratKg?: number;
}

export interface WeightTargetValidation {
  valid: boolean;
  bmi: number;
  bmiCategory: BmiCategory;
  healthyRange: HealthyWeightRange;
  targetDirection?: WeightDirection;
  estimatedWeeks?: EstimatedWeeks;
  warnings: string[];
}

export type ProgramSource = 'template' | 'habit' | 'ideal';

export interface ProgramStep {
  day: number;
  exerciseId: string;
  alternativeExerciseIds?: string[];
  title?: string;
  durationMinutes?: number;
  guide?: string[];
}

export interface ProgramSubstitution {
  stepIndex: number;
  fromExerciseId: string;
  toExerciseId: string;
  at: number;
}

export interface ProgramRun {
  id: string;
  programId: string;
  week: number;
  dates: number[];
  stepExercises?: Record<number, string>;
  substitutions?: ProgramSubstitution[];
}

export interface ProgramDef {
  difficulty: import('./exercise').Difficulty;
  location: string;
  equipment: string;
  steps: ProgramStep[];
  id: string;
  source?: ProgramSource;
  goal?: WeightGoal;
  judul: string;
  intensitas: ProgramIntensity;
  deskripsi: string;
  sesiPerMinggu: number;
  durasiSesiMenit: number;
  exerciseIds: string[];
  catatan: string;
  createdAt?: number;
}
