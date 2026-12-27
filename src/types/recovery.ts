import type { Muscle } from './exercise';

export type RecoveryStatus = 'normal' | 'variasi' | 'istirahat';

export interface RecoveryPlan {
  score: number;
  status: RecoveryStatus;
  restingGroups: Muscle[];
  saran: string[];
}
