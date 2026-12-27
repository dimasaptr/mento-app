import { describe, expect, it } from 'vitest';

import {
  PROGRAMS,
  getProgramById,
  getProgramOptions,
  getRecommendedExerciseIds,
} from '@/data/programs';
import { getExerciseById } from '@/data/exercises';
import {
  BASELINE_WEEKLY_MINUTES,
  WEIGHT_DISCLAIMER,
  calcBmi,
  classifyBmi,
  estimateWeightGoalWeeks,
  getHealthyWeightRange,
  validateWeightTarget,
} from '@/lib/weightGoal';

const PROFILE = { tinggiCm: 170, beratKg: 70 };

describe('calcBmi', () => {
  it('menghitung BMI dari berat dan tinggi', () => {
    expect(calcBmi(70, 170)).toBeCloseTo(24.22145, 4);
    expect(calcBmi(60, 170)).toBeCloseTo(20.76125, 4);
  });

  it('mengembalikan nol untuk input tidak valid', () => {
    expect(calcBmi(0, 170)).toBe(0);
    expect(calcBmi(70, 0)).toBe(0);
    expect(calcBmi(-70, 170)).toBe(0);
    expect(calcBmi(70, Number.NaN)).toBe(0);
  });
});

describe('classifyBmi', () => {
  it('memakai batas Asia-Pasifik', () => {
    expect(classifyBmi(18.49)).toBe('kurang');
    expect(classifyBmi(18.5)).toBe('ideal');
    expect(classifyBmi(22.99)).toBe('ideal');
    expect(classifyBmi(23)).toBe('kelebihan');
    expect(classifyBmi(24.99)).toBe('kelebihan');
    expect(classifyBmi(25)).toBe('obesitas');
  });
});

describe('getHealthyWeightRange', () => {
  it('menghitung rentang BMI 18.5–22.9', () => {
    const range = getHealthyWeightRange(170);

    expect(range.minKg).toBeCloseTo(18.5 * 1.7 * 1.7, 6);
    expect(range.maxKg).toBeCloseTo(22.9 * 1.7 * 1.7, 6);
  });

  it('mengembalikan nol untuk tinggi tidak valid', () => {
    expect(getHealthyWeightRange(0)).toEqual({ minKg: 0, maxKg: 0 });
  });
});

describe('validateWeightTarget', () => {
  it('target dan goal kosong tetap valid', () => {
    const result = validateWeightTarget(PROFILE);

    expect(result.valid).toBe(true);
    expect(result.bmiCategory).toBe('kelebihan');
    expect(result.warnings).toEqual([]);
    expect(result.targetDirection).toBeUndefined();
    expect(result.estimatedWeeks).toBeUndefined();
  });

  it('goal boleh dipilih tanpa target', () => {
    const result = validateWeightTarget({ ...PROFILE, goal: 'lose' });

    expect(result.valid).toBe(true);
    expect(result.estimatedWeeks).toBeUndefined();
    expect(result.warnings).toEqual([]);
  });

  it('target turun yang valid menghasilkan estimasi minggu', () => {
    const result = validateWeightTarget({
      ...PROFILE,
      goal: 'lose',
      targetBeratKg: 65,
    });

    expect(result.valid).toBe(true);
    expect(result.targetDirection).toBe('turun');
    expect(result.estimatedWeeks).toEqual({ min: 5, max: 20 });
    expect(result.warnings).toEqual([]);
  });

  it('target naik yang valid memakai laju 0.25–0.5 kg per minggu', () => {
    const result = validateWeightTarget({
      tinggiCm: 170,
      beratKg: 60,
      goal: 'gain',
      targetBeratKg: 65,
    });

    expect(result.valid).toBe(true);
    expect(result.targetDirection).toBe('naik');
    expect(result.estimatedWeeks).toEqual({ min: 10, max: 20 });
  });

  it('target tanpa goal tetap diestimasi dari arah perubahan', () => {
    const result = validateWeightTarget({
      ...PROFILE,
      targetBeratKg: 65,
    });

    expect(result.valid).toBe(true);
    expect(result.targetDirection).toBe('turun');
    expect(result.estimatedWeeks).toEqual({ min: 5, max: 20 });
  });

  it('goal lose dengan target lebih tinggi tidak valid', () => {
    const result = validateWeightTarget({
      ...PROFILE,
      goal: 'lose',
      targetBeratKg: 75,
    });

    expect(result.valid).toBe(false);
    expect(result.targetDirection).toBe('naik');
    expect(result.estimatedWeeks).toBeUndefined();
    expect(result.warnings.join(' ')).toContain('lebih rendah');
  });

  it('goal gain dengan target lebih rendah tidak valid', () => {
    const result = validateWeightTarget({
      tinggiCm: 170,
      beratKg: 60,
      goal: 'gain',
      targetBeratKg: 55,
    });

    expect(result.valid).toBe(false);
    expect(result.warnings.join(' ')).toContain('lebih tinggi');
  });

  it('target di luar rentang sehat memberi peringatan tanpa invalidasi', () => {
    const result = validateWeightTarget({
      ...PROFILE,
      goal: 'lose',
      targetBeratKg: 50,
    });

    expect(result.valid).toBe(true);
    expect(result.warnings.join(' ')).toContain('di luar rentang');
    expect(result.warnings.join(' ')).toContain('target bertahap');
  });

  it('goal lose saat BMI sudah kurang memberi peringatan', () => {
    const result = validateWeightTarget({
      tinggiCm: 170,
      beratKg: 52,
      goal: 'lose',
      targetBeratKg: 50,
    });

    expect(result.valid).toBe(true);
    expect(result.bmiCategory).toBe('kurang');
    expect(result.warnings.join(' ')).toContain('BMI saat ini sudah kurang');
  });

  it('goal maintain dengan target berbeda memberi peringatan tanpa estimasi', () => {
    const result = validateWeightTarget({
      tinggiCm: 170,
      beratKg: 60,
      goal: 'maintain',
      targetBeratKg: 58,
    });

    expect(result.valid).toBe(true);
    expect(result.targetDirection).toBe('turun');
    expect(result.estimatedWeeks).toBeUndefined();
    expect(result.warnings.join(' ')).toContain('goal jaga');
  });

  it('input tinggi/berat tidak valid ditolak', () => {
    const result = validateWeightTarget({
      tinggiCm: 0,
      beratKg: 70,
      targetBeratKg: 65,
    });

    expect(result.valid).toBe(false);
    expect(result.bmi).toBe(0);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('target tidak valid ditolak', () => {
    const zero = validateWeightTarget({ ...PROFILE, targetBeratKg: 0 });
    const notNumber = validateWeightTarget({
      ...PROFILE,
      targetBeratKg: Number.NaN,
    });

    expect(zero.valid).toBe(false);
    expect(notNumber.valid).toBe(false);
  });

  it('baseline 150 menit dan disclaimer tersedia', () => {
    expect(BASELINE_WEEKLY_MINUTES).toBe(150);
    expect(WEIGHT_DISCLAIMER).toContain('Konsultasikan');
  });
});

describe('estimateWeightGoalWeeks', () => {
  it('menghasilkan rentang minggu untuk turun dan naik', () => {
    expect(estimateWeightGoalWeeks('turun', 5)).toEqual({ min: 5, max: 20 });
    expect(estimateWeightGoalWeeks('naik', 5)).toEqual({ min: 10, max: 20 });
  });

  it('mengembalikan undefined untuk arah tetap atau selisih nol', () => {
    expect(estimateWeightGoalWeeks('tetap', 5)).toBeUndefined();
    expect(estimateWeightGoalWeeks('turun', 0)).toBeUndefined();
  });
});

describe('program', () => {
  it('menawarkan program rumah untuk setiap tujuan dengan id unik', () => {
    expect(PROGRAMS).toHaveLength(11);
    expect(new Set(PROGRAMS.map((program) => program.id)).size).toBe(PROGRAMS.length);
    for (const goal of ['lose', 'maintain', 'gain'] as const) {
      const home = getProgramOptions(goal).find((p) => p.id.endsWith('-di-rumah'))!;
      expect(home.steps.map((step) => step.day)).toEqual([0, 1, 2, 4, 5]);
      expect(home.steps.every((step) => getExerciseById(step.exerciseId)?.equipment.includes('Tanpa alat'))).toBe(true);
    }
  });

  it('setiap program punya 5 olahraga valid dan metadata lengkap', () => {
    for (const program of PROGRAMS) {
      expect(program.exerciseIds, program.id).toHaveLength(5);
      expect(new Set(program.exerciseIds).size, program.id).toBe(5);
      for (const exerciseId of program.exerciseIds) {
        expect(getExerciseById(exerciseId), `${program.id}:${exerciseId}`)
          .toBeDefined();
      }
      expect(program.judul.length, program.id).toBeGreaterThan(0);
      expect(program.deskripsi.length, program.id).toBeGreaterThan(0);
      expect(program.catatan.length, program.id).toBeGreaterThan(0);
      expect(program.sesiPerMinggu, program.id).toBeGreaterThanOrEqual(3);
      expect(program.sesiPerMinggu, program.id).toBeLessThanOrEqual(5);
      expect(program.steps).toHaveLength(program.sesiPerMinggu);
      for (const step of program.steps) expect(program.exerciseIds).toContain(step.exerciseId);
      expect(program.durasiSesiMenit, program.id).toBeGreaterThanOrEqual(30);
      expect(program.durasiSesiMenit, program.id).toBeLessThanOrEqual(45);
      expect(['ringan', 'sedang', 'tinggi']).toContain(program.intensitas);
    }
  });

  it('getProgramOptions mengembalikan varian sesuai goal', () => {
    expect(getProgramOptions('lose')).toHaveLength(4);
    expect(getProgramOptions('lose').every((program) => program.goal === 'lose'))
      .toBe(true);
    expect(getProgramOptions('gain')).toHaveLength(3);
    expect(getProgramOptions('maintain')).toHaveLength(4);
    expect(getProgramOptions()).toEqual([]);
  });

  it('getProgramById menemukan program dan undefined untuk id asing', () => {
    expect(getProgramById('turun-ringan')?.judul).toBe('Jalan, Sepeda, dan Renang');
    expect(getProgramById('tidak-ada')).toBeUndefined();
  });

  it('rekomendasi olahraga unik dan semuanya ada di katalog', () => {
    const ids = getRecommendedExerciseIds('lose');

    expect(ids.length).toBeGreaterThanOrEqual(5);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('jalan_cepat');
    expect(ids).toContain('renang_gaya_bebas');
    for (const id of ids) {
      expect(getExerciseById(id)).toBeDefined();
    }
    expect(getRecommendedExerciseIds()).toEqual([]);
  });
});
