import { describe, expect, it } from 'vitest';

import {
  EXERCISES,
  EXERCISE_CATEGORIES,
  MET_REFERENCE,
  getExerciseById,
  getExercisesByCategory,
} from '@/data/exercises';
import type { ExerciseCategory, ExerciseTag } from '@/types/exercise';

const EXPECTED_CATEGORY_COUNTS: Record<ExerciseCategory, number> = {
  lari_jalan: 7,
  gym: 8,
  kardio: 10,
  renang_air: 5,
  mind_body: 7,
  bola_raket: 12,
  bela_diri: 9,
  outdoor_rekreasi: 7,
};

const VALID_TAGS: ExerciseTag[] = ['lari', 'jalan', 'pilates'];


describe('katalog olahraga', () => {
  it('berisi tepat 65 olahraga dengan id unik dan nama unik', () => {
    expect(EXERCISES).toHaveLength(65);

    const ids = EXERCISES.map((exercise) => exercise.id);
    const names = EXERCISES.map((exercise) => exercise.nama);

    expect(new Set(ids).size).toBe(EXERCISES.length);
    expect(new Set(names).size).toBe(EXERCISES.length);
    expect(ids.every((id) => /^[a-z0-9_]+$/.test(id))).toBe(true);
  });

  it('memiliki 8 kategori dengan jumlah item sesuai spesifikasi', () => {
    expect(EXERCISE_CATEGORIES).toHaveLength(8);
    expect(new Set(EXERCISE_CATEGORIES.map((category) => category.id)).size).toBe(
      8,
    );

    for (const [category, expected] of Object.entries(
      EXPECTED_CATEGORY_COUNTS,
    ) as [ExerciseCategory, number][]) {
      const items = EXERCISES.filter(
        (exercise) => exercise.kategori === category,
      );
      expect(items, category).toHaveLength(expected);
      expect(getExercisesByCategory(category)).toHaveLength(expected);
    }
  });

  it('setiap kategori di data memiliki metadata dan setiap metadata dipakai', () => {
    const categoryIds = new Set(
      EXERCISE_CATEGORIES.map((category) => category.id),
    );
    const usedCategories = new Set(
      EXERCISES.map((exercise) => exercise.kategori),
    );

    expect(usedCategories.size).toBe(EXERCISE_CATEGORIES.length);
    for (const category of usedCategories) {
      expect(categoryIds.has(category)).toBe(true);
    }
    for (const category of EXERCISE_CATEGORIES) {
      expect(category.label.length).toBeGreaterThan(0);
      expect(category.icon.length).toBeGreaterThan(0);
    }
  });

  it('memiliki MET, ikon, fokus, dan tips pemulihan yang valid', () => {
    for (const exercise of EXERCISES) {
      expect(Number.isFinite(exercise.met), exercise.id).toBe(true);
      expect(exercise.met, exercise.id).toBeGreaterThan(0);
      expect(exercise.ikon.length, exercise.id).toBeGreaterThan(0);
      expect(exercise.fokus.length, exercise.id).toBeGreaterThan(0);
      expect(exercise.tipsPemulihan.length, exercise.id).toBeGreaterThanOrEqual(
        2,
      );
      expect(
        exercise.tipsPemulihan.every((tip) => tip.trim().length > 0),
        exercise.id,
      ).toBe(true);
    }
  });

  it('memberi tingkat, lokasi dan alat untuk semua olahraga', () => {
    for (const exercise of EXERCISES) {
      expect(['Pemula', 'Menengah', 'Lanjutan']).toContain(exercise.difficulty);
      expect(exercise.locations.length).toBeGreaterThan(0);
      expect(exercise.equipment.length).toBeGreaterThan(0);
      if (exercise.kategori === 'gym') expect(exercise.strengthGroups?.length).toBeGreaterThan(0);
    }
  });

  it('tag hanya berisi nilai valid dan ditempatkan pada kategori tepat', () => {
    for (const exercise of EXERCISES) {
      for (const tag of exercise.tags ?? []) {
        expect(VALID_TAGS).toContain(tag);
        if (tag === 'lari' || tag === 'jalan') {
          expect(exercise.kategori, exercise.id).toBe('lari_jalan');
        }
        if (tag === 'pilates') {
          expect(exercise.kategori, exercise.id).toBe('mind_body');
        }
      }
    }

    expect(EXERCISES.filter((exercise) => exercise.tags?.includes('lari'))).toHaveLength(
      5,
    );
    expect(EXERCISES.filter((exercise) => exercise.tags?.includes('jalan'))).toHaveLength(
      2,
    );
    expect(
      EXERCISES.filter((exercise) => exercise.tags?.includes('pilates')),
    ).toHaveLength(2);
  });

  it('yoga memiliki empat sub-opsi dan tidak dipecah menjadi item terpisah', () => {
    const yoga = getExerciseById('yoga');
    expect(yoga?.subOptions).toEqual(['Hatha', 'Vinyasa', 'Power', 'Yin']);
    expect(EXERCISES.filter((exercise) => exercise.nama === 'Yoga')).toHaveLength(
      1,
    );
  });

  it('mendukung pencarian berdasarkan id', () => {
    expect(getExerciseById('lari_outdoor')?.nama).toBe('Lari Outdoor');
    expect(getExerciseById('tidak_ada')).toBeUndefined();
  });

  it('mencatat referensi MET', () => {
    expect(MET_REFERENCE).toContain('Compendium');
  });
});
