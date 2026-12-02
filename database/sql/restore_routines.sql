USE db_peminjaman_alat;

DROP FUNCTION IF EXISTS fn_pinjam_aktif;
DROP FUNCTION IF EXISTS fn_hitung_denda;
DROP PROCEDURE IF EXISTS sp_ajukan_peminjaman;
DROP PROCEDURE IF EXISTS sp_setujui_peminjaman;
DROP PROCEDURE IF EXISTS sp_tolak_peminjaman;
DROP PROCEDURE IF EXISTS sp_proses_pengembalian;

DELIMITER $$

CREATE FUNCTION fn_pinjam_aktif(p_id_user INT)
RETURNS INT
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_total INT DEFAULT 0;
    SELECT COUNT(*) INTO v_total
    FROM peminjaman
    WHERE id_user = p_id_user
      AND status IN ('menunggu', 'disetujui');
    RETURN v_total;
END$$

CREATE FUNCTION fn_hitung_denda(p_rencana DATE, p_kembali DATE, p_jumlah INT)
RETURNS DECIMAL(10,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_hari INT DEFAULT 0;
    DECLARE v_tarif INT DEFAULT 2000;

    SELECT COALESCE(tarif_denda_per_hari, 2000) INTO v_tarif
    FROM pengaturan
    WHERE id_pengaturan = 1
    LIMIT 1;

    SET v_hari = GREATEST(DATEDIFF(p_kembali, p_rencana), 0);
    RETURN v_hari * p_jumlah * v_tarif;
END$$

CREATE PROCEDURE sp_ajukan_peminjaman(
    IN p_id_user INT,
    IN p_id_alat INT,
    IN p_jumlah INT,
    IN p_tgl_pinjam DATE,
    IN p_tgl_kembali DATE
)
BEGIN
    DECLARE v_aktif INT DEFAULT 0;
    DECLARE v_maks INT DEFAULT 3;
    DECLARE v_stok INT DEFAULT 0;

    SELECT COALESCE(maks_pinjam_aktif, 3) INTO v_maks
    FROM pengaturan
    WHERE id_pengaturan = 1
    LIMIT 1;

    SET v_aktif = fn_pinjam_aktif(p_id_user);

    IF v_aktif >= v_maks THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Batas maksimal peminjaman aktif telah tercapai.';
    END IF;

    SELECT stok INTO v_stok FROM alat WHERE id_alat = p_id_alat;
    IF v_stok IS NULL OR v_stok < p_jumlah THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Stok alat tidak mencukupi.';
    END IF;

    INSERT INTO peminjaman (id_user, id_alat, jumlah, tgl_pinjam, tgl_kembali_rencana, status)
    VALUES (p_id_user, p_id_alat, p_jumlah, p_tgl_pinjam, p_tgl_kembali, 'menunggu');
END$$

CREATE PROCEDURE sp_setujui_peminjaman(
    IN p_id_peminjaman INT,
    IN p_id_petugas INT
)
BEGIN
    DECLARE v_id_alat INT;
    DECLARE v_jumlah INT;
    DECLARE v_status VARCHAR(20);
    DECLARE v_stok INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SELECT 'GAGAL: Terjadi kesalahan transaksi saat menyetujui peminjaman.' AS pesan;
    END;

    START TRANSACTION;

    SELECT id_alat, jumlah, status
    INTO v_id_alat, v_jumlah, v_status
    FROM peminjaman
    WHERE id_peminjaman = p_id_peminjaman
    FOR UPDATE;

    SELECT stok INTO v_stok
    FROM alat
    WHERE id_alat = v_id_alat
    FOR UPDATE;

    IF v_status IS NULL OR v_status <> 'menunggu' OR v_stok < v_jumlah THEN
        ROLLBACK;
        SELECT 'GAGAL: Status peminjaman bukan menunggu atau stok alat tidak mencukupi.' AS pesan;
    ELSE
        UPDATE alat
        SET stok = stok - v_jumlah
        WHERE id_alat = v_id_alat;

        UPDATE peminjaman
        SET status = 'disetujui',
            id_petugas = p_id_petugas
        WHERE id_peminjaman = p_id_peminjaman;

        COMMIT;
        SELECT 'BERHASIL: Peminjaman telah disetujui.' AS pesan;
    END IF;
END$$

CREATE PROCEDURE sp_tolak_peminjaman(
    IN p_id_peminjaman INT,
    IN p_id_petugas INT,
    IN p_catatan VARCHAR(255)
)
BEGIN
    UPDATE peminjaman
    SET status = 'ditolak',
        id_petugas = p_id_petugas,
        catatan = p_catatan
    WHERE id_peminjaman = p_id_peminjaman
      AND status = 'menunggu';
END$$

CREATE PROCEDURE sp_proses_pengembalian(
    IN p_id_peminjaman INT,
    IN p_id_petugas INT,
    IN p_tgl_kembali DATE,
    IN p_kondisi ENUM('baik', 'rusak ringan', 'rusak berat')
)
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_rencana DATE;
    DECLARE v_jumlah INT;
    DECLARE v_hari_terlambat INT;
    DECLARE v_denda DECIMAL(10,2);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SELECT 'GAGAL: Terjadi kesalahan saat memproses pengembalian.' AS pesan;
    END;

    START TRANSACTION;

    SELECT status, tgl_kembali_rencana, jumlah
    INTO v_status, v_rencana, v_jumlah
    FROM peminjaman
    WHERE id_peminjaman = p_id_peminjaman
    FOR UPDATE;

    IF v_status IS NULL OR v_status <> 'disetujui' THEN
        ROLLBACK;
        SELECT 'GAGAL: Peminjaman tidak valid atau belum berstatus disetujui.' AS pesan;
    ELSE
        SET v_hari_terlambat = GREATEST(DATEDIFF(p_tgl_kembali, v_rencana), 0);
        SET v_denda = fn_hitung_denda(v_rencana, p_tgl_kembali, v_jumlah);

        INSERT INTO pengembalian (id_peminjaman, id_petugas, tgl_kembali, kondisi_kembali, hari_terlambat, denda)
        VALUES (p_id_peminjaman, p_id_petugas, p_tgl_kembali, p_kondisi, v_hari_terlambat, v_denda);

        COMMIT;
        SELECT v_hari_terlambat AS hari_terlambat, v_denda AS denda;
    END IF;
END$$

DELIMITER ;
