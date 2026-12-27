import { getProgramById } from '@/data/programs';
import { describe, expect, it } from 'vitest';

import { EXERCISES } from '@/data/exercises';
import {
  EXAMPLE_DURATION_MINUTES,
  MET_INTENSITY_LABEL,
  buildDurationEstimates,
  classifyMetIntensity,
  filterExercises,
  formatBibNumber,
  getBibNumber,
  getCategoryAccentKey,
  isTargetExercise,
  normalizeSearchQuery,
} from '@/lib/catalog';
import type { ExerciseCategory } from '@/types/exercise';

const TURUN_RINGAN_IDS = [
  'jalan_cepat',
  'sepeda_statis',
  'renang_santai',
  'core_abs',
  'stretching',
];

const NAIK_DI_RUMAH_IDS = getProgramById('naik-di-rumah')!.exerciseIds;

describe('katalog: pencarian & filter', () => {
  it('mengembalikan seluruh katalog tanpa filter', () => {
    expect(filterExercises(EXERCISES)).toHaveLength(65);
    expect(filterExercises(EXERCISES, { query: '   ' })).toHaveLength(65);
  });

  it('mencari nama olahraga tanpa peduli huruf besar/kecil', () => {
    const upper = filterExercises(EXERCISES, { query: 'LARI' });
    const lower = filterExercises(EXERCISES, { query: 'lari' });
    const mixed = filterExercises(EXERCISES, { query: '  LaRi  ' });

    expect(upper.map((item) => item.id)).toEqual([
      'lari_treadmill',
      'lari_outdoor',
    ]);
    expect(lower.map((item) => item.id)).toEqual(
      upper.map((item) => item.id),
    );
    expect(mixed.map((item) => item.id)).toEqual(
      upper.map((item) => item.id),
    );
  });

  it('mencari frasa dan mengembalikan kosong bila tidak ditemukan', () => {
    expect(
      filterExercises(EXERCISES, { query: '  yoga ' }).map(
        (item) => item.id,
      ),
    ).toEqual(['yoga']);
    expect(
      filterExercises(EXERCISES, { query: '  jalan cepat ' }).map(
        (item) => item.id,
      ),
    ).toEqual(['jalan_cepat']);
    expect(filterExercises(EXERCISES, { query: 'renang' })).toHaveLength(3);
    expect(filterExercises(EXERCISES, { query: 'tidak ada' })).toEqual([]);
  });

  it('memfilter berdasarkan kategori', () => {
    expect(
      filterExercises(EXERCISES, { category: 'kardio' }),
    ).toHaveLength(10);
    expect(
      filterExercises(EXERCISES, { category: 'bola_raket' }),
    ).toHaveLength(12);
    expect(
      filterExercises(EXERCISES, { category: 'mind_body' }).map(
        (item) => item.id,
      ),
    ).toContain('yoga');
    expect(filterExercises(EXERCISES, { category: 'all' })).toHaveLength(65);
  });

  it('menggabungkan pencarian dan kategori', () => {
    expect(
      filterExercises(EXERCISES, {
        category: 'kardio',
        query: 'sepeda',
      }).map((item) => item.id),
    ).toEqual(['sepeda_statis']);
    expect(
      filterExercises(EXERCISES, {
        category: 'mind_body',
        query: 'lari',
      }),
    ).toEqual([]);
  });

  it('filter "Sesuai target" hanya memakai daftar olahraga program', () => {
    const target = filterExercises(EXERCISES, {
      onlyTarget: true,
      targetExerciseIds: TURUN_RINGAN_IDS,
    });
    expect(target.map((item) => item.id)).toEqual([
      'core_abs',
      'jalan_cepat',
      'renang_santai',
      'sepeda_statis',
      'stretching',
    ]);
    expect(new Set(target.map((item) => item.id))).toEqual(
      new Set(TURUN_RINGAN_IDS),
    );

    const combined = filterExercises(EXERCISES, {
      onlyTarget: true,
      targetExerciseIds: NAIK_DI_RUMAH_IDS,
      category: 'mind_body',
    });
    expect(combined.map((item) => item.id)).toEqual(['mobility', 'stretching']);

    const searched = filterExercises(EXERCISES, {
      onlyTarget: true,
      targetExerciseIds: NAIK_DI_RUMAH_IDS,
      query: 'JALAN CEPAT',
    });
    expect(searched.map((item) => item.id)).toEqual(['jalan_cepat']);
  });

  it('filter "Sesuai target" tanpa program tidak mengembalikan apa pun', () => {
    expect(filterExercises(EXERCISES, { onlyTarget: true })).toEqual([]);
    expect(
      filterExercises(EXERCISES, { onlyTarget: true, targetExerciseIds: [] }),
    ).toEqual([]);
  });

  it('menandai olahraga target dengan benar', () => {
    expect(isTargetExercise('hiit', TURUN_RINGAN_IDS)).toBe(false);
    expect(isTargetExercise('jalan_cepat', TURUN_RINGAN_IDS)).toBe(true);
    expect(isTargetExercise('jalan_cepat', [])).toBe(false);
  });
});

describe('katalog: metadata tampilan', () => {
  it('menormalkan query pencarian', () => {
    expect(normalizeSearchQuery('  Lari   Outdoor ')).toBe('lari outdoor');
    expect(normalizeSearchQuery('\tYOGA\n')).toBe('yoga');
  });

  it('mengklasifikasikan intensitas dari nilai MET', () => {
    expect(classifyMetIntensity(2.3)).toBe('ringan');
    expect(classifyMetIntensity(0)).toBe('ringan');
    expect(classifyMetIntensity(Number.NaN)).toBe('ringan');
    expect(classifyMetIntensity(3)).toBe('sedang');
    expect(classifyMetIntensity(5.9)).toBe('sedang');
    expect(classifyMetIntensity(6)).toBe('tinggi');
    expect(classifyMetIntensity(9.8)).toBe('tinggi');
    expect(MET_INTENSITY_LABEL).toEqual({
      ringan: 'Ringan',
      sedang: 'Sedang',
      tinggi: 'Tinggi',
    });
  });

  it('memberi warna aksen untuk semua kategori', () => {
    const categories: ExerciseCategory[] = [
      'lari_jalan',
      'gym',
      'kardio',
      'renang_air',
      'mind_body',
      'bola_raket',
      'bela_diri',
      'outdoor_rekreasi',
    ];
    for (const category of categories) {
      expect(getCategoryAccentKey(category).length).toBeGreaterThan(0);
    }
  });

  it('menghitung nomor race bib dari urutan katalog', () => {
    expect(getBibNumber('lari_outdoor')).toBe(1);
    expect(getBibNumber('yoga')).toBe(33);
    expect(getBibNumber('surfing')).toBe(65);
    expect(getBibNumber('tidak_ada')).toBe(0);
    expect(formatBibNumber('lari_outdoor')).toBe('01');
    expect(formatBibNumber('yoga')).toBe('33');
    expect(formatBibNumber('tidak_ada')).toBe('--');
  });

  it('membuat estimasi kalori per durasi contoh', () => {
    expect(EXAMPLE_DURATION_MINUTES).toEqual([15, 30, 60]);
    expect(buildDurationEstimates(9.8, 60)).toEqual([
      { minutes: 15, calories: 154 },
      { minutes: 30, calories: 309 },
      { minutes: 60, calories: 617 },
    ]);
    expect(buildDurationEstimates(9.8, 70)[1]).toEqual({
      minutes: 30,
      calories: 360,
    });
    expect(buildDurationEstimates(3, 60)[0]).toEqual({
      minutes: 15,
      calories: 47,
    });
  });

  it('estimasi nol untuk berat tidak valid dan mengabaikan durasi tidak valid', () => {
    expect(buildDurationEstimates(9.8, 0)).toEqual([
      { minutes: 15, calories: 0 },
      { minutes: 30, calories: 0 },
      { minutes: 60, calories: 0 },
    ]);
    expect(buildDurationEstimates(9.8, 60, [0, -5, 10, Number.NaN])).toEqual([
      { minutes: 10, calories: 103 },
    ]);
  });
});

it('menggabungkan filter dan membalik tingkat kesulitan tanpa mengubah daftar sumber', () => {
  const options = { location: 'Rumah', equipment: 'Tanpa alat', difficulty: 'Pemula' } as const;
  const found = filterExercises(EXERCISES, options);
  expect(found.map((item) => item.id)).toContain('calisthenics');
  expect(found.every((e) => e.locations.includes('Rumah') && e.equipment.includes('Tanpa alat') && e.difficulty === 'Pemula')).toBe(true);
  expect(filterExercises(EXERCISES, { order: 'hard' })[0]?.difficulty).toBe('Lanjutan');
  expect(filterExercises(EXERCISES, { order: 'name' })[0]?.nama).toBe('Aerobik / Senam');
  expect(filterExercises(EXERCISES, { equipment: 'Treadmill', location: 'Kolam' })).toHaveLength(0);
});
