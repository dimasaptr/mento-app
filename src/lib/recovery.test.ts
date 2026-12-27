import { describe, expect, it } from 'vitest';
import { buildRecoveryPlan } from '@/lib/recovery';
import { addCalendarDays, rescueAvailableAt } from '@/lib/streak';
import { currentProgramKey, postponeRun, programSchedule, shouldRest, startProgram } from '@/lib/program';
import type { WorkoutSession } from '@/types/session';

const now = new Date(2026, 11, 26, 18).getTime();
const hour = 3600000;
function session(exerciseId: string, minutes: number, endedAt = now, programStep?: string): WorkoutSession {
  return { id: String(endedAt), exerciseId, startedAt: endedAt - minutes * 60000,
    endedAt, mode: 'timer', calories: 0, durationSeconds: minutes * 60, programStep };
}

describe('saran pemulihan', () => {
  it.each([
    ['jalan_santai', 5, 'normal'], ['jalan_cepat', 10, 'variasi'], ['jalan_cepat', 29, 'variasi'],
    ['jalan_cepat', 30, 'istirahat'], ['lari_outdoor', 5, 'normal'], ['lari_outdoor', 20, 'istirahat'],
  ])('%s selama %i menit memberi saran %s', (exercise, minutes, status) => {
    expect(buildRecoveryPlan([session(exercise, minutes)], now).status).toBe(status);
  });

  it('menjumlahkan sesi 24 jam terakhir tanpa sesi masa depan dan kedaluwarsa', () => {
    const plan = buildRecoveryPlan([
      session('jalan_cepat', 5), session('lari_outdoor', 20, now - 23 * hour),
      session('lari_outdoor', 60, now - 24 * hour), session('lari_outdoor', 10, now + 1),
    ], now);
    expect(plan.score).toBe(70);
    expect(plan.status).toBe('istirahat');
  });

  it('mengabaikan sesi tidak dikenal dan angka tidak valid', () => {
    expect(buildRecoveryPlan([session('tidak-ada', 100), session('lari_outdoor', NaN)], now).score).toBe(0);
  });

  it('menyisakan satu hari kalender penuh untuk kelompok otot yang sama', () => {
    const history = [session('calisthenics', 10)];
    expect(buildRecoveryPlan(history, now + 27 * hour).restingGroups).toContain('kaki');
    expect(buildRecoveryPlan(history, now + 30 * hour).restingGroups).toEqual([]);
  });
});

describe('jadwal fleksibel dan Rescue', () => {
  const run = startProgram('naik-di-rumah', now)!;
  const first = programSchedule(run, [], now)!.next!;
  it('membawa sisa durasi melewati pergantian minggu, mengabaikan sesi bebas', () => {
    const history = [session('jalan_cepat', 10, now, first.key), session('jalan_cepat', 45, now - hour)];
    const result = programSchedule(run, history, addCalendarDays(now, 7))!;
    expect(result.next?.remaining).toBe(20);
    expect(result.done).toBe(0);
    history.push({ ...session('jalan_cepat', 20, now + hour, first.key), mode: 'manual' });
    const updated = programSchedule(run, history, now + hour)!;
    expect(updated.done).toBe(1);
    expect(updated.restDay).toBe(true);
    expect(updated.next?.exerciseId).toBe('calisthenics');
    expect(shouldRest(updated, buildRecoveryPlan([session('core_abs', 1)], now))).toBe(true);
    expect(currentProgramKey(run, history, first.exerciseId, first.key)).toBeUndefined();
  });

  it('tunda menggeser tanggal tanpa memberi kredit dan tanpa mengganti kunci sesi', () => {
    const moved = postponeRun(run, 0, now);
    expect(moved.dates[0]).toBe(addCalendarDays(now, 1));
    expect(programSchedule(moved, [], now)?.next).toMatchObject({ key: first.key, seconds: 0 });
    expect(currentProgramKey(moved, [], 'jalan_cepat', first.key)).toBe(first.key);
    expect(currentProgramKey(moved, [], 'core_abs', first.key)).toBeUndefined();
  });

  it('menyelesaikan lima sesi dan memisahkan progres program berikutnya', () => {
    const history = programSchedule(run, [], now)!.steps.map((s) => session(s.exerciseId, 30, s.date, s.key));
    expect(programSchedule(run, history, now)?.next).toBeUndefined();
    expect(programSchedule(startProgram(run.programId, addCalendarDays(now, 7), 2), history, now)?.done).toBe(0);
    expect(programSchedule(startProgram('naik-hybrid', now), history, now)?.done).toBe(0);
  });

  it('membatasi Rescue selama 30 hari termasuk untuk profil lama', () => {
    expect(rescueAvailableAt(now)).toBe(addCalendarDays(now, 30));
    expect(rescueAvailableAt(undefined, addCalendarDays(now, 7))).toBe(addCalendarDays(now, 30));
  });
});
