-- Update skema database db_peminjaman_alat untuk dukungan kartu RFID
USE db_peminjaman_alat;

ALTER TABLE users
ADD COLUMN rfid_uid VARCHAR(50) NULL UNIQUE AFTER username;

CREATE INDEX idx_users_rfid ON users (rfid_uid);
