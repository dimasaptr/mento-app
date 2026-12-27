# Mento — Aplikasi Pelacak Olahraga

Aplikasi pelacak olahraga **offline-first** (Android, iOS, & Web) dengan tampilan *glanceable* ala smartwatch, target latihan mingguan 150 menit, katalog 65 olahraga, program latihan adaptif, serta sistem streak & pemulihan.

> **[Download APK Android (v1.0.0)](https://github.com/dimasaptr/mento-app/releases/latest)** — pasang langsung di HP Android (`arm64-v8a`, tanpa perlu akun atau koneksi internet).

---

## Tampilan Aplikasi

| Pengaturan Awal | Home | Katalog Olahraga |
| :---: | :---: | :---: |
| ![Pengaturan awal](qa/screens/onboarding.png) | ![Home](qa/screens/home.png) | ![Katalog olahraga](qa/screens/olahraga.png) |

| Detail Olahraga | Workout Aktif (Timer) | Ringkasan Sesi |
| :---: | :---: | :---: |
| ![Detail olahraga](qa/screens/detail.png) | ![Timer workout aktif](qa/screens/timer.png) | ![Ringkasan sesi](qa/screens/ringkasan.png) |

| Absensi & Streak |
| :---: |
| ![Absensi dan streak](qa/screens/absensi-sesudah.png) |

---

## Fitur Utama

- **Target Mingguan 150 Menit & Kalori Otomatis:** Dihitung dari nilai MET, berat badan pengguna, dan durasi sesi (target kalori harian bersifat opsional di Profil).
- **Katalog 65 Olahraga (8 Kategori):** Dilengkapi filter kategori, tingkat kesulitan (`Pemula`, `Menengah`, `Lanjutan`), lokasi, kebutuhan alat, urutan, variasi gaya Yoga, serta 19 ikon SVG kustom untuk 39 olahraga.
- **Layar Workout Aktif ala Smartwatch:** Timer berbasis timestamp, Jeda/Lanjut, Kunci Layar, *Hold 1,5 detik* untuk Stop & Simpan, layar tetap menyala, dan dialog konfirmasi keluar aman bila durasi di bawah 1 menit.
- **Program Latihan Terjadwal & Adaptif:**
  - Tiga varian program rumah **100% tanpa alat** (treadmill opsional) sesuai tujuan berat badan.
  - Halaman **Program Saya** dengan jadwal harian, progres parsial, dan tunda jadwal.
  - **Program dari Kebiasaanmu** & **Saran Program Ideal** yang terbentuk otomatis dari pola latihan pengguna (`≥ 3 sesi` di `≥ 2 hari` dalam 28 hari terakhir), serta pilihan penyesuaian jadwal saat melakukan olahraga berbeda.
- **Streak 4 State, Rescue & Medali:** Ikon api streak (*menyala, dingin saat masa tenggang 7 hari, kritis, padam*), Rescue 50 poin (maks. 1×/30 hari), 32 medali & 8 gelar, serta Rekap Bulanan dengan grafik interaktif.
- **100% Offline-First:** Tanpa login, tanpa GPS, seluruh data tersimpan lokal di perangkat.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run typecheck
npm run lint
npm test
```

### Pratinjau Web / Simulasi Ponsel (iPhone & Android)

```bash
npx expo export --platform web --output-dir .expo/qa-web
node qa/preview.mjs .expo/qa-web 4180
```

Lalu buka `http://127.0.0.1:4180/ponsel?device=android&fresh=1` (atau `device=iphone`).

---

## Cara Pasang APK di Android

1. Unduh **`mento-1.0.0-arm64-release.apk`** dari halaman [Releases](https://github.com/dimasaptr/mento-app/releases/latest).
2. Buka file `.apk` di HP Android kamu dan izinkan instalasi dari sumber tidak dikenal jika diminta.
3. Jalankan **Mento** — seluruh fitur berjalan langsung secara lokal tanpa login.
