import { describe, expect, it } from 'vitest';

import { ACHIEVEMENTS } from '@/data/achievements';
import { findNearestAchievement } from '@/lib/achievements';
import { buildHomeSummary, resolveHomeFocus, weeklySuggestion } from '@/lib/dashboard';
import { buildAchievementStats, totalEarnedPoints } from '@/lib/stats';
import type { WorkoutSession } from '@/types/session';

// Rabu, 23 Des 2026 pukul 10.00 waktu lokal
const NOW = new Date(2026, 11, 23, 10, 0, 0).getTime();
const HOUR = 3_600_000;

function makeSession(
  id: string,
  exerciseId: string,
  endedAt: number,
  durationSeconds: number,
  calories: number,
): WorkoutSession {
  return {
    id,
    exerciseId,
    mode: 'timer',
    startedAt: endedAt - durationSeconds * 1000,
    endedAt,
    durationSeconds,
    calories,
  };
}

describe('buildHomeSummary', () => {
  it('kosong: semua nol dan tanpa recovery', () => {
    const summary = buildHomeSummary({ sessions: [], now: NOW });

    expect(summary.caloriesToday).toBe(0);
    expect(summary.weeklyMinutes).toBe(0);
    expect(summary.weeklySessions).toBe(0);
    expect(summary.weeklyAttendanceDays).toBe(0);
    expect(summary.streak.current).toBe(0);
    expect(summary.latestSession).toBeUndefined();
    expect(summary.recovery).toBeUndefined();
    expect(summary.sortedSessions).toEqual([]);
  });

  it('menghitung kalori hari ini dan hanya sesi minggu berjalan', () => {
    const seninMingguIni = new Date(2026, 11, 21, 8, 0).getTime();
    const mingguLalu = new Date(2026, 11, 20, 8, 0).getTime();
    const sessions = [
      makeSession('a', 'lari_outdoor', seninMingguIni, 1800, 300),
      makeSession('b', 'jalan_cepat', NOW - HOUR, 1200, 90),
      makeSession('c', 'yoga', mingguLalu, 3600, 200),
    ];

    const summary = buildHomeSummary({ sessions, now: NOW });

    expect(summary.caloriesToday).toBe(90);
    expect(summary.weeklyMinutes).toBe(50);
    expect(summary.weeklySeconds).toBe(3000);
    expect(summary.weeklySessions).toBe(2);
    expect(summary.weeklyAttendanceDays).toBe(2);
    expect(summary.sortedSessions.map((session) => session.id)).toEqual([
      'b',
      'a',
      'c',
    ]);
  });

  it('memilih sesi terbaru dan membuat rencana pemulihan', () => {
    const sessions = [
      makeSession('lama', 'jalan_santai', NOW - 30 * HOUR, 1200, 80),
      makeSession('baru', 'lari_outdoor', NOW - HOUR, 1800, 350),
    ];

    const summary = buildHomeSummary({ sessions, now: NOW });

    expect(summary.latestSession?.id).toBe('baru');
    expect(summary.recovery?.exercise.id).toBe('lari_outdoor');
    expect(summary.recovery?.plan.score).toBe(90);
    expect(summary.recovery?.plan.status).toBe('istirahat');
  });

  it('mengabaikan sesi tanpa endedAt valid', () => {
    const sessions: WorkoutSession[] = [
      {
        id: 'rusak',
        exerciseId: 'lari_outdoor',
        mode: 'timer',
        startedAt: NOW,
        endedAt: Number.NaN,
        durationSeconds: 1200,
        calories: 100,
      },
    ];

    const summary = buildHomeSummary({ sessions, now: NOW });

    expect(summary.sortedSessions).toEqual([]);
    expect(summary.weeklySessions).toBe(0);
    expect(summary.caloriesToday).toBe(0);
  });
});

describe('resolveHomeFocus', () => {
  const base = {
    hasActiveSession: false,
    hasSchedule: false,
    isProgramRestOrRecover: false,
    hasAnySession: true,
    exercisedToday: false,
    weeklyReached: false,
    hasHabitSuggestion: false,
  };

  it('memilih kondisi Home sesuai prioritas 7 skenario pengguna', () => {
    expect(resolveHomeFocus({ ...base, hasActiveSession: true, hasSchedule: true })).toBe('active_session');
    expect(resolveHomeFocus({ ...base, hasSchedule: true, isProgramRestOrRecover: false })).toBe('program_workout');
    expect(resolveHomeFocus({ ...base, hasSchedule: true, isProgramRestOrRecover: true })).toBe('program_rest');
    expect(resolveHomeFocus({ ...base, hasAnySession: false })).toBe('new_user');
    expect(resolveHomeFocus({ ...base, weeklyReached: true })).toBe('weekly_reached');
    expect(resolveHomeFocus({ ...base, exercisedToday: true })).toBe('exercised_today');
    expect(resolveHomeFocus({ ...base, hasHabitSuggestion: true })).toBe('habit_suggestion');
    expect(resolveHomeFocus(base)).toBe('no_program');
  });
});

describe('buildAchievementStats', () => {
  it('kosong: statistik nol', () => {
    const stats = buildAchievementStats({
      sessions: [],
      now: NOW,
      totalPoints: 100,
    });

    expect(stats).toEqual({
      totalMinutes: 0,
      totalSessions: 0,
      attendanceDays: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalCalories: 0,
      totalPoints: 100,
      sessionsByExercise: {},
      sessionsByCategory: {},
      sessionsByTag: {},
      runningDays: 0,
      maxMinutesInDay: 0,
      maxMinutesInWeek: 0,
    });
  });

  it('mengakumulasi menit, kalori, sesi, kategori, tag, dan hari lari', () => {
    const senin = new Date(2026, 11, 21, 7, 0).getTime();
    const selasa = new Date(2026, 11, 22, 7, 0).getTime();
    const sessions = [
      makeSession('1', 'lari_outdoor', senin, 1800, 300),
      makeSession('2', 'jalan_cepat', selasa, 3600, 250),
      makeSession('3', 'lari_treadmill', selasa + HOUR, 900, 120),
      makeSession('4', 'pilates_mat', NOW, 2400, 160),
    ];

    const stats = buildAchievementStats({
      sessions,
      now: NOW,
      totalPoints: 500,
    });

    expect(stats.totalSessions).toBe(4);
    expect(stats.totalMinutes).toBe(145);
    expect(stats.totalCalories).toBe(830);
    expect(stats.totalPoints).toBe(500);
    expect(stats.attendanceDays).toBe(3);
    expect(stats.currentStreak).toBe(3);
    expect(stats.longestStreak).toBe(3);
    expect(stats.sessionsByExercise).toEqual({
      lari_outdoor: 1,
      jalan_cepat: 1,
      lari_treadmill: 1,
      pilates_mat: 1,
    });
    expect(stats.sessionsByCategory).toEqual({
      lari_jalan: 3,
      mind_body: 1,
    });
    expect(stats.sessionsByTag).toEqual({
      lari: 2,
      jalan: 1,
      pilates: 1,
    });
    expect(stats.runningDays).toBe(2);
    expect(stats.maxMinutesInDay).toBe(75);
    expect(stats.maxMinutesInWeek).toBe(145);
  });

  it('menghormati graceUntil untuk streak', () => {
    const old = NOW - 8 * 24 * HOUR;
    const sessions = [makeSession('1', 'yoga', old, 1800, 100)];

    const withoutGrace = buildAchievementStats({ sessions, now: NOW });
    const withGrace = buildAchievementStats({
      sessions,
      now: NOW,
      graceUntil: NOW + 3 * 24 * HOUR,
    });

    expect(withoutGrace.currentStreak).toBe(0);
    expect(withGrace.currentStreak).toBe(1);
  });

  it('totalEarnedPoints menjumlahkan mutasi positif valid', () => {
    expect(
      totalEarnedPoints([
        { amount: 30 },
        { amount: 10 },
        { amount: 50 },
        { amount: -5 },
        { amount: Number.NaN },
      ]),
    ).toBe(90);
    expect(totalEarnedPoints([])).toBe(0);
  });
});

describe('findNearestAchievement', () => {
  it('memilih pencapaian dengan rasio progres tertinggi', () => {
    const stats = buildAchievementStats({ sessions: [], now: NOW });
    stats.totalMinutes = 29;
    stats.totalSessions = 1;

    const nearest = findNearestAchievement(stats, ['langkah-pertama']);

    expect(nearest?.achievement.id).toBe('pemanasan');
    expect(nearest?.progress.current).toBe(29);
    expect(nearest?.progress.target).toBe(30);
    expect(nearest?.progress.ratio).toBeCloseTo(29 / 30);
  });

  it('melewati pencapaian yang sudah terbuka', () => {
    const stats = buildAchievementStats({ sessions: [], now: NOW });
    stats.totalMinutes = 29;
    stats.totalSessions = 1;

    const unlocked = ACHIEVEMENTS.map((achievement) => achievement.id).filter(
      (id) => id !== 'pemanasan',
    );
    const nearest = findNearestAchievement(stats, unlocked);

    expect(nearest?.achievement.id).toBe('pemanasan');
  });

  it('mengembalikan undefined bila semua sudah terbuka', () => {
    const stats = buildAchievementStats({ sessions: [], now: NOW });
    const allIds = ACHIEVEMENTS.map((achievement) => achievement.id);

    expect(findNearestAchievement(stats, allIds)).toBeUndefined();
  });

  it('mengutamakan target lebih kecil saat rasio sama', () => {
    const stats = buildAchievementStats({ sessions: [], now: NOW });

    // Semua rasio 0 (belum ada progres): pilih target terkecil.
    const nearest = findNearestAchievement(stats, []);

    expect(nearest?.achievement.id).toBe('langkah-pertama');
    expect(nearest?.progress.ratio).toBe(0);
  });
});

it('mengurangi beban saran di akhir minggu tanpa memaksakan target', () => {
  const sunday = new Date(2026, 11, 27, 12).getTime();
  expect(weeklySuggestion(100, sunday, true)).toContain('minggu depan');
  expect(weeklySuggestion(100, sunday, false)).toContain('Tidak perlu');
  expect(weeklySuggestion(90, sunday - 4 * 86400000, false)).toContain('3 sesi sekitar 30 menit');
  expect(weeklySuggestion(0, sunday, false)).toContain('Target tercapai');
});
