import { describe, expect, it } from 'vitest';

import {
  calcTargetProgress,
  formatAngka,
  formatJam,
  formatMenitDetik,
  formatSisaTarget,
  formatTanggal,
  formatTanggalJam,
  formatTanggalSingkat,
} from './format';

const RABU_PAGI = new Date(2026, 11, 23, 8, 5, 30).getTime();

describe('format tanggal & jam', () => {
  it('memformat tanggal lokal Bahasa Indonesia', () => {
    expect(formatTanggal(RABU_PAGI)).toBe('Rabu, 23 Des 2026');
    expect(formatTanggalSingkat(RABU_PAGI)).toBe('Rab, 23 Des');
    expect(formatJam(RABU_PAGI)).toBe('08.05');
    expect(formatTanggalJam(RABU_PAGI)).toBe('Rab, 23 Des • 08.05');
  });

  it('aman untuk timestamp tidak valid', () => {
    expect(formatTanggal(Number.NaN)).toBe('');
    expect(formatTanggalSingkat(Number.POSITIVE_INFINITY)).toBe('');
    expect(formatJam(Number.NaN)).toBe('');
    expect(formatTanggalJam(Number.NaN)).toBe('');
  });

  it('memformat dini hari dan pergantian tahun', () => {
    const awalTahun = new Date(2027, 0, 1, 0, 0, 0).getTime();
    expect(formatTanggal(awalTahun)).toBe('Jumat, 1 Jan 2027');
    expect(formatJam(awalTahun)).toBe('00.00');
  });
});

describe('formatAngka', () => {
  it('mengelompokkan ribuan dengan titik', () => {
    expect(formatAngka(0)).toBe('0');
    expect(formatAngka(150)).toBe('150');
    expect(formatAngka(1000)).toBe('1.000');
    expect(formatAngka(12500)).toBe('12.500');
    expect(formatAngka(1234567)).toBe('1.234.567');
  });

  it('membulatkan dan menangani nilai tidak valid', () => {
    expect(formatAngka(149.6)).toBe('150');
    expect(formatAngka(-1250)).toBe('-1.250');
    expect(formatAngka(Number.NaN)).toBe('0');
  });
});

describe('formatMenitDetik', () => {
  it('memformat mm:ss dan j:mms', () => {
    expect(formatMenitDetik(0)).toBe('00:00');
    expect(formatMenitDetik(59)).toBe('00:59');
    expect(formatMenitDetik(60)).toBe('01:00');
    expect(formatMenitDetik(3599)).toBe('59:59');
    expect(formatMenitDetik(3600)).toBe('1:00:00');
    expect(formatMenitDetik(3725)).toBe('1:02:05');
  });

  it('aman untuk nilai negatif atau tidak valid', () => {
    expect(formatMenitDetik(-5)).toBe('00:00');
    expect(formatMenitDetik(Number.NaN)).toBe('00:00');
  });
});

describe('calcTargetProgress & formatSisaTarget', () => {
  it('membulatkan menit dan persentase ke bawah sampai target tercapai (149:29, 149:30, 149:59, 150:00)', () => {
    const target = 150 * 60;
    expect(calcTargetProgress(149 * 60 + 29, target)).toEqual({
      completedMinutes: 149,
      remainingSeconds: 31,
      percent: 99,
      reached: false,
    });
    expect(calcTargetProgress(149 * 60 + 30, target)).toEqual({
      completedMinutes: 149,
      remainingSeconds: 30,
      percent: 99,
      reached: false,
    });
    expect(calcTargetProgress(149 * 60 + 59, target)).toEqual({
      completedMinutes: 149,
      remainingSeconds: 1,
      percent: 99,
      reached: false,
    });
    expect(calcTargetProgress(150 * 60, target)).toEqual({
      completedMinutes: 150,
      remainingSeconds: 0,
      percent: 100,
      reached: true,
    });
    expect(calcTargetProgress(175 * 60, target)).toEqual({
      completedMinutes: 175,
      remainingSeconds: 0,
      percent: 100,
      reached: true,
    });
  });

  it('mendukung target pribadi 240 menit dan kasus 999 dari 1000', () => {
    expect(calcTargetProgress(150 * 60, 240 * 60)).toEqual({
      completedMinutes: 150,
      remainingSeconds: 90 * 60,
      percent: 62,
      reached: false,
    });
    expect(calcTargetProgress(999, 1000).percent).toBe(99);
  });

  it('memformat sisa detik saat < 60 detik dan menit saat >= 60 detik', () => {
    expect(formatSisaTarget(30)).toBe('Sisa 30 detik');
    expect(formatSisaTarget(1)).toBe('Sisa 1 detik');
    expect(formatSisaTarget(60)).toBe('Sisa 1 menit');
    expect(formatSisaTarget(90 * 60)).toBe('Sisa 90 menit');
    expect(formatSisaTarget(0)).toBe('Target tercapai!');
  });
});
