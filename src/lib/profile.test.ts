import { describe, expect, it } from 'vitest';

import { getProgramOptions } from '@/data/programs';

import { resolveProgramId } from './profile';

describe('resolveProgramId', () => {
  it('mengembalikan undefined bila goal kosong', () => {
    expect(resolveProgramId(undefined, 'turun-ringan')).toBeUndefined();
    expect(resolveProgramId(undefined, 'turun-ringan', true)).toBeUndefined();
  });

  it('menerima program yang sesuai goal', () => {
    expect(resolveProgramId('lose', 'turun-interval')).toBe('turun-interval');
    expect(resolveProgramId('gain', 'naik-hybrid')).toBe('naik-hybrid');
    expect(resolveProgramId('maintain', 'kardio-sosial')).toBe(
      'kardio-sosial',
    );
  });

  it('mengembalikan undefined untuk program yang tidak sesuai goal', () => {
    expect(resolveProgramId('lose', 'naik-hybrid')).toBeUndefined();
    expect(resolveProgramId('gain', 'kartu-tidak-ada')).toBeUndefined();
    expect(resolveProgramId('lose', undefined)).toBeUndefined();
  });

  it('memakai varian pertama goal bila fallback aktif', () => {
    const firstLose = getProgramOptions('lose')[0]?.id;
    const firstGain = getProgramOptions('gain')[0]?.id;

    expect(resolveProgramId('lose', 'naik-hybrid', true)).toBe(firstLose);
    expect(resolveProgramId('gain', undefined, true)).toBe(firstGain);
    expect(resolveProgramId('maintain', 'turun-ringan', true)).toBe(
      getProgramOptions('maintain')[0]?.id,
    );
  });

  it('tidak mengubah program valid saat fallback aktif', () => {
    expect(resolveProgramId('lose', 'turun-sendi-aman', true)).toBe(
      'turun-sendi-aman',
    );
  });
});
