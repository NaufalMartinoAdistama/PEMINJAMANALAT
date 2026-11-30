-- Update skema lengkap database db_peminjaman_alat
USE db_peminjaman_alat;

-- 1. Update tabel users (biodata lengkap siswa + RFID)
ALTER TABLE users
ADD COLUMN IF NOT EXISTS rfid_uid VARCHAR(50) NULL UNIQUE AFTER username,
ADD COLUMN IF NOT EXISTS nis_nip VARCHAR(30) NULL AFTER nama_lengkap,
ADD COLUMN IF NOT EXISTS kelas VARCHAR(30) NULL AFTER nis_nip,
ADD COLUMN IF NOT EXISTS jurusan VARCHAR(50) NULL DEFAULT 'Rekayasa Perangkat Lunak' AFTER kelas,
ADD COLUMN IF NOT EXISTS jenis_kelamin ENUM('L', 'P') NULL AFTER jurusan,
ADD COLUMN IF NOT EXISTS alamat TEXT NULL AFTER no_telp;

CREATE INDEX IF NOT EXISTS idx_users_rfid ON users (rfid_uid);
CREATE INDEX IF NOT EXISTS idx_users_kelas ON users (kelas);

-- 2. Update tabel alat (gambar produk/alat)
ALTER TABLE alat
ADD COLUMN IF NOT EXISTS gambar VARCHAR(255) NULL AFTER nama_alat;

-- 3. Tabel Master Kelas
CREATE TABLE IF NOT EXISTS kelas (
    id_kelas INT AUTO_INCREMENT PRIMARY KEY,
    nama_kelas VARCHAR(30) NOT NULL UNIQUE,
    tingkat ENUM('X', 'XI', 'XII', 'Lainnya') NOT NULL DEFAULT 'XII',
    status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif'
);

INSERT IGNORE INTO kelas (nama_kelas, tingkat, status) VALUES
('X RPL 1', 'X', 'aktif'),
('X RPL 2', 'X', 'aktif'),
('XI RPL 1', 'XI', 'aktif'),
('XI RPL 2', 'XI', 'aktif'),
('XII RPL 1', 'XII', 'aktif'),
('XII RPL 2', 'XII', 'aktif');

-- 4. Tabel Pengaturan Global Aplikasi
CREATE TABLE IF NOT EXISTS pengaturan (
    id_pengaturan INT PRIMARY KEY DEFAULT 1,
    nama_aplikasi VARCHAR(100) NOT NULL DEFAULT 'SIM-LAB RPL',
    subjudul_aplikasi VARCHAR(150) NULL DEFAULT 'Sistem Informasi Peminjaman Alat Laboratorium',
    nama_instansi VARCHAR(150) NOT NULL DEFAULT 'SMK PGRI 2 PONOROGO',
    alamat_instansi TEXT NULL,
    telp_instansi VARCHAR(30) NULL,
    nama_kepala_lab VARCHAR(100) NULL,
    nip_kepala_lab VARCHAR(50) NULL,
    logo VARCHAR(255) NULL,
    tarif_denda_per_hari INT NOT NULL DEFAULT 2000,
    maks_pinjam_aktif INT NOT NULL DEFAULT 3,
    default_durasi_hari INT NOT NULL DEFAULT 3
);

INSERT IGNORE INTO pengaturan (
    id_pengaturan, nama_aplikasi, subjudul_aplikasi, nama_instansi,
    alamat_instansi, telp_instansi, nama_kepala_lab, nip_kepala_lab,
    tarif_denda_per_hari, maks_pinjam_aktif, default_durasi_hari
) VALUES (
    1, 'SIM-LAB RPL', 'Sistem Informasi Peminjaman Alat Laboratorium', 'SMK PGRI 2 PONOROGO',
    'Jl. Soekarno Hatta, Ponorogo, Jawa Timur', '(0352) 481234', 'Kepala Laboratorium RPL', '-',
    2000, 3, 3
);
