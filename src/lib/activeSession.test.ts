import { describe, expect, it } from 'vitest';

import { getExerciseById } from '@/data/exercises';
import {
  buildActiveSessionSummary,
  createSessionId,
  elapsedActiveMs,
  elapsedActiveSeconds,
  type ActiveSessionSummaryInput,
} from '@/lib/activeSession';
import { dateKey, weekKey } from '@/lib/streak';
import type { ExerciseDef } from '@/types/exercise';
import type { ActiveSession, WorkoutSession } from '@/types/session';

// Rabu, 23 Des 2026 pukul 10.00 waktu lokal
const NOW = new Date(2026, 11, 23, 10, 0, 0).getTime();
const TODAY_KEY = dateKey(NOW);
const CURRENT_WEEK_KEY = weekKey(NOW);
const PREVIOUS_WEEK = new Date(2026, 11, 20, 9, 0, 0).getTime();
const EARLIER_TODAY = new Date(2026, 11, 23, 8, 0, 0).getTime();

function getLariFixture(): ExerciseDef {
  const exercise = getExerciseById('lari_outdoor');
  if (exercise === undefined) {
    throw new Error('Fixture lari_outdoor tidak ditemukan.');
  }
  return exercise;
}

const lari = getLariFixture();

function makeSession(
  id: string,
  endedAt: number,
  durationSeconds: number,
  calories = 0,
): WorkoutSession {
  return {
    id,
    exerciseId: 'lari_outdoor',
    mode: 'timer',
    startedAt: endedAt - durationSeconds * 1000,
    endedAt,
    durationSeconds,
    calories,
  };
}

function makeActive(
  overrides: Partial<ActiveSession> = {},
): ActiveSession {
  return {
    sessionId: 'sesi-1',
    exerciseId: 'lari_outdoor',
    startedAt: NOW - 90_000,
    accumulatedPausedMs: 0,
    status: 'running',
    ...overrides,
  };
}

function makeSummary(
  overrides: Partial<ActiveSessionSummaryInput> = {},
) {
  return buildActiveSessionSummary({
    activeSession: makeActive(),
    exercise: lari,
    beratKg: 60,
    now: NOW,
    sessions: [],
    saldo: 0,
    awardedKeys: [],
    targetMenitMingguan: 150,
    targetKaloriHarian: 2000,
    ...overrides,
  });
}

describe('createSessionId', () => {
  it('membentuk id deterministik dengan suffix yang dibersihkan', () => {
    expect(createSessionId(1_700_000_000_000, 'AbC-12_xy')).toBe(
      'sesi-1700000000000-abc12xy',
    );
    expect(createSessionId(1234, '')).toBe('sesi-1234-sesi');
    expect(createSessionId(Number.NaN, 'x')).toBe('sesi-0-x');
  });
});

describe('elapsedActiveMs', () => {
  it('menghitung waktu berjalan dikurangi akumulasi jeda', () => {
    const active = makeActive({
      startedAt: 1_000,
      accumulatedPausedMs: 5_000,
      status: 'running',
    });
    expect(elapsedActiveMs(active, 31_000)).toBe(25_000);
  });

  it('membekukan waktu saat dijeda memakai pausedAt', () => {
    const active = makeActive({
      startedAt: 1_000,
      pausedAt: 11_000,
      status: 'paused',
    });
    expect(elapsedActiveMs(active, 51_000)).toBe(10_000);
    expect(elapsedActiveMs(active, 11_000)).toBe(10_000);
    expect(elapsedActiveSeconds(active, 51_000)).toBe(10);
  });

  it('memakai now bila pausedAt tidak tersedia', () => {
    const active = makeActive({
      startedAt: 1_000,
      status: 'paused',
      pausedAt: undefined,
    });
    expect(elapsedActiveMs(active, 6_000)).toBe(5_000);
  });

  it('tidak pernah negatif saat jam mundur atau jeda melebihi durasi', () => {
    const clockBack = makeActive({ startedAt: 50_000, status: 'running' });
    expect(elapsedActiveMs(clockBack, 10_000)).toBe(0);

    const tooMuchPause = makeActive({
      startedAt: 1_000,
      accumulatedPausedMs: 20_000,
      status: 'running',
    });
    expect(elapsedActiveMs(tooMuchPause, 10_000)).toBe(0);
  });
});

describe('buildActiveSessionSummary', () => {
  it('menghitung timer, kalori, target mingguan, dan estimasi poin', () => {
    const summary = makeSummary();

    expect(summary.elapsedMs).toBe(90_000);
    expect(summary.elapsedSeconds).toBe(90);
    expect(summary.durationLabel).toBe('01:30');
    expect(summary.calories).toBe(15);
    expect(summary.caloriesPerMinute).toBe(10);
    expect(summary.dailyCaloriesBefore).toBe(0);
    expect(summary.dailyCaloriesWithActive).toBe(15);
    expect(summary.dailyCalorieProgress).toBeCloseTo(15 / 2000);
    expect(summary.weeklySecondsBefore).toBe(0);
    expect(summary.weeklySecondsWithActive).toBe(90);
    expect(summary.weeklyMinutes).toBeCloseTo(1.5);
    expect(summary.weeklyProgress).toBeCloseTo(90 / 9000);
    expect(summary.weeklyRemainingMinutes).toBe(149);
    expect(summary.pointsBase).toBe(0);
    expect(summary.pointsDaily).toBe(0);
    expect(summary.pointsWeekly).toBe(0);
    expect(summary.pointsTotal).toBe(0);
    expect(summary.minDurationMet).toBe(true);
  });

  it('belum memberi poin pada durasi di bawah 60 detik', () => {
    const summary = makeSummary({
      activeSession: makeActive({ startedAt: NOW - 59_000 }),
    });

    expect(summary.durationLabel).toBe('00:59');
    expect(summary.calories).toBe(10);
    expect(summary.pointsBase).toBe(0);
    expect(summary.pointsDaily).toBe(0);
    expect(summary.pointsWeekly).toBe(0);
    expect(summary.pointsTotal).toBe(0);
    expect(summary.minDurationMet).toBe(false);
    expect(summary.weeklyRemainingMinutes).toBe(150);
  });

  it('membekukan kalori dan poin saat sesi dijeda', () => {
    const summary = makeSummary({
      activeSession: makeActive({
        startedAt: NOW - 100_000,
        pausedAt: NOW - 70_000,
        status: 'paused',
      }),
    });

    expect(summary.elapsedSeconds).toBe(30);
    expect(summary.durationLabel).toBe('00:30');
    expect(summary.calories).toBe(5);
    expect(summary.pointsTotal).toBe(0);
  });

  it('menambahkan bonus mingguan saat sesi berjalan menembus 150 menit', () => {
    const summary = makeSummary({
      activeSession: makeActive({ startedAt: NOW - 150_000 }),
      sessions: [makeSession('sebelumnya', EARLIER_TODAY, 8_940, 100)],
    });

    expect(summary.weeklySecondsBefore).toBe(8_940);
    expect(summary.weeklySecondsWithActive).toBe(9_090);
    expect(summary.weeklyMinutes).toBeCloseTo(151.5);
    expect(summary.weeklyProgress).toBe(1);
    expect(summary.weeklyRemainingMinutes).toBe(0);
    expect(summary.pointsBase).toBe(1);
    expect(summary.pointsDaily).toBe(1);
    expect(summary.pointsWeekly).toBe(5);
    expect(summary.pointsTotal).toBe(7);
  });

  it('tidak memberi bonus harian/mingguan yang sudah tercatat', () => {
    const summary = makeSummary({
      activeSession: makeActive({ startedAt: NOW - 60_000 }),
      sessions: [makeSession('sebelumnya', EARLIER_TODAY, 9_000, 100)],
      awardedKeys: [
        `daily:${TODAY_KEY}`,
        `weekly:${CURRENT_WEEK_KEY}`,
      ],
    });

    expect(summary.pointsBase).toBe(0);
    expect(summary.pointsDaily).toBe(0);
    expect(summary.pointsWeekly).toBe(0);
    expect(summary.pointsTotal).toBe(0);
    expect(summary.weeklyProgress).toBe(1);
  });

  it('memasukkan kalori hari ini dan mengecualikan sesi minggu lalu', () => {
    const summary = makeSummary({
      sessions: [
        makeSession('minggu-lalu', PREVIOUS_WEEK, 3_600, 500),
        makeSession('hari-ini', EARLIER_TODAY, 600, 200),
      ],
      awardedKeys: [`daily:${TODAY_KEY}`],
    });

    expect(summary.dailyCaloriesBefore).toBe(200);
    expect(summary.dailyCaloriesWithActive).toBe(215);
    expect(summary.dailyCalorieProgress).toBeCloseTo(215 / 2000);
    expect(summary.weeklySecondsBefore).toBe(600);
    expect(summary.weeklySecondsWithActive).toBe(690);
    expect(summary.weeklyMinutes).toBeCloseTo(11.5);
    expect(summary.pointsDaily).toBe(0);
    expect(summary.pointsWeekly).toBe(0);
    expect(summary.pointsTotal).toBe(0);
  });

  it('menghormati target mingguan kustom dan menjepit progres 0..1', () => {
    const summary = makeSummary({
      activeSession: makeActive({ startedAt: NOW - 60_000 }),
      sessions: [makeSession('banyak', EARLIER_TODAY, 12_000, 300)],
      targetMenitMingguan: 200,
      targetKaloriHarian: 200,
    });

    expect(summary.weeklyTargetMinutes).toBe(200);
    expect(summary.weeklyTargetSeconds).toBe(12_000);
    expect(summary.weeklySecondsWithActive).toBe(12_060);
    expect(summary.weeklyProgress).toBe(1);
    expect(summary.weeklyRemainingMinutes).toBe(0);
    expect(summary.dailyCalorieProgress).toBe(1);
  });

  it('memakai target bawaan saat target tidak valid', () => {
    const summary = makeSummary({
      targetMenitMingguan: 0,
      targetKaloriHarian: Number.NaN,
      beratKg: 0,
    });

    expect(summary.weeklyTargetMinutes).toBe(150);
    expect(summary.dailyCalorieTarget).toBe(0);
    expect(summary.dailyCalorieProgress).toBe(0);
    expect(summary.calories).toBe(0);
    expect(summary.caloriesPerMinute).toBe(0);
  });

  it('menampilkan format jam untuk sesi lebih dari satu jam', () => {
    const summary = makeSummary({
      activeSession: makeActive({ startedAt: NOW - 3_661_000 }),
    });

    expect(summary.elapsedSeconds).toBe(3_661);
    expect(summary.durationLabel).toBe('1:01:01');
  });
});
