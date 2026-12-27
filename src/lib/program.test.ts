import { describe, expect, it } from 'vitest';

import { getProgramById } from '@/data/programs';
import {
  buildProgramSummary,
  currentProgramKey,
  detectProgramConflict,
  findRepeatedSubstitution,
  getProgramExercises,
  isProgramForGoal,
  programSchedule,
  replaceStepExercise,
  startProgram,
  swapStepExercises,
} from '@/lib/program';
import type { ProgramDef } from '@/types/weightGoal';

function mustProgram(id: string): ProgramDef {
  const program = getProgramById(id);
  if (program === undefined) {
    throw new Error(`Program ${id} tidak ditemukan`);
  }
  return program;
}

describe('program: ringkasan & estimasi', () => {
  it('mengambil seluruh olahraga saran dari katalog', () => {
    const program = mustProgram('turun-ringan');
    const exercises = getProgramExercises(program);

    expect(exercises.map((item) => item.id)).toEqual(program.exerciseIds);
    expect(exercises).toHaveLength(5);
  });

  it('mengabaikan id olahraga yang tidak ada di katalog', () => {
    const program: ProgramDef = {
      ...mustProgram('turun-ringan'),
      exerciseIds: ['jalan_cepat', 'tidak_ada', 'yoga'],
    };
    expect(getProgramExercises(program).map((item) => item.id)).toEqual([
      'jalan_cepat',
      'yoga',
    ]);
  });

  it('menghitung estimasi kalori per menit dan per sesi', () => {
    const program = mustProgram('turun-interval');
    const summary = buildProgramSummary(program, 60);

    expect(summary.program.id).toBe('turun-interval');
    expect(summary.weeklyMinutes).toBe(4 * 35);
    expect(summary.exercises).toHaveLength(5);

    const hiit = summary.exercises.find(
      (item) => item.exercise.id === 'hiit',
    );
    expect(hiit?.caloriesPerMinute).toBe(9);
    expect(hiit?.caloriesPerSession).toBe(331);
  });

  it('estimasi berubah mengikuti berat badan', () => {
    const program = mustProgram('turun-ringan');
    const light = buildProgramSummary(program, 60);
    const heavy = buildProgramSummary(program, 90);

    expect(heavy.exercises.length).toBe(light.exercises.length);
    for (let index = 0; index < light.exercises.length; index += 1) {
      const lightItem = light.exercises[index];
      const heavyItem = heavy.exercises[index];
      expect(lightItem).toBeDefined();
      expect(heavyItem).toBeDefined();
      if (lightItem === undefined || heavyItem === undefined) {
        continue;
      }
      expect(heavyItem.caloriesPerMinute).toBeGreaterThanOrEqual(
        lightItem.caloriesPerMinute,
      );
      expect(heavyItem.caloriesPerSession).toBeGreaterThanOrEqual(
        lightItem.caloriesPerSession,
      );
    }

    const firstLight = light.exercises[0];
    const firstHeavy = heavy.exercises[0];
    expect(firstLight?.exercise.id).toBe('jalan_cepat');
    expect(firstLight?.caloriesPerMinute).toBe(5);
    expect(firstHeavy?.caloriesPerMinute).toBe(7);
  });

  it('estimasi nol saat berat tidak valid', () => {
    const summary = buildProgramSummary(mustProgram('jaga-seimbang'), 0);
    expect(
      summary.exercises.every(
        (item) =>
          item.caloriesPerMinute === 0 && item.caloriesPerSession === 0,
      ),
    ).toBe(true);
  });

  it('memeriksa kecocokan program dengan goal', () => {
    const program = mustProgram('turun-ringan');
    expect(isProgramForGoal(program, 'lose')).toBe(true);
    expect(isProgramForGoal(program, 'gain')).toBe(false);
    expect(isProgramForGoal(program, undefined)).toBe(false);
    expect(isProgramForGoal(undefined, 'lose')).toBe(false);
  });
});

describe('program: jadwal fleksibel, alternatif & progres parsial', () => {
  it('tiga program rumah berbeda per tujuan, 150 menit/minggu, tanpa alat, dan punya panduan terstruktur', () => {
    const lose = mustProgram('turun-di-rumah');
    const gain = mustProgram('naik-di-rumah');
    const maintain = mustProgram('jaga-di-rumah');

    expect(new Set([lose.judul, gain.judul, maintain.judul]).size).toBe(3);
    for (const prog of [lose, gain, maintain]) {
      expect(prog.sesiPerMinggu * prog.durasiSesiMenit).toBe(150);
      expect(prog.equipment).toContain('Tanpa alat');
      expect(prog.steps.some((step) => (step.guide?.length ?? 0) > 0)).toBe(true);
    }
  });

  it('menghitung progres parsial dan menerima olahraga alternatif (treadmill untuk jalan cepat)', () => {
    const now = new Date(2026, 11, 21, 9, 0, 0).getTime();
    const run = startProgram('turun-di-rumah', now, 1)!;
    const step0Key = `${run.id}.0`;

    // Sesi pertama 10 menit pakai lari_treadmill (alternatif sah dari jalan_cepat)
    const partial = programSchedule(run, [{
      id: 's1',
      exerciseId: 'lari_treadmill',
      programStep: step0Key,
      mode: 'timer',
      startedAt: now,
      endedAt: now + 600_000,
      durationSeconds: 600,
      calories: 70,
    }], now)!;

    expect(partial.steps[0]?.inProgress).toBe(true);
    expect(partial.steps[0]?.complete).toBe(false);
    expect(partial.steps[0]?.remaining).toBe(20);
    expect(partial.next?.key).toBe(step0Key);
    expect(currentProgramKey(run, [{
      id: 's1',
      exerciseId: 'lari_treadmill',
      programStep: step0Key,
      mode: 'timer',
      startedAt: now,
      endedAt: now + 600_000,
      durationSeconds: 600,
      calories: 70,
    }], 'lari_treadmill', step0Key)).toBe(step0Key);
  });

  it('mendukung tukar posisi dan ganti olahraga pada ProgramRun', () => {
    const now = new Date(2026, 11, 21, 9, 0, 0).getTime();
    const program = mustProgram('turun-di-rumah');
    const run = startProgram('turun-di-rumah', now, 1)!;

    const swapped = swapStepExercises(run, 0, 1, program);
    const swappedSchedule = programSchedule(swapped, [], now)!;
    expect(swappedSchedule.steps[0]?.exerciseId).toBe(program.steps[1]?.exerciseId);
    expect(swappedSchedule.steps[1]?.exerciseId).toBe(program.steps[0]?.exerciseId);

    const replaced = replaceStepExercise(run, 0, 'jalan_cepat', 'sepeda_statis', now);
    const replacedSchedule = programSchedule(replaced, [], now)!;
    expect(replacedSchedule.steps[0]?.exerciseId).toBe('sepeda_statis');
    expect(replaced.substitutions).toHaveLength(1);
  });

  it('mendeteksi konflik jadwal dan menawarkan pembaruan permanen setelah penggantian >= 2 kali', () => {
    const now = new Date(2026, 11, 21, 9, 0, 0).getTime();
    let run = startProgram('turun-di-rumah', now, 1)!;

    // Tidak konflik jika sesuai jadwal atau alternatif sah
    expect(detectProgramConflict(run, [], 'jalan_cepat', now)).toBeUndefined();
    expect(detectProgramConflict(run, [], 'lari_treadmill', now)).toBeUndefined();

    // Konflik jika memilih olahraga yang ada di slot berikutnya (calisthenics di step 1) -> ada swapCandidate
    const swapConflict = detectProgramConflict(run, [], 'calisthenics', now);
    expect(swapConflict).toBeDefined();
    expect(swapConflict?.swapCandidate?.index).toBe(1);

    // Konflik jika memilih olahraga di luar jadwal (sepeda_statis) -> tidak ada swapCandidate
    const shiftConflict = detectProgramConflict(run, [], 'sepeda_statis', now);
    expect(shiftConflict).toBeDefined();
    expect(shiftConflict?.swapCandidate).toBeUndefined();

    // Penggantian sama >= 2 kali memicu saran evolusi program
    run = replaceStepExercise(run, 0, 'jalan_cepat', 'sepeda_statis', now);
    expect(findRepeatedSubstitution(run)).toBeUndefined();
    run = replaceStepExercise(run, 2, 'jalan_cepat', 'sepeda_statis', now + 86_400_000);
    const evolved = findRepeatedSubstitution(run);
    expect(evolved).toBeDefined();
    expect(evolved?.toExerciseId).toBe('sepeda_statis');
    expect(evolved?.updatedProgram.exerciseIds).toContain('sepeda_statis');
  });
});
