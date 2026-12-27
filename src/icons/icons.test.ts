import { expect, it } from 'vitest';

import { getExerciseById } from '@/data/exercises';

import { icons } from './icons.json';

it('memetakan tiap ikon ke olahraga yang ada tanpa tumpang tindih', () => {
  const exerciseIds = icons.flatMap((icon) => icon.tags);
  expect(new Set(exerciseIds).size).toBe(exerciseIds.length);
  for (const id of exerciseIds) expect(getExerciseById(id), id).toBeDefined();
  for (const icon of icons) {
    expect(icon.tags.length).toBeGreaterThan(0);
    expect(icon.shapes.length).toBeGreaterThan(0);
    for (const shape of icon.shapes) {
      expect(['circle', 'path']).toContain(shape.type);
    }
  }
});
