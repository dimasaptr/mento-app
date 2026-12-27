import { getExerciseById } from '@/data/exercises';
import { classifyMetIntensity } from '@/lib/catalog';
import { addCalendarDays, dateKey } from '@/lib/streak';
import type { Muscle } from '@/types/exercise';
import type { RecoveryPlan, RecoveryStatus } from '@/types/recovery';
import type { WorkoutSession } from '@/types/session';

export const RECOVERY_LABELS: Record<RecoveryStatus, string> = {
  normal: 'Aktivitas seperti biasa',
  variasi: 'Variasikan latihan',
  istirahat: 'Utamakan istirahat',
};

const weight = { ringan: 1, sedang: 2, tinggi: 3 };
const DAY = 86_400_000;

// A scheduling heuristic. The score is not an estimate of physical readiness.
export function buildRecoveryPlan(
  sessions: readonly WorkoutSession[],
  now: number = Date.now(),
): RecoveryPlan {
  let weightedSeconds = 0;
  const groups = new Set<Muscle>();
  const today = dateKey(now);
  for (const session of sessions) {
    const { endedAt, durationSeconds } = session;
    if (!Number.isFinite(endedAt) || !Number.isFinite(durationSeconds) ||
        endedAt > now || durationSeconds <= 0 || now - endedAt > 3 * DAY) continue;
    const exercise = getExerciseById(session.exerciseId);
    if (!exercise) continue;
    if (now - endedAt < DAY) {
      weightedSeconds += durationSeconds * weight[classifyMetIntensity(exercise.met)];
    }
    // Leave one full calendar day before targeting the same muscles again.
    if (exercise.strengthGroups && today < dateKey(addCalendarDays(endedAt, 2))) {
      exercise.strengthGroups.forEach((group) => groups.add(group));
    }
  }
  const score = Math.floor(weightedSeconds / 60);
  const status = score >= 60 ? 'istirahat' : score >= 20 ? 'variasi' : 'normal';
  const restingGroups = [...groups];
  const saran = [status === 'istirahat'
    ? 'Ambil waktu istirahat. Jika terasa nyaman, pilih aktivitas ringan.'
    : status === 'variasi'
      ? 'Coba aktivitas berbeda atau kurangi intensitas sesi berikutnya.'
      : 'Sesuaikan latihan berikutnya dengan kondisi tubuhmu.'];
  if (groups.size) saran.push(
    'Beri jeda satu hari penuh sebelum melatih otot yang sama lagi (' + restingGroups.join(', ') + ').',
  );
  return { score, status, restingGroups, saran };
}
