# Mento — Spesifikasi & Rencana Implementasi

Lihat juga [rencana pengembangan desain](PLAN-DESAIN.md) (yang seluruh butirnya telah diintegrasikan ke tahapan **P0–P6** di dokumen ini dan [CHECKLIST.md](CHECKLIST.md)) serta [laporan uji tampilan](qa/README.md).

> **Status per 27 Desember 2026:**
> - **Fondasi V1 (Fase 1–16):** Selesai diimplementasikan & diverifikasi (25 Desember 2026).
> - **Gelombang 2 — Penyempurnaan UX, Desain & Sistem Program Adaptif (P0–P6):** **RENCANA DISETUJUI, SIAP EKSEKUSI BERTAHAP.** Mencakup penyempurnaan onboarding & simulasi HP murni, dialog keluar sesi `< 60 detik`, konsistensi pembulatan waktu/target berbasis detik, recovery berbasis beban kumulatif 24 jam + jeda kelompok otot, penyeimbangan ekonomi poin (`40 poin` / 150 menit) & batas Rescue `1× / 30 hari`, klasifikasi 65 olahraga + penyimpanan variasi Yoga, 3 program rumah tanpa alat & halaman **Program Saya**, **Program Adaptif dari Kebiasaan Pengguna**, **Penyesuaian Sesi Dinamis saat memilih olahraga berbeda dari jadwal**, serta penataan ulang Home 7 kondisi.
> - **Platform:** Android & iOS via Expo (+ pratinjau simulasi Web) · **Portrait only** · Offline-first · Bahasa Indonesia.

---

## 1. Ringkasan Produk & Fokus Utama

**Fokus utama Mento adalah membangun kebiasaan olahraga yang konsisten, memberikan arahan latihan yang jelas, dan menghargai kebutuhan istirahat pengguna.** Poin, medali, serta streak berfungsi sebagai motivasi tambahan.

Kemampuan utama aplikasi:

- **Target utama 150 menit/minggu** (setara 30 menit × 5 hari, mengacu panduan aktivitas fisik dewasa WHO/CDC) dengan tampilan intensitas terpisah.
- **Kalori olahraga otomatis** berdasarkan nilai MET, berat badan wajib pengguna, dan durasi sesi. Target kalori terbakar harian bersifat **opsional** (diatur melalui Profil) agar tidak disalahartikan sebagai kebutuhan kalori makanan.
- **Katalog 65 olahraga dalam 8 kategori** dilengkapi klasifikasi **tingkat kesulitan** (`Pemula`, `Menengah`, `Lanjutan`), **lokasi**, **kebutuhan alat**, dan **kelompok otot**, dengan filter kombinasi serta urutan dari termudah ke tersulit.
- **Program latihan terjadwal & adaptif**:
  - Program bawaan dengan nama yang langsung menjelaskan aktivitas & lokasi, termasuk **program rumah 100% tanpa alat** (treadmill opsional) untuk setiap tujuan berat badan beserta panduan gerakan pemula.
  - **Halaman Program Saya** dengan urutan sesi, rekomendasi hari fleksibel, simpan progres parsial (mis. selesai 10 dari 30 menit → lanjutkan 20 menit), dan penjadwalan ulang.
  - **Program berkembang dari kebiasaan pengguna**: bila pengguna berlatih tanpa program, aplikasi membaca pola latihan nyata (`≥ 3 sesi` pada `≥ 2 hari berbeda` dalam `28 hari terakhir`) untuk membentuk **Program dari Kebiasaanmu** sekaligus merekomendasikan **Saran Program Ideal**.
  - **Penyesuaian jadwal dinamis (Hari-H)**: bila pengguna memulai olahraga yang berbeda dari jadwal program hari itu, aplikasi menawarkan pilihan **Tukar/Geser jadwal ke hari berikutnya**, **Ganti sesi hari ini**, **Tetap ikuti jadwal program**, atau **Latihan tambahan di luar program**, serta menawarkan pembaruan program permanen jika penggantian berulang.
- **Home kontekstual satu tangan** yang otomatis menyesuaikan tampilan untuk 7 kondisi pengguna (pengguna baru, tanpa program/saran kebiasaan, mengikuti program, sesi belum selesai, sudah berolahraga, hari istirahat, dan target mingguan tercapai).
- **Layar Workout Aktif** ala smartwatch (kontras tinggi, terbaca dari 1 meter, kunci layar, jeda, *Hold 1,5 detik* untuk berhenti, serta dialog keluar aman bila durasi `< 60 detik`).
- **Recovery berbasis beban latihan 24 jam** + jeda satu hari penuh untuk kelompok otot kekuatan yang sama (mengacu panduan Mayo Clinic), tanpa mengunci tombol mulai latihan dan tanpa klaim medis berlebihan.
- **Absensi, streak tenggang 7 hari, Rescue seimbang** (50 poin, batas `1 kali per 30 hari`), **32 medali & 8 gelar**, serta **Rekap Bulanan**.
- **100% Offline-first**: tanpa akun, tanpa GPS, tanpa sensor detak jantung; seluruh data tersimpan lokal di perangkat.

---

## 2. Keputusan Produk & Asumsi Rancangan

- **Penyimpanan lokal**: Zustand + AsyncStorage (store persist terpisah per domain) dengan migrasi versi yang mempertahankan profil, riwayat sesi, saldo poin, ledger, dan medali lama.
- **Instalasi & simulasi pengguna baru**: Formulir onboarding selalu dimulai dengan tinggi & berat kosong (wajib diisi), target mingguan `150 menit` (minimum `150`), tanpa target kalori bawaan `2.000 kkal`, dan simulasi ponsel (`qa/ponsel.html`) dimulai dengan penyimpanan kosong tanpa data demo palsu.
- **Kalori latihan**: `MET × 3,5 × berat(kg) / 200 × (durationSeconds / 60)`.
- **Konsistensi waktu & persentase**: Seluruh layar menggunakan **detik** sebagai dasar perhitungan; menit penuh dan persentase dibulatkan ke bawah (`Math.floor`) hingga target benar-benar tercapai (`149 mnt 30 dtk` → `149 menit · 99% · sisa 30 detik`). Bedakan target pribadi (mis. `240 menit`) dari ambang bonus mingguan `150 menit`.
- **Minimum sesi tersimpan**: `60 detik`. Menahan tombol Stop sebelum 60 detik menjeda timer dan membuka dialog konfirmasi (**Lanjutkan sesi** vs **Keluar tanpa menyimpan**). Keluar sebelum 60 detik tidak menambah riwayat, kalori, poin, streak, maupun progres program.
- **Hari hadir & minggu kalender**: Hari hadir terisi otomatis saat ada `≥ 1` sesi tersimpan pada tanggal lokal tersebut. Minggu kalender adalah **Senin–Minggu** waktu lokal.
- **Integritas riwayat**: Sesi yang sudah tersimpan final (`≥ 60 detik`) bersifat permanen (tidak diedit/dihapus) demi menjaga konsistensi ledger poin, streak, progres program, dan medali.
- **Ekonomi poin seimbang**: Dihitung dari akumulasi durasi harian (`1 poin / 5 menit`), bonus harian `+1 poin` setelah mencapai `10 menit` di hari tersebut, bonus mingguan `+5 poin` saat menembus `150 menit` (total `40 poin` untuk latihan 30 menit × 5 hari). Pencapaian memberikan **medali dan gelar** (tanpa bonus poin tambahan), sementara saldo & pencapaian lama pengguna tetap dipertahankan.
- **Batas Rescue**: Biaya `50 poin`, hanya aktif saat streak berstatus **kritis**, memperpanjang masa tenggang `+7 hari`, dibatasi maksimal **1 kali setiap 30 hari**, dan tidak menambah kehadiran, menit latihan, atau progres program.
- **Tema & orientasi**: Dark mode default (`OLED Pure Black`), Light mode tersedia (`High-Contrast Outdoor`), orientasi portrait-only pada target lebar `320dp–430dp`.

---

## 3. Tech Stack

- Expo SDK 58, Expo Router (file-based routing di `src/app/`), TypeScript **strict** (**dilarang `any`**).
- Zustand + `@react-native-async-storage/async-storage`.
- `react-native-svg` — activity ring, bar chart, medali custom, dan ikon olahraga SVG kustom.
- `react-native-safe-area-context`, `expo-haptics`, `react-native-reanimated`, `expo-keep-awake`, `expo-battery`.
- Font display `Barlow Condensed` (`tabular-nums`) + body `Plus Jakarta Sans`.
- Vitest untuk seluruh pure functions di `src/lib/` dan validasi katalog/ikon.

---

## 4. Struktur Folder

```text
src/
  app/
    _layout.tsx                 # root, ThemeProvider, gate onboarding & restore sesi aktif
    onboarding.tsx              # form awal tinggi/berat wajib + penjelasan baseline 150 menit
    (tabs)/_layout.tsx          # bottom tab bar 5 item: Home, Olahraga, Absensi, Riwayat, Profil
    (tabs)/index.tsx            # Home kontekstual 7 kondisi, ergonomis satu tangan
    (tabs)/olahraga.tsx         # Katalog 65 olahraga, chip cepat, filter multi-dimensi & grup kesulitan
    (tabs)/absensi.tsx          # Streak, Rescue (batas 1×/30 hari), saldo & ledger, kalender
    (tabs)/riwayat.tsx          # Riwayat per tanggal + detail sesi & statistik mingguan
    (tabs)/profil.tsx           # Profil, target kalori opsional, tujuan berat, tema, aturan, reset
    olahraga/[id].tsx           # Detail olahraga, variasi sub-opsi (Yoga), cek konflik jadwal program
    program.tsx                 # Daftar program (template, Program Kebiasaanmu, Saran Program Ideal)
    program/[id].tsx            # Halaman Program Saya (progres mingguan, jadwal hari) & detail program
    sesi/[exerciseId].tsx       # Workout aktif 3 zona + dialog keluar aman < 60 detik
    sesi/ringkasan.tsx          # Ringkasan sesi, transparansi 0 poin, beban pemulihan, modal medali
    pencapaian.tsx              # Koleksi 32 medali, medali terdekat & pemilihan gelar aktif
    rekap.tsx                   # Rekap bulanan + penanda bulan berjalan
  data/
    exercises.ts                # 65 olahraga + MET + kesulitan + lokasi + alat + kelompok otot
    programs.ts                 # Template program (termasuk 3 varian Rumah Tanpa Alat per tujuan)
    achievements.ts             # 32 medali & 8 gelar
  icons/                        # Sumber & definisi ikon olahraga SVG kustom
  lib/
    calories.ts                 # Rumus kalori MET
    catalog.ts                  # Pencarian, filter kombinasi, urutan kesulitan/A-Z
    points.ts                   # Ekonomi poin akumulasi harian (1/5 mnt, +1 harian, +5 mingguan)
    streak.ts                   # Kehadiran, tenggang 7 hari, Rescue & cooldown 30 hari
    recovery.ts                 # Skor beban latihan kumulatif 24 jam & jeda otot 1 hari penuh
    weightGoal.ts               # BMI Asia-Pasifik, validasi target berat opsional
    program.ts                  # Jadwal fleksibel ProgramRun, progres parsial, tunda, tukar & ganti sesi
    habitProgram.ts             # [BARU] Pembaca kebiasaan latihan, generator Program Kebiasaan & Ideal
    finalize.ts                 # Orkestrasi murni penyimpanan sesi >= 60 dtk, poin idempoten & medali
    finalizeSession.ts          # Jembatan finalize ke Zustand stores
    dashboard.ts                # Ringkasan Home 7 kondisi & saran jadwal mingguan realistis
    achievements.ts             # Evaluator medali & pencapaian terdekat
    collection.ts               # Filter koleksi medali, label Perunggu/Perak/Emas & resolusi gelar
    attendance.ts               # Kalender bulanan, week strip & panduan status streak
    history.ts                  # Pengelompokan riwayat & rincian sesi
    report.ts                   # Rekap bulanan & perbandingan periode
    format.ts                   # Format angka ribuan Indonesia, durasi berbasis detik & tanggal
    profile.ts                  # Resolusi program template maupun program adaptif kustom
    profileValidation.ts        # Validasi form profil & onboarding
    activeSession.ts            # Perhitungan durasi timestamp, pause & progres live di timer
  store/
    profileStore.ts             # Profil, program aktif, ProgramRun & customPrograms (persist v3)
    sessionStore.ts             # Daftar sesi selesai
    progressStore.ts            # Saldo poin, ledger, awardedKeys, graceUntil, lastRescueAt
    achievementStore.ts         # Medali terbuka & gelar aktif
    activeSessionStore.ts       # Sesi timer berjalan/dijeda
    lastFinalizeStore.ts        # Antrean selebrasi medali sesi terakhir (in-memory)
  components/                   # Screen, Card, Button, HoldButton, ProgramSchedule,
                                # ProgramConflictModal [BARU], ManualInputDialog, ExerciseCard,
                                # ExerciseIcon, ActivityRing, ProgressBar, SessionDetailModal, dll.
  constants/theme.ts
  types/
qa/
  preview.mjs                   # Server pratinjau lokal & injeksi skenario uji (?demo=...)
  ponsel.html                   # Bingkai simulasi iPhone & Android (murni penyimpanan kosong pengguna baru)
```

---

## 5. Design System & Konsistensi Visual

### 5.1 Token Warna (Dark OLED Default, Light Outdoor, & Sistem)

| Token | Dark (default, OLED) | Light (High-Contrast Outdoor) | Penggunaan Semantik |
|---|---|---|---|
| `bgPrimary` | `#000000` | `#F4F5F7` | Latar layar utama |
| `bgSurface` | `#141416` | `#FFFFFF` | Permukaan kartu & dialog |
| `borderSubtle` | `#2A2A2E` | `#CBD5E1` | Garis batas tegas tanpa drop shadow kabur |
| `textPrimary` | `#FFFFFF` | `#000000` | Teks & angka utama |
| `textSecondary` | `#8E8E93` | `#475569` | Label sekunder & bantuan |
| `accentPrimary` | `#CCFF00` (Volt/Lime) | `#047857` (Deep Emerald) | Progres latihan & tindakan utama |
| `accentSecondary` | `#00E5FF` (Cyan) | `#1D4ED8` (Cobalt) | Informasi sekunder, variasi & panduan |
| `accentDanger` | `#FF3B30` | `#B91C1C` (Deep Crimson) | Risiko, streak kritis, atau mengakhiri sesi |
| `tierBronze` / `Silver` / `Gold` | `#CD7F32` / `#C0C0C0` / `#FFD700` | `#9A5B13` / `#64748B` / `#B45309` | Medali Perunggu, Perak, Emas |

- **Aksesibilitas warna**: Jangan mengandalkan warna semata; selalu sertakan kata atau ikon untuk membedakan status (`Aktif`, `Dijeda`, `Terkunci`, `Selesai`, serta intensitas `Ringan / Sedang / Tinggi`) agar tetap jelas pada tampilan abu-abu.

### 5.2 Tipografi, Bahasa & Tata Letak Responsif (`320dp–430dp`)

- **Angka stabil**: Wajib `fontVariant: ['tabular-nums']` pada seluruh timer, kalori, menit, poin, dan persentase. Pisahkan ribuan sesuai format Indonesia (`1.000`) dan ikat nilai dengan satuannya memakai *non-breaking space* (`60\u00A0kg`, `185\u00A0kkal`) agar satuan tidak jatuh sendirian ke baris baru.
- **Skala huruf aman**: `maxFontSizeMultiplier={1.15}` untuk metrik besar & tab bar; `1.3` untuk teks konten. Judul halaman & nama panjang seperti *"Beban Bebas (Dumbbell/Barbell)"* wajib terbaca utuh tanpa terpotong pada lebar `320dp`.
- **Konsistensi bahasa UI**:
  - Gunakan kapitalisasi kalimat (*Sentence case*) pada tombol (mis. `Mulai latihan`, `Catat manual`, `Lanjutkan sesi`, `Keluar tanpa menyimpan`).
  - Satukan istilah **`Catat manual`** untuk tindakan tombol dan **`Manual`** untuk label jenis sesi.
  - Gunakan **`Perunggu`**, **`Perak`**, dan **`Emas`** secara konsisten di modal selebrasi, koleksi pencapaian, dan rekap bulanan.
- **Navigasi 5 Tab**: `Home`, `Olahraga`, `Absensi`, `Riwayat`, `Profil` (area sentuh navigasi `≥ 44×44dp`, kontrol latihan utama `≥ 64×64dp`).

### 5.3 Tata Letak Home Kontekstual (Ergonomis Satu Tangan)

Prioritas urutan visual dari atas ke bawah:
1. **Sapaan kontekstual + Gelar aktif** di kiri, tombol **Profil** di kanan.
2. **Progres Minggu Ini**: angka menit besar (`60 / 150 menit`), progress bar tegas, sisa menit (atau pencapaian target), serta jumlah sesi & hari aktif.
3. **Kartu Aksi Utama (menyesuaikan 7 kondisi pengguna secara otomatis)**:

| Kondisi Pengguna | Konten Kartu Utama di Home |
|---|---|
| **1. Sesi belum selesai** (timer aktif/dijeda) | Nama olahraga, durasi berjalan, status (`Aktif`/`Dijeda`), tombol utama **`Lanjutkan sesi`** |
| **2. Pengguna baru** (`0 sesi`, belum berprogram) | Ajakan **`Mulai olahraga pertama`** + tombol sekunder **`Pilih program`** |
| **3. Belum mengambil program** (sudah punya sesi) | • Bila kebiasaan sudah terbaca (`≥ 3 sesi` di `≥ 2 hari`): Kartu **`Program dari Kebiasaanmu`** (ringkasan pola + **`Lihat & aktifkan`**).<br>• Bila belum cukup data: **`Pilih olahraga`** atau **`Cari program`**. |
| **4. Mengikuti program** (giliran latihan / parsial) | Kartu **`Latihan hari ini`** (`Nama Program · Sesi X/Y`, nama olahraga, durasi atau **`Sisa X menit`** · kesulitan, tombol utama **`Mulai latihan`** / **`Lanjutkan X menit`**, tautan **`Lihat jadwal`**) |
| **5. Hari istirahat program** | Saran istirahat atau peregangan ringan, info sesi berikutnya, tautan **`Lihat jadwal`** (tetap ada opsi latihan ringan tanpa memaksa) |
| **6. Sudah berolahraga hari ini** (tanpa sesi program tertunda hari ini) | Ringkasan latihan hari ini terpadu dengan saran pemulihan (tanpa kartu ganda yang berulang) |
| **7. Target mingguan tercapai** | Ringkasan apresiasi pencapaian mingguan & anjuran menjaga keseimbangan pemulihan |

4. **Baris Aksi Cepat**: **`Pilih olahraga`** dan **`Catat manual`** (berdampingan, mudah dijangkau ibu jari).
5. **Ringkasan Harian 2 Kolom**: **`Kalori hari ini`** (estimasi terbakar dari latihan; target kalori hanya tampil jika diaktifkan di Profil) | **`Streak`** (poin ditempatkan sekunder di bawah streak).
6. **Pemulihan** (muncul kontekstual saat ada beban latihan 24 jam atau otot yang sedang istirahat) & **Aktivitas Terakhir** (ketukan baris langsung membuka `SessionDetailModal` sesi tersebut; `Lihat semua` ke Riwayat) + akses ringkas **Pencapaian**.

### 5.4 Layar Workout Aktif & Dialog Sesi Pendek

- **Zona atas (15%)**: Nama olahraga (+ variasi gaya bila ada, mis. `Yoga · Vinyasa`), jam & baterai perangkat, lencana status **`Aktif` / `Dijeda`** yang jelas dekat area pandang utama, serta tombol **Kunci layar** (buka dengan *Hold 1,5 detik*).
- **Zona tengah (60%)**: Swipe 2 panel — Panel 1 (Timer utama `64–84sp`, estimasi kalori, sisa waktu sesi program bila terhubung) dan Panel 2 (Progres target mingguan *ditandai termasuk sesi berjalan* & estimasi poin harian).
- **Zona bawah (25%)**: Tombol **Jeda / Lanjut** (`≥ 64×64dp`) dan **Stop & Simpan** (*Hold 1,5 detik* dengan cincin progres).
- **Dialog Sesi `< 60 Detik`**: Menahan Stop sebelum 1 menit (atau menekan kembali saat durasi `< 60 detik`) otomatis menjeda timer dan menampilkan dialog:
  - Judul: **`Akhiri latihan?`**
  - Isi: **`Durasi latihanmu baru {X} detik. Latihan di bawah 1 menit belum dapat disimpan.`**
  - Tombol utama: **`Lanjutkan sesi`** (melanjutkan timer bila sebelumnya sedang berjalan).
  - Tombol sekunder: **`Keluar tanpa menyimpan`** (menghapus `activeSession` dan kembali ke layar sebelumnya tanpa menambah riwayat, kalori, poin, streak, maupun progres program).

---

## 6. Logika Bisnis

### 6.1 Kalori Latihan

```text
kalori = MET × 3,5 × beratKg / 200 × (durationSeconds / 60)
```

- Berat badan dan tinggi badan wajib diisi oleh pengguna pada saat onboarding (tanpa angka bawaan `170 cm` / `60 kg`).
- Target kalori terbakar harian bersifat opsional di Profil (`1–10.000 kkal`, kosong = nonaktif).

### 6.2 Ekonomi Poin Seimbang (Akumulasi Harian & Idempoten)

Untuk menjaga nilai Rescue (`50 poin`) tetap bermakna dan mencegah eksploitasi memecah sesi pendek berkali-kali:

| Sumber Poin | Aturan Perhitungan |
|---|---|
| **Durasi olahraga** | **`1 poin` setiap `5 menit` (`300 detik`)** dari **akumulasi durasi latihan pada tanggal lokal yang sama** (`floor(todayAfter / 300) - floor(todayBefore / 300)`). |
| **Bonus harian** | **`+1 poin`** satu kali per tanggal lokal setelah akumulasi latihan hari tersebut mencapai minimal **`10 menit` (`600 detik`)**. |
| **Bonus mingguan** | **`+5 poin`** satu kali per minggu kalender (Senin–Minggu) saat akumulasi latihan minggu tersebut mencapai **`150 menit` (`9.000 detik`)**. |
| **Pencapaian** | Memberikan **medali dan gelar** (`bonusPoin: 0`). Saldo dan riwayat mutasi lama pengguna tetap dipertahankan. |

- **Contoh standar**: Latihan `30 menit` selama `5 hari` (`150 menit`) menghasilkan `5 × (6 + 1) + 5 = 40 poin`.
- **Sesi `1–4 menit` yang menghasilkan `0 poin`**: Tetap sah disimpan **tepat satu kali** (`base:<sessionId>` dicatat pada `awardedKeys` agar idempoten), menambah kehadiran/streak, kalori, dan menit mingguan. Pada layar Ringkasan Sesi dan Detail Riwayat, tampilkan penjelasan progres akumulasi harian menuju `+1 poin` berikutnya.

### 6.3 Absensi, Streak & Batas Rescue 30 Hari

- **Kehadiran otomatis**: Terisi jika terdapat minimal 1 sesi tersimpan (`≥ 60 detik`) pada tanggal lokal tersebut.
- **Masa tenggang 7 hari**: Setelah 7 hari tanpa latihan, streak masuk status **kritis** pada hari batas tenggang.
- **Rescue**:
  - Biaya **`50 poin`**, hanya dapat digunakan saat status streak **kritis**.
  - Memperpanjang masa tenggang **`+7 hari`**.
  - **Batas frekuensi**: Maksimal **`1 kali setiap 30 hari`** (`rescueAvailableAt = addCalendarDays(lastRescueAt, 30)`). Percobaan Rescue kedua dalam 30 hari ditolak dengan informasi tanggal tersedia berikutnya.
  - Rescue **tidak** menambahkan hari hadir di kalender, menit olahraga, maupun penyelesaian sesi program.

### 6.4 Recovery Berbasis Beban Latihan 24 Jam & Kelompok Otot

Menggantikan sistem pemotongan jam statis lama dengan **heuristik penjadwalan beban latihan kumulatif 24 jam**:

1. **Bobot Intensitas per Menit** (berdasarkan klasifikasi MET olahraga):
   - `Ringan` (`MET < 3`): **`1` poin beban / menit**
   - `Sedang` (`3 ≤ MET < 6`): **`2` poin beban / menit**
   - `Tinggi` (`MET ≥ 6`): **`3` poin beban / menit**
2. **Skor Beban Kumulatif 24 Jam**:
   - Menjumlahkan `(durationSeconds × bobot) / 60` dari **seluruh sesi dalam 24 jam terakhir**, sehingga sesi ringan singkat tidak menimpa/menghapus beban sesi berat sebelumnya.
3. **Rekomendasi Aktivitas**:
   - **Di bawah `20`** (`normal`): *Aktivitas seperti biasa* — sesuaikan latihan dengan kondisi tubuh (contoh: jalan santai 5 menit → skor `5`).
   - **`20 – 59`** (`variasi`): *Variasikan latihan* — pertimbangkan aktivitas berbeda atau intensitas lebih ringan (contoh: jalan cepat 15 menit → skor `30`).
   - **`60` ke atas** (`istirahat`): *Utamakan istirahat* — prioritaskan pemulihan atau aktivitas sangat ringan (contoh: jogging 30 menit → skor `60`; latihan intens 45 menit → skor `135`).
4. **Jeda Kelompok Otot Kekuatan (Panduan Mayo Clinic)**:
   - Setiap olahraga penguatan otot memiliki atribut `strengthGroups` (`kaki`, `inti`, `dada`, `lengan`, `punggung`, `bahu`).
   - Sistem menyarankan jeda **satu hari kalender penuh** sebelum melatih kelompok otot yang sama kembali.
5. **Prinsip Produk**:
   - Skor beban adalah panduan penjadwalan produk, bukan ukuran medis kesiapan fisik (hindari klaim seperti *"Tubuh sudah pulih 100%"*).
   - Status pemulihan **tidak pernah mengunci** tombol mulai latihan.
   - Saran sisa target mingguan (`weeklySuggestion`) memperhitungkan sisa hari dalam minggu & kebutuhan istirahat tanpa memaksa pengguna mengejar utang menit sekaligus.

### 6.5 Klasifikasi 65 Olahraga & Penyimpanan Variasi

- Seluruh **65 olahraga** dalam **8 kategori** memiliki atribut lengkap:
  - **Kesulitan (`Difficulty`)**: `Pemula`, `Menengah`, `Lanjutan` (berdasarkan kompleksitas gerakan & keterampilan; intensitas MET serta kalori ditampilkan terpisah).
  - **Lokasi (`Location[]`)**: `Rumah`, `Gym`, `Luar ruangan`, `Kolam`, `Lapangan`, `Studio`.
  - **Peralatan (`Equipment[]`)**: `Tanpa alat`, `Treadmill`, `Beban`, `Mesin`, `Lainnya`.
  - **Kelompok Otot (`Muscle[]`, opsional)**: untuk latihan berbasis kekuatan.
- **Perilaku Tab Olahraga**:
  - Chip cepat langsung terlihat: **`Semua`**, **`Di rumah`**, **`Tanpa alat`**, ditambah panel filter lengkap (Kategori, Kesulitan, Lokasi, Alat, serta `Sesuai program` bila berprogram) yang semuanya dapat digunakan bersamaan.
  - Urutan default: **`Termudah dahulu`**, dengan opsi `Tersulit dahulu` dan `Alfabetis (A–Z)`.
  - Saat diurutkan berdasarkan kesulitan, daftar menampilkan pengelompokan jelas **`PEMULA`**, **`MENENGAH`**, dan **`LANJUTAN`**.
  - Kartu katalog menonjolkan nama, intensitas, kesulitan/alat ringkas, dan `kkal/menit` (tanpa mengulang nama kategori saat satu kategori sedang difilter; angka MET teknis ditampilkan di halaman Detail).
- **Variasi Gaya Latihan (`subOptions`)**:
  - Untuk olahraga dengan `subOptions` (seperti **Yoga**: `Hatha`, `Vinyasa`, `Power`, `Yin`), pilihan gaya disimpan secara opsional pada `ActiveSession.subOption` dan `WorkoutSession.subOption`, lalu ditampilkan di Timer, Ringkasan Sesi, dan Riwayat (kompatibel penuh dengan riwayat sesi lama tanpa `subOption`).

### 6.6 Sistem Program Latihan: Template, Rumah Tanpa Alat & Program Saya

1. **Penamaan Jelas & 3 Varian Rumah Tanpa Alat**:
   - Seluruh program menggunakan nama yang langsung menjelaskan aktivitas dan lokasi (mis. *Latihan Beban di Gym*, *Kombinasi Beban dan Kardio*, *Latihan Kekuatan Tanpa Alat*).
   - Setiap tujuan berat badan (`lose`, `gain`, `maintain`) memiliki varian **di rumah yang 100% tanpa alat** (treadmill opsional sebagai alternatif sah untuk jalan cepat), total **150 menit/minggu** (`5 sesi × 30 menit`), dengan komposisi & panduan gerakan pemula (set, repetisi, jeda 60–90 detik) yang disesuaikan dengan tujuannya:
     - *Turunkan berat*: **Rumah Aktif · Jalan & Kekuatan Dasar** (3× Jalan cepat/treadmill + 2× Kekuatan tubuh).
     - *Naikkan berat*: **Latihan Kekuatan Tanpa Alat** (3× Kekuatan tubuh progresif + 2× Jalan cepat/mobilitas).
     - *Jaga berat*: **Rumah Seimbang · Jalan, Kekuatan & Peregangan** (2× Jalan cepat + 2× Kekuatan tubuh + 1× Peregangan/mobilitas).
   - Pengguna **tanpa tujuan berat badan** tetap dapat menjelajahi dan memilih program apa pun.

2. **Halaman Program Saya & Progres Jadwal**:
   - Diakses langsung dari Home (`Lihat jadwal`) maupun halaman Program.
   - Menampilkan judul program, `Minggu ke-X`, progres `X dari Y sesi selesai` + progress bar, serta daftar hari Senin–Minggu (`✓` selesai, `●` sesi aktif berikutnya dengan tombol **`Mulai`**, `○` sesi mendatang / `Istirahat`), serta menu **`Kelola program`** (tunda sesi 1 hari, ulangi minggu berikutnya, ganti program, atau berhenti mengikuti program).
   - **Progres parsial**: Jika target sesi 30 menit dan pengguna baru menyelesaikan 10 menit, progres 10 menit tersimpan pada step tersebut dan Home / Program Saya menawarkan **`Lanjutkan 20 menit`**.
   - Olahraga alternatif yang setara pada step (mis. `lari_treadmill` pada step `jalan_cepat`) otomatis dihitung memenuhi progres step tersebut.
   - Latihan bebas di luar program tetap dihitung penuh ke target mingguan 150 menit.
   - Saat seluruh sesi minggu berjalan selesai, tampilkan ringkasan penyelesaian minggu dan pilihan **Ulangi minggu berikutnya** atau **Ganti program** (riwayat lama tetap utuh).

### 6.7 Program Adaptif dari Kebiasaan & Penyesuaian Sesi Dinamis

#### A. Membentuk Program dari Kebiasaan Pengguna (`src/lib/habitProgram.ts`)
- **Syarat aktivasi**: Pengguna memiliki minimal **`3 sesi` tersimpan pada minimal `2 hari kalender berbeda` dalam `28 hari terakhir`**.
- **Analisis pola riwayat**:
  - Olahraga yang paling sering dilakukan (`topExercises`), distribusi kategori, kesimpulan lokasi & peralatan yang dimiliki pengguna, hari-hari aktif favorit dalam seminggu (`Senin–Minggu`), serta rata-rata durasi sesi (dibulatkan ke kelipatan 5 menit, rentang `20–60 menit`), sambil menjaga aturan jeda kelompok otot kekuatan.
- **Dua opsi yang disajikan (di Home bagi pengguna tanpa program & di halaman `/program`)**:
  1. **`Program dari Kebiasaanmu` (`source: 'habit'`)**: Mengubah pola rutin pengguna menjadi jadwal mingguan terstruktur pada hari-hari favoritnya.
  2. **`Saran Program Ideal` (`source: 'ideal'` + kecocokan template)**: Menyempurnakan kebiasaan pengguna menuju target sehat **`≥ 150 menit/minggu`** dengan keseimbangan kardio + minimal 2 sesi penguatan otot/mobilitas sesuai ketersediaan lokasi & alat pengguna.

#### B. Penyesuaian Saat Memilih Olahraga Berbeda dari Jadwal (`ProgramConflictModal`)
- Ketika pengguna memiliki jadwal program aktif dengan sesi berikutnya **Olahraga A** (dan bukan alternatif setaranya), tetapi pengguna menekan **Mulai timer** atau **Catat manual** pada **Olahraga B** (`B !== A`):
- Muncul dialog ringkas dengan 4 pilihan jelas:
  1. **Tukar / Geser Jadwal**:
     - Bila **Olahraga B** memang ada di sisa jadwal minggu berjalan → **Tukar posisi (`swap`)** jadwal hari ini dengan hari Olahraga B tersebut.
     - Bila **Olahraga B** tidak ada di sisa jadwal → Jalankan **Olahraga B** sekarang dan **geser Olahraga A ke jadwal berikutnya** agar latihan A tidak hilang.
  2. **Ganti Sesi Hari Ini dengan [Olahraga B]**: Menjadikan Olahraga B sebagai pengganti sah untuk slot sesi A hari ini (`stepExercises[index] = B`).
  3. **Ikuti Jadwal Program ([Olahraga A])**: Beralih membuka/memulai Olahraga A sesuai rencana program.
  4. **Latihan Tambahan di Luar Program**: Menjalankan Olahraga B sebagai sesi bebas (menambah menit target mingguan, kalori, poin, dan streak tanpa mengubah jadwal program).
- **Evolusi Program Permanen**: Jika pengguna mengganti olahraga tertentu dengan olahraga lain sebanyak **`≥ 2 kali`**, saat merangkum/mengulang minggu berikutnya aplikasi menawarkan pembaruan komposisi program secara permanen.

---

## 7. Model Data Utama

```ts
export type ProgramSource = 'template' | 'habit' | 'ideal';

export interface ProgramStep {
  day: number; // 0 = Senin/Hari ke-1 .. 6 = Minggu/Hari ke-7
  exerciseId: string;
  alternativeExerciseIds?: string[];
  title?: string;
  durationMinutes?: number;
  guide?: string[];
}

export interface ProgramDef {
  id: string;
  source?: ProgramSource;
  goal?: WeightGoal;
  judul: string;
  intensitas: ProgramIntensity;
  difficulty: Difficulty;
  location: string;
  equipment: string;
  deskripsi: string;
  sesiPerMinggu: number;
  durasiSesiMenit: number;
  steps: ProgramStep[];
  exerciseIds: string[];
  catatan: string;
  createdAt?: number;
}

export interface ProgramSubstitution {
  stepIndex: number;
  fromExerciseId: string;
  toExerciseId: string;
  at: number;
}

export interface ProgramRun {
  id: string;
  programId: string;
  week: number;
  dates: number[];
  stepExercises?: Record<number, string>;
  substitutions?: ProgramSubstitution[];
}

export interface UserProfile {
  tinggiCm: number;
  beratKg: number;
  targetKaloriHarian?: number;
  targetMenitMingguan: number;
  goal?: WeightGoal;
  targetBeratKg?: number;
  programId?: string;
  programRun?: ProgramRun;
  customPrograms?: ProgramDef[];
  dismissedHabitSignature?: string;
  themeMode: 'dark' | 'light' | 'system';
  gelarAktif?: string;
  onboardingDone: boolean;
}

export interface WorkoutSession {
  id: string;
  exerciseId: string;
  subOption?: string;
  programStep?: string;
  mode: 'timer' | 'manual';
  startedAt: number;
  endedAt: number;
  durationSeconds: number;
  calories: number;
  catatan?: string;
  tags?: string[];
}

export interface ActiveSession {
  sessionId: string;
  exerciseId: string;
  subOption?: string;
  programStep?: string;
  startedAt: number;
  pausedAt?: number;
  accumulatedPausedMs: number;
  status: 'running' | 'paused';
}
```

---

## 8. Tahapan Implementasi

### 8.1 Fondasi V1 (Fase 1–16) — *Selesai 25 Desember 2026*

Seluruh Fase 1–16 (Fondasi Proyek, Theme, Komponen Inti, Katalog 65 Olahraga, Poin & Streak, Recovery/Achievement/Target Berat, Store Persist & Onboarding, Home, Katalog/Detail/Program, Workout Aktif, Finalisasi/Ringkasan/Manual, Absensi/Rescue, Koleksi Medali, Riwayat, Rekap Bulanan, serta Polish V1) telah selesai dibangun. Riwayat verifikasi lengkap tersimpan di [CHECKLIST.md](CHECKLIST.md).

### 8.2 Gelombang 2 — Penyempurnaan UX, Desain & Program Adaptif (P0–P6)

**Aturan eksekusi:** Kerjakan bertahap sesuai urutan prioritas (`P0` → `P6`); jalankan verifikasi `tsc`, `lint`, dan `vitest` pada setiap tahap serta laporkan hasilnya sebelum lanjut ke tahap berikutnya.

| Prioritas | Fokus Pekerjaan | Ringkasan Cakupan (Termasuk Integrasi `PLAN-DESAIN.md`) |
|---|---|---|
| **P0** | **Onboarding, Simulasi Pengguna Baru & Sesi Pendek (`< 60 dtk`)** | Formulir tinggi/berat kosong wajib isi, target kalori hanya opsional di Profil, blok info 150 menit (30 mnt × 5 hari + panduan CDC), chip `"Tanpa target berat"` pengganti `"Lewati"`, pembersihan residu data `demo-*` di simulasi `qa/ponsel.html`, serta dialog keluar aman & guard tombol kembali pada sesi `< 60 detik` + lencana `Dijeda` jelas di timer. |
| **P1** | **Konsistensi Waktu/Target, Recovery 24 Jam, Poin & Rescue** | Penyatuan pembulatan waktu & persentase berbasis detik (`Math.floor` sampai target benar-benar tercapai, pembedaan target pribadi vs bonus 150 mnt), verifikasi skor beban recovery 24 jam + jeda otot 1 hari penuh, penjelasan progres poin harian saat sesi `1–4 menit` menghasilkan `0 poin`, ringkasan Rescue kompak saat streak aman & detail saldo/batas `1× / 30 hari` saat kritis. |
| **P2** | **Klasifikasi 65 Olahraga, Filter Cepat, Grup Kesulitan & Variasi Yoga** | Perbaikan tes gagal di `catalog.test.ts`, chip cepat `[Semua] [Di rumah] [Tanpa alat]`, kombinasi filter penuh + urutan `Termudah dahulu`, pengelompokan seksi `PEMULA / MENENGAH / LANJUTAN`, penyederhanaan kartu katalog, serta penyimpanan `subOption` Yoga (`Hatha/Vinyasa/Power/Yin`) ke sesi, Ringkasan, dan Riwayat. |
| **P3** | **Program Mudah Dipahami, 3 Program Rumah Tanpa Alat & Program Saya** | Penamaan jelas seluruh program, diferensiasi 3 program rumah tanpa alat per tujuan (`lose`, `gain`, `maintain`, treadmill opsional, panduan gerakan/set/repetisi/jeda terstruktur), migrasi `profileStore` v3 (`customPrograms`, `stepExercises`, alternatif setara), serta halaman **Program Saya** dengan jadwal hari Senin–Minggu & progres parsial. |
| **P4** | **Program Adaptif dari Kebiasaan & Penyesuaian Sesi Hari-H** | Modul murni `habitProgram.ts` + unit test (deteksi `≥ 3 sesi` di `≥ 2 hari` dalam 28 hari → generator *Program dari Kebiasaanmu* & *Saran Program Ideal*), komponen `ProgramConflictModal` (4 opsi: *Tukar/Geser*, *Ganti Hari Ini*, *Ikuti Program*, *Latihan di Luar Program*) untuk timer & manual, serta tawaran pembaruan program permanen bila penggantian berulang `≥ 2 kali`. |
| **P5** | **Penataan Ulang Home (7 Kondisi) & Navigasi Kontekstual** | Tata letak Home satu tangan yang merespons otomatis 7 kondisi pengguna, integrasi kartu saran kebiasaan & `Latihan hari ini`, pengurangan kartu duplikat, poin sebagai info sekunder, serta ketukan presisi ke detail sesi / Absensi / Program Saya. |
| **P6** | **Polish Visual Lintas Layar, Uji Ekstrem & Dokumentasi Rilis** | Audit desain & bahasa dengan skill `impeccable`, `unslop` (label *Perunggu/Perak/Emas*, *Catat manual* vs *Manual*, *Sentence case*, non-breaking unit), `generate-icons`, dan `break-ui`; penanda `"Bulan berjalan"` di Rekap & status `"Gelar dipakai"` di Pencapaian; ekspor ulang `.expo/qa-web` & pengujian menyeluruh `320–430dp` Dark/Light pada simulasi iPhone & Android. |

---

## 9. Kriteria Keberhasilan (Definition of Done Gelombang 2)

- [ ] Instalasi baru dan simulasi `ponsel` menampilkan formulir kosong (tinggi & berat wajib diisi) serta Home murni tanpa data contoh, lalu mempertahankan data saat dibuka kembali.
- [ ] Target mingguan minimum `150 menit` dan pembulatan progres berbasis detik (`149:30` → `149 menit · 99%`) berlaku konsisten di seluruh halaman.
- [ ] Pengguna dapat menjalankan dan menyelesaikan program rumah pada setiap tujuan berat badan 100% tanpa membeli alat (treadmill opsional terhitung sah).
- [ ] Sesi `59 detik` dapat dilanjutkan atau ditinggalkan tanpa menyimpan (tidak mengubah riwayat, kalori, poin, streak, maupun progres program).
- [ ] Sesi `60 detik` dapat disimpan tepat satu kali secara idempoten (termasuk ketika menghasilkan `0 poin`, dengan penjelasan akumulasi harian yang jelas).
- [ ] Jalan santai `5 menit` menghasilkan skor beban `5` (*Aktivitas seperti biasa*), bukan kewajiban istirahat 12 jam; latihan kekuatan menyarankan jeda 1 hari penuh untuk otot yang sama.
- [ ] Latihan `150 menit` selama `5 hari` (`30 menit/hari`) menghasilkan tepat **`40 poin`**.
- [ ] Rescue kedua dalam `30 hari` ditolak dengan informasi tanggal tersedia berikutnya.
- [ ] Pengguna tanpa program yang mencatat `≥ 3 sesi` pada `≥ 2 hari` dalam 28 hari memperoleh rekomendasi **Program dari Kebiasaanmu** dan **Saran Program Ideal**.
- [ ] Memulai olahraga yang berbeda dari jadwal hari itu memunculkan pilihan **Tukar/Geser**, **Ganti Hari Ini**, **Ikuti Program**, atau **Latihan di Luar Program**, dan perubahan jadwal beserta progres program tetap tersimpan setelah aplikasi ditutup dan dibuka kembali.
- [ ] Variasi gaya Yoga (`subOption`) tersimpan kompatibel dengan riwayat lama.
- [ ] `npm run typecheck`, `npm run lint`, seluruh unit test Vitest, serta pengujian tampilan `320–430 dp` (mode gelap & terang, teks diperbesar, simulasi iPhone & Android) lulus bersih tanpa error konsol.

---

## 10. Keputusan Produk yang Telah Ditetapkan (Resolusi Open Questions)

Seluruh pertanyaan terbuka pada akhir Fase 16 telah dikonfirmasi per **27 Desember 2026**:

1. **Ekonomi poin & reward achievement** *(Diputuskan)*: Durasi `1 poin / 5 menit` akumulasi harian, bonus harian `+1 poin` setelah `10 menit`, bonus mingguan `+5 poin` saat mencapai `150 menit`, pencapaian memberikan medali & gelar (`0 poin`), Rescue `50 poin` maksimal `1 kali per 30 hari`. Saldo & medali lama tetap dipertahankan.
2. **Hapus/edit sesi final di Riwayat** *(Diputuskan)*: Sesi final (`≥ 60 detik`) tidak diedit/dihapus untuk menjaga integritas ledger, streak, dan medali; kesalahan pencet di awal ditangani oleh dialog keluar aman pada sesi `< 60 detik`.
3. **Awal minggu kalender** *(Diputuskan)*: **Senin** (waktu lokal perangkat).
4. **Target kalori harian** *(Diputuskan)*: Tidak dipasang default `2.000 kkal`; kalori otomatis dihitung dari olahraga, dan target kalori harian hanya opsional melalui Profil.
5. **Ambang & perilaku Program Adaptif** *(Diputuskan)*: Program kebiasaan mulai dibentuk setelah `≥ 3 sesi` di `≥ 2 hari` dalam `28 hari terakhir`; pemilihan olahraga berbeda dari jadwal menawarkan 4 opsi penyesuaian jadwal + saran pembaruan permanen jika penggantian berulang `≥ 2 kali`.
