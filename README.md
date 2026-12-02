# Sistem Informasi Peminjaman Alat & Inventaris Laboratorium RPL

Aplikasi web manajemen inventaris dan sirkulasi peminjaman alat Laboratorium Rekayasa Perangkat Lunak (RPL) yang dibangun menggunakan **Laravel 12**, **Inertia.js**, **React**, dan **Tailwind CSS**, serta terintegrasi langsung dengan database MySQL/MariaDB existing **`db_peminjaman_alat`** (termasuk Stored Procedure, Function, Trigger, dan View).

---

## Fitur Utama Berdasarkan Role

### 1. Admin (`/admin/...`)
Memiliki akses penuh terhadap seluruh data master, transaksi, laporan, dan monitoring sistem:
- **Dashboard Admin:** Statistik aset dari `v_inventaris_alat`, grafik tren peminjaman, proporsi stok & status, serta 10 `log_aktivitas` terbaru.
- **Kelola Data Users & RFID (`/admin/users`):** Tambah, edit, hapus user lengkap dengan biodata (`nis_nip`, `kelas`, `jurusan`, `jenis_kelamin`, `alamat`), reset password, serta registrasi/lepas kartu RFID (`rfid_uid`).
- **Kelola Data Kategori (`/admin/kategori`):** CRUD penuh kategori alat laboratorium.
- **Kelola Data Alat, Foto & Barcode (`/admin/alat`):** CRUD data alat lengkap dengan **Upload & Live Preview Gambar Alat** (`storage/app/public/alat`), scan barcode USB/Kamera, serta **Cetak Label Barcode dengan Jumlah Custom** (A4 3/4 kolom atau Thermal).
- **Semua Transaksi (`/admin/transaksi`) & Laporan PDF/Excel (`/admin/laporan`):** Filter lengkap (jenis, tanggal, kelas, kategori) dan **Direct Download PDF** (`barryvdh/laravel-dompdf`) serta **Excel `.xlsx`** (`maatwebsite/excel`) dengan kop surat dan logo dinamis dari Pengaturan.
- **Pengaturan Sistem & Master Kelas (`/admin/pengaturan`):** 3 Tab untuk mengatur Identitas & Logo Aplikasi, Manajemen Master Kelas (`X/XI/XII RPL`), serta Aturan Tarif Denda, Maksimal Pinjaman Aktif, dan Durasi Default.
- **Monitoring Log Aktivitas (`/admin/log-aktivitas`):** Audit trail seluruh aktivitas peminjaman.

### 2. Petugas (`/petugas/...`)
Fokus pada operasional pelayanan sirkulasi peminjaman dan pengembalian alat:
- **Dashboard Petugas:** Ringkasan antrean pengajuan (`menunggu`), daftar peminjaman jatuh tempo beserta estimasi denda, dan daftar stok menipis.
- **Peminjaman Manual / Walk-In (`/petugas/peminjaman-baru`):** Melayani siswa langsung di meja lab (pilih siswa atau **Tap Kartu RFID**, tambah alat ke keranjang atau **Scan Barcode Alat**), otomatis disetujui, dan langsung muncul modal **Cetak Bukti Peminjaman**.
- **Validasi Peminjaman (`/petugas/validasi`):** Setujui (`sp_setujui_peminjaman`) atau tolak (`sp_tolak_peminjaman`), dilengkapi **Tap RFID Pencarian Siswa** (`F2`) dan **Daftarkan Kartu RFID Cepat**.
- **Proses Pengembalian (`/petugas/pengembalian`):** **Scan Barcode Pengembalian Cepat**, kalkulasi keterlambatan & denda (`Rp2.000/hari/unit`), serta otomatis memunculkan modal **Cetak Bukti Pengembalian & Kwitansi Denda**.
- **Daftar & Stok Alat (`/petugas/alat`):** Tampilan read-only foto, stok, barcode, dan kondisi alat dari `v_inventaris_alat`.

### 3. Peminjam (`/peminjam/...`) & Registrasi Mandiri (`/register`)
- **Registrasi Akun Mandiri (`/register`):** Siswa dapat mendaftar akun `peminjam` sendiri lengkap dengan validasi username unik dan opsional menautkan kartu RFID langsung saat mendaftar.
- **Katalog Alat Lab (`/peminjam/alat`):** Tampilan kartu dengan foto produk/alat, filter kategori, kuota aktif (`X / 3`), pengajuan peminjaman, dan modal otomatis **Cetak Bukti Peminjaman**.
- **Riwayat Peminjaman (`/peminjam/riwayat`):** Daftar riwayat pribadi dengan tombol **Cetak Bukti Pinjam** (`/peminjam/cetak-bukti/{id}`) dan **Cetak Bukti Kembali** (`/peminjam/cetak-pengembalian/{id}`).

---

## Teknologi yang Digunakan

- **Backend:** PHP 8.2+, Laravel 12, Inertia.js Laravel (`inertiajs/inertia-laravel`), Tightenco Ziggy
- **Frontend:** React 19, Inertia.js React (`@inertiajs/react`), Tailwind CSS v4, Lucide Icons (`lucide-react`), Vite
- **Database:** MySQL / MariaDB (`db_peminjaman_alat`)

---

## Arsitektur Database (`db_peminjaman_alat`)

Aplikasi terhubung ke database existing tanpa menimpa skema tabel melalui migrasi:

- **Tabel:** `users`, `kategori`, `alat`, `peminjaman`, `pengembalian`, `log_aktivitas`
- **Views:**
  - `v_inventaris_alat`: Menampilkan `stok_tersedia`, `sedang_dipinjam`, dan `total_aset` per alat.
  - `v_laporan_peminjaman`: Ringkasan laporan peminjaman, pengembalian, denda, dan status.
- **Stored Procedures:**
  - `sp_ajukan_peminjaman(id_user, id_alat, jumlah, tgl_pinjam, tgl_kembali)`: Mengajukan peminjaman dengan validasi batas maksimal 3 pinjaman aktif (`fn_pinjam_aktif`).
  - `sp_setujui_peminjaman(id_peminjaman, id_petugas)`: Mengunci baris transaksi, memvalidasi stok, mengurangi stok, dan mengubah status ke `disetujui`.
  - `sp_tolak_peminjaman(id_peminjaman, id_petugas, catatan)`: Menolak pengajuan dengan alasan.
  - `sp_proses_pengembalian(id_peminjaman, id_petugas, tgl_kembali, kondisi)`: Memproses pengembalian, menghitung denda via `fn_hitung_denda`, dan memicu pemulihan stok.
- **Functions:** `fn_pinjam_aktif`, `fn_hitung_denda` (Rp2.000/hari/unit)
- **Triggers:** `trg_alat_bi_barcode`, `trg_alat_bu_cek_stok`, `trg_peminjaman_ai_log`, `trg_peminjaman_au_log`, `trg_pengembalian_ai`

### Skrip SQL Update Lengkap (`users`, `alat`, `kelas`, `pengaturan`)
Jalankan skrip berikut (tersedia lengkap di `database/sql/update_schema.sql`):

```sql
USE db_peminjaman_alat;

ALTER TABLE users
ADD COLUMN IF NOT EXISTS rfid_uid VARCHAR(50) NULL UNIQUE AFTER username,
ADD COLUMN IF NOT EXISTS nis_nip VARCHAR(30) NULL AFTER nama_lengkap,
ADD COLUMN IF NOT EXISTS kelas VARCHAR(30) NULL AFTER nis_nip,
ADD COLUMN IF NOT EXISTS jurusan VARCHAR(50) NULL DEFAULT 'Rekayasa Perangkat Lunak' AFTER kelas,
ADD COLUMN IF NOT EXISTS jenis_kelamin ENUM('L', 'P') NULL AFTER jurusan,
ADD COLUMN IF NOT EXISTS alamat TEXT NULL AFTER no_telp;

CREATE INDEX IF NOT EXISTS idx_users_rfid ON users (rfid_uid);
CREATE INDEX IF NOT EXISTS idx_users_kelas ON users (kelas);

ALTER TABLE alat
ADD COLUMN IF NOT EXISTS gambar VARCHAR(255) NULL AFTER nama_alat;
```
Serta tabel `kelas` dan `pengaturan` pada `database/sql/update_schema.sql`.

---

## Panduan Penggunaan Fitur Barcode, RFID & Cetak Bukti

### 1. Mendaftarkan / Menginput Kode Barcode Alat
- Buka menu **Admin → Alat & Barcode** (`/admin/alat`), lalu klik **Tambah Alat** atau **Edit**.
- Pada bagian **Registrasi Kode Barcode Fisik**, tersedia 3 cara pengisian:
  1. **Scan Barcode USB:** Klik tombol **Mode Scan Barcode** lalu tembak stiker barcode fisik alat; sistem otomatis menangkap kode disertai bunyi *beep* dan memblokir tombol `Enter` agar form tidak ter-submit sebelum data lain selesai diisi.
  2. **Scan Kamera:** Klik **Scan Kamera** (`html5-qrcode`) untuk memindai barcode lewat kamera laptop/HP.
  3. **Auto-Generate / Samakan:** Klik **Samakan dengan Kode Alat** atau kosongkan agar trigger `trg_alat_bi_barcode` otomatis menyamakan `barcode` dengan `kode_alat`.
- Untuk mencetak stiker siap tempel, klik ikon **Print** pada baris alat atau **Cetak Label Massal**.

### 2. Mendaftarkan / Menautkan Kartu RFID User
- **Melalui Admin (`/admin/users`):** Buka form **Tambah/Edit User**, klik **Tap Kartu untuk Scan**, lalu tempelkan kartu ke RFID Reader USB (tombol `Enter` diblokir agar modal tidak tertutup sebelum disimpan). Gunakan tombol **Lepas Kartu** jika kartu hilang/diganti.
- **Melalui Petugas (`/petugas/validasi` atau `/petugas/pengembalian`):** Klik tombol **Daftarkan Kartu RFID Cepat**, pilih nama siswa/peminjam, lalu tap kartu RFID baru untuk langsung mengaktifkan kartu tersebut (`PATCH /petugas/users/{id_user}/bind-rfid`).

### 3. Login Dual-Mode (Kartu RFID & Manual)
- Pada halaman **`/login`**, tersedia 2 tab:
  - **Kartu RFID:** Pastikan kursor aktif di kotak tap lalu tempelkan kartu RFID pada reader (`POST /login/rfid`).
  - **Username & Password:** Masukkan username dan password manual (`POST /login`), mendukung hash SHA-256 bawaan database maupun Bcrypt.

### 4. Operasional Petugas (Scan Barcode Pengembalian & Tap RFID Siswa)
- **Tap RFID Pencarian Siswa:** Di halaman `/petugas/validasi` atau `/petugas/pengembalian`, tekan **`F2`** (atau klik kotak RFID) lalu tap kartu siswa untuk memfilter daftar peminjaman dan melihat **Kartu Profil Cepat Siswa** (kuota aktif & total denda).
- **Scan Pengembalian Cepat:** Di halaman `/petugas/pengembalian`, scan barcode alat pada kotak **Scan Pengembalian Cepat** untuk langsung membuka modal proses pengembalian beserta kalkulasi keterlambatan & denda otomatis.

### 5. Cetak Bukti Peminjaman & Pengembalian (`Print`)
- Setelah mengajukan peminjaman di `/peminjam/alat` (klik tombol **Cetak Bukti Peminjaman** pada banner konfirmasi) atau melalui menu **Riwayat Peminjaman** (`/peminjam/riwayat` → tombol **Bukti Pinjam** / **Bukti Kembali**), peminjam dapat mencetak struk resmi lengkap dengan barcode transaksi, rincian denda keterlambatan & kerusakan, serta stempel status pembayaran menggunakan tombol **Print / Simpan PDF** (`window.print()`).

### 6. Pengaturan Denda Dinamis & Pembayaran Duitku Sandbox
- **Tarif Denda Dinamis (`/admin/pengaturan` → Tab Aturan Peminjaman & Pembayaran):**
  - Admin dapat mengatur tarif **Denda Keterlambatan** (`Rp/hari/unit`), **Denda Rusak Ringan** (`Rp/unit`), **Denda Rusak Berat** (`Rp/unit`), serta kredensial **Duitku Merchant Code** (`DS38804`), **API Key**, dan mode **Sandbox / Production**.
- **Pembayaran Denda oleh Peminjam & Petugas:**
  - **Peminjam (`/peminjam/riwayat`):** Klik **Bayar Duitku** pada tagihan berstatus `BELUM LUNAS`, pilih metode (QRIS `SP`, BCA VA `BC`, Mandiri VA `M2`, BNI VA `I1`, BRI VA `BR`), lalu selesaikan pembayaran di halaman Duitku Sandbox.
  - **Petugas (`/petugas/pengembalian` → Tab Tagihan & Pembayaran Denda):** Petugas dapat menerima pembayaran **Tunai**, membuat invoice **Duitku** untuk siswa, mengecek status, atau menekan **Simulasi Lunas** saat pengujian di `localhost` tanpa tunneling.
- **Pengujian Webhook Callback Duitku (`POST /api/duitku/callback`):**
  - Route `/api/duitku/callback` sudah dikecualikan dari CSRF (`bootstrap/app.php`) dan memvalidasi signature MD5 Duitku.
  - Untuk pengujian di **hosting publik** (misal `https://sterida.my.id/martinoPINJAM/api/duitku/callback`), daftarkan URL tersebut pada dashboard Merchant Duitku Sandbox.
  - Untuk pengujian di **komputer lokal**, jalankan `ngrok http 8000` dan salin URL `https://<id>.ngrok-free.app/api/duitku/callback` ke dashboard Duitku, atau gunakan tombol **Simulasi Lunas** di tab Tagihan & Pembayaran Denda Petugas.
- **Skrip SQL Update Denda & Duitku:** Tersedia di `database/sql/update_denda_duitku.sql`.

### 7. Modul Backup & Restore Database (Admin)
- **Backup Database (`/admin/backup-restore`):**
  - Klik tombol **Download Backup (.sql)** untuk mengekspor seluruh tabel, data, Stored Procedure, Function, Trigger, dan View (`mysqldump --routines --triggers --single-transaction`) ke file `backup-db_peminjaman_alat-YYYY-MM-DD_HH-ii-ss.sql`.
- **Restore Database:**
  - Pilih file `.sql` (maks. 50 MB), klik **Restore Data**, lalu konfirmasi pada modal dialog untuk memulihkan database melalui `mysql` CLI.
  - Seluruh aktivitas tercatat di `log_aktivitas` (`BACKUP DATABASE` & `RESTORE DATABASE`).
- **Setting Environment Variables (`Path`) MySQL XAMPP di Windows:**
  1. Buka **Start Menu** → cari **Edit the system environment variables** → klik **Environment Variables...**.
  2. Pada bagian **System variables**, pilih **Path** → klik **Edit...** → **New**.
  3. Tambahkan lokasi folder `bin` MySQL XAMPP Anda (misal: `C:\xampp\mysql\bin` atau `C:\xampp4\mysql\bin`).
  4. Klik **OK** untuk menyimpan, lalu restart terminal / `php artisan serve`.

---

## Panduan Instalasi & Menjalankan Proyek

1. Pastikan database **`db_peminjaman_alat`** sudah tersedia dan berjalan di MySQL/MariaDB.
2. Masuk ke direktori proyek dan install dependensi PHP (`barryvdh/laravel-dompdf`, `maatwebsite/excel`) & JavaScript (`recharts`, `react-barcode`, `html5-qrcode`, `lucide-react`):
   ```bash
   composer install
   npm install
   ```
   Lalu buat symlink storage untuk menampilkan gambar produk/alat:
   ```bash
   php artisan storage:link
   ```
3. Pastikan konfigurasi `.env` mengarah ke database existing (jangan jalankan `php artisan migrate:fresh`):
   ```env
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=db_peminjaman_alat
   DB_USERNAME=root
   DB_PASSWORD=

   SESSION_DRIVER=file
   CACHE_STORE=file
   QUEUE_CONNECTION=sync
   ```
4. Jalankan server Laravel dan Vite dev server pada dua terminal terpisah:
   ```bash
   php artisan serve
   ```
   ```bash
   npm run dev
   ```
5. Buka browser dan akses `http://127.0.0.1:8000`.

---

## Daftar Akun Uji Coba Bawaan Database

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` |
| **Petugas** | `petugas1` | `petugas123` |
| **Peminjam** | `siswa1` | `siswa123` |
| **Peminjam** | `siswa2` | `siswa123` |

> **Catatan Autentikasi:** Sistem login mendukung password hash SHA-256 bawaan database (`SHA2(..., 256)`) sekaligus `Hash::make` (Bcrypt) Laravel untuk user yang baru dibuat/direset melalui panel Admin.
