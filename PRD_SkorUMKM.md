# Product Requirements Document (PRD) — SkorUMKM

| Informasi Dokumen | Detail |
| :--- | :--- |
| **Nama Produk** | SkorUMKM (MVP Web Statis) |
| **Versi** | 1.0 |
| **Status** | Implementasi MVP Selesai (Simulasi Akademik) |
| **Tanggal** | 29 Desember 2026 |
| **Platform** | Web Statis Responsif (HTML, CSS, JavaScript Murni — tanpa backend/server) |
| **Penyimpanan Data** | `localStorage` & `sessionStorage` peramban (data sintetis) |

---

## 1. Ringkasan Produk

**SkorUMKM** adalah aplikasi web simulasi analisis awal kelayakan kredit UMKM yang bersih, transparan, dan mudah dipahami di perangkat mobile maupun desktop. Aplikasi ini membantu pelaku UMKM memahami faktor-faktor yang memengaruhi skor kelayakan kredit mereka—termasuk penilaian proporsional untuk riwayat **restrukturisasi yang sudah lunas**—serta menyediakan panel kerja bagi analis untuk meninjau, memfilter, mengekspor data, dan memoderasi ulasan pengguna.

> **Disclaimer Akademik:** Seluruh data bersifat sintetis dan digunakan untuk simulasi akademik. Aplikasi ini **bukan** keputusan kredit nyata dan tidak terhubung ke backend server maupun SLIK OJK.

---

## 2. Latar Belakang & Permasalahan

1. **Kurangnya transparansi skor:** Pelaku UMKM sering kali tidak mengetahui alasan di balik hasil penilaian kelayakan kredit (layak atau belum layak).
2. **Stigma restrukturisasi lunas:** Riwayat restrukturisasi yang sudah dilunasi kerap disalahartikan sebagai penolakan otomatis.
3. **Pengalaman mobile yang kurang nyaman:** Formulir keuangan tradisional sulit diisi di layar HP dan menampilkan tabel lebar yang memaksa scroll horizontal.
4. **Kebutuhan simulasi sebelum mengajukan:** UMKM membutuhkan alat bantu *what-if* untuk menguji dampak perubahan biaya operasional, tenor, atau agunan terhadap proyeksi skor.

---

## 3. Tujuan & Metrik Keberhasilan

| Tujuan | Metrik Keberhasilan (MVP) |
| :--- | :--- |
| Transparansi penilaian | 100% hasil skor menampilkan rincian 5 indikator, rasio persentase, dan alasan poin. |
| Keadilan riwayat restrukturisasi | Opsi `Restrukturisasi sudah lunas` menghasilkan **14/20 poin** (di atas belum pernah kredit 12/20, di bawah lancar 20/20). |
| Keamanan & kepatuhan privasi simulasi | Registrasi memblokir submit jika persetujuan data sintetis (**UU No. 27 Tahun 2022**) belum dicentang; RBAC non-blocking melindungi rute tiap role. |
| Kenyamanan lintas perangkat | Zero scroll horizontal pada HP (`< 768px`), tap target minimal `44px`, dan *split layout* dengan panel *sticky* pada desktop (`>= 1024px`). |
| Akurasi kasus acuan | Kasus acuan **UMKM Fashion A** menghasilkan skor tepat **89/100 (`Layak`)**. |

---

## 4. Pengguna & Peran (RBAC)

Aplikasi hanya memiliki **2 role** (tanpa role tambahan):

| Role | Deskripsi | Hak Akses |
| :--- | :--- | :--- |
| **Pemohon** (`pemohon`) | Pelaku UMKM yang melakukan simulasi kelayakan kredit. | Registrasi, login, kelola profil usaha sendiri, isi form simulasi, lihat riwayat & hasil milik sendiri, gunakan What-If Simulator, cetak PDF, kirim rating & ulasan. |
| **Analis** (`analis`) | Peninjau internal yang memantau pengajuan dan memoderasi ulasan. | Login, lihat KPI dashboard, cari & filter seluruh pengajuan, lihat detail pengajuan, ekspor CSV/JSON, serta moderasi ulasan (`Setujui`, `Sembunyikan`, `Hapus`). |

### Aturan Kontrol Akses (RBAC)
- Proteksi halaman dijalankan melalui `SkorStorage.requireRole(expectedRole)` secara *non-blocking* (tanpa *alert loop*).
- Jika pengguna belum login, diarahkan ke `index.html`.
- Jika `pemohon` membuka URL `analis/*` (atau sebaliknya), diarahkan kembali ke dashboard role masing-masing dengan parameter `?denied=1` yang menampilkan banner pemberitahuan akses ditolak.
- Di `pemohon/html/hasil.html`, pemohon hanya dapat mengakses simulasi yang memiliki `user_id` sesuai sesi aktif.

---

## 5. Ruang Lingkup Fitur

### 5.1 Halaman Utama / Landing Page (`index.html`)
- **Topbar bersih** dengan brand `SkorUMKM`, tautan Daftar, dan tombol Masuk.
- **Hero 2 kolom:** Headline nilai utama, 2 tombol CTA, dan kartu pratinjau simulasi (`UMKM Fashion A`: **89/100**, `Layak`).
- **Strip 4 keunggulan:** Transparan, Berbasis Rasio, Restrukturisasi Adil, Siap Mobile.
- **3 kartu skema klasifikasi:** `Belum Layak (< 55)`, `Dipertimbangkan (55–74)` dengan sorotan *Paling Dipahami*, dan `Layak (≥ 75)`.
- **Bar 5 alasan penggunaan** & **Rating & Testimoni Pengguna** (menampilkan rata-rata bintang, jumlah ulasan disetujui, dan daftar ulasan berstatus `approved`).
- **Banner CTA penutup** & **footer disclaimer data sintetis**.
- **Modal Masuk & Demo:** Form login manual (hash SHA-256 via `crypto.subtle`), tombol cepat **Demo Pemohon** & **Demo Analis**, serta tombol **Reset Data Sintetis**.

### 5.2 Modul Pemohon (`pemohon/`)
| Halaman | Fitur Utama |
| :--- | :--- |
| `register.html` | Input nama, email (cegah duplikat), password (min. 6 karakter, di-hash SHA-256), checkbox wajib persetujuan data sintetis (**UU No. 27 Tahun 2022**). |
| `dashboard.html` | Greeting pengguna, banner `?denied=1`, kartu skor terakhir + badge klasifikasi, ringkasan profil usaha terdaftar, CTA *Mulai Simulasi*, daftar riwayat milik sendiri (dengan *empty state*), toggle ukuran teks (`Normal` / `Besar`), dan *bottom navigation* mobile. |
| `usaha.html` | Input/update `nama_usaha`, `jenis`, dan `lama_usaha` (tahun, validasi `>= 0`). |
| `ajukan.html` | Form keuangan & pinjaman (`omzet`, `biaya`, `cicilan_lama`, `jumlah`, `tenor > 0`, `perkiraan_cicilan_baru` opsional dengan fallback `jumlah / tenor`, `riwayat`, `nilai_agunan`). Dilengkapi *live preview* laba bersih & estimasi cicilan, auto-save draft ke `localStorage`, tombol **Isi Contoh UMKM Fashion A**, tombol **Hapus Draft**, serta catatan proporsional untuk restrukturisasi lunas. |
| `hasil.html` | Hero skor (`0–100`) + progress bar + badge status, banner override merah bila `laba_bersih <= 0`, grid 3 kartu rasio cepat (Rasio Cicilan, Margin Laba, Agunan), breakdown 5 indikator + alasan poin, kotak penjelasan khusus **Restrukturisasi sudah lunas (14/20)**, maksimal 2 saran perbaikan singkat, **What-If Simulator** (slider biaya, tenor, agunan tanpa menimpa data asli), tombol **Cetak / Simpan PDF** (`window.print()` + `@media print`), dan form **Rating & Ulasan** (1–5 bintang, maks. 240 karakter, opsi samarkan nama usaha, status awal `pending`). |

### 5.3 Modul Analis (`analis/`)
| Halaman | Fitur Utama |
| :--- | :--- |
| `dashboard.html` | KPI total pengajuan, rata-rata skor, distribusi klasifikasi (`Layak`, `Dipertimbangkan`, `Belum Layak`), tabel/kartu pengajuan terbaru, serta **Tabel Moderasi Rating & Testimoni** (`Setujui`, `Sembunyikan`, `Hapus`). |
| `daftar.html` | Pencarian nama usaha, filter klasifikasi, tampilan tabel (`>= 768px`) dan *card-view* (`< 768px`), serta tombol **Export CSV** dan **Export JSON** sesuai data yang sedang terfilter. |
| `detail.html` | Rincian lengkap angka keuangan, pinjaman, rasio, riwayat pembayaran, banner override (bila aktif), serta breakdown & alasan skor 5 indikator. |

---

## 6. Aturan & Logika Perhitungan Skor (`shared/js/scoring.js`)

### 6.1 Rumus Dasar
- **Laba Bersih (sebelum cicilan):** `omzet - biaya`
  - Jika `laba_bersih <= 0`, aktifkan **override langsung** menjadi **`Belum Layak`** (skor kapasitas cicilan = `0`).
- **Cicilan Baru:** `perkiraan_cicilan_baru` (jika diisi), selain itu `jumlah / tenor`.
- **Total Cicilan:** `cicilan_lama + cicilan_baru`.
- **Rasio Cicilan (%):** `(total_cicilan / laba_bersih) * 100`.
- **Margin Laba Bersih (%):** `(laba_bersih / omzet) * 100`.
- **Rasio Agunan (%):** `(nilai_agunan / jumlah) * 100`.

### 6.2 Tabel Pembobotan Indikator (Total Maks. 100 Poin)

| Indikator | Maks Poin | Kriteria & Skor |
| :--- | :---: | :--- |
| **Kapasitas Cicilan** (Rasio Cicilan / Laba Bersih) | 35 | `<= 30%`: **35** · `>30% – 40%`: **25** · `>40% – 50%`: **15** · `>50%` atau laba `<= 0`: **0** |
| **Riwayat Pembayaran** | 20 | `Lancar`: **20** · `Restrukturisasi sudah lunas`: **14** · `Belum pernah kredit`: **12** · `Telat <= 30 hari`: **8** · `Telat > 30 hari`: **0** |
| **Margin Laba Bersih** | 15 | `>= 20%`: **15** · `10% – <20%`: **10** · `>0% – <10%`: **5** · `<= 0%`: **0** |
| **Lama Usaha** | 15 | `>= 3 tahun`: **15** · `1 – <3 tahun`: **10** · `< 1 tahun`: **5** |
| **Cakupan Agunan** (Agunan / Pinjaman) | 15 | `>= 100%`: **15** · `50% – <100%`: **10** · `>0% – <50%`: **5** · `0%`: **0** |

### 6.3 Klasifikasi Akhir
- **`>= 75`:** **Layak** (hijau emerald lembut `#D1FAE5` / teks `#065F46`)
- **`55 – <75`:** **Dipertimbangkan** (kuning amber lembut `#FEF3C7` / teks `#92400E`)
- **`< 55`** (atau `laba_bersih <= 0`): **Belum Layak** (merah coral lembut `#FEE2E2` / teks `#991B1B`)

---

## 7. Data Awal (Seed Data)

| Entitas | Kredensial / Nilai |
| :--- | :--- |
| **Akun Analis** | `analis@skorumkm.local` / `password123` |
| **Akun Pemohon** | `fashiona@skorumkm.local` / `password123` |
| **Kasus Acuan** | **UMKM Fashion A** — Omzet `Rp 25.000.000`, Biaya `Rp 20.000.000` (Laba `Rp 5.000.000`, Margin `20%` → **15/15**), Cicilan lama `Rp 0`, Pinjaman `Rp 20.000.000`, Tenor `24` bln, Perkiraan cicilan baru `Rp 1.000.000` (Rasio cicilan `20%` → **35/35**), Riwayat `Restrukturisasi sudah lunas` (**14/20**), Lama usaha `3` tahun (**15/15**), Nilai agunan `Rp 10.000.000` (Rasio agunan `50%` → **10/15**) → **Total 89/100 (`Layak`)**. |
| **Ulasan Awal** | 2 ulasan sintetis berstatus `approved` (1 menampilkan nama `UMKM Fashion A`, 1 disamarkan). |

---

## 8. Arsitektur Teknis & Struktur Folder

Aplikasi berjalan sebagai situs statis murni (kompatibel langsung dengan VS Code Live Server pada `http://127.0.0.1:5500` agar `crypto.subtle` aktif).

```text
/
├── index.html                  # Landing page + Modal Login/Demo + Reset Seed + Testimoni
├── shared/
│   ├── css/tokens.css          # Token desain, clamp(), grid, print rules, modal & landing CSS
│   └── js/
│       ├── device.js           # Deteksi data-device, data-touch, data-orientation di <html>
│       ├── scoring.js          # Aturan skor 0–100, override laba <= 0, formatRupiah
│       └── storage.js          # Seed data, SHA-256 auth, sessionStorage, RBAC, CRUD reviews
├── pemohon/
│   ├── css/pemohon.css         # Mobile-first, bottom nav, split layout, rating & print
│   ├── js/pemohon.js           # Draft, contoh cepat, What-If, cetak PDF, text-size, rating
│   └── html/
│       ├── register.html
│       ├── dashboard.html
│       ├── usaha.html
│       ├── ajukan.html
│       └── hasil.html
└── analis/
    ├── css/analis.css          # Dashboard analis, card-view < 768px, moderasi ulasan
    ├── js/analis.js            # KPI, filter, pencarian, export CSV/JSON, moderasi reviews
    └── html/
        ├── dashboard.html
        ├── daftar.html
        └── detail.html
```

---

## 9. Kebutuhan Non-Fungsional (UI/UX, Responsivitas, Aksesibilitas)

- **Sistem Warna Kontras Tinggi:** Latar `#F8FAFC` / `#FFFFFF`, border `#E2E8F0`, teks utama `#0F172A`, aksen tunggal navy `#1E3A8A`, angka metrik menggunakan `tabular-nums`.
- **Responsivitas Lintas Perangkat:**
  - `< 768px` (`mobile`): 1 kolom, `.bottom-nav` aktif dengan `env(safe-area-inset-bottom)`, tabel analis otomatis berubah menjadi *card-view* tanpa scroll horizontal paksa, dan menu ekspor ringkas di `<= 480px`.
  - `768px–1023px` (`tablet`): `.bottom-nav` disembunyikan, grid 2–3 kolom aktif.
  - `>= 1024px` (`desktop`): `.layout-split` + `.sticky-aside` pada `ajukan.html` dan `hasil.html`.
- **Tipografi & Interaksi:** Skala fluid memakai `clamp()`, grid aman memakai `minmax(0, 1fr)`, tinggi target sentuh minimum `44px`, hover dibatasi `@media (hover: hover) and (pointer: fine)`.
- **Aksesibilitas Sistem:** Toggle ukuran teks (`Normal` / `Besar`) tersimpan di `localStorage`, mendukung `prefers-reduced-motion: reduce`, `prefers-contrast: more`, dan `@media print`.

---

## 10. Batasan & Pengembangan Selanjutnya (Out of Scope MVP)

1. Tidak menggunakan backend server atau basis data relasional (seluruh data tersimpan lokal di browser masing-masing pengguna).
2. Tidak terintegrasi dengan API SLIK OJK, e-KYC, maupun sistem core banking.
3. Tidak mendukung unggah dokumen pendukung (laporan keuangan PDF/foto agunan).
4. **Roadmap v2:** Migrasi penyimpanan ke backend REST API + database terpusat, autentikasi JWT/session server-side, dan lampiran bukti arus kas.

---

## 11. Skenario Pengujian (Acceptance Criteria)

| No | Skenario | Hasil yang Diharapkan |
| :-: | :--- | :--- |
| 1 | Login dengan **Demo Pemohon** lalu buka hasil **UMKM Fashion A**. | Skor **89/100 (`Layak`)**, rasio cicilan `20%`, margin `20%`, agunan `50%`, kotak penjelasan **Restrukturisasi sudah lunas (14/20)** tampil. |
| 2 | Registrasi tanpa mencentang persetujuan data sintetis (UU No. 27 Tahun 2022). | Submit diblokir dan pesan validasi muncul. |
| 3 | Simulasi dengan `omzet = 10.000.000` dan `biaya = 12.000.000`. | Banner merah **Override Klasifikasi: Belum Layak** tampil. |
| 4 | Geser slider **What-If Simulator** di `hasil.html`. | Proyeksi skor berubah real-time tanpa mengubah skor asli di riwayat. |
| 5 | Kirim ulasan di `hasil.html` → login **Demo Analis** → klik **Setujui**. | Ulasan berpindah dari `Menunggu` ke `Disetujui` dan muncul di `index.html`. |
| 6 | Uji **RBAC**: saat login `pemohon`, buka `analis/html/dashboard.html`. | Otomatis dialihkan ke `pemohon/html/dashboard.html?denied=1` tanpa *alert loop*. |
| 7 | Uji **Export CSV & JSON** di `analis/html/daftar.html` setelah filter. | File terunduh dan hanya memuat baris yang cocok dengan filter aktif. |
| 8 | Uji **Cetak / Simpan PDF** di `hasil.html`. | Topbar, bottom nav, What-If Simulator, dan tombol aksi tersembunyi di pratinjau cetak. |
