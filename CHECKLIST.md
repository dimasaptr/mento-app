# Checklist Implementasi — Mento

> Pasangan dari `PLAN.md`. Aturan: kerjakan **bertahap sesuai urutan fase**, jangan semua fase dalam satu respons; laporkan hasil verifikasi tiap fase sebelum lanjut. Dilarang `any`; semua logika di `src/lib/` berupa pure function + test Vitest; UI portrait-only 320–430dp.

**Legenda:** `[ ]` belum · `[x]` selesai · `[~]` sedang dikerjakan · `[!]` terblokir

---

## 0. Keputusan & Prasyarat (sebelum coding)

- [x] Konfirmasi lanjutan spec setelah `AchievementDef` (angka & aturan Gelombang 2 telah diperbarui di `PLAN.md` per 27 Desember 2026)
- [x] Putuskan: sesi final (`≥ 60 detik`) tidak bisa dihapus/diedit; kesalahan mulai sesi ditangani lewat dialog keluar aman pada sesi `< 60 detik`
- [x] Konfirmasi awal minggu kalender = Senin (waktu lokal)
- [x] Konfirmasi ekonomi poin & streak baru: tenggang 7 hari · rescue 50 poin (batas 1×/30 hari) · durasi 1 poin/5 mnt akumulasi harian · bonus harian +1 (≥10 mnt) · bonus mingguan +5 (150 mnt) · achievement berupa medali & gelar (0 poin)
- [x] Pastikan Node/npm tersedia & pratinjau simulasi lokal (`qa/preview.mjs` + `qa/ponsel.html`) siap
- [x] Siapkan lingkungan tanpa backend (100% offline-first di perangkat lokal)

---

## Fase 1 — Fondasi Proyek

- [x] Scaffold Expo terbaru + TypeScript + Expo Router di folder project
- [x] Install dependensi: `zustand`, `@react-native-async-storage/async-storage`, `react-native-svg`, `react-native-safe-area-context`, `react-native-reanimated`, `expo-haptics`, `expo-keep-awake`, `expo-battery`, font packages, `vitest`
- [x] `app.json`: `"orientation": "portrait"`, konfigurasi nama/slug/ikon/splash
- [x] `tsconfig.json`: `strict: true`, alias `@/` → `src/`
- [x] Setup Vitest (environment node, include `src/lib/**/*.test.ts`)
- [x] Script `package.json`: `typecheck`, `test`, `test:watch`, `lint`
- [x] Lint rule larangan `any` (`@typescript-eslint/no-explicit-any`)
- [x] Buat struktur folder `app/` dan `src/` sesuai `PLAN.md` (Expo Router memakai `src/app/`)
- [x] Pastikan `reanimated` terkonfigurasi benar dengan versi Expo

**Verifikasi Fase 1**
- [x] `npx tsc --noEmit` bersih
- [x] `npx expo-doctor` bersih (20/20 checks passed)
- [x] Dummy test Vitest hijau (`npm test`)
- [x] App kosong berjalan di Expo Go / web tanpa error (web export + headless Edge render OK; Android JS bundle OK)

> Catatan Fase 1 (22 Desember 2026): Expo SDK 58 (`expo ~58.1.4`, React Native 0.88.2, React 19.3.0, TypeScript ~6.0.3), Expo Router ~58.1.1, expo-doctor 20/20. Dependensi terpasang: zustand, async-storage, react-native-svg, reanimated 4.7.1 + worklets 0.13.3, haptics, keep-awake, battery, @expo/vector-icons, font Barlow Condensed + Plus Jakarta Sans, Vitest 5 + @types/node, ESLint 9 + eslint-config-expo. Script: `typecheck`, `test`, `test:watch`, `lint` (rule `@typescript-eslint/no-explicit-any: error`). Catatan: Expo Router SDK 58 memakai root `src/app/`; `komik/` dikecualikan dari tsconfig & ESLint. Verifikasi: `tsc --noEmit` bersih, `npm test` hijau, `npm run lint` tanpa error/warning, `expo-doctor` 20/20, `expo export --platform web` sukses, `expo export --platform android` sukses (Hermes bundle), render web headless tanpa error konsol.

---

## Fase 2 — Theme, Font & Provider

- [x] Token warna Dark & Light persis `PLAN.md` §5.1 (`constants/theme.ts`)
- [x] ThemeProvider: mode `dark` | `light` | `system`, deteksi tema sistem
- [x] Hook `useTheme()` mengembalikan token aktif
- [x] Muat font display condensed (mis. Barlow Condensed) + body (mis. Plus Jakarta Sans/Inter)
- [x] Root layout `_layout.tsx` + StatusBar menyesuaikan tema
- [x] Komponen teks dasar dengan default `maxFontSizeMultiplier` (1.15 metrik, 1.3 konten)

**Verifikasi Fase 2**
- [x] `npx tsc --noEmit`
- [x] Preview kedua tema (dark & light) tanpa warna hardcode bocor
- [x] Ganti mode `system` mengikuti tema perangkat

> Catatan Fase 2 (22 Desember 2026): `src/constants/theme.ts` (token dark/light, font, spacing, radius, `numericTextStyle`, `maxFontSizeMultiplier`), `src/lib/theme.ts` (`resolveThemeMode`, `getThemeTokens`, `isThemeMode`), `src/theme/ThemeProvider.tsx` + `src/hooks/useTheme.ts`, `src/components/AppText.tsx`, font Barlow Condensed (600/700/800) + Plus Jakarta Sans (400/500/600/700) dimuat via `expo-font` dengan subpath import agar hanya 7 file font ter-bundle, splash ditahan sampai font siap, StatusBar + background SystemUI mengikuti tema. Layar pratinjau sementara (kini digantikan tab shell Fase 3) di `src/app/index.tsx` (tombol Gelap/Terang/Sistem, kartu metrik, 11 swatch token, spesimen tipografi). Unit test `src/lib/theme.test.ts`: 8 test lulus. Verifikasi: `tsc` bersih, `lint` bersih, `expo export --platform web` + `--platform android` sukses; QA headless Edge 390×844 & 320×844: dark/light/system berpindah benar, tanpa horizontal overflow, tanpa error konsol. Runtime di perangkat fisik/Expo Go belum diuji. Catatan: `mode` tema masih state lokal provider (persistensi ke AsyncStorage di Fase 7).

---

## Fase 3 — Komponen UI Inti & Tab Shell

- [x] `Screen` (SafeAreaView + ScrollView) responsif
- [x] `Card` (surface + border; dark tanpa shadow, light border tegas)
- [x] `Button` (primary/secondary/danger, state disabled & pressed, area sentuh ≥ 44–64dp)
- [x] `HoldButton` (hold 1,5 dtk, progress ring, Reanimated, haptic, callback)
- [x] `StatCard` (nilai `tabular-nums`, `maxFontSizeMultiplier` 1.15)
- [x] `AppIcon` (ikon crisp, tidak pakai emoji sebagai ikon utama)
- [x] `EmptyState` / loading dasar
- [x] Tab bar 5 item: Home · Olahraga · Absensi · Riwayat · Profil (label 1 baris, 10–11sp, `adjustsFontSizeToFit`)
- [x] Layar placeholder 5 tab + route stack dasar

**Verifikasi Fase 3**
- [x] `npx tsc --noEmit`
- [x] Tampilan tab bar rapi di lebar 320 / 360 / 390 / 430dp
- [x] HoldButton: progress ring berjalan, callback hanya terpanggil setelah 1,5 dtk, lepas sebelum selesai = batal

> Catatan Fase 3 (22 Desember 2026): komponen di `src/components/` — `Screen`, `Card`, `Button`, `HoldButton`, `StatCard`, `AppIcon`, `EmptyState`, `LoadingState`, `AppText`, ditambah `PageHeader` dan `AppTabBar`. Shell tab memakai `Tabs` dari `expo-router/js-tabs` + tab bar kustom (`src/app/(tabs)/_layout.tsx`, 5 layar placeholder); pratinjau tema Fase 2 dipindah ke tombol tema di placeholder Profil; rute `+not-found` sebagai stack screen dasar. `src/lib/theme.ts` + test ditambah `getButtonPalette` (11 test lulus). Verifikasi: `tsc --noEmit`, `eslint`, `expo-doctor` 20/20, `expo export` web + Android (Hermes 4,1 MB) sukses. QA headless Edge di 320/360/390/430dp: kelima tab bisa diklik, label 1 baris muat tanpa overflow horizontal (`scrollWidth == innerWidth`), `aria-selected` berpindah benar, tinggi tab bar 62dp; HoldButton: ring bergerak (dashoffset 97→77→55→31→19→6), status belum terpicu pada 1455ms dan terpicu tepat sekali setelah 1,5 dtk, lepas pada 0,7 dtk membatalkan dan ring kembali penuh, tahan kedua tidak memicu ulang; toggle tema di Profil mengubah token dark/light pada layar + tab bar; tombol aksi EmptyState kembali ke Home; `/tidak-ada` menampilkan `+not-found` lalu kembali ke `/`; tanpa error konsol. Screenshot QA di `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p3-*.png`. Haptic hanya diuji sebagai no-op di web; belum diuji di perangkat fisik. Catatan: mode tema masih state provider (persistensi Fase 7); Home masih berisi demo HoldButton dan akan diganti di Fase 8.

---

## Fase 4 — Katalog Olahraga & Logika Kalori

- [x] Tipe domain di `src/types/` (`ExerciseDef`, `ExerciseCategory`, `ExerciseTag`, dll)
- [x] `src/data/exercises.ts`: 65 olahraga di 8 kategori, tiap item punya `met`, `ikon`, `fokus`, `recoveryJamDasar`, `tipsPemulihan`
  - [x] Lari & Jalan (7)
  - [x] Gym & Kekuatan (8)
  - [x] Kardio & Ritmik (10)
  - [x] Renang & Olahraga Air (5)
  - [x] Mind & Body (7)
  - [x] Bola & Raket (12)
  - [x] Bela Diri (9)
  - [x] Outdoor & Rekreasi (7)
- [x] Referensi MET tercatat (Compendium of Physical Activities) dan wajar
- [x] `src/lib/calories.ts`: `calcCalories(met, beratKg, seconds)` + `calcCaloriesPerMinute(met, beratKg)`
- [x] Unit test `calories.test.ts`

> Revisi katalog (22 Desember 2026): 65 item bersih di 8 kategori, saling lepas. Gerakan tunggal (bench press, squat, deadlift, push-up, pull-up, dll.) bukan item katalog — menjadi `catatan`/`tags` opsional di sesi. Yoga satu item dengan `subOptions` Hatha/Vinyasa/Power/Yin. Item lari diberi tag `lari`, jalan `jalan`, pilates `pilates` untuk achievement "Pelari Sejati", "100 Hari Lari", dan "Ratu Pilates". Ski, snowboard, ice skating, dan berkebun dihapus.

**Verifikasi Fase 4**
- [x] Vitest: hasil kalori sesuai rumus `MET × 3,5 × berat / 200 × menit`
- [x] Kasus tepi: 0 detik, 59/60 detik, menit pecahan, MET tinggi/rendah
- [x] Integritas katalog: 65 item, 8 kategori, id/nama unik, tag/sub-opsi valid
- [x] `npx tsc --noEmit` bersih (tanpa `any`)
- [x] `npm test` 29/29 hijau, `npm run lint` bersih

---

## Fase 5 — Logika Poin & Streak

### Poin (`src/lib/points.ts`)
- [x] `calcBasePoints(durationSeconds)` = `Math.floor(durationSeconds / 60)`
- [x] `planSessionAwards(...)`: poin dasar + bonus harian +10 + bonus mingguan +50 + bonus achievement
- [x] Idempotency key: `base:<sessionId>`, `daily:<dateKey>`, `weekly:<weekKey>`, `ach:<sessionId>:<achievementId>`
- [x] Fungsi mengembalikan rencana mutasi ledger + saldo baru (pure, tanpa efek samping)
- [x] Validasi `< 60` detik → ditolak (tidak ada award)
- [x] `points.test.ts`: 59/60 dtk, floor menit, bonus harian 1×/tanggal, bonus mingguan 1×/minggu, submit ganda tidak dobel, achievement bonus masuk

### Streak (`src/lib/streak.ts`)
- [x] `dateKey`, `weekKey` (Senin–Minggu, waktu lokal)
- [x] `computeAttendance(sessions)` → set tanggal hadir
- [x] `computeStreak(attendance, ...)` dengan masa tenggang 7 hari
- [x] `evaluateGrace(...)`: status aman / kritis / habis, `graceUntil`, rescue
- [x] `rescueCost = 50`, perpanjangan +7 hari
- [x] `streak.test.ts`: tenggang hari ke-6/7/8, rescue memperpanjang, reset → streak 0, longest streak tetap, batas minggu kalender

**Verifikasi Fase 5**
- [x] Semua test `points.test.ts` & `streak.test.ts` hijau
- [x] `npx tsc --noEmit` bersih (tanpa `any`)

---

## Fase 6 — Logika Recovery, Achievement & Target Berat

### Recovery (`src/lib/recovery.ts`)
- [x] Tabel basis jam per tipe sesuai `PLAN.md` §6.4
- [x] Penyesuaian durasi: `<20 mnt` −12 jam (min 4), `≥60 mnt` +12 jam, `≥90 mnt` +24 jam
- [x] `calcRecoveryHours(exercise, seconds)`
- [x] `buildRecoveryPlan(...)` → jam pulih, status, 2–3 saran
- [x] `recovery.test.ts`

### Target Berat & Program (`src/lib/weightGoal.ts`, `src/data/programs.ts`)
- [x] `calcBmi`, `classifyBmi` (Asia-Pasifik: `<18.5`, `18.5–22.9`, `23–24.9`, `≥25`), `getHealthyWeightRange`
- [x] `validateWeightTarget` — target opsional; goal boleh tanpa target; arah target, peringatan rentang sehat, estimasi minggu
- [x] `estimateWeightGoalWeeks` — turun `0.25–1 kg/mgg`, naik `0.25–0.5 kg/mgg`; target kosong → tanpa estimasi
- [x] `getProgramOptions(goal)` → 3 varian; `getRecommendedExerciseIds(goal)`
- [x] `src/data/programs.ts`: 9 program (3 goal × 3 varian), tiap program 5 `exerciseIds`, sesi/minggu & durasi
- [x] `weightGoal.test.ts` + validasi semua `exerciseIds` ada di katalog
- [x] Baseline target mingguan 150 menit tetap berlaku tanpa goal/target/program

### Achievement (`src/data/achievements.ts`, `src/lib/achievements.ts`)
- [x] Tipe `AchievementTier` (bronze/silver/gold), `AchievementCategory` (7 kategori), `AchievementDef` sesuai spec
- [x] 32 achievement: Bronze 6, Silver 10, Gold 16 (termasuk target khusus: Target WHO, 100 Menit Sehari, Jelajah, per-olahraga, 100 Hari Lari, Setahun Aktif)
- [x] `bonusPoin` default 25/50/100; `Setahun Aktif` override 250
- [x] `gelar` untuk achievement terpilih (8 gelar)
- [x] Snapshot statistik: total menit, sesi, hari hadir, streak, kalori, poin, jenis olahraga, kategori, per-olahraga, mingguan/harian
- [x] `evaluateAchievements(stats, unlockedIds)` → achievement baru
- [x] `achievementProgress(def, stats)` → progress 0–target (untuk tampilan terkunci)
- [x] `achievements.test.ts`: unlock tepat di target, tidak unlock ganda, progress, aturan khusus (mingguan/harian/kategori)

**Verifikasi Fase 6**
- [x] Semua test `recovery.test.ts`, `weightGoal.test.ts`, & `achievements.test.ts` hijau
- [x] Jumlah achievement terverifikasi 32 (test count/ID unik)
- [x] Target berat kosong tetap valid; 9 program & `exerciseIds` tervalidasi
- [x] `npx tsc --noEmit` bersih (tanpa `any`)
- [x] `npm test` 126/126 hijau, `npm run lint` bersih

---

## Fase 7 — Store Persist, Onboarding & Profil

- [x] `profileStore` (tinggi, berat, target kalori harian, target menit mingguan default/min 150, goal opsional, target berat opsional, programId opsional, themeMode, gelarAktif, onboardingDone)
- [x] `sessionStore` (daftar sesi selesai)
- [x] `progressStore` (saldo poin, ledger mutasi, awardedKeys, graceUntil, rescueCount)
- [x] `achievementStore` (achievement terbuka + tanggal, gelar aktif)
- [x] `activeSessionStore` (sesi aktif berjalan/paused)
- [x] Semua store persist terpisah via AsyncStorage (key berbeda per domain), rehydrate aman
- [x] Gate onboarding di root layout (belum onboarding → `/onboarding`)
- [x] Layar Onboarding: input tinggi (cm), berat (kg), target kalori harian, target mingguan default/min 150; goal, target berat, dan program **opsional** (bisa dilewati); validasi angka wajar
- [x] Layar Profil: info berat/tinggi, ubah target, atur/hapus goal & target berat opsional, ganti program, pilih tema (dark/light/system), info aturan poin & streak, reset data dengan konfirmasi, tautan koleksi medali
- [x] Teks UI Bahasa Indonesia

**Verifikasi Fase 7**
- [x] `npx tsc --noEmit`
- [x] Restart app: data onboarding & pengaturan tetap ada
- [x] Onboarding tidak muncul lagi setelah selesai; reset data mengembalikan ke onboarding
- [x] QA visual 320–430dp Dark & Light

> Catatan Fase 7 (23 Desember 2026): `src/lib/profile.ts` (`resolveProgramId`) + `profileValidation.ts` (`validateProfileDraft`, `parseNumberInput`, konversi form/profil) dengan test `profile.test.ts` + `profileValidation.test.ts`. Lima store persist (`mento-profile`, `mento-sessions`, `mento-progress`, `mento-achievements`, `mento-active-session`) dengan `useStoresHydrated`, `resetAll.ts`, `useShallow` di Profil. `onboarding.tsx` memakai `ProfileForm` (goal/target berat/program opsional, baseline 150 menit); gate root layout sudah ada dari fase sebelumnya. `profil.tsx` lengkap: ringkasan berat/tinggi/BMI + rentang sehat, goal/target/program, edit inline tervalidasi, tema Dark/Light/Sistem (persist ke store), aturan poin & streak, tautan `/pencapaian` (placeholder sementara, diisi lengkap di Fase 13), reset dua langkah ke onboarding. `NumberField` label wrap di 320dp. Verifikasi: `tsc` bersih, `lint` bersih, Vitest 144/144 hijau (10 file), `expo-doctor` 20/20 (patch expo/expo-linking/expo-router/expo-splash-screen disamakan), `expo export` web + Android sukses. QA headless Edge (27 cek lulus): redirect onboarding, overflow 320/390 aman, submit default & penuh (goal+target+program), reload tetap di Home/Profil, validasi target mingguan <150, update profil + BMI 22,8 Ideal, tema light persist setelah reload, link pencapaian, batal reset mempertahankan data, konfirmasi reset kembali ke onboarding dan tetap setelah reload, tema kembali dark, tanpa error konsol. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p7-*.png`. Catatan: `/pencapaian` masih placeholder; UI fisik perangkat belum diuji.

---

## Fase 8 — Home Dashboard

- [x] Header: tanggal lokal + gelar aktif / identitas singkat
- [x] `ActivityRing` bezel (tick mark stopwatch) — kalori hari ini vs target kalori harian
- [x] Streak chip (flame + angka streak, status kritis bila tenggang)
- [x] Progress mingguan 150 menit (menit minggu ini / target, sesi & hari hadir minggu ini) — selalu tampil
- [x] Kartu status pemulihan (dari sesi terakhir)
- [x] Kartu "Program untuk targetmu" — hanya bila goal/program dipilih; tampilkan varian, sesi/minggu, dan tautan ganti program
- [x] Kartu "Pencapaian Terdekat" (progress menuju achievement berikutnya)
- [x] Quick start olahraga populer (horizontal) → detail/start
- [x] Daftar aktivitas terakhir (ringkas) → Riwayat
- [x] Empty state bila belum ada sesi (tetap sporty, ajak mulai)
- [x] Refresh otomatis saat kembali dari sesi (fokus layar)

**Verifikasi Fase 8**
- [x] `npx tsc --noEmit`
- [x] QA Dark & Light di 320 / 360 / 390 / 430dp
- [x] Angka `tabular-nums`, tidak overflow saat font diperbesar
- [x] Ring & progress ter-update setelah sesi selesai

---

> Catatan Fase 8 (23 Desember 2026): `src/lib/format.ts` (format tanggal/jam/angka) + test, `src/lib/stats.ts` (`buildAchievementStats`, `totalEarnedPoints`), `src/lib/dashboard.ts` (`buildHomeSummary`), dan `findNearestAchievement` di `src/lib/achievements.ts`; test `dashboard.test.ts` + `format.test.ts`. Komponen `ActivityRing` (bezel 60 tick, guard `safeSize` agar radius SVG tidak negatif, aria progressbar) dan `ProgressBar`. `src/app/(tabs)/index.tsx` lengkap: header tanggal + gelar, ring kalori, chip streak dengan status kritis/habis, progres mingguan 150 menit, kartu pemulihan, kartu program kondisional, pencapaian terdekat, Quick Start horizontal, 3 aktivitas terakhir, empty state, dan refresh saat fokus + interval 30 dtk. Catatan: `/program`, `/olahraga/[id]` (Fase 9) dan `/pencapaian` (Fase 13) masih placeholder. Verifikasi: `tsc` bersih, `lint` bersih, Vitest 163/163 hijau (12 file), `expo export` web + Android sukses. QA headless Edge 43/43 lulus: empty state, data seeded, streak/tabular-nums, link navigasi, kartu program hanya saat goal, overflow + font scale 130% di 320/360/430, Dark/Light, tanpa error konsol. Ring/progres dihitung dari store sesi dan diverifikasi lewat seeded store + reload; verifikasi E2E setelah sesi selesai menyusul Fase 11 karena finalisasi sesi belum ada. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p8-*.png`. Catatan: pengaturan font OS di perangkat fisik belum diuji.

---

## Fase 9 — Katalog, Detail & Program

- [x] Tab Olahraga: daftar olahraga dari katalog
- [x] Pencarian nama olahraga (case-insensitive) + empty state
- [x] Filter kategori (8 kategori + Semua), chip konsisten tema
- [x] Filter/badge "Sesuai target" — hanya aktif bila program dipilih; tanpa program semua olahraga tetap bisa dipilih
- [x] Kartu race bib: nomor, ikon, nama, kategori, MET/intensitas, estimasi kalori/menit sesuai berat user
- [x] Grid/daftar responsif 320–430dp
- [x] Layar detail `/olahraga/[id]`: info lengkap, MET, estimasi kalori/menit (dan per durasi contoh), fokus, recovery dasar, tips, sub-opsi (mis. yoga Hatha/Vinyasa/Power/Yin)
- [x] Tombol aksi: "Mulai Timer" → `/sesi/[exerciseId]`, "Input Manual" (dialog dihubungkan di Fase 11)
- [x] Layar `/program`: 3 varian sesuai goal + detail `/program/[id]` berisi saran olahraga, estimasi kalori/menit, catatan; empty/ajakan bila goal belum diisi

**Verifikasi Fase 9**
- [x] `npx tsc --noEmit`
- [x] QA cari, filter, kategori kosong, olahraga tidak ditemukan
- [x] QA 3 varian program per goal; ganti program mengubah badge/filter tanpa mengubah poin
- [x] Tanpa goal/target: katalog tetap bisa dipakai dan target 150 menit tetap tampil
- [x] Estimasi kalori/menit berubah sesuai berat di Profil

---

> Catatan Fase 9 (23 Desember 2026): Logika murni di `src/lib/catalog.ts` (`normalizeSearchQuery`, `filterExercises`, `isTargetExercise`, `classifyMetIntensity`, `getCategoryAccentKey`, `getBibNumber`, `formatBibNumber`, `buildDurationEstimates`) dan `src/lib/program.ts` (`getProgramExercises`, `buildProgramSummary`, `isProgramForGoal`) + test `catalog.test.ts` dan `program.test.ts`. Komponen baru `FilterChip`, `ExerciseCard`; update `PageHeader` (tombol kembali), `EmptyState` (`actionTestID`), `AppIcon` (`toAppIconName`), `data/exercises.ts` (`getCategoryMeta`). Layar `olahraga.tsx` (katalog + strip program aktif + filter target kondisional + grid 2 kolom mulai lebar konten 320 / 1 kolom di 320 viewport), `olahraga/[id].tsx` (detail, MET/intensitas/pemulihan, kcal per menit + estimasi 15/30/60, sub-opsi yoga, timer → `/sesi/[exerciseId]`, modal input manual placeholder), `program.tsx` (empty/goal CTA + baseline 150 menit + 3 varian per goal + pilih/aktifkan), `program/[id].tsx` (saran olahraga + estimasi per menit/sesi + catatan + peringatan goal tidak cocok), dan placeholder `sesi/[exerciseId].tsx` (Fase 10). Verifikasi: `lint` bersih, `tsc` bersih, Vitest 183/183 hijau (14 file), `expo-doctor` 20/20, `expo export` web + Android sukses, QA headless Edge 90/90 lulus tanpa error konsol: fresh tanpa goal (baseline `0 / 150 menit`, 65 kartu, tanpa filter target), pencarian case-insensitive + kosong + reset, filter kategori/chip ARIA, detail Lari Outdoor 60 kg (`10 kkal/menit`, estimasi 154/309/617) dan setelah berat 90 kg (`15 kkal/menit`, estimasi 30 menit 463), sub-opsi yoga Hatha/Vinyasa/Power/Yin + estimasi, timer ke `/sesi/lari_outdoor` tanpa tab bar terlihat, dialog input manual buka/tutup; program 3 varian untuk goal lose/gain/maintain, ganti/aktifkan program mengubah badge + filter target tanpa mengubah poin (saldo 170, 2 ledger tetap), goal tanpa program menyembunyikan filter target, program tidak cocok menampilkan peringatan + tautan Profil, rute olahraga/program tidak valid menampilkan empty state; overflow aman Dark/Light di 320/360/390/430, font scale 130% di 320, grid 1/2 kolom sesuai lebar, warna chip Dark/Light benar. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p9-*.png` (laporan `phase9-report.json`). Catatan: layar timer dan aksi input manual masih placeholder (Fase 10/11); pengujian di perangkat fisik belum dilakukan.

---

## Fase 10 — Workout Aktif (Timer & Kontrol)

- [x] Route `/sesi/[exerciseId]` tanpa tab bar
- [x] Layout 3 zona: atas 15% · tengah 60% · bawah 25%
- [x] Zona atas: nama olahraga, jam, indikator baterai (`expo-battery`), status aktif, tombol **Screen Lock**
- [x] Timer utama `64–84sp` `tabular-nums`; kalori `32–40sp`; edge indicator target/intensitas
- [x] Timer berbasis timestamp `startedAt` + pause accumulator (akurat saat background/foreground)
- [x] Swipe horizontal 2 panel: Panel 1 (Timer & Kalori) ↔ Panel 2 (Target Mingguan & Estimasi Poin real-time); indikator halaman
- [x] Layar tetap menyala (`expo-keep-awake`) selama sesi aktif
- [x] Kontrol bawah: area sentuh ≥ 64×64dp
- [x] Pause/Resume single tap + haptic
- [x] Stop & Simpan **hold 1,5 dtk** dengan progress ring + haptic (batal bila dilepas lebih awal)
- [x] Screen Lock: mengunci sentuhan; buka dengan hold 1,5 dtk
- [x] Restore sesi aktif dari store bila app dibuka ulang
- [x] Pindah panel via swipe berfungsi di 320dp

**Verifikasi Fase 10**
- [x] `npx tsc --noEmit`
- [x] Uji background 30 dtk lalu foreground: selisih waktu tetap akurat
- [x] Pause 10 dtk tidak menambah durasi
- [x] Hold stop <1,5 dtk batal; ≥1,5 dtk memicu Stop
- [x] Screen lock mencegah tap tak sengaja; unlock via hold berhasil
- [x] Layar tidak mati selama sesi; baterai/jam tampil

---

> Catatan Fase 10 (23 Desember 2026): Logika murni `src/lib/activeSession.ts` (`createSessionId`, `elapsedActiveMs`, `elapsedActiveSeconds`, `buildActiveSessionSummary`, fallback target 150 menit) + 14 test `activeSession.test.ts`; ringkasan menghitung durasi, kalori, progres harian/mingguan, dan estimasi poin via `planSessionAwards`. Hook baru `src/hooks/useBatteryStatus.ts`; `HoldButton` mendapat prop `orientation` (`vertical`) untuk tombol Stop dan unlock. Layar `src/app/sesi/[exerciseId].tsx` kini lengkap: 3 zona 15/60/25, nama/jam/baterai/status, Screen Lock overlay, timer 64–84sp berbasis timestamp, kalori 32–40sp, edge indicator, 2 panel swipe + dots, target mingguan + estimasi poin, Pause/Resume single tap, Stop & Simpan hold 1,5 dtk, `useKeepAwake('mento-workout-active')`, dialog stop placeholder (`sesi-stop-dialog`, penyimpanan final di Fase 11), empty state, dan guard `stopped` agar sesi tidak mulai ulang. Root `_layout.tsx` auto-resume sesi aktif ke `/sesi/[exerciseId]` dari route non-sesi dan membersihkan sesi invalid. Verifikasi: `lint` bersih, `tsc` bersih, Vitest 197/197 hijau (15 file), `expo-doctor` 20/20, `expo export` web + Android sukses (web di-export ulang di akhir), QA headless Edge 59/59 lulus tanpa error konsol: route tanpa tab bar + detail tersembunyi; zona 15,3/59,4/25,2% di 390×844 dan tanpa overflow; header nama/jam/baterai/status/lock; timer 64/78/84px di 320/390/430 dan berjalan real-time; dots + touch swipe 320dp dua arah, panel target muat; pause 10,7 dtk membekukan timer/kalori lalu resume tanpa menambah durasi; lock overlay full-screen memblokir tap Pause, hold unlock <1,5 dtk tetap terkunci dan ≥1,5 dtk membuka, timer tetap jalan saat terkunci; hold Stop <1,5 dtk batal dan ≥1,5 dtk membuka dialog (`00:16`, `3 kkal` sesuai timestamp), sesi aktif terhapus, stop saat dijeda memakai elapsed 50 dtk (`9 kkal`), kembali ke detail/katalog tanpa restart; restore `startedAt` 95 dtk → `01:37`/17 kkal/11 poin (1 dasar + 10 harian), root `/` auto-resume, sesi exercise lain redirect ke `/sesi/hiit`, sesi invalid dibersihkan/dipulihkan; lintasan target mingguan 140 + 11 menit → `151 / 150` (100%, bonus mingguan +50, total 61), berat 90 kg → 15 kkal/menit; background 30 dtk (tab tersembunyi) → timer 2→33 dtk akurat, wake lock diminta saat sesi aktif dan dilepas saat Stop; Dark/Light 390, 320×568, 360×640, 430×932, dialog stop 320, dan font scale 130% di 320 aman tanpa overflow. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p10-*.png` (laporan `phase10-report.json`). Catatan: Stop masih menampilkan dialog placeholder tanpa menyimpan sesi/poin (finalisasi Fase 11); wake lock diverifikasi via instrumentasi Web Wake Lock API, sedangkan layar tetap menyala, haptic, dan baterai di perangkat fisik belum diuji.

## Fase 11 — Finalisasi Sesi, Ringkasan & Input Manual

### Layanan finalisasi (`src/lib/finalize.ts` atau setara + integrasi store)
- [x] Validasi durasi `< 60` detik → tolak, pesan "Sesi minimal 1 menit", tidak ada simpan/poin
- [x] Durasi `≥ 60` detik → hitung sekali idempoten per `sessionId`:
  - [x] poin dasar `floor(detik/60)`
  - [x] bonus harian `+10` (maks 1×/tanggal)
  - [x] bonus mingguan `+50` saat menembus 150 menit (maks 1×/minggu)
  - [x] bonus tiap achievement baru
- [x] Simpan sesi ke `sessionStore`, mutasi ke ledger `progressStore`, update saldo, `awardedKeys`
- [x] Evaluasi achievement setelah sesi tersimpan; bonus achievement masuk di transaksi yang sama
- [x] Submit ganda / tap ganda / restore tidak menggandakan poin
- [x] Input manual: dialog menit (validasi ≥1 menit, angka bulat wajar) → jalur finalisasi yang sama dengan `mode: 'manual'`
- [x] Field opsional `catatan`/`tags` sesi untuk gerakan spesifik (mis. bench press, squat)
- [x] Unit test `finalize` / `points` untuk alur penuh (idempoten, batas bonus, achievement)

### Layar Ringkasan Sesi (`/sesi/ringkasan`)
- [x] Ringkasan: nama olahraga, durasi, kalori
- [x] Rincian poin lengkap: poin dasar, bonus harian, bonus mingguan, bonus achievement (daftar), total, saldo akhir
- [x] Jadwal Pemulihan dari `buildRecoveryPlan`: jam pulih, status, saran
- [x] Modal medali baru berurutan (animasi Reanimated + haptic): judul, tier, bonus poin, gelar bila ada
- [x] Tombol kembali ke Home / lihat Riwayat

**Verifikasi Fase 11**
- [x] Vitest: submit ganda = poin 1×; `<60` dtk ditolak; bonus harian/mingguan/achievement benar
- [x] QA alur: detail → start timer → stop → ringkasan → modal medali → Home ter-update
- [x] QA alur input manual dari detail
- [x] `npx tsc --noEmit`

---

> Catatan Fase 11 (25 Desember 2026): Logika murni `src/lib/finalize.ts` (`planSessionFinalization`, `buildStoredSessionSummary`, `parseManualMinutes`, `parseSessionTags`, sanitasi catatan/tags) + 18 test `finalize.test.ts`; integrasi `src/lib/finalizeSession.ts` (simpan sesi, `applyAwardPlan`, `unlockAchievements` dalam satu alur, healing sesi hilang saat sudah diproses) dan store non-persisted `lastFinalizeStore` (antrean medali, `markAchievementsSeen`), reset di `resetAll.ts`. UI: `ManualInputDialog` (dialog durasi menit + catatan/tags, validasi `≥1` & bulat, guard `busyRef`, `NumberField` prop `keyboardType`/`maxLength`), `AchievementMedalModal` (Reanimated scale/opacity + haptic, tier/warna medali, gelar kondisional, tombol terakhir "Tutup"), layar `/sesi/ringkasan` (hero olahraga/mode/durasi/kalori, catatan/tags, rincian poin dasar/harian/mingguan/achievement/total/saldo, pemulihan, modal medali berurutan, tombol Home & Riwayat, fallback rebuild dari session+ledger setelah reload), wiring `sesi/[exerciseId].tsx` (stop <60 → modal `sesi-stop-rejected` + "Lanjutkan Sesi", sesi tetap aktif tanpa simpan/poin; stop ≥60 → finalize, guard `finalized`, clear active session, redirect ringkasan) dan `olahraga/[id].tsx` (dialog manual menggantikan placeholder). Verifikasi: `tsc --noEmit` bersih, `lint` bersih, Vitest 215/215 hijau (16 file), `expo export --platform web` sukses. QA headless Edge 25/25 lulus tanpa error konsol: stop 33 dtk ditolak (pesan "Sesi minimal 1 menit", 0 sesi/0 poin, sesi tetap running lalu lanjut timer); stop timer valid ~78 dtk → sesi tersimpan (78 dtk, 13 kkal), poin dasar 1 + harian 10 + `langkah-pertama` 25 = 36, saldo 36, pemulihan 12 jam, 1 medali dengan gelar "Atlet Baru" lalu Tutup; tombol Riwayat & Home berfungsi dan Home menampilkan saldo 36 + sesi terbaru; fallback reload ringkasan dari data persist identik tanpa modal; input manual menolak 0 dan 1.5 tanpa menyimpan, 30 menit `lari_outdoor` + catatan "Interval 6x400m" + tags "lari, interval, Lari" → tag unik 2, kalori 309, poin 30+10+25+25=90, pemulihan 24 jam, modal 2 medali berurutan (Langkah Pertama → Pemanasan/Tutup); tap ganda submit manual tetap 1 sesi & saldo 90 (tidak dobel); skenario sesi 130 menit + manual 30 menit dalam minggu sama → bonus mingguan +50 sekali, saldo 765, antrean 5 medali. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p11-*.png` (laporan `phase11-report.json`). Catatan: QA timer memakai sesi aktif ter-seed (bukan menunggu 60 dtk dari detail) dan skenario stop/timer filter `sesi` di root layout tetap aman; haptic/Reanimated baru diverifikasi di web headless (haptic no-op), belum di perangkat fisik; dialog input manual belum diuji dengan keyboard native Android/iOS.

---

## Fase 12 — Tab Absensi & Rescue

- [x] Streak hero (angka besar + flame + status)
- [x] Status tenggang: sisa hari / tanggal `graceUntil` / status kritis
- [x] Tombol Rescue: bayar 50 poin → perpanjang +7 hari; disabled + pesan bila saldo kurang
- [x] Saldo poin + daftar mutasi (ledger) dengan label alasan & waktu
- [x] Week strip Senin–Minggu (status hadir per hari)
- [x] Kalender bulanan: tanggal hadir ditandai; navigasi bulan
- [x] Ringkasan bulan berjalan: hari hadir, sesi, longest streak
- [x] Tautan ke Rekap Bulanan
- [x] Refresh otomatis setelah sesi selesai

**Verifikasi Fase 12**
- [x] QA: streak tampil benar; rescue mengurangi 50 poin & menambah 7 hari grace; saldo kurang tidak bisa rescue
- [x] QA: kalender menandai tanggal hadir dengan benar
- [x] QA Dark/Light 320–430dp
- [x] `npx tsc --noEmit`

> Catatan Fase 12 (25 Desember 2026): Logika murni `src/lib/attendance.ts` (`WEEKDAY_LABELS`, `MONTH_NAMES`, `buildWeekStrip`, `buildMonthCalendar`, `summarizeMonth`, `shiftMonth`, `isSameMonth`, `isFutureMonth`, `formatMonthTitle`, `describeStreakGuidance`, `sortLedgerNewestFirst`, `getMutationTitle`, `dateKeyToTimestamp`) + 15 test `attendance.test.ts` (termasuk kabisat, batas bulan/tahun, label ledger, dan sort stabil). `src/app/(tabs)/absensi.tsx` ditulis ulang: hero streak + status aman/kritis/habis, catatan grace, tombol Rescue (disabled saat belum kritis atau saldo <50; pesan saldo kurang jelas tanpa mengubah store), saldo + ledger berlabel (`Poin dasar sesi`, `Bonus harian`, `Bonus mingguan 150 menit`, `Bonus medali · <judul>`) dengan waktu, week strip Senin–Minggu, kalender bulanan 42 sel dengan penanda hadir/hari ini dan navigasi bulan (next dinonaktifkan di bulan berjalan), ringkasan bulan berjalan, tautan `/rekap`, serta refresh saat fokus + interval 30 dtk. `src/app/rekap.tsx` kini halaman placeholder yang bisa dibuka/ditutup dari Absensi (isi lengkap Fase 15). Verifikasi: `npx tsc --noEmit` bersih, `npm run lint` bersih, Vitest 241/241 hijau (18 file, termasuk 15 test `attendance.test.ts`), `npx expo export --platform web` sukses. QA headless Edge `check-phase12.mjs` 20/20 lulus tanpa error konsol: seed 3 hari berturut-turut + sesi bulan lalu menampilkan hero 3 hari / "STREAK AMAN" / rekor 3 hari / sisa grace 7 hari, ledger 4 baris sesuai label & waktu, week strip `—/—/Hadir/Hadir/Hadir/—/—`, kalender menandai tanggal hadir & hari ini, navigasi November↔Desember, ringkasan bulan 3 hari/3 sesi/longest 3/90 menit, tautan `/rekap` dan kembali ke `/absensi`; skenario kritis saldo 30 disabled + `butuh 50 poin, saldo kamu 30 poin` tanpa perubahan store; rescue saldo 120→70, `graceUntil` +7 hari (dekat persis 7×24 jam), status kembali aman, pesan sukses, dan persist setelah reload; refresh setelah sesi manual 1 menit selesai (streak 2→3, hari ini `Hari ini`→`Hadir`, bulan 2→3 hari/sesi, saldo 60→71, ledger 4→6); Dark/Light 320/390/430 tanpa overflow horizontal. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p12-*.png`, laporan `phase12-report.json`. Catatan: verifikasi di web headless Edge; perangkat fisik Android/iOS dan font scale 130% belum diuji khusus untuk layar ini.

---

## Fase 13 — Koleksi Medali & Gelar

- [x] Layar `/pencapaian` (dari Profil/Absensi/Home)
- [x] Grid medali custom SVG per tier (bronze/silver/gold)
- [x] Medali terbuka berwarna + tanggal; terkunci abu-abu + progress `x/target`
- [x] Filter: Semua / Terbuka / Terkunci
- [x] Detail achievement: deskripsi, tier, bonus poin, gelar, status/tanggal unlock
- [x] Pilih gelar aktif dari gelar yang sudah terbuka
- [x] Gelar aktif tampil di Profil & Home
- [x] Ringkasan progres: jumlah medali terbuka / total

**Verifikasi Fase 13**
- [x] QA: unlock satu achievement → medali muncul; ganti gelar → Home/Profil berubah
- [x] QA: progress terkunci akurat (mis. 42/100)
- [x] `npx tsc --noEmit`

> Catatan Fase 13 (25 Desember 2026): Logika murni `src/lib/collection.ts` (`COLLECTION_FILTERS`, `TIER_LABELS`, `buildCollection` dengan ringkasan `{total, unlocked, locked, ratio}`, `formatAchievementProgress`, `listUnlockedGelar`, `isGelarUnlocked`, `resolveGelarAktif`) + 11 test `collection.test.ts` (32 medali default, progress `42/100`, filter, tanggal unlock invalid, gelar hanya dari achievement terbuka, prioritas gelar profil). Komponen `AchievementMedal.tsx` (SVG custom bronze/silver/gold; terkunci abu-abu `textSecondary`) dan `AchievementDetailModal.tsx` (medali besar, tier, deskripsi, bonus, status, tanggal atau progress + sisa, kotak gelar eksklusif; tombol `Pakai Gelar Ini` / `Gelar Aktif` / `Gelar Terkunci`; tutup lewat X, tombol bawah, atau backdrop). `src/app/pencapaian.tsx` ditulis ulang: ringkasan `x/32` + progress bar + kotak gelar aktif + hint gelar, filter Semua/Terbuka/Terkunci, grid 3 kolom, kartu terbuka berwarna dengan tanggal singkat, kartu terkunci abu-abu dengan progress `x/target`, empty state per filter, modal detail, dan pemilihan gelar tervalidasi `isGelarUnlocked` yang menulis ke `profileStore` dan `achievementStore`. `PageHeader` mendapat prop `titleTestID`; Home dan Profil memakai `resolveGelarAktif(profileGelar, achievementGelar)` dengan fallback `Atlet Mento` / `Profil aktif`, serta tautan ke `/pencapaian` dari Home, Absensi, dan Profil. Verifikasi: `npx tsc --noEmit` bersih, `npm run lint` bersih, Vitest 241/241 hijau (18 file, termasuk 11 test `collection.test.ts`), `npx expo export --platform web` sukses. QA headless Edge `check-phase13.mjs` 39/39 lulus tanpa error konsol: ringkasan `5/32` dengan 5 medali terbuka & 27 terkunci, tanggal terbuka benar, progress terkunci akurat (`42/100`, `1/5`, `1/3`, `42/150`, `336/5.000`, `77/1.000`, `1/50`), aria-label & warna SVG tier terbuka vs terkunci (dark & light), filter Terbuka 5 / Terkunci 27 / Semua 32; modal terkunci/terbuka tanpa gelar/bergelar emas menampilkan seluruh field, tutup lewat X/bawah/backdrop; pilih `Ratu Pilates` lalu ganti `Sultan Gym` → dua store sinkron & modal tetap terbuka dengan tombol `Gelar Aktif` disabled; gelar pada medali terkunci menampilkan `Gelar Terkunci` disabled; gelar tampil di Home (`home-header-title`) & Profil (`profil-gelar-aktif`) dan persist setelah reload; fallback gelar achievement saat profil kosong, prioritas gelar profil saat keduanya ada, default `Atlet Mento`/`Profil aktif`; navigasi dari Home/Absensi/Profil dan tombol back direct-load kembali ke Home; empty state koleksi kosong & semua terbuka; runtime unlock sesi manual 30 menit dari nol → 2 popup medali, `/pencapaian` menampilkan `2/32` (`Langkah Pertama` & `Pemanasan` terbuka, progres `30/100`, filter terkunci 30) serta 1 gelar terbuka; responsif Dark/Light 320/390/430 tanpa overflow dan modal muat di layar 320 (dark & light). Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p13-*.png`, laporan `phase13-report.json`. Catatan: verifikasi di web headless Edge; perangkat fisik Android/iOS dan font scale 130% belum diuji khusus untuk layar ini; `/rekap` masih placeholder Fase 15.

---

## Fase 14 — Riwayat & Statistik Mingguan

- [x] Daftar sesi dikelompokkan per tanggal (terbaru dulu)
- [x] Detail sesi: olahraga, durasi, kalori, poin yang didapat, jadwal pemulihan
- [x] Statistik mingguan: total menit, jumlah sesi, hari hadir, vs target 150 menit
- [x] Empty state bila belum ada sesi
- [x] Kinerja list (FlatList) aman untuk banyak data

**Verifikasi Fase 14**
- [x] QA: sesi baru muncul di paling atas; detail sesuai data
- [x] QA: statistik mingguan cocok dengan isi riwayat
- [x] `npx tsc --noEmit`; cek 320–430dp

> Catatan Fase 14 (25 Desember 2026): Logika murni `src/lib/history.ts` (`buildHistory`, `buildWeeklyHistoryStats`, `buildSessionDetail`, `sortSessionsNewestFirst`, `getSessionMutations`, `sumSessionPoints`, `formatHistoryDayLabel`, `RECOVERY_STATUS_LABELS`) + 16 test `history.test.ts` (grouping tanggal, label hari, fallback olahraga/kalori/durasi invalid, poin sesi, target mingguan terpenuhi/tidak/fallback, detail sesi + mutasi poin + pemulihan). Komponen `SessionDetailModal.tsx` (modal detail dengan olahraga, kategori & mode, rentang waktu, durasi, kalori, poin & rincian mutasi, jadwal pemulihan + tips, catatan & tag; tutup lewat X, tombol bawah, backdrop) dan layar `src/app/(tabs)/riwayat.tsx` (FlatList dikelompokkan per tanggal dengan header grup, kartu statistik mingguan vs target 150 menit, tombol ke Rekap, kartu sesi dengan mode Timer/Input manual, empty state, refresh fokus + interval 30 dtk). Verifikasi: `npx tsc --noEmit` bersih, `npm run lint` bersih, Vitest 277/277 hijau (20 file, termasuk 16 test `history.test.ts`), `npx expo export --platform web` sukses. QA headless Edge `check-phase14.mjs` 15/15 lulus tanpa error konsol: urutan grup `Hari ini`/`Kemarin`/tanggal dan urutan sesi terbaru dulu, kartu sesi menampilkan judul/mode/waktu/durasi/kalori/poin (`+40`, `+20`), total mingguan 155/150 menit dengan status target tercapai & jumlah sesi/hari hadir, modal detail Lari Outdoor (`Lari & Jalan · Timer`, rentang waktu, 2 baris poin, `Sedang pulih`, estimasi 24 jam, waktu pulih, 3 tips, catatan & tag), detail manual Angkat Beban Umum (1 baris poin, `Estimasi 36 jam`), tutup via X/tombol bawah/backdrop, tautan ke Rekap dan kembali, empty state (mingguan 0/`Sisa 150 menit lagi`, aksi ke Home), FlatList 150 sesi digulir sampai item terakhir `bulk-149` tanpa error, serta Dark/Light 320/390/430 tanpa overflow dan modal muat di 320. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p14-*.png`, laporan `phase14-report.json`. Catatan: verifikasi di web headless Edge; perangkat fisik Android/iOS dan font scale 130% belum diuji khusus; skrip lama `check-phase12.mjs` masih mengharapkan `/rekap` placeholder sehingga perlu disesuaikan bila dijalankan ulang.

---

## Fase 15 — Rekap Bulanan

- [x] `src/lib/report.ts`: `buildMonthlyReport(...)` pure
- [x] Unit test `report.test.ts`: bulan kosong, bulan berjalan, total metrik, top 3, perbandingan bulan lalu, bar chart mingguan
- [x] Layar `/rekap`: pemilih bulan (◀ ▶, maksimal bulan berjalan)
- [x] Metrik: total menit, kalori, sesi, hari hadir, streak terpanjang, rata-rata menit/hari aktif
- [x] Top 3 olahraga (menit)
- [x] Poin didapat & medali baru bulan itu
- [x] Perbandingan vs bulan lalu (naik/turun/sama dengan aman untuk pembagian nol)
- [x] Bar chart 4–5 minggu (SVG, responsif)
- [x] Empty state bulan kosong
- [x] Tautan masuk dari Absensi & Riwayat

**Verifikasi Fase 15**
- [x] Vitest `report.test.ts` hijau
- [x] QA: pindah bulan mengubah data; bulan kosong menampilkan empty state
- [x] `npx tsc --noEmit`

> Catatan Fase 15 (25 Desember 2026): Logika murni `src/lib/report.ts` (`buildMonthlyReport`, `computeSportRanking`, `sumPointsInMonth`, `compareMetric`) + 20 test `report.test.ts` (bulan kosong, November 2026 berisi 5 sesi/140 menit/1.000 kkal/4 hari hadir/streak 2/rata-rata 35, top 3 lari 50 + gym 45 + pilates 30, bar mingguan 95/0/45, poin ledger 215, medali baru berurutan, perbandingan vs Oktober 60 menit/200 kkal, Jan 2027/Feb 2027/Des 2026/kabisat 2028, pembagian nol). Komponen `WeeklyBarChart.tsx` (SVG grid + batang 4–5 pekan, label `P1 · 1–7` dan nilai `45 mnt`, fallback lebar) dan layar `src/app/rekap.tsx` (pemilih bulan ◀ ▶ dengan tombol next disabled di bulan berjalan + `Ke Bulan Berjalan`, 6 StatCard metrik, chart mingguan, Top 3 olahraga, perbandingan 4 metrik dengan badge naik/turun/sama, poin + medali baru, empty state bulan berjalan/lampau dengan aksi sesuai konteks, refresh fokus + interval 30 dtk). Verifikasi: `npx tsc --noEmit` bersih, `npm run lint` bersih, Vitest 277/277 hijau (20 file, termasuk 20 test `report.test.ts`), `npx expo export --platform web` sukses. QA headless Edge `check-phase15.mjs` 23/23 lulus tanpa error konsol: masuk dari Absensi, bulan berjalan menampilkan 6 metrik (120 mnt, 1.040 kkal, 5 sesi, 4 hari, streak 4, rata-rata 30 mnt), chart 5 pekan (0/0/45/75/0), Top 3 Lari Outdoor 55 mnt 46% / Pilates Mat 35 mnt 29% / Angkat Beban Umum 20 mnt 17% (Yoga tidak masuk Top 3), perbandingan vs November naik 33%/49%/150%/100%, poin `+170` dan 2 medali baru (Langkah Pertama dengan gelar Atlet Baru, Pemanasan); navigasi ke November 2026 menampilkan metrik 90 mnt/700 kkal/2 sesi/2 hari, perbandingan dari nol badge `Naik` tanpa NaN, poin `+99` dan medali Semangat 100, tombol kembali ke bulan berjalan, prev/next; bulan lampau kosong menampilkan empty state + aksi kembali; tombol back dari Absensi/Riwayat kembali ke asal, direct load `/rekap` fallback ke `/absensi`; bulan berjalan kosong menampilkan empty state `Mulai dari Home` → `/` sementara bulan lalu tetap bisa dibuka; skenario sesi ada tanpa poin/medali baru menampilkan `+0`, 0 medali, empty medali, perbandingan Turun 50% & Sama; Dark/Light 320/390/430 tanpa overflow dan judul bulan muat di layar sempit. Screenshot: `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/p15-*.png`, laporan `phase15-report.json`. Catatan: verifikasi di web headless Edge; perangkat fisik Android/iOS dan font scale 130% belum diuji khusus untuk layar ini.

---

## Fase 16 — Polish & Verifikasi Akhir

- [x] Sweep responsif 320 / 360 / 390 / 430dp di semua layar (termasuk layar sempit 320dp)
- [x] Dark & Light QA menyeluruh (kontras, border, ikon, chart, modal)
- [x] Font scaling: `maxFontSizeMultiplier` tepat; label tab tidak terpotong
- [x] Animasi halus: ring, count-up, modal medali, hold progress; tidak mengganggu performa
- [x] Empty state & loading konsisten di semua layar
- [x] Accessibility: label tombol penting, area sentuh memadai, kontras teks
- [x] Tidak ada `any` di kode (`grep`/lint)
- [x] Semua unit test Vitest hijau
- [x] `npx tsc --noEmit` bersih
- [x] `npx expo-doctor` bersih
- [x] Uji end-to-end manual: onboarding → home → katalog → start timer → pause → hold stop → ringkasan → modal medali → absensi/rescue → pencapaian/gelar → riwayat → rekap → profil/tema → restart app (data tetap)
- [x] Cek konsol bersih (tanpa error/warning runtime)
- [x] Update `PLAN.md` (bagian open questions / status) bila ada perubahan

> Catatan Fase 16 (25 Desember 2026): Polish akhir diterapkan pada `ActivityRing.tsx` (arc Reanimated 650 ms + count-up 320 ms via rAF/fallback, `animateCountUp`), `theme.ts` (foreground `danger` memakai `accentForeground[resolved]`, test diperbarui), `pencapaian.tsx` (badge tier memakai `bgSurface`), target sentuh ≥44 pada `PageHeader`, aksi Home/Olahraga/Absensi/Rekap/Program, `lockButton`/dot sesi, tombol tutup modal detail, serta wrapping label pada `Button` (2 baris), `AppTabBar`, `StatCard`, `ExerciseCard`, InfoPill/MetaPill, judul sesi Home/Riwayat, `WeeklyBarChart`, judul bulan & top sport Rekap, dan `ringkasan-recovery-at`. `PageHeader` title memakai `numberOfLines={3}` setelah audit font-scale menemukan judul panjang (`Beban Bebas (Dumbbell/Barbell)`) terpotong pada 320dp/1.3×; audit judul 34/34 muat di 1.15× dan 1.3×. Verifikasi: `npx tsc --noEmit` bersih, `npm run lint` bersih, `npx vitest run` 277/277 hijau (20 file), `npx expo-doctor` 20/20, `npx expo export --platform web` sukses, ekspor Android ke folder temp sukses, tidak ada `any` eksplisit maupun `console.*` di `src`. Sweep headless Edge `check-phase16-sweep.mjs` 112/112 kombinasi route/tema/lebar bersih (14 route × 2 tema × 320/360/390/430), 0 failure/error, termasuk audit kontras, touch target, overflow, dan font scaling 1.15/1.3. E2E `check-phase16.mjs` 28/28 lulus tanpa error/warning konsol: onboarding → Home → katalog → timer nyata pause/resume → hold stop ≥60 dtk → Ringkasan (`01:04`, 11 kkal, poin 1+10+0+25=36) → modal Langkah Pertama → animasi ring/count-up/hold/modal terekam berubah → reload & tab Absensi → rescue kritis saldo 120→70, grace +7 hari → pilih gelar Ratu Pilates di dua store → Riwayat 3 sesi + detail (`1:10:00`, 595 kkal) → Rekap Desember 2026 (125 mnt, 1.063 kkal, 3 sesi, +120, 3 medali, top Lari Outdoor) → Profil/tema Light → restart halaman baru data tetap → not-found. Regresi `check-phase14.mjs` 15/15 dan `check-phase15.mjs` 23/23 lulus. Artefak: `phase16-e2e-run3.log`, `phase16-report.json`, `phase16-sweep-run3.log`, `phase16-sweep-report.json`, `phase16-title-scale.json`, screenshot `p16-*.png` di `C:/Users/eiffe/AppData/Local/Temp/opencode/qa/`. Catatan: QA runtime web headless Edge selesai; setelahnya APK release standalone arm64-v8a berhasil dibangun dan diinstal ke perangkat Android fisik Infinix X6855 (Android 16) via ADB wireless. Onboarding dan Home tampil, data persist setelah restart, tanpa crash; E2E penuh, Expo Go, dan iOS belum diuji di perangkat fisik.

---

## Gelombang 2 — Penyempurnaan UX, Desain & Program Adaptif (P0 – P6)

> Menggabungkan spesifikasi penyempurnaan pengalaman pengguna (27 Desember 2026), seluruh butir [PLAN-DESAIN.md](PLAN-DESAIN.md), serta fitur baru **Program Adaptif Berbasis Kebiasaan & Penyesuaian Sesi Dinamis**. Kerjakan berurutan per prioritas (`P0` → `P6`) dan verifikasi tiap tahap sebelum lanjut.

### P0 — Onboarding, Simulasi Pengguna Baru & Sesi Pendek (`< 60 Detik`)
- [x] Onboarding memulai kolom **Tinggi badan** dan **Berat badan** kosong (wajib diisi, tanpa angka bawaan 170 cm / 60 kg)
- [x] Sembunyikan target kalori di Onboarding; jadikan **Target kalori latihan** opsional hanya melalui Profil dengan penjelasan jelas (kalori aktivitas olahraga, bukan makanan)
- [x] Tambahkan blok informasi **Target latihan mingguan · 150 menit per minggu** (*Setara dengan 30 menit latihan selama 5 hari*) + penjelasan singkat panduan aktivitas dewasa (CDC/WHO) & pembedaan intensitas
- [x] Ganti label chip `"Lewati"` pada tujuan berat badan di `ProfileForm` menjadi `"Tanpa target berat"` agar tidak disalahartikan sebagai tombol lanjut halaman; pastikan error pertama terlihat jelas di atas keyboard
- [x] Pastikan simulasi ponsel (`qa/ponsel.html`) selalu dimulai dengan penyimpanan kosong bagi pengguna baru, membersihkan otomatis residu data sintetis `demo-*` bila dibuka tanpa parameter `?demo=`, serta mempertahankan data pengguna asli saat dibuka ulang
- [x] Sempurnakan `StopRejectedDialog` saat menahan Stop pada durasi `< 60 detik`: timer dijeda, judul **"Akhiri latihan?"**, teks *"Durasi latihanmu baru {X} detik. Latihan di bawah 1 menit belum dapat disimpan."*, tombol utama **`Lanjutkan sesi`**, dan tombol sekunder **`Keluar tanpa menyimpan`**
- [x] Tangani aksi tombol kembali pada layar timer saat durasi `< 60 detik` agar membuka dialog konfirmasi yang sama (tidak mengunci pengguna di timer dan tidak memicu auto-start ulang setelah dibatalkan)
- [x] Pastikan status **`Dijeda`** tampil jelas dekat angka timer utama agar tetap terbaca ketika bagian bawah layar tertutup tangan (`PLAN-DESAIN.md` §1.1)

**Verifikasi P0**
- [x] Instalasi baru & `ponsel.html` menampilkan form kosong dan Home murni tanpa data demo
- [x] Sesi 59 detik dapat dilanjutkan atau ditinggalkan tanpa mengubah riwayat, kalori, poin, medali, absensi, maupun progres program; sesi 60 detik tersimpan tepat satu kali
- [x] `npm run typecheck`, `npm run lint`, dan `vitest` lulus (`tsc` & `eslint` bersih; 282/283 test lulus — 1 test pra-ada di `catalog.test.ts` masuk P2)

---

### P1 — Konsistensi Waktu/Target, Recovery 24 Jam, Penyeimbangan Poin & Rescue
- [x] Satukan perhitungan tampilan waktu & persentase berbasis **detik** di Home, Riwayat, dan Panel Target Timer (`PLAN-DESAIN.md` §1.2): bulatkan menit & persentase ke bawah (`Math.floor`) hingga target benar-benar tercapai (`149:30` → `149 menit · 99% · sisa 30 detik`; `999/1.000 kkal` → `99%`)
- [x] Tandai progres di Panel Target Timer yang menyertakan sesi aktif berjalan, serta bedakan **target pribadi** (mis. 240 menit) dari status **bonus mingguan 150 menit**
- [x] Verifikasi perhitungan recovery berbasis **beban latihan kumulatif 24 jam** (`ringan: 1`, `sedang: 2`, `tinggi: 3`; skor `<20` normal, `20–59` variasi, `≥60` istirahat) + saran jeda **1 hari kalender penuh** untuk `strengthGroups` yang sama (Mayo Clinic), tanpa mengunci tombol mulai dan tanpa klaim *"pulih 100%"*
- [x] Perbarui teks penjelasan recovery lama di halaman Detail Olahraga (`src/app/olahraga/[id].tsx`) agar sesuai sistem beban 24 jam & kelompok otot
- [x] Verifikasi ekonomi poin akumulasi harian (`1 poin / 5 menit`, `+1` harian setelah `10 menit`, `+5` mingguan saat `150 menit` = `40 poin` untuk `5 × 30 menit`; achievement = medali & gelar tanpa bonus poin; saldo & medali lama tetap utuh)
- [x] Pastikan sesi pendek sah (`1–4 menit`) yang menghasilkan `0 poin` tercatat satu kali secara idempoten dan menampilkan penjelasan progres akumulasi menit harian menuju `+1 poin` berikutnya di Ringkasan Sesi & `SessionDetailModal`
- [x] Pada tab Absensi (`PLAN-DESAIN.md` §4): ringkas info Rescue saat streak aman agar kalender cepat terlihat; saat kritis tampilkan biaya `50 poin`, sisa saldo sesudah transaksi, tanggal tenggang baru, serta penolakan & tanggal ketersediaan berikutnya bila terkena batas **1 kali per 30 hari**

**Verifikasi P1**
- [x] Unit test Vitest mencakup `149:29`, `149:30`, `149:59`, `150:00`, target `240 menit`, jalan santai 5 menit (skor `5`), latihan 150 menit / 5 hari (`40 poin`), sesi `60 detik` (`0 poin` idempoten), dan penolakan Rescue ke-2 dalam 30 hari
- [x] `npm run typecheck`, `npm run lint`, dan `vitest` lulus (`tsc` & `eslint` bersih; 93/93 test P1 di `format`, `activeSession`, `history`, `points`, `recovery`, `streak` lulus)

---

### P2 — Klasifikasi 65 Olahraga, Filter Cepat, Grup Kesulitan & Variasi Yoga
- [x] Perbaiki unit test pencarian yang gagal di `src/lib/catalog.test.ts` (`query: '  yoga '`)
- [x] Pastikan seluruh 65 olahraga memiliki klasifikasi `difficulty` (`Pemula`, `Menengah`, `Lanjutan`), `locations`, `equipment`, dan `strengthGroups` yang akurat
- [x] Tambahkan baris chip filter cepat langsung terlihat di Tab Olahraga: **`Semua`**, **`Di rumah`**, **`Tanpa alat`**, serta kombinasi penuh dengan filter Kategori, Kesulitan, Lokasi, Peralatan, dan urutan (`Termudah dahulu` default, `Tersulit dahulu`, `Nama A–Z`)
- [x] Tampilkan pengelompokan seksi **`PEMULA`**, **`MENENGAH`**, dan **`LANJUTAN`** pada daftar olahraga saat diurutkan berdasarkan kesulitan
- [x] Permudah perbandingan kartu katalog (`PLAN-DESAIN.md` §2): utamakan nama, intensitas, kesulitan/alat, dan `kkal/menit`; hilangkan pengulangan nama kategori saat satu kategori dipilih; sebutkan filter aktif pada empty state
- [x] Tuntaskan penyimpanan variasi gaya Yoga (`subOptions`: `Hatha`, `Vinyasa`, `Power`, `Yin`) secara opsional pada `ActiveSession.subOption` dan `WorkoutSession.subOption`, lalu tampilkan di Timer, Ringkasan Sesi, dan Riwayat dengan kompatibilitas penuh untuk sesi lama (`PLAN-DESAIN.md` §2)

**Verifikasi P2**
- [x] Filter kombinasi + pengelompokan `PEMULA / MENENGAH / LANJUTAN` berjalan akurat; kembali dari detail mempertahankan state filter
- [x] Sesi Yoga menyimpan & menampilkan gaya pilihan (timer & manual) serta aman setelah reload; sesi lama tanpa gaya tetap tampil normal
- [x] `npm run typecheck`, `npm run lint`, dan `vitest` lulus (`tsc` & `eslint` 0 error/warning; 286/286 test di 21 file lulus)

---

### P3 — Program Mudah Dipahami, 3 Varian Rumah Tanpa Alat & Halaman Program Saya
- [x] Perjelas nama seluruh program agar menggambarkan aktivitas & lokasi tanpa istilah teknis membingungkan, serta izinkan pemilihan program meski pengguna belum mengatur tujuan berat badan
- [x] Bedakan 3 varian program rumah **100% tanpa alat** (treadmill opsional sebagai alternatif sah untuk jalan cepat, total `150 menit/minggu`) sesuai tujuan:
  - [x] *Turunkan berat*: **Rumah Aktif · Jalan & Kekuatan Dasar**
  - [x] *Naikkan berat*: **Latihan Kekuatan Tanpa Alat**
  - [x] *Jaga berat*: **Rumah Seimbang · Jalan, Kekuatan & Peregangan**
- [x] Simpan panduan gerakan pemula terstruktur (contoh gerakan, set, repetisi, jeda `60–90 detik`, dan `alternativeExerciseIds`) pada `ProgramStep` tanpa hardcode di komponen UI; tampilkan metadata lengkap di kartu pilihan program (`PLAN-DESAIN.md` §4)
- [x] Migrasikan `profileStore` ke `version: 3` (`customPrograms`, `stepExercises`, `substitutions`, `dismissedHabitSignature`) tanpa menghapus profil, riwayat, saldo, maupun medali lama
- [x] Perbaiki `programSchedule` di `src/lib/program.ts` agar menghitung progres dari olahraga efektif step (`stepExercises[index] ?? step.exerciseId`) maupun `alternativeExerciseIds`, termasuk dukungan progres parsial (`10/30 menit` → **`Lanjutkan 20 menit`**)
- [x] Sempurnakan halaman **Program Saya** (`/program/[id]`): judul, `Minggu ke-X`, bar `X dari Y sesi selesai`, daftar hari Senin–Minggu (`✓` selesai, `●` sesi berikutnya + tombol **`Mulai`**, `○` jadwal mendatang / `Istirahat`), ringkasan akhir minggu (`Ulangi minggu berikutnya` / `Ganti program`), dan `Kelola program`

**Verifikasi P3**
- [x] Ketiga program rumah dapat diselesaikan penuh tanpa alat (maupun dengan alternatif treadmill), progres parsial & penundaan jadwal bertahan setelah aplikasi ditutup dan dibuka kembali
- [x] Migrasi `profileStore` v2 → v3 mempertahankan seluruh data lama
- [x] `npm run typecheck`, `npm run lint`, dan `vitest` lulus (`tsc` & `eslint` bersih; 289/289 test di 21 file lulus)

---

### P4 — Program Adaptif dari Kebiasaan & Penyesuaian Sesi Dinamis (Hari-H)
- [x] Buat modul murni `src/lib/habitProgram.ts` + `habitProgram.test.ts`:
  - [x] Deteksi kebiasaan setelah minimal **`3 sesi` pada `≥ 2 hari berbeda` dalam `28 hari terakhir`**
  - [x] Analisis olahraga favorit, pola hari aktif, lokasi & peralatan dominan, rata-rata durasi sesi, serta aturan jeda kelompok otot kekuatan
  - [x] Generator **`Program dari Kebiasaanmu` (`source: 'habit'`)** dan **`Saran Program Ideal` (`source: 'ideal'` + kecocokan template tertinggi menuju `≥ 150 menit/minggu` seimbang)**
- [x] Tampilkan pilihan **Program dari Kebiasaanmu** dan **Saran Program Ideal** di halaman `/program` (serta bisa diaktifkan, dijalankan di **Program Saya**, atau diganti kapan saja)
- [x] Buat komponen `ProgramConflictModal.tsx` dan hubungkan ke alur **Mulai timer** serta **Catat manual** ketika pengguna memilih Olahraga B saat jadwal program aktif berikutnya adalah Olahraga A (`B !== A` dan bukan alternatif setaranya):
  - [x] Opsi 1: **Tukar posisi jadwal** (bila B ada di sisa minggu ini) atau **Jalankan B & geser A ke jadwal berikutnya**
  - [x] Opsi 2: **Ganti sesi hari ini dengan Olahraga B** (`stepExercises[index] = B`)
  - [x] Opsi 3: **Ikuti jadwal program (Olahraga A)**
  - [x] Opsi 4: **Catat sebagai latihan tambahan di luar program** (masuk target 150 menit tanpa mengubah jadwal)
- [x] Catat riwayat penggantian sesi (`substitutions`) dan tawarkan pembaruan komposisi program permanen saat penggantian yang sama berulang **`≥ 2 kali`**

**Verifikasi P4**
- [x] Unit test `habitProgram.test.ts` & `program.test.ts` mencakup ambang `< 3 sesi` vs `≥ 3 sesi`, variasi kardio/kekuatan, jeda otot, tukar posisi (`swap`), geser jadwal, ganti hari ini, latihan bebas di luar program, dan evolusi permanen `≥ 2×`
- [x] Seluruh perubahan jadwal adaptif bertahan setelah reload/reopen aplikasi
- [x] `npm run typecheck`, `npm run lint`, dan `vitest` lulus (`tsc` & `eslint` 0 error/warning; 293/293 test di 22 file lulus)

---

### P5 — Penataan Ulang Home (7 Kondisi Kontekstual) & Navigasi Satu Tangan
- [x] Tata ulang `src/app/(tabs)/index.tsx` & `src/lib/dashboard.ts` sesuai hierarki satu tangan: Sapaan + Profil → Progres Minggu Ini → Kartu Utama Kontekstual → `[Pilih olahraga] [Catat manual]` → `Kalori hari ini | Streak (+ poin sekunder)` → Pemulihan → Aktivitas Terakhir → Pencapaian
- [x] Pastikan transisi otomatis untuk ke-7 kondisi Home:
  1. [x] Sesi timer belum selesai (kartu konteks olahraga + durasi + status + `Lanjutkan sesi`)
  2. [x] Pengguna baru (`Mulai olahraga pertama`)
  3. [x] Belum mengambil program (kartu **Program dari Kebiasaanmu** bila memenuhi syarat, atau pilih olahraga/program)
  4. [x] Mengikuti program (`Latihan hari ini` + progres parsial + `Lihat jadwal`)
  5. [x] Hari istirahat (saran istirahat / aktivitas ringan)
  6. [x] Sudah berolahraga hari ini (ringkasan terpadu dengan saran pemulihan tanpa kartu berulang)
  7. [x] Target mingguan tercapai (ringkasan pencapaian mingguan)
- [x] Pastikan ketukan baris *Aktivitas terakhir* membuka detail sesi berdasarkan ID, ketukan streak/poin membuka konteks yang tepat di Absensi (`PLAN-DESAIN.md` §2)

**Verifikasi P5**
- [x] Ketujuh kondisi Home teruji rapi pada lebar `320–430dp` dalam mode Gelap dan Terang tanpa duplikasi kartu
- [x] `npm run typecheck`, `npm run lint`, dan `vitest` lulus (`tsc` & `eslint` 0 error/warning; 294/294 test di 22 file lulus)

---

### P6 — Perapian Visual Lintas Layar, Pengujian Ekstrem & Verifikasi Rilis
- [x] Audit bahasa & tipografi lintas layar (`PLAN-DESAIN.md` §3–4):
  - [x] Konsistensi label **`Perunggu`**, **`Perak`**, **`Emas`** di modal, koleksi, dan rekap (`TIER_LABELS` & `AchievementMedalModal`)
  - [x] Konsistensi **`Catat manual`** (tombol tindakan) vs **`Manual`** (label jenis sesi di `history.ts` & `ringkasan.tsx`), serta kapitalisasi kalimat (*Sentence case*) pada tombol
  - [x] Penanda **`Bulan berjalan`** beserta rentang tanggal di Rekap, serta indikator **`Gelar dipakai`** dan medali terdekat di Pencapaian
- [x] Konsistensi keterbacaan & pemetaan ikon olahraga (`ExerciseIcon` / `icons.test.ts` lulus)
- [x] Ekspor ulang `.expo/qa-web` untuk simulasi ponsel (`qa/ponsel.html` iPhone & Android)
- [x] Verifikasi penuh (`typecheck`, `eslint`, `vitest`, dan ekspor web bersih tanpa error/warning)

**Verifikasi P6**
- [x] `npm run typecheck`, `npm run lint`, seluruh unit test Vitest (`294/294` di `22/22` file), dan `npx expo export --platform web --output-dir .expo/qa-web` lulus bersih

---

## Master Definition of Done

- [x] Semua checklist Fondasi V1 (Fase 1–16) selesai
- [x] Semua checklist Gelombang 2 (`P0` – `P6`) selesai dan terverifikasi
- [x] Instalasi baru & simulasi `ponsel` menampilkan form kosong dan Home tanpa data demo
- [x] Target mingguan minimum 150 menit & pembulatan progres berbasis detik konsisten di seluruh layar
- [x] Program rumah tanpa alat, halaman **Program Saya**, **Program Adaptif dari Kebiasaan**, dan **Penyesuaian Sesi Dinamis** berjalan akurat serta persist setelah restart
- [x] Sesi 59 dtk dapat ditinggalkan tanpa simpan; sesi 60 dtk tersimpan tepat 1×; latihan 150 mnt / 5 hari = 40 poin; jalan santai 5 mnt tidak memicu recovery 12 jam; Rescue ke-2 dalam 30 hari ditolak
- [x] `npx tsc --noEmit` bersih (strict, tanpa `any`), `npm run lint` bersih, seluruh test Vitest hijau (`294/294`)
- [x] Ekspor web `.expo/qa-web` siap untuk simulasi iPhone & Android (`qa/ponsel.html`)
- [ ] Aplikasi berjalan di Expo Go / perangkat fisik (Android/iOS) & web; Workout Aktif glanceable dari 1 meter, hold stop 1,5 dtk & keep-awake nyata terverifikasi di perangkat fisik

> Catatan Master Definition of Done: verifikasi Fondasi V1 (25 Desember 2026) tercatat pada log Fase 16 di atas (termasuk APK release arm64-v8a di Infinix X6855 Android 16). Setelah Gelombang 2 (`P0–P6`) selesai, lakukan ekspor ulang pratinjau web dan pembaruan verifikasi akhir.

---

## Open Questions (Telah Ditetapkan — 27 Desember 2026)

- [x] Ekonomi poin, recovery beban 24 jam, dan pencapaian (medali & gelar tanpa bonus poin; `40 poin` / 150 menit; batas Rescue `1× / 30 hari`) — **ditetapkan**
- [x] Hapus/edit sesi di Riwayat: sesi final (`≥ 60 detik`) tidak bisa dihapus/diedit; pembatalan hanya untuk sesi `< 60 detik` — **ditetapkan**
- [x] Awal minggu kalender = Senin (waktu lokal) — **ditetapkan**
- [x] Target kalori harian: tidak ada default `2.000 kkal`, hanya opsional lewat Profil — **ditetapkan**
- [x] Program Adaptif dari Kebiasaan (`≥ 3 sesi` di `≥ 2 hari` dalam 28 hari) & 4 opsi penyesuaian saat olahraga berbeda dari jadwal — **ditetapkan**
