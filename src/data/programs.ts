import type { ProgramDef, ProgramStep, WeightGoal } from '@/types/weightGoal';

const WALK_HOME_STEP = (day: number): ProgramStep => ({
  day,
  exerciseId: 'jalan_cepat',
  alternativeExerciseIds: ['lari_treadmill', 'jalan_santai'],
  title: 'Jalan cepat atau treadmill',
  guide: [
    'Lakukan jalan cepat di sekitar rumah, di tempat, atau di treadmill selama 30 menit.',
    'Mulai 3 menit santai sebagai pemanasan dan akhiri 3 menit lebih pelan.',
  ],
});

const STRENGTH_BASIC_STEP = (day: number): ProgramStep => ({
  day,
  exerciseId: 'calisthenics',
  alternativeExerciseIds: ['core_abs'],
  title: 'Kekuatan tanpa alat',
  guide: [
    '2 set · 8 squat, 8 push-up dinding, dan 8 angkat pinggul (glute bridge).',
    'Jeda 60–90 detik antarset dan jaga napas tetap teratur.',
  ],
});

const STRENGTH_BUILD_STEP = (day: number): ProgramStep => ({
  day,
  exerciseId: 'calisthenics',
  alternativeExerciseIds: ['core_abs'],
  title: 'Latihan kekuatan tanpa alat',
  guide: [
    '3 set · 10 squat, 8–10 push-up dinding/lutut, 10 lunges bergantian, dan 10 angkat pinggul.',
    'Jeda 60–90 detik antarset. Fokus pada gerakan terkontrol.',
  ],
});

const MOBILITY_HOME_STEP = (day: number): ProgramStep => ({
  day,
  exerciseId: 'stretching',
  alternativeExerciseIds: ['yoga', 'mobility', 'jalan_santai'],
  title: 'Peregangan & mobilitas',
  guide: [
    'Peregangan bahu, punggung, pinggul, dan kaki secara perlahan selama 30 menit.',
    'Tahan tiap posisi 20–30 detik tanpa memaksakan rentang gerak yang nyeri.',
  ],
});

const HOME_PROGRAMS: readonly ProgramDef[] = [
  {
    id: 'turun-di-rumah',
    goal: 'lose',
    judul: 'Rumah Aktif · Jalan & Kekuatan Dasar',
    intensitas: 'sedang',
    difficulty: 'Pemula',
    location: 'Rumah',
    equipment: 'Tanpa alat, treadmill opsional',
    deskripsi: 'Tiga kali jalan cepat dan dua kali latihan kekuatan dasar tanpa alat untuk membangun rutinitas aktif.',
    sesiPerMinggu: 5,
    durasiSesiMenit: 30,
    steps: [
      WALK_HOME_STEP(0),
      STRENGTH_BASIC_STEP(1),
      WALK_HOME_STEP(2),
      STRENGTH_BASIC_STEP(4),
      WALK_HOME_STEP(5),
    ],
    exerciseIds: ['jalan_cepat', 'calisthenics', 'jalan_santai', 'stretching', 'core_abs'],
    catatan: 'Total 150 menit/minggu tanpa alat. Jalan cepat bisa dilakukan di tempat, sekitar rumah, atau memakai treadmill.',
  },
  {
    id: 'naik-di-rumah',
    goal: 'gain',
    judul: 'Latihan Kekuatan Tanpa Alat',
    intensitas: 'sedang',
    difficulty: 'Pemula',
    location: 'Rumah',
    equipment: 'Tanpa alat, treadmill opsional',
    deskripsi: 'Tiga sesi penguatan otot seluruh tubuh di rumah ditambah dua sesi jalan cepat ringan.',
    sesiPerMinggu: 5,
    durasiSesiMenit: 30,
    steps: [
      WALK_HOME_STEP(0),
      STRENGTH_BUILD_STEP(1),
      STRENGTH_BUILD_STEP(2),
      WALK_HOME_STEP(4),
      STRENGTH_BUILD_STEP(5),
    ],
    exerciseIds: ['calisthenics', 'core_abs', 'jalan_cepat', 'mobility', 'stretching'],
    catatan: 'Utamakan teknik gerakan yang rapi dan tambah repetisi bertahap setiap minggu. Beri jeda istirahat antar sesi kekuatan.',
  },
  {
    id: 'jaga-di-rumah',
    goal: 'maintain',
    judul: 'Rumah Seimbang · Jalan, Kekuatan & Peregangan',
    intensitas: 'ringan',
    difficulty: 'Pemula',
    location: 'Rumah',
    equipment: 'Tanpa alat, treadmill opsional',
    deskripsi: 'Kombinasi jalan cepat, kekuatan tubuh, dan peregangan di rumah untuk menjaga kebugaran.',
    sesiPerMinggu: 5,
    durasiSesiMenit: 30,
    steps: [
      WALK_HOME_STEP(0),
      STRENGTH_BASIC_STEP(1),
      MOBILITY_HOME_STEP(2),
      WALK_HOME_STEP(4),
      MOBILITY_HOME_STEP(5),
    ],
    exerciseIds: ['jalan_cepat', 'calisthenics', 'stretching', 'yoga', 'mobility'],
    catatan: 'Menjaga keseimbangan jantung, otot, dan kelenturan tanpa peralatan khusus.',
  },
];

export const PROGRAMS: readonly ProgramDef[] = [
  {
    id: 'turun-ringan',
    goal: 'lose',
    judul: 'Jalan, Sepeda, dan Renang',
    difficulty: 'Pemula',
    location: 'Gym dan kolam',
    equipment: 'Sepeda statis',
    steps: [
      { day: 0, exerciseId: 'jalan_cepat' },
      { day: 2, exerciseId: 'sepeda_statis' },
      { day: 4, exerciseId: 'renang_santai' },
    ],
    intensitas: 'ringan',
    deskripsi:
      'Kombinasi kardio ringan dan latihan inti untuk membangun kebiasaan aktif tanpa beban berlebih.',
    sesiPerMinggu: 3,
    durasiSesiMenit: 30,
    exerciseIds: [
      'jalan_cepat',
      'sepeda_statis',
      'renang_santai',
      'core_abs',
      'stretching',
    ],
    catatan:
      'Cocok untuk pemula. Jaga percakapan tetap mungkin selama sesi dan usahakan mencapai 150 menit per minggu.',
  },
  {
    id: 'turun-interval',
    goal: 'lose',
    judul: 'Latihan Interval dan Lompat Tali',
    difficulty: 'Lanjutan',
    location: 'Gym dan luar ruangan',
    equipment: 'Tali lompat',
    steps: [
      { day: 0, exerciseId: 'hiit' },
      { day: 2, exerciseId: 'lompat_tali' },
      { day: 4, exerciseId: 'sprint_interval' },
      { day: 6, exerciseId: 'core_abs' },
    ],
    intensitas: 'tinggi',
    deskripsi:
      'Sesi interval intensitas tinggi untuk efisiensi waktu dan peningkatan kebugaran kardiorespirasi.',
    sesiPerMinggu: 4,
    durasiSesiMenit: 35,
    exerciseIds: [
      'hiit',
      'lompat_tali',
      'sprint_interval',
      'crossfit_circuit',
      'core_abs',
    ],
    catatan:
      'Butuh dasar kebugaran. Beri jeda antar sesi intens dan hentikan bila nyeri atau pusing.',
  },
  {
    id: 'turun-sendi-aman',
    goal: 'lose',
    judul: 'Renang dan Kardio di Gym',
    difficulty: 'Menengah',
    location: 'Gym dan kolam',
    equipment: 'Sepeda statis',
    steps: [
      { day: 0, exerciseId: 'renang_gaya_bebas' },
      { day: 2, exerciseId: 'aqua_aerobics' },
      { day: 4, exerciseId: 'sepeda_statis' },
    ],
    intensitas: 'sedang',
    deskripsi:
      'Latihan minim benturan di air dan mesin kardio untuk mengurangi beban pada sendi.',
    sesiPerMinggu: 3,
    durasiSesiMenit: 40,
    exerciseIds: [
      'renang_gaya_bebas',
      'aqua_aerobics',
      'sepeda_statis',
      'elliptical',
      'mobility',
    ],
    catatan:
      'Atur intensitas nyaman, terutama bila ada riwayat cedera. Fokus pada konsistensi, bukan kecepatan.',
  },
  {
    id: 'naik-gym-dasar',
    goal: 'gain',
    judul: 'Latihan Beban di Gym',
    difficulty: 'Menengah',
    location: 'Gym',
    equipment: 'Beban dan mesin kabel',
    steps: [
      { day: 0, exerciseId: 'angkat_beban_umum' },
      { day: 2, exerciseId: 'beban_bebas' },
      { day: 4, exerciseId: 'mesin_cable_gym' },
    ],
    intensitas: 'sedang',
    deskripsi:
      'Program kekuatan dasar dengan beban dan mesin untuk mendukung pertambahan massa otot.',
    sesiPerMinggu: 3,
    durasiSesiMenit: 45,
    exerciseIds: [
      'angkat_beban_umum',
      'beban_bebas',
      'mesin_cable_gym',
      'calisthenics',
      'core_abs',
    ],
    catatan:
      'Naikkan beban bertahap dan prioritaskan teknik. Kombinasikan dengan asupan protein yang cukup.',
  },
  {
    id: 'naik-hybrid',
    goal: 'gain',
    judul: 'Kombinasi Beban dan Kardio',
    difficulty: 'Lanjutan',
    location: 'Gym dan luar ruangan',
    equipment: 'Beban, kettlebell, mesin dayung',
    steps: [
      { day: 0, exerciseId: 'beban_bebas' },
      { day: 2, exerciseId: 'rowing_machine' },
      { day: 4, exerciseId: 'kettlebell' },
      { day: 6, exerciseId: 'hiking' },
    ],
    intensitas: 'tinggi',
    deskripsi:
      'Gabungan latihan beban, kettlebell, dan kardio untuk kekuatan sekaligus kebugaran menyeluruh.',
    sesiPerMinggu: 4,
    durasiSesiMenit: 45,
    exerciseIds: [
      'beban_bebas',
      'kettlebell',
      'crossfit_circuit',
      'rowing_machine',
      'hiking',
    ],
    catatan:
      'Pastikan pemulihan cukup di antara sesi berat. Kurangi volume bila kualitas gerakan menurun.',
  },
  ...HOME_PROGRAMS,
  {
    id: 'jaga-seimbang',
    goal: 'maintain',
    judul: 'Joging, Beban, dan Bulu Tangkis',
    difficulty: 'Menengah',
    location: 'Gym dan lapangan',
    equipment: 'Beban, raket dan kok',
    steps: [
      { day: 0, exerciseId: 'jogging_santai' },
      { day: 2, exerciseId: 'angkat_beban_umum' },
      { day: 4, exerciseId: 'badminton' },
    ],
    intensitas: 'sedang',
    deskripsi:
      'Rutinitas seimbang antara kardio, kekuatan, dan mobilitas untuk menjaga kebugaran.',
    sesiPerMinggu: 3,
    durasiSesiMenit: 40,
    exerciseIds: [
      'jogging_santai',
      'angkat_beban_umum',
      'badminton',
      'yoga',
      'core_abs',
    ],
    catatan:
      'Pertahankan ritme yang nyaman dan variasikan intensitas agar tubuh tetap tertantang.',
  },
  {
    id: 'kardio-sosial',
    goal: 'maintain',
    judul: 'Futsal, Basket, dan Bulu Tangkis',
    difficulty: 'Menengah',
    location: 'Lapangan',
    equipment: 'Bola, raket dan kok',
    steps: [
      { day: 0, exerciseId: 'futsal' },
      { day: 2, exerciseId: 'basket' },
      { day: 4, exerciseId: 'badminton' },
    ],
    intensitas: 'sedang',
    deskripsi:
      'Olahraga beregu dan raket untuk menjaga kebugaran sambil tetap bersenang-senang.',
    sesiPerMinggu: 3,
    durasiSesiMenit: 45,
    exerciseIds: [
      'futsal',
      'basket',
      'badminton',
      'tenis',
      'jalan_cepat',
    ],
    catatan:
      'Lakukan pemanasan dan pendinginan. Sesuaikan intensitas dengan kondisi tubuh dan teman bermain.',
  },
  {
    id: 'mobilitas-core',
    goal: 'maintain',
    judul: 'Pilates, Yoga, dan Peregangan',
    difficulty: 'Pemula',
    location: 'Rumah atau studio',
    equipment: 'Tanpa alat',
    steps: [
      { day: 0, exerciseId: 'pilates_mat' },
      { day: 2, exerciseId: 'yoga' },
      { day: 4, exerciseId: 'stretching' },
    ],
    intensitas: 'ringan',
    deskripsi:
      'Latihan mobilitas, core, dan jalan santai untuk menjaga kelenturan serta postur.',
    sesiPerMinggu: 3,
    durasiSesiMenit: 30,
    exerciseIds: [
      'pilates_mat',
      'yoga',
      'stretching',
      'mobility',
      'jalan_santai',
    ],
    catatan:
      'Gerakkan tubuh secara perlahan dan hindari memaksakan rentang gerak yang nyeri.',
  },
];

export function getProgramOptions(goal?: WeightGoal): ProgramDef[] {
  if (goal === undefined) {
    return [];
  }
  return PROGRAMS.filter((program) => program.goal === goal);
}

export function getProgramById(id: string): ProgramDef | undefined {
  return PROGRAMS.find((program) => program.id === id);
}

export function getRecommendedExerciseIds(goal?: WeightGoal): string[] {
  const ids = new Set<string>();

  for (const program of getProgramOptions(goal)) {
    for (const exerciseId of program.exerciseIds) {
      ids.add(exerciseId);
    }
  }

  return [...ids];
}
