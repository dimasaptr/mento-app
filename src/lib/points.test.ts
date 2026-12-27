import { describe, expect, it } from 'vitest';

import {
  WEEKLY_TARGET_SECONDS,
  calcBasePoints,
  dailyFirstBonus,
  planSessionAwards,
  weekly150Bonus,
} from '@/lib/points';
import type { SessionAwardInput } from '@/types/progress';

const day = (dayOfMonth: number, hour = 12): number =>
  new Date(2026, 0, dayOfMonth, hour).getTime();

const session = (endedAt: number, durationSeconds: number) => ({
  endedAt,
  durationSeconds,
});

const baseInput = (overrides: Partial<SessionAwardInput> = {}): SessionAwardInput => ({
  sessionId: 'session-1',
  durationSeconds: 60,
  endedAt: day(5),
  currentBalance: 100,
  awardedKeys: [],
  previousSessions: [],
  achievements: [],
  ...overrides,
});

describe('calcBasePoints', () => {
  it('menghitung 1 poin per 5 menit penuh', () => {
    expect(calcBasePoints(299)).toBe(0);
    expect(calcBasePoints(300)).toBe(1);
    expect(calcBasePoints(599)).toBe(1);
    expect(calcBasePoints(3600)).toBe(12);
  });

  it('menolak durasi di bawah satu menit atau tidak valid', () => {
    expect(calcBasePoints(0)).toBe(0);
    expect(calcBasePoints(59)).toBe(0);
    expect(calcBasePoints(-60)).toBe(0);
    expect(calcBasePoints(Number.NaN)).toBe(0);
    expect(calcBasePoints(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('planSessionAwards', () => {
  it('menolak sesi 59 detik tanpa mutasi', () => {
    const plan = planSessionAwards(baseInput({ durationSeconds: 59 }));

    expect(plan.accepted).toBe(false);
    expect(plan.alreadyProcessed).toBe(false);
    expect(plan.mutations).toHaveLength(0);
    expect(plan.totalPoints).toBe(0);
    expect(plan.balanceAfter).toBe(100);
  });

  it('mencatat sesi 60 detik tepat sekali tanpa poin', () => {
    const plan = planSessionAwards(baseInput());
    expect(plan.accepted).toBe(true);
    expect(plan.mutations).toEqual([]);
    expect(plan.addedKeys).toEqual(['base:session-1']);
    expect(planSessionAwards(baseInput({ awardedKeys: plan.addedKeys })).alreadyProcessed).toBe(true);
  });

  it('menggabungkan sesi pendek dan memberi bonus setelah 10 menit', () => {
    const previousSessions = [session(day(5), 540)];
    const last = planSessionAwards(baseInput({ previousSessions }));
    expect(last.totalPoints).toBe(2);
    expect(last.mutations.map((m) => m.reason)).toEqual(['session_minutes', 'daily_first']);
  });

  it('memberikan 40 poin untuk lima hari latihan selama 30 menit', () => {
    let saldo = 0;
    const keys: string[] = [];
    const history: ReturnType<typeof session>[] = [];
    for (let i = 5; i <= 9; i++) {
      const plan = planSessionAwards(baseInput({
        sessionId: String(i), endedAt: day(i), durationSeconds: 1800,
        currentBalance: saldo, awardedKeys: keys, previousSessions: history,
      }));
      saldo = plan.balanceAfter;
      keys.push(...plan.addedKeys);
      history.push(session(day(i), 1800));
    }
    expect(saldo).toBe(40);
  });

  it('submit ganda tidak menggandakan poin', () => {
    const first = planSessionAwards(baseInput({ durationSeconds: 600 }));
    const second = planSessionAwards(
      baseInput({
        durationSeconds: 600,
        awardedKeys: first.addedKeys,
        previousSessions: [session(day(5), 600)],
        currentBalance: first.balanceAfter,
      }),
    );

    expect(second.accepted).toBe(true);
    expect(second.alreadyProcessed).toBe(true);
    expect(second.mutations).toHaveLength(0);
    expect(second.totalPoints).toBe(0);
    expect(second.balanceAfter).toBe(first.balanceAfter);
  });

  it('bonus harian hanya sekali per tanggal', () => {
    const first = planSessionAwards(baseInput({ durationSeconds: 600 }));
    const second = planSessionAwards(
      baseInput({
        sessionId: 'session-2',
        durationSeconds: 300,
        awardedKeys: first.addedKeys,
        previousSessions: [session(day(5), 600)],
        currentBalance: first.balanceAfter,
      }),
    );

    expect(second.mutations.map((mutation) => mutation.id)).toEqual([
      'base:session-2',
    ]);
    expect(second.totalPoints).toBe(1);
  });

  it('bonus mingguan diberikan saat total minggu mencapai 150 menit', () => {
    const plan = planSessionAwards(
      baseInput({
        durationSeconds: 60,
        previousSessions: [session(day(5, 8), 149 * 60)],
      }),
    );

    expect(plan.mutations.map((mutation) => mutation.id)).toContain(
      'weekly:2026-01-05',
    );
    expect(plan.totalPoints).toBe(1 + dailyFirstBonus + weekly150Bonus);
  });

  it('ambang mingguan memakai detik, termasuk tepat 150 menit', () => {
    const before = planSessionAwards(
      baseInput({
        durationSeconds: 60,
        previousSessions: [session(day(5, 8), WEEKLY_TARGET_SECONDS - 61)],
      }),
    );
    const exact = planSessionAwards(
      baseInput({
        durationSeconds: 60,
        previousSessions: [session(day(5, 8), WEEKLY_TARGET_SECONDS - 60)],
      }),
    );

    expect(before.mutations.map((mutation) => mutation.id)).not.toContain(
      'weekly:2026-01-05',
    );
    expect(exact.mutations.map((mutation) => mutation.id)).toContain(
      'weekly:2026-01-05',
    );
  });

  it('sesi minggu lain tidak dihitung untuk bonus mingguan', () => {
    const plan = planSessionAwards(
      baseInput({
        durationSeconds: 60,
        previousSessions: [session(new Date(2025, 11, 28, 12).getTime(), 200 * 60)],
      }),
    );

    expect(plan.mutations.map((mutation) => mutation.id)).not.toContain(
      'weekly:2026-01-05',
    );
  });

  it('bonus mingguan hanya sekali per minggu', () => {
    const first = planSessionAwards(
      baseInput({
        durationSeconds: 60,
        previousSessions: [session(day(5, 8), 149 * 60)],
      }),
    );
    const second = planSessionAwards(
      baseInput({
        sessionId: 'session-2',
        durationSeconds: 600,
        endedAt: day(6),
        awardedKeys: first.addedKeys,
        previousSessions: [
          session(day(5, 8), 149 * 60),
          session(day(5), 60),
        ],
        currentBalance: first.balanceAfter,
      }),
    );

    expect(second.mutations.map((mutation) => mutation.id)).not.toContain(
      'weekly:2026-01-05',
    );
    expect(second.totalPoints).toBe(2 + dailyFirstBonus);
  });

  it('mengabaikan nilai bonus medali lama', () => {
    const plan = planSessionAwards(baseInput({
      durationSeconds: 600, achievements: [{ id: 'rajin', bonusPoin: 25 }],
    }));
    expect(plan.mutations.some((m) => m.reason === 'achievement')).toBe(false);
    expect(plan.totalPoints).toBe(3);
  });

  it('achievement yang sudah ada tidak diberikan ulang', () => {
    const plan = planSessionAwards(
      baseInput({
        sessionId: 'session-2',
        durationSeconds: 600,
        awardedKeys: ['ach:session-2:langkah-pertama'],
        achievements: [{ id: 'langkah-pertama', bonusPoin: 25 }],
      }),
    );

    expect(plan.mutations.map((mutation) => mutation.id)).not.toContain(
      'ach:session-2:langkah-pertama',
    );
  });

  it('mengabaikan achievement tanpa id atau bonus tidak valid', () => {
    const plan = planSessionAwards(
      baseInput({
        durationSeconds: 600,
        achievements: [
          { id: '', bonusPoin: 25 },
          { id: 'nol', bonusPoin: 0 },
          { id: 'negatif', bonusPoin: -10 },
          { id: 'tidak-valid', bonusPoin: Number.NaN },
        ],
      }),
    );

    expect(plan.mutations.filter((mutation) => mutation.reason === 'achievement'))
      .toHaveLength(0);
  });

  it('durasi tidak valid dan saldo tidak valid dijaga', () => {
    const plan = planSessionAwards(
      baseInput({
        durationSeconds: Number.NaN,
        currentBalance: Number.NaN,
      }),
    );

    expect(plan.accepted).toBe(false);
    expect(plan.balanceAfter).toBe(0);
  });

  it('menghitung saldo akhir dari seluruh mutasi', () => {
    const plan = planSessionAwards(
      baseInput({
        durationSeconds: 30 * 60,
        currentBalance: 42,
        achievements: [{ id: 'bonus', bonusPoin: 100 }],
      }),
    );

    expect(plan.totalPoints).toBe(6 + dailyFirstBonus);
    expect(plan.balanceAfter).toBe(42 + plan.totalPoints);
  });
});
