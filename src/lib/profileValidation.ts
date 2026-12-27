import { getProgramById } from '@/data/programs';
import { validateWeightTarget } from '@/lib/weightGoal';
import type {
  ProfileDraft,
  ProfileFormValues,
  UserProfile,
} from '@/types/profile';
import type { WeightGoal } from '@/types/weightGoal';

export const PROFILE_LIMITS = {
  tinggiCm: { min: 100, max: 250 },
  beratKg: { min: 25, max: 300 },
  targetKaloriHarian: { min: 1, max: 10000 },
  targetMenitMingguan: { min: 150, max: 3000 },
  targetBeratKg: { min: 25, max: 300 },
} as const;

export const DEFAULT_PROFILE_VALUES: Partial<ProfileFormValues> = {
  targetMenitMingguan: 150,
};

export type ProfileField =
  | 'tinggiCm'
  | 'beratKg'
  | 'targetKaloriHarian'
  | 'targetMenitMingguan'
  | 'targetBeratKg'
  | 'programId';

export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;

export interface ProfileDraftOptions {
  goal?: WeightGoal;
  programId?: string;
}

export interface ProfileDraftValidation {
  valid: boolean;
  errors: ProfileFieldErrors;
  warnings: string[];
  values?: ProfileFormValues;
}

export function parseNumberInput(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }

  let normalized = trimmed.replace(/\s/g, '');
  if (normalized.includes(',') && normalized.includes('.')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = normalized.replace(',', '.');
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function isInRange(value: number, range: { min: number; max: number }): boolean {
  return value >= range.min && value <= range.max;
}

export function profileFormValuesToProfile(
  values: ProfileFormValues,
  options: { themeMode?: UserProfile['themeMode']; onboardingDone?: boolean } = {},
): UserProfile {
  return {
    tinggiCm: values.tinggiCm,
    beratKg: values.beratKg,
    targetKaloriHarian: values.targetKaloriHarian,
    targetMenitMingguan: values.targetMenitMingguan,
    goal: values.goal,
    targetBeratKg: values.targetBeratKg,
    programId: values.programId,
    themeMode: options.themeMode ?? 'dark',
    onboardingDone: options.onboardingDone ?? true,
  };
}

export function profileToFormValues(profile: UserProfile): ProfileFormValues {
  return {
    tinggiCm: profile.tinggiCm,
    beratKg: profile.beratKg,
    targetKaloriHarian: profile.targetKaloriHarian,
    targetMenitMingguan: profile.targetMenitMingguan,
    goal: profile.goal,
    targetBeratKg: profile.targetBeratKg,
    programId: profile.programId,
  };
}

export function profileValuesToDraft(
  values: Partial<ProfileFormValues>,
): ProfileDraft {
  return {
    tinggiCm: values.tinggiCm === undefined ? '' : String(values.tinggiCm),
    beratKg: values.beratKg === undefined ? '' : String(values.beratKg),
    targetKaloriHarian:
      values.targetKaloriHarian === undefined
        ? ''
        : String(values.targetKaloriHarian),
    targetMenitMingguan:
      values.targetMenitMingguan === undefined
        ? ''
        : String(values.targetMenitMingguan),
    targetBeratKg:
      values.targetBeratKg === undefined ? '' : String(values.targetBeratKg),
  };
}

export function validateProfileDraft(
  draft: ProfileDraft,
  options: ProfileDraftOptions = {},
): ProfileDraftValidation {
  const errors: ProfileFieldErrors = {};
  const warnings: string[] = [];

  const tinggiCm = parseNumberInput(draft.tinggiCm);
  if (tinggiCm === undefined) {
    errors.tinggiCm = 'Tinggi badan wajib diisi.';
  } else if (!isInRange(tinggiCm, PROFILE_LIMITS.tinggiCm)) {
    errors.tinggiCm = 'Tinggi badan harus 100–250 cm.';
  }

  const beratKg = parseNumberInput(draft.beratKg);
  if (beratKg === undefined) {
    errors.beratKg = 'Berat badan wajib diisi.';
  } else if (!isInRange(beratKg, PROFILE_LIMITS.beratKg)) {
    errors.beratKg = 'Berat badan harus 25–300 kg.';
  }

  const targetKaloriHarian = parseNumberInput(draft.targetKaloriHarian);
  if (draft.targetKaloriHarian.trim() && (
    targetKaloriHarian === undefined || !Number.isInteger(targetKaloriHarian) ||
    !isInRange(targetKaloriHarian, PROFILE_LIMITS.targetKaloriHarian)
  )) {
    errors.targetKaloriHarian = 'Isi 1–10.000 kkal atau kosongkan untuk menonaktifkan target.';
  }

  const targetMenitMingguan = parseNumberInput(draft.targetMenitMingguan);
  if (targetMenitMingguan === undefined) {
    errors.targetMenitMingguan = 'Target mingguan wajib diisi.';
  } else if (
    !Number.isInteger(targetMenitMingguan) || !isInRange(targetMenitMingguan, PROFILE_LIMITS.targetMenitMingguan)
  ) {
    errors.targetMenitMingguan = 'Isi 150–3.000 menit tanpa desimal.';
  }

  let targetBeratKg: number | undefined;
  if (options.goal !== undefined) {
    const targetDraft = draft.targetBeratKg.trim();
    if (targetDraft.length > 0) {
      targetBeratKg = parseNumberInput(targetDraft);
      if (targetBeratKg === undefined) {
        errors.targetBeratKg = 'Target berat harus berupa angka.';
      } else if (!isInRange(targetBeratKg, PROFILE_LIMITS.targetBeratKg)) {
        errors.targetBeratKg = 'Target berat harus 25–300 kg.';
      }
    }
  }

  if (options.programId !== undefined) {
    const program = getProgramById(options.programId);
    if (program === undefined) {
      errors.programId = 'Program tidak ditemukan.';
    } else if (options.goal === undefined) {
      errors.programId = 'Program membutuhkan tujuan yang dipilih.';
    } else if (program.goal !== options.goal) {
      errors.programId = 'Program tidak sesuai dengan tujuan.';
    }
  }

  if (tinggiCm !== undefined && beratKg !== undefined) {
    const weightResult = validateWeightTarget({
      tinggiCm,
      beratKg,
      goal: options.goal,
      targetBeratKg,
    });

    if (targetBeratKg !== undefined && !weightResult.valid) {
      errors.targetBeratKg =
        weightResult.warnings.join(' ') ||
        'Target berat tidak sesuai dengan tujuan.';
    } else {
      warnings.push(...weightResult.warnings);
    }
  }

  const valid = Object.keys(errors).length === 0;
  const values =
    valid &&
    tinggiCm !== undefined &&
    beratKg !== undefined &&
    targetMenitMingguan !== undefined
      ? {
          tinggiCm,
          beratKg,
          targetKaloriHarian,
          targetMenitMingguan,
          goal: options.goal,
          targetBeratKg,
          programId: options.goal === undefined ? undefined : options.programId,
        }
      : undefined;

  return { valid, errors, warnings, values };
}
