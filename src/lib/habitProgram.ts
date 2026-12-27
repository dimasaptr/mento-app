import { getExerciseById } from '@/data/exercises';
import { PROGRAMS } from '@/data/programs';
import { dateKey } from '@/lib/streak';
import type { Equipment, ExerciseDef, Location } from '@/types/exercise';
import type { WorkoutSession } from '@/types/session';
import type { ProgramDef, ProgramStep, WeightGoal } from '@/types/weightGoal';

export const HABIT_WINDOW_DAYS = 28;
export const HABIT_MIN_SESSIONS = 3;
export const HABIT_MIN_DAYS = 2;

const MS_PER_DAY = 86_400_000;
const DEFAULT_DAY_PRIORITY = [0, 2, 4, 5, 1, 3, 6] as const;

export interface HabitExerciseStat {
  exercise: ExerciseDef;
  sessions: number;
  totalSeconds: number;
}

export interface HabitAnalysis {
  signature: string;
  sessionCount: number;
  activeDays: number;
  topExercises: HabitExerciseStat[];
  preferredDays: number[];
  dominantLocation: Location;
  dominantEquipment: Equipment;
  typicalDurationMinutes: number;
  hasStrength: boolean;
  hasCardioOrMind: boolean;
}

export interface HabitSuggestions {
  analysis: HabitAnalysis;
  habitProgram: ProgramDef;
  idealProgram: ProgramDef;
  matchedTemplate?: ProgramDef;
}

function mondayIndex(timestamp: number): number {
  const day = new Date(timestamp).getDay();
  return day === 0 ? 6 : day - 1;
}

function roundToFive(minutes: number): number {
  const rounded = Math.round(minutes / 5) * 5;
  return Math.max(20, Math.min(60, rounded));
}

function mostFrequent<T extends string>(counts: Map<T, number>, fallback: T): T {
  let best = fallback;
  let bestCount = -1;
  for (const [key, count] of counts.entries()) {
    if (count > bestCount) {
      best = key;
      bestCount = count;
    }
  }
  return best;
}

function sharesStrengthGroup(a: ExerciseDef, b: ExerciseDef): boolean {
  if (!a.strengthGroups?.length || !b.strengthGroups?.length) {
    return false;
  }
  return a.strengthGroups.some((group) => b.strengthGroups?.includes(group));
}

function placeDaysWithoutMuscleClash(
  exercises: readonly ExerciseDef[],
  preferredDays: readonly number[],
  count: number,
): ProgramStep[] {
  const availableDays = [...preferredDays];
  for (const fallback of DEFAULT_DAY_PRIORITY) {
    if (!availableDays.includes(fallback)) {
      availableDays.push(fallback);
    }
  }

  const chosenDays: number[] = [];
  for (const day of availableDays) {
    if (chosenDays.length >= count) break;
    chosenDays.push(day);
  }
  chosenDays.sort((a, b) => a - b);

  const steps: ProgramStep[] = [];
  let previousExercise: ExerciseDef | undefined;

  for (let index = 0; index < chosenDays.length; index += 1) {
    const day = chosenDays[index]!;
    let candidate = exercises[index % exercises.length]!;
    if (
      previousExercise !== undefined &&
      index > 0 &&
      day - chosenDays[index - 1]! === 1 &&
      sharesStrengthGroup(previousExercise, candidate)
    ) {
      const alt = exercises.find((ex) => !sharesStrengthGroup(previousExercise!, ex));
      if (alt !== undefined) {
        candidate = alt;
      }
    }
    steps.push({
      day,
      exerciseId: candidate.id,
      title: candidate.nama,
    });
    previousExercise = candidate;
  }

  return steps;
}

export function analyzeHabits(
  sessions: readonly WorkoutSession[],
  now: number = Date.now(),
): HabitAnalysis | undefined {
  const safeNow = Number.isFinite(now) ? now : Date.now();
  const windowStart = safeNow - HABIT_WINDOW_DAYS * MS_PER_DAY;

  const recent = sessions.filter(
    (session) =>
      Number.isFinite(session.endedAt) &&
      session.endedAt >= windowStart &&
      session.endedAt <= safeNow &&
      Number.isFinite(session.durationSeconds) &&
      session.durationSeconds >= 60 &&
      getExerciseById(session.exerciseId) !== undefined,
  );

  if (recent.length < HABIT_MIN_SESSIONS) {
    return undefined;
  }

  const dayKeys = new Set(recent.map((s) => dateKey(s.endedAt)));
  if (dayKeys.size < HABIT_MIN_DAYS) {
    return undefined;
  }

  const exerciseMap = new Map<string, HabitExerciseStat>();
  const dayCounts = new Map<number, number>();
  const locationCounts = new Map<Location, number>();
  const equipmentCounts = new Map<Equipment, number>();
  let totalSeconds = 0;
  let hasStrength = false;
  let hasCardioOrMind = false;

  for (const session of recent) {
    const exercise = getExerciseById(session.exerciseId)!;
    const prev = exerciseMap.get(exercise.id);
    exerciseMap.set(exercise.id, {
      exercise,
      sessions: (prev?.sessions ?? 0) + 1,
      totalSeconds: (prev?.totalSeconds ?? 0) + session.durationSeconds,
    });
    totalSeconds += session.durationSeconds;

    const dIdx = mondayIndex(session.endedAt);
    dayCounts.set(dIdx, (dayCounts.get(dIdx) ?? 0) + 1);

    for (const loc of exercise.locations) {
      locationCounts.set(loc, (locationCounts.get(loc) ?? 0) + 1);
    }
    for (const eq of exercise.equipment) {
      equipmentCounts.set(eq, (equipmentCounts.get(eq) ?? 0) + 1);
    }

    if (exercise.kategori === 'gym' || (exercise.strengthGroups?.length ?? 0) > 0) {
      hasStrength = true;
    }
    if (
      exercise.kategori === 'lari_jalan' ||
      exercise.kategori === 'kardio' ||
      exercise.kategori === 'renang_air' ||
      exercise.kategori === 'mind_body' ||
      exercise.kategori === 'bola_raket'
    ) {
      hasCardioOrMind = true;
    }
  }

  const topExercises = [...exerciseMap.values()].sort(
    (a, b) =>
      b.sessions - a.sessions ||
      b.totalSeconds - a.totalSeconds ||
      a.exercise.id.localeCompare(b.exercise.id),
  );

  const preferredDays = [...dayCounts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .map(([day]) => day);

  const typicalDurationMinutes = roundToFive(totalSeconds / recent.length / 60);
  const dominantLocation = mostFrequent(locationCounts, 'Rumah');
  const dominantEquipment = mostFrequent(equipmentCounts, 'Tanpa alat');
  const primaryId = topExercises[0]!.exercise.id;

  return {
    signature: `${recent.length}:${dayKeys.size}:${primaryId}`,
    sessionCount: recent.length,
    activeDays: dayKeys.size,
    topExercises,
    preferredDays,
    dominantLocation,
    dominantEquipment,
    typicalDurationMinutes,
    hasStrength,
    hasCardioOrMind,
  };
}

function pickComplementExercise(analysis: HabitAnalysis, needStrength: boolean): ExerciseDef {
  if (needStrength) {
    if (analysis.dominantLocation === 'Gym' && analysis.dominantEquipment !== 'Tanpa alat') {
      return getExerciseById('angkat_beban_umum')!;
    }
    return getExerciseById('calisthenics')!;
  }
  if (analysis.dominantLocation === 'Kolam') {
    return getExerciseById('renang_santai')!;
  }
  if (analysis.dominantLocation === 'Gym') {
    return getExerciseById('sepeda_statis')!;
  }
  return getExerciseById('jalan_cepat')!;
}

export function buildHabitSuggestions(
  sessions: readonly WorkoutSession[],
  now: number = Date.now(),
  targetMinutes: number = 150,
  goal?: WeightGoal,
): HabitSuggestions | undefined {
  const analysis = analyzeHabits(sessions, now);
  if (!analysis) {
    return undefined;
  }

  const safeTarget = Math.max(150, Number.isFinite(targetMinutes) ? targetMinutes : 150);
  const topList = analysis.topExercises.slice(0, 3).map((item) => item.exercise);
  const primary = topList[0]!;
  const secondary = topList[1];

  const habitSessionCount = Math.max(3, Math.min(5, Math.max(analysis.activeDays, 3)));
  const habitSteps = placeDaysWithoutMuscleClash(topList, analysis.preferredDays, habitSessionCount);
  const habitTitle = secondary
    ? `Rutinitasmu: ${primary.nama} & ${secondary.nama}`
    : `Rutinitasmu: ${primary.nama}`;

  const habitProgram: ProgramDef = {
    id: 'habit-rutinitas',
    source: 'habit',
    goal,
    judul: habitTitle,
    intensitas: 'sedang',
    difficulty: primary.difficulty,
    location: analysis.dominantLocation,
    equipment: analysis.dominantEquipment,
    deskripsi: `Dibentuk otomatis dari ${analysis.sessionCount} sesi terakhirmu (${analysis.typicalDurationMinutes} menit/sesi).`,
    sesiPerMinggu: habitSteps.length,
    durasiSesiMenit: analysis.typicalDurationMinutes,
    steps: habitSteps,
    exerciseIds: [...new Set(habitSteps.map((s) => s.exerciseId))],
    catatan: 'Program ini mengikuti olahraga dan hari latihan yang paling sering kamu lakukan. Kamu tetap bisa menukar atau menyesuaikan olahraga kapan saja.',
    createdAt: now,
  };

  const idealPool: ExerciseDef[] = [...topList.slice(0, 2)];
  if (!analysis.hasStrength) {
    idealPool.push(pickComplementExercise(analysis, true));
  } else if (!analysis.hasCardioOrMind) {
    idealPool.push(pickComplementExercise(analysis, false));
  }

  const idealDuration = Math.max(30, analysis.typicalDurationMinutes);
  const idealSessionCount = Math.max(3, Math.min(6, Math.ceil(safeTarget / idealDuration)));
  const idealSteps = placeDaysWithoutMuscleClash(idealPool, analysis.preferredDays, idealSessionCount);

  const idealProgram: ProgramDef = {
    id: 'ideal-adaptif',
    source: 'ideal',
    goal,
    judul: `Saran Ideal: ${primary.nama} Seimbang`,
    intensitas: 'sedang',
    difficulty: primary.difficulty,
    location: analysis.dominantLocation,
    equipment: analysis.dominantEquipment,
    deskripsi: `Menyeimbangkan kebiasaanmu dengan ${!analysis.hasStrength ? 'latihan kekuatan' : !analysis.hasCardioOrMind ? 'kardio ringan' : 'variasi pemulihan'} untuk mencapai ${safeTarget} menit/minggu.`,
    sesiPerMinggu: idealSteps.length,
    durasiSesiMenit: idealDuration,
    steps: idealSteps,
    exerciseIds: [...new Set(idealSteps.map((s) => s.exerciseId))],
    catatan: `Target ${idealSteps.length} × ${idealDuration} menit (${idealSteps.length * idealDuration} menit/minggu) dengan jeda pemulihan antar latihan otot.`,
    createdAt: now,
  };

  const topIds = new Set(topList.map((e) => e.id));
  const poolTemplates = goal ? PROGRAMS.filter((p) => p.goal === goal) : PROGRAMS;
  let matchedTemplate: ProgramDef | undefined;
  let bestScore = -1;
  for (const template of poolTemplates) {
    let score = 0;
    for (const id of template.exerciseIds) {
      if (topIds.has(id)) score += 3;
    }
    if (template.location.includes(analysis.dominantLocation)) score += 2;
    if (template.equipment.includes(analysis.dominantEquipment)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      matchedTemplate = template;
    }
  }

  return {
    analysis,
    habitProgram,
    idealProgram,
    matchedTemplate,
  };
}
