# Mento · Rencana pengembangan desain

**Usulan lanjutan setelah fase 16 · 25 Desember 2026**  
Acuan awal tersedia di [PLAN.md](PLAN.md), [CHECKLIST.md](CHECKLIST.md) dan [laporan uji tampilan](qa/README.md). Semua kotak di bawah adalah pekerjaan yang diusulkan.

**Tujuan utama** — Pengguna bisa memilih latihan, membaca progres saat bergerak, dan memeriksa hasil tanpa mencari-cari informasi di layar lain.

Pertahankan lima tab, tema OLED dan terang, warna hijau khas Mento, lingkaran kalori, angka besar Barlow Condensed, serta penyimpanan lokal. Prioritaskan informasi yang membantu pengguna mengambil keputusan saat itu juga.

| Urutan | Hasil yang dituju | Alasan |
| --- | --- | --- |
| 1 · Sesi dan progres | Pengguna bisa keluar dari sesi yang salah dan percaya pada angka yang tampil. | Ada celah pada alur sesi pendek dan perbedaan pembulatan antarhalaman. |
| 2 · Home dan katalog | Pengguna cepat menemukan latihan dan hasil sesi sebelumnya. | Pilihan cepat masih tetap dan beberapa ketukan membuka halaman yang terlalu umum. |
| 3 · Konsistensi visual | Teks, ikon, tombol dan angka mempunyai arti yang konsisten. | Label dan satuan berbeda pada beberapa layar. |
| 4 · Perkembangan latihan | Pengguna tahu apa yang sudah dicapai dan apa yang bisa dilakukan berikutnya. | Informasi tersebar di Ringkasan, Absensi, Program, Pencapaian, dan Rekap. |
| 5 · Uji perangkat | Tampilan dan kontrol terbukti nyaman dipakai saat berolahraga. | Uji web sebelumnya belum mencakup seluruh perilaku perangkat fisik. |

## 1. Sesi dan progres — kerjakan lebih dulu

### 1.1 Beri jalan keluar ketika salah memulai latihan

**Kondisi sekarang.** Jika pengguna menahan Stop sebelum satu menit, dialog hanya menawarkan **Lanjutkan sesi**. Selama sesi aktif, navigasi mengarahkan pengguna kembali ke timer. Pengguna yang salah memilih olahraga belum punya tindakan jelas untuk keluar tanpa mencatat sesi.

- [ ] Tampilkan **Lanjutkan sesi** sebagai tindakan utama dan **Batalkan sesi** sebagai tindakan kedua pada dialog sesi terlalu pendek. Jelaskan bahwa sesi yang dibatalkan tidak masuk riwayat.
- [ ] Minta konfirmasi sebelum membuang sesi aktif. Setelah konfirmasi, kembalikan pengguna ke detail olahraga tanpa otomatis memulai timer baru. Tombol kembali dari dialog membatalkan keputusan membuang sesi.
- [ ] Pertahankan aksi tahan 1,5 detik untuk Stop dan buka kunci. Saat dijeda, tampilkan status **Dijeda** dekat angka timer agar tetap terbaca ketika bagian bawah layar tertutup tangan.

**Lulus jika** sesi 59 detik bisa dilanjutkan atau dibatalkan, pembatalan tidak mengubah riwayat, poin, medali maupun absensi, dan membuka ulang aplikasi tidak menghidupkan sesi yang dibatalkan. Sesi tepat 60 detik tetap dapat disimpan satu kali. Uji batas waktu pada saat aksi tahan selesai.

Lokasi kerja — `src/app/sesi/[exerciseId].tsx`, `src/app/_layout.tsx`, `src/components/HoldButton.tsx`, `src/store/activeSessionStore.ts`.

### 1.2 Satukan cara menampilkan waktu dan target

Contoh dari rumus tampilan saat ini untuk target 150 menit, dengan total waktu yang sama di setiap layar.

| Total waktu | Home | Riwayat | Panel target timer | Usulan |
| --- | --- | --- | --- | --- |
| 149 menit 30 detik | 149 menit | 150 menit | 100% | 149 menit · 99% · sisa 30 detik |
| 150 menit tepat | 150 menit | 150 menit | 100% | 150 menit · 100% · target tercapai |

- [ ] Gunakan detik sebagai dasar perhitungan tampilan. Tampilkan menit penuh dan persentase yang dibulatkan ke bawah sampai target benar-benar tercapai. Saat sisanya kurang dari semenit, gunakan detik. Samakan teks pembaca layar dengan angka yang terlihat.
- [ ] Tandai progres yang masih memasukkan sesi berjalan di timer. Home dan Riwayat tetap menghitung sesi tersimpan.
- [ ] Bedakan **target pribadi** dengan **bonus mingguan 150 menit**. Untuk target 240 menit, saat mencapai 150 menit tampilkan “Bonus mingguan diperoleh” jika bonus sudah tercatat dan “Sisa 90 menit” untuk target pribadi.

**Lulus jika** pengujian mencakup 149:29, 149:30, 149:59, 150:00, target pribadi 240 menit, dan progres di atas target. Pertahankan aturan pemberian poin. Uji juga kasus 999 dari 1.000 kkal agar persentase di Home tidak mendahului lingkaran kalori.

Lokasi kerja — `src/lib/format.ts`, `src/lib/activeSession.ts`, `src/lib/history.ts`, Home, Riwayat, dan panel target timer. Acuan bonus ada di `src/lib/points.ts`.

## 2. Home, katalog dan detail olahraga

| [Home saat ini](qa/screens/home.png) | [Katalog saat ini](qa/screens/olahraga.png) | [Detail saat ini](qa/screens/detail.png) |
| --- | --- | --- |
| ![Progres dan pilihan latihan di Home](qa/screens/home.png) | ![Kartu katalog dua kolom](qa/screens/olahraga.png) | ![Pilihan timer dan catat manual](qa/screens/detail.png) |

- [ ] **Hubungkan ketukan dengan tujuan yang tepat.** Ketukan pada satu baris Aktivitas terakhir membuka detail sesi berdasarkan ID. “Lihat semua” tetap membuka seluruh Riwayat. Ketukan saldo poin di Home langsung menampilkan bagian saldo di Absensi, sedangkan ketukan streak membuka status kehadiran.
- [ ] **Sesuaikan pilihan cepat.** Untuk pengguna lama, tampilkan hingga tiga olahraga unik yang terakhir dilakukan, lalu lengkapi dari daftar awal tanpa duplikasi. Pengguna baru tetap melihat pilihan awal. Pertahankan urutan stabil selama Home terbuka.
- [ ] **Beri ruang pada nama latihan.** Uji kartu pilihan cepat dengan ikon, nama, dan estimasi kalori yang lebih rapat. Pertahankan petunjuk bahwa baris bisa digeser. Sediakan akses “Semua olahraga” yang mudah ditemukan ketika teks diperbesar.
- [ ] **Permudah perbandingan di katalog.** Utamakan nama, intensitas dan kkal/menit. Saat satu kategori sudah dipilih, hilangkan pengulangan kategori pada setiap kartu. Uji memindahkan angka MET ke detail. Pertahankan tombol reset yang ada dan sebutkan filter yang membatasi hasil saat daftar kosong.
- [ ] **Tuntaskan pilihan gaya Yoga.** Saat ini pilihan Hatha, Vinyasa, Power, atau Yin hanya mengubah tampilan detail. Usulan utama adalah menyimpan gaya opsional pada sesi timer maupun manual dan menampilkannya di Ringkasan serta Riwayat. Untuk versi tanpa perubahan data, tampilkan empat gaya sebagai informasi saja. Pertahankan satu entri Yoga dan nilai MET yang berlaku.

**Lulus jika** pengguna bisa membuka detail sesi yang dipilih dengan satu ketukan, termasuk ketika ada dua sesi olahraga yang sama. Dari Home, olahraga yang terlihat di pilihan cepat bisa dimulai dengan dua ketukan. Kembali dari detail mempertahankan pencarian, filter dan posisi daftar. Jika gaya Yoga disimpan, uji juga sesi lama tanpa gaya dan pemulihan setelah aplikasi dibuka ulang.

Lokasi kerja — `src/app/(tabs)/index.tsx`, `olahraga.tsx`, `riwayat.tsx`, `absensi.tsx`, `src/app/olahraga/[id].tsx`, `src/components/ExerciseCard.tsx`, `src/types/session.ts`.

## 3. Perapian visual lintas layar

| Area | Perubahan yang diusulkan | Cara memeriksa |
| --- | --- | --- |
| [Pengaturan awal](qa/screens/onboarding.png) dan Profil | Ubah “Kalori harian” menjadi “Target kalori latihan” dengan penjelasan singkat bahwa angka berasal dari aktivitas yang dicatat. Uji “Tanpa target berat” sebagai pengganti “Lewati” yang kini terlihat seperti tombol lanjut. | Pengguna baru bisa menyimpan profil tanpa target berat. Ketika muncul kesalahan, kolom pertama yang bermasalah terlihat di atas papan ketik. |
| Tipografi dan angka | Satukan gaya judul bagian, teks bantuan, nilai dan satuan melalui `AppText`. Uji label penting 12–13 sp. Pisahkan angka ribuan dan rapatkan nilai dengan satuannya agar “kg” atau “kkal” tidak sendirian di baris baru. | Audit 320 dp dengan teks diperbesar dan nama “Beban Bebas (Dumbbell/Barbell)”. Pertahankan angka timer yang lebarnya stabil. |
| Warna dan status | Hijau menandai progres dan tindakan utama. Gunakan merah untuk risiko atau tindakan yang mengakhiri sesi. Sertakan kata atau ikon untuk membedakan intensitas tinggi dari peringatan. | Dalam tampilan abu-abu, pengguna tetap bisa membedakan aktif, dijeda, terkunci, dan selesai. |
| Bahasa antarlayar | Gunakan “Perunggu”, “Perak”, “Emas” pada modal, koleksi dan rekap. Satukan “Catat manual” untuk tindakan dan “Manual” untuk jenis sesi. Terapkan kapitalisasi kalimat pada tombol. | Bandingkan medali yang sama sejak diraih sampai dibuka kembali. Perbarui pengujian label tanpa mengubah ID data. |
| Ikon olahraga | Delapan SVG khusus sudah melayani 12 dari 65 olahraga. Tinjau 53 lainnya berdasarkan kemiripan ikon. Mulai dari pasangan yang sulit dibedakan di katalog, lalu buat satu kelompok kecil untuk dinilai. | Periksa contoh pada 16, 24 dan 30 px dalam dua tema. Validasi bentuk dan pemetaan ID. Ikon bawaan tetap tersedia untuk olahraga lain. |

- [ ] Terapkan perubahan pada komponen bersama terlebih dahulu, lalu periksa formulir, kartu, dialog dan tab. Simpan tangkapan sebelum dan sesudah pada data yang sama.
- [ ] Perbarui bagian desain di `PLAN.md` hanya setelah perubahan yang disetujui selesai diuji.

Lokasi kerja — `src/constants/theme.ts`, `src/components/AppText.tsx`, `ProfileForm.tsx`, `NumberField.tsx`, `ExerciseIcon.tsx`, `src/icons/`, `src/lib/collection.ts`.

## 4. Ringkasan, motivasi dan perkembangan latihan

- [ ] **Ringkasan sesi.** Tampilkan nama, durasi, kalori dan total poin sebelum catatan panjang. Sediakan rincian perolehan poin yang bisa dibuka. Uji catatan 200 karakter, 10 tag pendek, beberapa medali baru dan sesi tanpa bonus. [Contoh saat ini](qa/screens/ringkasan.png).
- [ ] **Absensi.** Saat streak aman, ringkas penjelasan Rescue agar kalender lebih cepat terlihat. Saat kritis, tampilkan biaya, sisa saldo sesudah transaksi, dan tanggal tenggang baru sebelum konfirmasi. Uji saldo kurang, batal, dan ketukan ganda. Biaya hanya dipotong satu kali setelah konfirmasi.
- [ ] **Program.** Ringkas jadwal menjadi “3 sesi × 45 menit · 135 menit/minggu” dan izinkan baris kedua di layar sempit. Jelaskan selisih terhadap target pribadi. Pertahankan akses langsung ke olahraga yang disarankan. Bedakan jadwal rencana dari sesi yang sudah dilakukan.
- [ ] **Riwayat dan Rekap.** Tambahkan filter olahraga dan pilihan periode jika pengguna perlu mencari sesi lama. Pada grafik per pekan, sediakan rincian tanggal, menit dan jumlah sesi saat batang dipilih. Ulangi penanda “Bulan berjalan” di bagian perbandingan dan sebutkan rentang tanggal supaya data parsial mudah dikenali. Uji bulan kosong dan pembanding nol.
- [ ] **Pencapaian.** Utamakan satu medali terdekat dengan sisa progres konkret. Tampilkan “Gelar dipakai” setelah pengguna memilih gelar. Pastikan Home dan Profil langsung konsisten dengan koleksi.

**Urutan yang disarankan** — mulai dari Ringkasan dan Absensi. Simpan filter lanjutan dan grafik interaktif untuk tahap berikutnya setelah alur inti stabil.

## 5. Pengujian sebelum rilis

Gunakan [panduan pratinjau lokal](qa/README.md#cara-mengulang-pengujian) dan simpan bukti per tahap. Hasil 118 skenario web dan 278 tes sebelumnya menjadi acuan awal. Jalankan ulang pengujian setelah implementasi.

- [ ] **Tampilan.** Uji 320, 360, 390, dan 430 dp dalam tema gelap dan terang. Gunakan profil awal, 0, 1, 4, 8 dan 1.000 sesi, teks panjang, 12.474 kkal dan timer delapan karakter. Periksa dialog dan bagian bawah halaman setelah digulir.
- [ ] **Perangkat fisik.** Coba Android dan iOS dengan ukuran huruf sistem diperbesar. Baca timer dari satu meter. Uji satu tangan, layar tetap menyala, jeda, kunci, pindah aplikasi, kembali, dan tahan Stop. Periksa papan ketik pada formulir profil serta catat manual.
- [ ] **Aksesibilitas.** Coba TalkBack dan VoiceOver dari memilih olahraga sampai menutup Ringkasan. Periksa urutan fokus, pengumuman status, akses panel kedua tanpa geser, dan cara mengaktifkan kontrol tahan. Ukur area sentuh minimal 44 × 44 dp untuk navigasi dan 64 × 64 dp untuk kontrol latihan utama.
- [ ] **Kinerja dan integritas.** Gulir riwayat 1.000 sesi di perangkat, ganti tema, lalu buka ulang aplikasi tanpa jaringan. Pastikan sesi, poin dan medali tidak hilang atau dihitung ganda. Jalankan TypeScript, ESLint, Vitest dan ekspor platform terkait.

## Batas keputusan

**Paket pertama yang direkomendasikan** mencakup pembatalan sesi pendek, konsistensi angka mingguan dan akses langsung ke detail aktivitas terakhir. Ketiganya bisa diuji terpisah tanpa menunggu satu set ikon baru.

Penyimpanan gaya Yoga memerlukan perubahan data yang kompatibel dengan riwayat lama. Perubahan target bawaan, aturan bonus, biaya Rescue, serta penghapusan atau pengeditan sesi yang sudah tersimpan tetap mengikuti [keputusan produk yang masih terbuka](PLAN.md#11-open-questions).
