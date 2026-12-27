import type { RecoveryPlan } from '@/types/recovery';
import { getProgramById } from '@/data/programs';
import { addCalendarDays, dateKey } from '@/lib/streak';
import type { WorkoutSession } from '@/types/session';
import { getExerciseById } from '@/data/exercises';
import { calcCalories, calcCaloriesPerMinute, roundCalories } from '@/lib/calories';
import type { ExerciseDef } from '@/types/exercise';
import type { ProgramDef, ProgramRun, WeightGoal } from '@/types/weightGoal';

export interface ProgramExerciseEstimate {
  exercise: ExerciseDef;
  caloriesPerMinute: number;
  caloriesPerSession: number;
}

export interface ProgramSummary {
  program: ProgramDef;
  exercises: ProgramExerciseEstimate[];
  weeklyMinutes: number;
}

function safeDurationSeconds(minutes: number): number {
  return Number.isFinite(minutes) && minutes > 0 ? minutes * 60 : 0;
}

export function getProgramExercises(program: ProgramDef): ExerciseDef[] {
  return program.exerciseIds
    .map((id) => getExerciseById(id))
    .filter((exercise): exercise is ExerciseDef => exercise !== undefined);
}

export function buildProgramSummary(
  program: ProgramDef,
  beratKg: number,
): ProgramSummary {
  const durationSeconds = safeDurationSeconds(program.durasiSesiMenit);
  const exercises = getProgramExercises(program).map((exercise) => ({
    exercise,
    caloriesPerMinute: roundCalories(
      calcCaloriesPerMinute(exercise.met, beratKg),
    ),
    caloriesPerSession: roundCalories(
      calcCalories(exercise.met, beratKg, durationSeconds),
    ),
  }));

  return {
    program,
    exercises,
    weeklyMinutes: program.sesiPerMinggu * program.durasiSesiMenit,
  };
}

export function findProgramById(
  id: string | undefined,
  customPrograms: readonly ProgramDef[] = [],
): ProgramDef | undefined {
  if (!id) return undefined;
  return getProgramById(id) ?? customPrograms.find((program) => program.id === id);
}

export function isProgramForGoal(
  program: ProgramDef | undefined,
  goal?: WeightGoal,
): boolean {
  return program !== undefined && goal !== undefined && program.goal === goal;
}

export function startProgram(
  programId?: string,
  start = Date.now(),
  week = 1,
  customPrograms: readonly ProgramDef[] = [],
): ProgramRun | undefined {
  const program = findProgramById(programId, customPrograms);
  if (!program) return undefined;
  return {
    id: [programId, start, week].join('.'),
    programId: program.id,
    week,
    dates: program.steps.map(({ day }) => addCalendarDays(start, day)),
  };
}

export function postponeRun(run: ProgramRun, index: number, now: number): ProgramRun {
  const current = run.dates[index];
  if (current === undefined) return run;
  const next = addCalendarDays(Math.max(current, now), 1);
  const delta = Math.round((Date.parse(dateKey(next)) - Date.parse(dateKey(current))) / 86400000);
  return { ...run, dates: run.dates.map((date, i) => i < index ? date : addCalendarDays(date, delta)) };
}

export function replaceStepExercise(
  run: ProgramRun,
  stepIndex: number,
  fromExerciseId: string,
  toExerciseId: string,
  now: number = Date.now(),
): ProgramRun {
  const stepExercises = { ...(run.stepExercises ?? {}), [stepIndex]: toExerciseId };
  const substitutions = [
    ...(run.substitutions ?? []),
    { stepIndex, fromExerciseId, toExerciseId, at: now },
  ];
  return { ...run, stepExercises, substitutions };
}

export function swapStepExercises(
  run: ProgramRun,
  firstIndex: number,
  secondIndex: number,
  program: ProgramDef,
): ProgramRun {
  const firstId = run.stepExercises?.[firstIndex] ?? program.steps[firstIndex]?.exerciseId;
  const secondId = run.stepExercises?.[secondIndex] ?? program.steps[secondIndex]?.exerciseId;
  if (!firstId || !secondId) return run;
  return {
    ...run,
    stepExercises: {
      ...(run.stepExercises ?? {}),
      [firstIndex]: secondId,
      [secondIndex]: firstId,
    },
  };
}

export function programSchedule(
  run: ProgramRun | undefined,
  sessions: readonly WorkoutSession[],
  now: number,
  customPrograms: readonly ProgramDef[] = [],
) {
  const program = run && findProgramById(run.programId, customPrograms);
  if (!run || !program) return undefined;
  const steps = program.steps.map((step, index) => {
    const key = run.id + '.' + index;
    const exerciseId = run.stepExercises?.[index] ?? step.exerciseId;
    const isOverridden = run.stepExercises?.[index] !== undefined && run.stepExercises[index] !== step.exerciseId;
    const alternatives = isOverridden ? [] : (step.alternativeExerciseIds ?? []);
    const accepted = new Set([exerciseId, ...alternatives]);
    const targetMinutes = step.durationMinutes ?? program.durasiSesiMenit;
    const target = targetMinutes * 60;
    const seconds = sessions.reduce((sum, session) =>
      session.programStep === key && accepted.has(session.exerciseId)
        ? sum + session.durationSeconds : sum, 0);
    const date = run.dates[index]!;
    const exercise = getExerciseById(exerciseId)!;
    return {
      key,
      index,
      date,
      exerciseId,
      exercise,
      title: isOverridden ? exercise.nama : (step.title ?? exercise.nama),
      guide: isOverridden ? undefined : step.guide,
      alternativeExerciseIds: alternatives,
      targetMinutes,
      seconds,
      inProgress: seconds > 0 && seconds < target,
      complete: seconds >= target,
      remaining: Math.max(0, Math.ceil((target - seconds) / 60)),
    };
  });
  const next = steps.find((s) => !s.complete);
  return {
    program, run, steps, next,
    done: steps.filter((s) => s.complete).length,
    restDay: !!next && dateKey(next.date) > dateKey(now),
  };
}

// Only a deliberate launch from the current step (or its accepted alternative) can advance the program.
export function currentProgramKey(
  run: ProgramRun | undefined,
  sessions: readonly WorkoutSession[],
  exerciseId: string,
  requested?: string,
  customPrograms: readonly ProgramDef[] = [],
) {
  if (!requested) return undefined;
  const next = programSchedule(run, sessions, Date.now(), customPrograms)?.next;
  if (!next || next.key !== requested) return undefined;
  const matches = next.exerciseId === exerciseId || next.alternativeExerciseIds.includes(exerciseId);
  return matches ? requested : undefined;
}

export function shouldRest(schedule: ReturnType<typeof programSchedule>, plan?: RecoveryPlan) {
  if (!plan) return false;
  const groups = schedule?.next?.exercise.strengthGroups ?? [];
  return plan.status === 'istirahat' || groups.some((g) => plan.restingGroups.includes(g));
}

export function detectProgramConflict(
  run: ProgramRun | undefined,
  sessions: readonly WorkoutSession[],
  exerciseId: string,
  now: number,
  customPrograms: readonly ProgramDef[] = [],
) {
  const schedule = programSchedule(run, sessions, now, customPrograms);
  const next = schedule?.next;
  if (!schedule || !next) {
    return undefined;
  }
  if (next.exerciseId === exerciseId || next.alternativeExerciseIds.includes(exerciseId)) {
    return undefined;
  }
  const swapCandidate = schedule.steps.find(
    (step) =>
      step.index > next.index &&
      !step.complete &&
      (step.exerciseId === exerciseId || step.alternativeExerciseIds.includes(exerciseId)),
  );
  return {
    schedule,
    next,
    swapCandidate,
    chosenExercise: getExerciseById(exerciseId),
  };
}

export function findRepeatedSubstitution(
  run: ProgramRun | undefined,
  customPrograms: readonly ProgramDef[] = [],
) {
  if (!run?.substitutions?.length) return undefined;
  const program = findProgramById(run.programId, customPrograms);
  if (!program) return undefined;

  const counts = new Map<string, { fromExerciseId: string; toExerciseId: string; count: number }>();
  for (const sub of run.substitutions) {
    const key = `${sub.fromExerciseId}->${sub.toExerciseId}`;
    const prev = counts.get(key);
    counts.set(key, {
      fromExerciseId: sub.fromExerciseId,
      toExerciseId: sub.toExerciseId,
      count: (prev?.count ?? 0) + 1,
    });
  }

  let best: { fromExerciseId: string; toExerciseId: string; count: number } | undefined;
  for (const entry of counts.values()) {
    if (entry.count >= 2 && (!best || entry.count > best.count)) {
      best = entry;
    }
  }
  if (!best) return undefined;

  const toExercise = getExerciseById(best.toExerciseId);
  if (!toExercise) return undefined;

  const updatedSteps = program.steps.map((step) =>
    step.exerciseId === best.fromExerciseId
      ? { ...step, exerciseId: best.toExerciseId, title: toExercise.nama, guide: undefined, alternativeExerciseIds: undefined }
      : step,
  );
  const updatedExerciseIds = [...new Set(updatedSteps.map((s) => s.exerciseId))];
  const updatedProgram: ProgramDef = {
    ...program,
    id: program.source && program.source !== 'template' ? program.id : `custom-${program.id}`,
    source: program.source && program.source !== 'template' ? program.source : 'habit',
    steps: updatedSteps,
    exerciseIds: updatedExerciseIds,
  };

  return {
    ...best,
    toExercise,
    updatedProgram,
  };
}
