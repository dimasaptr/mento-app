import { describe, expect, it } from 'vitest';

import {
  calcCalories,
  calcCaloriesPerMinute,
  roundCalories,
} from '@/lib/calories';

describe('calcCalories', () => {
  it('menghitung rumus MET x 3,5 x berat / 200 x menit', () => {
    expect(calcCalories(8, 70, 30 * 60)).toBeCloseTo(294, 6);
    expect(calcCalories(3.5, 60, 60 * 60)).toBeCloseTo(220.5, 6);
  });

  it('mendukung durasi pecahan menit', () => {
    expect(calcCalories(8, 70, 90)).toBeCloseTo(14.7, 6);
  });

  it('nol detik menghasilkan nol kalori', () => {
    expect(calcCalories(8, 70, 0)).toBe(0);
  });

  it('detik ke-59 dan ke-60 mengikuti rumus tanpa pembulatan dini', () => {
    const perSecond = calcCalories(8, 70, 1);
    expect(calcCalories(8, 70, 59)).toBeCloseTo(perSecond * 59, 6);
    expect(calcCalories(8, 70, 60)).toBeCloseTo(perSecond * 60, 6);
    expect(calcCalories(8, 70, 59)).toBeLessThan(calcCalories(8, 70, 60));
  });

  it('MET tinggi dan rendah tetap proporsional', () => {
    const low = calcCalories(2.3, 55, 45 * 60);
    const high = calcCalories(11.8, 55, 45 * 60);
    expect(high).toBeGreaterThan(low);
    expect(high / low).toBeCloseTo(11.8 / 2.3, 6);
  });

  it('input tidak valid dijaga menjadi nol', () => {
    expect(calcCalories(0, 70, 60)).toBe(0);
    expect(calcCalories(8, 0, 60)).toBe(0);
    expect(calcCalories(-8, 70, 60)).toBe(0);
    expect(calcCalories(8, -70, 60)).toBe(0);
    expect(calcCalories(8, 70, -60)).toBe(0);
    expect(calcCalories(Number.NaN, 70, 60)).toBe(0);
  });
});

describe('calcCaloriesPerMinute', () => {
  it('setara dengan calcCalories selama 60 detik', () => {
    expect(calcCaloriesPerMinute(8, 70)).toBeCloseTo(
      calcCalories(8, 70, 60),
      10,
    );
    expect(calcCaloriesPerMinute(8, 70)).toBeCloseTo(9.8, 6);
    expect(calcCaloriesPerMinute(9.8, 70)).toBeCloseTo(12.005, 6);
  });
});

describe('roundCalories', () => {
  it('membulatkan ke bilangan bulat terdekat', () => {
    expect(roundCalories(0)).toBe(0);
    expect(roundCalories(14.7)).toBe(15);
    expect(roundCalories(14.4)).toBe(14);
    expect(roundCalories(294)).toBe(294);
  });

  it('nilai tidak valid menjadi nol', () => {
    expect(roundCalories(Number.NaN)).toBe(0);
    expect(roundCalories(-1)).toBe(0);
  });
});
