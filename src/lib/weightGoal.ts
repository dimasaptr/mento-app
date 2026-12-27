import type {
  BmiCategory,
  EstimatedWeeks,
  HealthyWeightRange,
  WeightDirection,
  WeightTargetInput,
  WeightTargetValidation,
} from '@/types/weightGoal';

export const BASELINE_WEEKLY_MINUTES = 150;
export const WEIGHT_DISCLAIMER =
  'Informasi target berat bersifat indikatif, bukan diagnosis medis. Konsultasikan dengan tenaga kesehatan atau ahli gizi.';

const LOSE_RATE_MAX = 1;
const LOSE_RATE_MIN = 0.25;
const GAIN_RATE_MAX = 0.5;
const GAIN_RATE_MIN = 0.25;

export function calcBmi(beratKg: number, tinggiCm: number): number {
  if (
    !Number.isFinite(beratKg) ||
    !Number.isFinite(tinggiCm) ||
    beratKg <= 0 ||
    tinggiCm <= 0
  ) {
    return 0;
  }
  const tinggiM = tinggiCm / 100;
  return beratKg / (tinggiM * tinggiM);
}

export function classifyBmi(bmi: number): BmiCategory {
  if (!Number.isFinite(bmi) || bmi < 18.5) {
    return 'kurang';
  }
  if (bmi < 23) {
    return 'ideal';
  }
  if (bmi < 25) {
    return 'kelebihan';
  }
  return 'obesitas';
}

export function getHealthyWeightRange(tinggiCm: number): HealthyWeightRange {
  if (!Number.isFinite(tinggiCm) || tinggiCm <= 0) {
    return { minKg: 0, maxKg: 0 };
  }
  const tinggiM = tinggiCm / 100;
  return {
    minKg: 18.5 * tinggiM * tinggiM,
    maxKg: 22.9 * tinggiM * tinggiM,
  };
}

function formatKg(value: number): string {
  return value.toFixed(1);
}

export function estimateWeightGoalWeeks(
  direction: WeightDirection,
  differenceKg: number,
): EstimatedWeeks | undefined {
  if (direction === 'tetap' || differenceKg <= 0) {
    return undefined;
  }

  const fastRate = direction === 'turun' ? LOSE_RATE_MAX : GAIN_RATE_MAX;
  const slowRate = direction === 'turun' ? LOSE_RATE_MIN : GAIN_RATE_MIN;

  return {
    min: Math.ceil(differenceKg / fastRate),
    max: Math.ceil(differenceKg / slowRate),
  };
}

export function validateWeightTarget(
  input: WeightTargetInput,
): WeightTargetValidation {
  const warnings: string[] = [];
  const bmi = calcBmi(input.beratKg, input.tinggiCm);
  const bmiCategory = classifyBmi(bmi);
  const healthyRange = getHealthyWeightRange(input.tinggiCm);
  const bodyValid =
    Number.isFinite(input.beratKg) &&
    Number.isFinite(input.tinggiCm) &&
    input.beratKg > 0 &&
    input.tinggiCm > 0;

  let valid = bodyValid;
  let targetDirection: WeightDirection | undefined;
  let estimatedWeeks: EstimatedWeeks | undefined;

  if (!bodyValid) {
    warnings.push('Tinggi dan berat badan perlu diisi dengan angka yang valid.');
  }

  if (bodyValid && input.goal === 'lose' && bmi < 18.5) {
    warnings.push(
      'BMI saat ini sudah kurang; fokus pada pola makan bergizi dan konsultasikan sebelum menurunkan berat lagi.',
    );
  }

  if (input.targetBeratKg !== undefined) {
    if (!Number.isFinite(input.targetBeratKg) || input.targetBeratKg <= 0) {
      valid = false;
      warnings.push('Target berat badan tidak valid.');
    } else if (bodyValid) {
      const difference = input.targetBeratKg - input.beratKg;
      targetDirection =
        difference < 0 ? 'turun' : difference > 0 ? 'naik' : 'tetap';

      if (input.goal === 'lose' && difference >= 0) {
        valid = false;
        warnings.push('Target turun harus lebih rendah dari berat saat ini.');
      }
      if (input.goal === 'gain' && difference <= 0) {
        valid = false;
        warnings.push('Target naik harus lebih tinggi dari berat saat ini.');
      }
      if (input.goal === 'maintain' && difference !== 0) {
        warnings.push(
          'Untuk goal jaga, target idealnya sama dengan berat saat ini.',
        );
      }

      if (
        input.targetBeratKg < healthyRange.minKg ||
        input.targetBeratKg > healthyRange.maxKg
      ) {
        warnings.push(
          `Target berada di luar rentang berat sehat indikatif ${formatKg(healthyRange.minKg)}–${formatKg(healthyRange.maxKg)} kg.`,
        );
      }

      const directionAllowed =
        input.goal === undefined ||
        (input.goal === 'lose' && targetDirection === 'turun') ||
        (input.goal === 'gain' && targetDirection === 'naik');

      if (valid && directionAllowed && targetDirection !== 'tetap') {
        estimatedWeeks = estimateWeightGoalWeeks(
          targetDirection,
          Math.abs(difference),
        );

        if (estimatedWeeks !== undefined && estimatedWeeks.max > 52) {
          warnings.push(
            'Perubahan target cukup besar; pertimbangkan target bertahap dan konsultasi ahli gizi.',
          );
        }
      }
    }
  }

  return {
    valid,
    bmi,
    bmiCategory,
    healthyRange,
    targetDirection,
    estimatedWeeks,
    warnings,
  };
}
