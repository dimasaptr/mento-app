export interface WorkoutSession {
  id: string;
  exerciseId: string;
  subOption?: string;
  programStep?: string;
  mode: 'timer' | 'manual';
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  calories: number;
  catatan?: string;
  tags?: string[];
}

export interface ActiveSession {
  sessionId: string;
  exerciseId: string;
  subOption?: string;
  programStep?: string;
  startedAt: number;
  pausedAt?: number;
  accumulatedPausedMs: number;
  status: 'running' | 'paused';
}
