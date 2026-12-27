import type { ThemeTokens } from '@/constants/theme';
import { EXERCISES } from '@/data/exercises';
import { calcCalories, roundCalories } from '@/lib/calories';
import { DIFFICULTIES, type Difficulty, type Location, type Equipment, type ExerciseCategory, type ExerciseDef } from '@/types/exercise';
import type { ProgramIntensity } from '@/types/weightGoal';

export type CategoryFilter = 'all' | ExerciseCategory;

export type CategoryAccentKey = Extract<
  keyof ThemeTokens,
  | 'accentPrimary'
  | 'accentSecondary'
  | 'accentDanger'
  | 'tierBronze'
  | 'tierSilver'
  | 'tierGold'
>;

export const EXAMPLE_DURATION_MINUTES = [15, 30, 60] as const;

export const MET_INTENSITY_LABEL: Record<ProgramIntensity, string> = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  tinggi: 'Tinggi',
};

const CATEGORY_ACCENT: Record<ExerciseCategory, CategoryAccentKey> = {
  lari_jalan: 'accentPrimary',
  gym: 'accentSecondary',
  kardio: 'accentDanger',
  renang_air: 'tierSilver',
  mind_body: 'accentPrimary',
  bola_raket: 'tierGold',
  bela_diri: 'tierBronze',
  outdoor_rekreasi: 'tierBronze',
};

export interface CatalogFilterOptions {
  query?: string;
  category?: CategoryFilter;
  difficulty?: Difficulty;
  location?: Location;
  equipment?: Equipment;
  order?: 'easy' | 'hard' | 'name';
  onlyTarget?: boolean;
  targetExerciseIds?: readonly string[];
}

export interface DurationEstimate {
  minutes: number;
  calories: number;
}

export function normalizeSearchQuery(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function filterExercises(
  exercises: readonly ExerciseDef[],
  options: CatalogFilterOptions = {},
): ExerciseDef[] {
  const needle = normalizeSearchQuery(options.query ?? '');
  const category = options.category ?? 'all';
  const targetIds = new Set(options.targetExerciseIds ?? []);
  const onlyTarget = options.onlyTarget === true;

  return exercises.filter((exercise) => {
    if (category !== 'all' && exercise.kategori !== category) {
      return false;
    }
    if (options.difficulty && exercise.difficulty !== options.difficulty) return false;
    if (options.location && !exercise.locations.includes(options.location)) return false;
    if (options.equipment && !exercise.equipment.includes(options.equipment)) return false;
    if (options.equipment === 'Treadmill' && options.location === 'Luar ruangan') return false;
    if (onlyTarget && !targetIds.has(exercise.id)) {
      return false;
    }
    if (
      needle.length > 0 &&
      !normalizeSearchQuery([exercise.nama, ...exercise.equipment, exercise.fokus].join(' ')).includes(needle)
    ) {
      return false;
    }
    return true;
  }).sort((a, b) => {
    const level = DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty);
    const byLevel = options.order === 'name' ? 0 : options.order === 'hard' ? -level : level;
    return byLevel || a.nama.localeCompare(b.nama, 'id') || a.id.localeCompare(b.id);
  });
}

export function isTargetExercise(
  exerciseId: string,
  targetExerciseIds: readonly string[],
): boolean {
  return targetExerciseIds.includes(exerciseId);
}

export function classifyMetIntensity(met: number): ProgramIntensity {
  if (!Number.isFinite(met) || met < 3) {
    return 'ringan';
  }
  if (met < 6) {
    return 'sedang';
  }
  return 'tinggi';
}

export function getCategoryAccentKey(
  category: ExerciseCategory,
): CategoryAccentKey {
  return CATEGORY_ACCENT[category];
}

export function getBibNumber(exerciseId: string): number {
  const index = EXERCISES.findIndex((exercise) => exercise.id === exerciseId);
  return index === -1 ? 0 : index + 1;
}

export function formatBibNumber(exerciseId: string): string {
  const number = getBibNumber(exerciseId);
  return number === 0 ? '--' : String(number).padStart(2, '0');
}

export function buildDurationEstimates(
  met: number,
  beratKg: number,
  minutesList: readonly number[] = EXAMPLE_DURATION_MINUTES,
): DurationEstimate[] {
  return minutesList
    .filter((minutes) => Number.isFinite(minutes) && minutes > 0)
    .map((minutes) => ({
      minutes,
      calories: roundCalories(calcCalories(met, beratKg, minutes * 60)),
    }));
}
