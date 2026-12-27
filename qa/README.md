# Uji tampilan Mento

**25 Desember 2026** · Aplikasi Expo · Pratinjau web lokal

| Home | Katalog olahraga |
| --- | --- |
| ![Home dengan progres kalori dan pilihan latihan](screens/home.png) | ![Katalog dalam tema terang](screens/olahraga.png) |

[Pengaturan awal](screens/onboarding.png) · [Detail olahraga](screens/detail.png) · [Timer](screens/timer.png) · [Ringkasan sesi](screens/ringkasan.png)

## Temuan saat menguji data ekstrem

| Layar dan kondisi | Yang terjadi | Perubahan |
| --- | --- | --- |
| Home, 12.474 kkal dalam lingkaran 134 px | Angka menimpa garis progres. Gelar panjang bersaing dengan saldo poin. | Ukuran angka mengikuti lebar lingkaran dan banyaknya digit. Gelar panjang mendapatkan satu baris penuh. `src/components/ActivityRing.tsx:101`, `src/app/(tabs)/index.tsx:139` |
| Absensi, 1.000 hari | Angka menjadi “10…”. | Ukuran angka menyesuaikan dan pemisah ribuan mengikuti format Indonesia. `src/app/(tabs)/absensi.tsx:246` |
| Absensi, belum ada sesi | “Hari ini” melewati lebar kolom pada 320 px. | Label boleh turun satu baris. [Lihat hasil](screens/absensi-kosong.png). `src/app/(tabs)/absensi.tsx:531` |
| Timer, Beban Bebas (Dumbbell/Barbell) dan 11:59:59 | Nama latihan terpotong. Timer delapan karakter bisa kehilangan digit terakhir saat teks diperbesar. | Nama mendapat ruang tambahan. Ukuran timer memperhitungkan panjang durasi. `src/app/sesi/[exerciseId].tsx:297` dan `:419` |
| Ringkasan dan detail riwayat, 24 jam dan 12.474 kkal | Durasi dan kalori terpotong dalam kolom sempit. | Kotak bisa turun ke baris berikutnya agar angka dan satuan terbaca utuh. `src/app/sesi/ringkasan.tsx:606`, `src/components/SessionDetailModal.tsx:596` |
| Program, daftar olahraga panjang | Nama terakhir hilang setelah tiga baris. “Intensitas” terbelah di tengah kata. | Daftar tampil lengkap. Informasi program dapat menempati dua baris. `src/app/program.tsx:308` dan `:414` |

## Perbandingan

Kolom kiri memakai ekspor lama di `dist/`. Kolom kanan memakai ekspor pengujian dari kode terbaru. Semua contoh memakai data simulasi.

| Sebelum | Sesudah |
| --- | --- |
| ![Kalori menimpa lingkaran](screens/kalori-sebelum.png) | ![Kalori terbaca di tengah lingkaran](screens/kalori-sesudah.png) |
| ![Streak terpotong](screens/absensi-sebelum.png) | ![Streak terbaca 1.000 hari](screens/absensi-sesudah.png) |
| ![Katalog lama](screens/katalog-sebelum.png) | ![Katalog dengan ikon olahraga baru](screens/katalog-sesudah.png) |

## Keputusan desain

- Home menempatkan **Mulai latihan** setelah progres harian dan mingguan. **Mulai timer** dan **Catat manual** muncul sebelum penjelasan kalori di halaman detail.
- Warna OLED, aksen hijau, tema terang dan angka Barlow Condensed dipertahankan. Label dibuat lebih singkat. Lingkaran progres dan tampilan medali mengikuti preferensi pengurangan gerak.
- Katalog menyesuaikan jumlah kolom dengan lebar dan skala teks. Baris kategori dan pilihan cepat tetap bisa digeser ke samping.
- Delapan ikon SVG dalam [icons.json](../src/icons/icons.json) dipakai oleh 12 olahraga. [ExerciseIcon](../src/components/ExerciseIcon.tsx) tetap memakai Ionicons untuk olahraga lain. Bentuk dan pemetaan diuji terpisah. Aturan olahraga, perhitungan poin, dan format penyimpanan aplikasi tetap sama.

## Pratinjau ponsel interaktif

[iPhone 393 × 852, baru buka](http://127.0.0.1:4180/ponsel?device=iphone&fresh=1) · [Android 412 × 915, baru buka](http://127.0.0.1:4180/ponsel?device=android&fresh=1)

Jalankan perintah berikut dari direktori utama jika server ponsel belum aktif. Ekspor ulang web setelah mengubah kode aplikasi.

```powershell
npx expo export --platform web --output-dir .expo/qa-web
node qa/preview.mjs .expo/qa-web 4180
```

Tombol di atas ponsel mengubah ukuran layar tanpa memuat ulang aplikasi. Bingkai menyesuaikan ruang editor. Dimensi mencakup bilah status dan area gestur simulasi. Kunjungan pertama dan parameter `fresh=1` membuka onboarding dengan kolom tinggi dan berat kosong, serta target contoh yang tetap bisa diedit. Data demo dibatasi pada penyimpanan sesi pratinjau dan terhapus saat tab ditutup. Setelah memilih **Simpan dan mulai**, simulasi beralih ke Home. Gunakan perangkat asli untuk menguji perilaku sistem operasi.

Port 4180 memisahkan sesi ini dari panel uji di port 4179. Profil demo dimuat sekali jika penyimpanan pratinjau masih kosong. Gunakan tab Profil untuk mengubah tema.

## Cara mengulang pengujian

Jalankan dari direktori utama proyek dengan dependensi aplikasi terpasang.

```powershell
npx expo export --platform web --output-dir .expo/qa-web
node qa/preview.mjs
```

Buka [pratinjau lokal](http://127.0.0.1:4179/?demo=normal) dan gunakan dua pilihan di kanan bawah untuk mengubah data dan tema. Gunakan jendela privat untuk mengisolasi data. Memuat ulang URL dengan `demo` mengganti data Mento di penyimpanan web khusus alamat dan port pratinjau. Skrip pratinjau tidak diimpor aplikasi.

| Mode | Isi |
| --- | --- |
| `awal` | Pengaturan profil pertama kali |
| `kosong` | Profil yang belum pernah berlatih |
| `satu` | Satu sesi |
| `normal` | Empat sesi |
| `ekstrem` | Delapan sesi dengan catatan 200 karakter, tag panjang, durasi maksimum input manual, serta target 10.000 kkal dan 3.000 menit |
| `banyak` | Seribu sesi, satu per hari, untuk menguji daftar dan streak |

[Absensi kosong](http://127.0.0.1:4179/absensi?demo=kosong&tema=light) · [Riwayat 1.000 sesi](http://127.0.0.1:4179/riwayat?demo=banyak) · [Timer panjang](http://127.0.0.1:4179/sesi/beban_bebas?demo=ekstrem) · [Ringkasan ekstrem](http://127.0.0.1:4179/sesi/ringkasan?sessionId=demo-0&demo=ekstrem)

Tambahkan `&capture=1` untuk menyembunyikan panel uji. Buka alamat tanpa parameter di jendela privat baru untuk mencoba alur mulai dari profil kosong. Hentikan server dengan Ctrl+C.

## Verifikasi

**118 dari 118 skenario web lulus.** Setelah perbaikan terakhir, tidak ada luapan teks di atas toleransi dua piksel pada elemen yang diperiksa.

- TypeScript dan ESLint lulus. Vitest lulus 278 tes dalam 21 berkas dengan `npm test -- --pool=threads`. Validator Generate Icons memeriksa sumber dan hasil ekspor delapan ikon tanpa peringatan.
- Edge headless memeriksa 13 layar pada lebar 320, 360, 390 dan 430 piksel dalam kedua tema, ditambah 14 skenario data. Pada lebar sempit, pemeriksaan teks juga mencakup simulasi ukuran 115% untuk Barlow dan 130% untuk teks lain. Pemeriksaan membandingkan ukuran isi dengan ruang pada elemen teks. Tangkapan layar terpilih diperiksa secara visual.
- Alur profil baru, pencarian Kettlebell, pencatatan satu menit, medali, ringkasan, riwayat, lalu muat ulang mempertahankan sesi. Pada timer dengan sesi simulasi, perpindahan panel, jeda, lanjut, kunci, buka kunci, dan tahan Stop berhasil. Menekan Stop sebentar tidak mengakhiri sesi.
- Ekspor web dan bundle JavaScript Android serta iOS berhasil. Perilaku papan ketik, haptik, ukuran huruf sistem, dan jeda aplikasi di perangkat fisik belum diuji ulang. APK yang sudah ada di `builds/` tidak diperbarui.
