-- Update skema database db_peminjaman_alat untuk Denda Dinamis & Duitku Payment Gateway
USE db_peminjaman_alat;

-- 1. Update tabel pengaturan (Tarif Denda & Kredensial Duitku)
ALTER TABLE pengaturan
ADD COLUMN IF NOT EXISTS tarif_denda_rusak_ringan INT NOT NULL DEFAULT 25000 AFTER tarif_denda_per_hari,
ADD COLUMN IF NOT EXISTS tarif_denda_rusak_berat INT NOT NULL DEFAULT 100000 AFTER tarif_denda_rusak_ringan,
ADD COLUMN IF NOT EXISTS duitku_merchant_code VARCHAR(50) NULL DEFAULT 'DS38804' AFTER default_durasi_hari,
ADD COLUMN IF NOT EXISTS duitku_api_key VARCHAR(100) NULL DEFAULT '58a838733e954e29d100fcc9a4a898cd' AFTER duitku_merchant_code,
ADD COLUMN IF NOT EXISTS duitku_sandbox_mode TINYINT(1) NOT NULL DEFAULT 1 AFTER duitku_api_key;

-- 2. Update tabel pengembalian (Rincian Denda & Status Pembayaran)
ALTER TABLE pengembalian
ADD COLUMN IF NOT EXISTS denda_keterlambat DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER hari_terlambat,
ADD COLUMN IF NOT EXISTS denda_kerusakan DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER denda_keterlambat,
ADD COLUMN IF NOT EXISTS status_pembayaran ENUM('tidak_ada_denda', 'belum_bayar', 'menunggu_pembayaran', 'lunas') NOT NULL DEFAULT 'tidak_ada_denda' AFTER denda,
ADD COLUMN IF NOT EXISTS metode_pembayaran VARCHAR(50) NULL AFTER status_pembayaran,
ADD COLUMN IF NOT EXISTS tgl_bayar DATETIME NULL AFTER metode_pembayaran;

-- Sinkronkan data pengembalian yang sudah ada sebelumnya
UPDATE pengembalian
SET denda_keterlambat = denda,
    status_pembayaran = IF(denda > 0, 'belum_bayar', 'tidak_ada_denda')
WHERE denda_keterlambat = 0 AND denda > 0;

-- 3. Tabel Baru pembayaran_denda (Riwayat Transaksi Duitku)
CREATE TABLE IF NOT EXISTS pembayaran_denda (
    id_pembayaran INT AUTO_INCREMENT PRIMARY KEY,
    id_pengembalian INT NOT NULL,
    merchant_order_id VARCHAR(100) NOT NULL UNIQUE,
    reference_duitku VARCHAR(100) NULL,
    payment_method VARCHAR(20) NULL,
    nominal DECIMAL(10,2) NOT NULL,
    payment_url TEXT NULL,
    status ENUM('PENDING', 'SUCCESS', 'FAILED', 'EXPIRED') NOT NULL DEFAULT 'PENDING',
    raw_callback JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_pembayaran_pengembalian
        FOREIGN KEY (id_pengembalian) REFERENCES pengembalian(id_pengembalian)
        ON DELETE CASCADE
);
