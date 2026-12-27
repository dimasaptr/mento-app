import { describe, expect, it } from 'vitest';

import type { ProfileDraft, ProfileFormValues, UserProfile } from '@/types/profile';

import {
  DEFAULT_PROFILE_VALUES,
  parseNumberInput,
  profileFormValuesToProfile,
  profileToFormValues,
  profileValuesToDraft,
  validateProfileDraft,
} from './profileValidation';

const VALID_DRAFT: ProfileDraft = {
  tinggiCm: '170',
  beratKg: '60',
  targetKaloriHarian: '2000',
  targetMenitMingguan: '150',
  targetBeratKg: '',
};

describe('parseNumberInput', () => {
  it('mengembalikan undefined untuk input kosong atau tidak valid', () => {
    expect(parseNumberInput('')).toBeUndefined();
    expect(parseNumberInput('   ')).toBeUndefined();
    expect(parseNumberInput('abc')).toBeUndefined();
    expect(parseNumberInput('12abc')).toBeUndefined();
  });

  it('menerima desimal koma, titik, dan pemisah ribuan', () => {
    expect(parseNumberInput('72,5')).toBe(72.5);
    expect(parseNumberInput('72.5')).toBe(72.5);
    expect(parseNumberInput('1.234,5')).toBe(1234.5);
    expect(parseNumberInput('2 000')).toBe(2000);
  });
});

describe('validateProfileDraft', () => {
  it('memulai dengan profil kosong dan hanya target mingguan', () => {
    const draft = profileValuesToDraft(DEFAULT_PROFILE_VALUES);
    expect(draft).toEqual({ ...VALID_DRAFT, tinggiCm: '', beratKg: '', targetKaloriHarian: '' });
    expect(validateProfileDraft(draft).valid).toBe(false);
    const result = validateProfileDraft({ ...draft, tinggiCm: '170', beratKg: '60' });
    expect(result.values?.targetMenitMingguan).toBe(150);
    expect(result.values?.targetKaloriHarian).toBeUndefined();
    expect(validateProfileDraft({ ...VALID_DRAFT, targetKaloriHarian: '200' }).valid).toBe(true);
  });

  it('menolak field wajib yang kosong atau bukan angka', () => {
    const result = validateProfileDraft({
      tinggiCm: '',
      beratKg: 'x',
      targetKaloriHarian: ' ',
      targetMenitMingguan: '',
      targetBeratKg: '',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.tinggiCm).toBeDefined();
    expect(result.errors.beratKg).toBeDefined();
    expect(result.errors.targetKaloriHarian).toBeUndefined();
    expect(result.errors.targetMenitMingguan).toBeDefined();
    expect(result.values).toBeUndefined();
  });

  it('menolak angka di luar rentang wajar', () => {
    const result = validateProfileDraft({
      ...VALID_DRAFT,
      tinggiCm: '99',
      beratKg: '301',
      targetKaloriHarian: '0',
      targetMenitMingguan: '149',
    });

    expect(result.valid).toBe(false);
    expect(result.errors.tinggiCm).toContain('100–250');
    expect(result.errors.beratKg).toContain('25–300');
    expect(result.errors.targetKaloriHarian).toContain('1–10.000');
    expect(result.errors.targetMenitMingguan).toContain('150');
  });

  it('goal dan target berat boleh dilewati', () => {
    const result = validateProfileDraft(
      { ...VALID_DRAFT, targetBeratKg: '55' },
      { goal: undefined },
    );

    expect(result.valid).toBe(true);
    expect(result.values?.goal).toBeUndefined();
    expect(result.values?.targetBeratKg).toBeUndefined();
  });

  it('menerima goal tanpa target berat dan tanpa program', () => {
    const result = validateProfileDraft(VALID_DRAFT, { goal: 'lose' });

    expect(result.valid).toBe(true);
    expect(result.values).toMatchObject({ goal: 'lose' });
    expect(result.values?.targetBeratKg).toBeUndefined();
    expect(result.values?.programId).toBeUndefined();
  });

  it('menolak target berat yang tidak searah dengan goal', () => {
    const result = validateProfileDraft(
      { ...VALID_DRAFT, targetBeratKg: '65' },
      { goal: 'lose' },
    );

    expect(result.valid).toBe(false);
    expect(result.errors.targetBeratKg).toContain('lebih rendah');
  });

  it('menerima target berat searah dan memberi estimasi tanpa error', () => {
    const result = validateProfileDraft(
      { ...VALID_DRAFT, targetBeratKg: '55' },
      { goal: 'lose', programId: 'turun-ringan' },
    );

    expect(result.valid).toBe(true);
    expect(result.values).toMatchObject({
      goal: 'lose',
      targetBeratKg: 55,
      programId: 'turun-ringan',
    });
    expect(result.errors).toEqual({});
  });

  it('menolak program yang tidak sesuai goal atau tidak ada', () => {
    const mismatch = validateProfileDraft(VALID_DRAFT, {
      goal: 'lose',
      programId: 'naik-hybrid',
    });
    const missing = validateProfileDraft(VALID_DRAFT, {
      goal: 'lose',
      programId: 'tidak-ada',
    });

    expect(mismatch.valid).toBe(false);
    expect(mismatch.errors.programId).toBeDefined();
    expect(missing.valid).toBe(false);
    expect(missing.errors.programId).toBeDefined();
  });

  it('menolak target berat bukan angka saat goal dipilih', () => {
    const result = validateProfileDraft(
      { ...VALID_DRAFT, targetBeratKg: 'dua puluh' },
      { goal: 'gain' },
    );

    expect(result.valid).toBe(false);
    expect(result.errors.targetBeratKg).toContain('angka');
  });
});

describe('konversi profil', () => {
  it('form values ke profil memakai default tema dan onboarding', () => {
    const values: ProfileFormValues = {
      tinggiCm: 165,
      beratKg: 58,
      targetKaloriHarian: 1900,
      targetMenitMingguan: 180,
      goal: 'maintain',
      programId: 'jaga-seimbang',
    };

    expect(profileFormValuesToProfile(values)).toMatchObject({
      ...values,
      themeMode: 'dark',
      onboardingDone: true,
    });
    expect(
      profileFormValuesToProfile(values, {
        themeMode: 'light',
        onboardingDone: false,
      }),
    ).toMatchObject({ themeMode: 'light', onboardingDone: false });
  });

  it('profil ke form values dan draft mempertahankan nilai opsional', () => {
    const profile: UserProfile = {
      tinggiCm: 165,
      beratKg: 58,
      targetKaloriHarian: 1900,
      targetMenitMingguan: 180,
      goal: 'gain',
      targetBeratKg: 62,
      programId: 'naik-di-rumah',
      themeMode: 'light',
      onboardingDone: true,
    };

    const formValues = profileToFormValues(profile);
    expect(formValues).toEqual({
      tinggiCm: 165,
      beratKg: 58,
      targetKaloriHarian: 1900,
      targetMenitMingguan: 180,
      goal: 'gain',
      targetBeratKg: 62,
      programId: 'naik-di-rumah',
    });

    expect(profileValuesToDraft(formValues)).toEqual({
      tinggiCm: '165',
      beratKg: '58',
      targetKaloriHarian: '1900',
      targetMenitMingguan: '180',
      targetBeratKg: '62',
    });
    expect(profileValuesToDraft({})).toEqual({
      tinggiCm: '',
      beratKg: '',
      targetKaloriHarian: '',
      targetMenitMingguan: '',
      targetBeratKg: '',
    });
  });
});
