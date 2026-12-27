export type ExerciseCategory =
  | 'lari_jalan'
  | 'gym'
  | 'kardio'
  | 'renang_air'
  | 'mind_body'
  | 'bola_raket'
  | 'bela_diri'
  | 'outdoor_rekreasi';

export type ExerciseTag = 'lari' | 'jalan' | 'pilates';

export const DIFFICULTIES = ['Pemula', 'Menengah', 'Lanjutan'] as const;
export const LOCATIONS = ['Rumah', 'Gym', 'Luar ruangan', 'Kolam', 'Lapangan', 'Studio'] as const;
export const EQUIPMENT = ['Tanpa alat', 'Treadmill', 'Beban', 'Mesin', 'Lainnya'] as const;
export type Difficulty = typeof DIFFICULTIES[number];
export type Location = typeof LOCATIONS[number];
export type Equipment = typeof EQUIPMENT[number];
export type Muscle = 'kaki' | 'inti' | 'dada' | 'lengan' | 'punggung' | 'bahu';

export interface ExerciseDef {
  id: string;
  nama: string;
  kategori: ExerciseCategory;
  met: number;
  ikon: string;
  fokus: string;
  difficulty: Difficulty;
  locations: Location[];
  equipment: Equipment[];
  strengthGroups?: Muscle[];
  tipsPemulihan: string[];
  tags?: ExerciseTag[];
  subOptions?: string[];
}

export interface ExerciseCategoryMeta {
  id: ExerciseCategory;
  label: string;
  icon: string;
}
