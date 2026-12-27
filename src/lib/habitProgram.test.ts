import { describe, expect, it } from 'vitest';

import { analyzeHabits, buildHabitSuggestions } from '@/lib/habitProgram';
import type { WorkoutSession } from '@/types/session';

const DAY = 86_400_000;

function makeSession(
  id: string,
  exerciseId: string,
  endedAt: number,
  minutes: number = 30,
): WorkoutSession {
  return {
    id,
    exerciseId,
    mode: 'timer',
    startedAt: endedAt - minutes * 60_000,
    endedAt,
    durationSeconds: minutes * 60,
    calories: minutes * 6,
  };
}

describe('habitProgram', () => {
  const now = new Date(2026, 11, 27, 10, 0, 0).getTime();

  it('tidak membentuk saran bila sesi kurang dari 3 atau hanya di 1 hari', () => {
    expect(analyzeHabits([], now)).toBeUndefined();
    expect(
      analyzeHabits(
        [
          makeSession('1', 'jalan_cepat', now - DAY),
          makeSession('2', 'jalan_cepat', now),
        ],
        now,
      ),
    ).toBeUndefined();
    expect(
      analyzeHabits(
        [
          makeSession('1', 'jalan_cepat', now - 3600_000),
          makeSession('2', 'jalan_cepat', now - 1800_000),
          makeSession('3', 'jalan_cepat', now),
        ],
        now,
      ),
    ).toBeUndefined();
  });

  it('membentuk Program Kebiasaanmu dan Saran Program Ideal setelah >= 3 sesi di >= 2 hari', () => {
    const sessions = [
      makeSession('1', 'jalan_cepat', now - 5 * DAY, 30),
      makeSession('2', 'badminton', now - 3 * DAY, 40),
      makeSession('3', 'jalan_cepat', now - 1 * DAY, 35),
    ];

    const result = buildHabitSuggestions(sessions, now, 150);
    expect(result).toBeDefined();
    expect(result?.habitProgram.source).toBe('habit');
    expect(result?.habitProgram.judul).toContain('Jalan Cepat');
    expect(result?.idealProgram.source).toBe('ideal');
    expect(
      result!.idealProgram.sesiPerMinggu * result!.idealProgram.durasiSesiMenit,
    ).toBeGreaterThanOrEqual(150);
    // Kebiasaan hanya kardio/raket -> ideal menyisipkan kekuatan tanpa alat
    expect(result?.idealProgram.exerciseIds).toContain('calisthenics');
    expect(result?.matchedTemplate).toBeDefined();
  });

  it('menyisipkan kardio ringan pada Saran Ideal jika kebiasaan baru 100% kekuatan', () => {
    const sessions = [
      makeSession('1', 'angkat_beban_umum', now - 6 * DAY, 40),
      makeSession('2', 'angkat_beban_umum', now - 4 * DAY, 40),
      makeSession('3', 'beban_bebas', now - 2 * DAY, 40),
    ];

    const result = buildHabitSuggestions(sessions, now, 150);
    expect(result).toBeDefined();
    expect(result?.idealProgram.exerciseIds.some((id) => id === 'sepeda_statis' || id === 'jalan_cepat')).toBe(true);
  });
});
