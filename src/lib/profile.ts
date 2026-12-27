import { getProgramById, getProgramOptions } from '@/data/programs';
import type { WeightGoal } from '@/types/weightGoal';

export function resolveProgramId(
  goal?: WeightGoal,
  requestedProgramId?: string,
  fallbackToFirst = false,
): string | undefined {
  if (goal === undefined) {
    return undefined;
  }

  if (requestedProgramId !== undefined) {
    const program = getProgramById(requestedProgramId);
    if (program?.goal === goal) {
      return requestedProgramId;
    }
  }

  if (!fallbackToFirst) {
    return undefined;
  }

  return getProgramOptions(goal)[0]?.id;
}
