-- =====================================================
-- STORED PROCEDURES UNTUK TABLE USERS
-- =====================================================
-- Note: File ini untuk dijalankan via Prisma Migrate
-- Tidak menggunakan DELIMITER karena tidak didukung

-- CREATE USER
DROP PROCEDURE IF EXISTS sp_create_user;
CREATE PROCEDURE sp_create_user(
    IN p_email VARCHAR(191),
    IN p_password VARCHAR(191),
    IN p_nama VARCHAR(191),
    IN p_role ENUM('ADMIN', 'USER')
)
BEGIN
    INSERT INTO users (email, password, nama, role, isActive, createdAt, updatedAt)
    VALUES (p_email, p_password, p_nama, IFNULL(p_role, 'USER'), TRUE, NOW(), NOW());
    SELECT LAST_INSERT_ID() as id;
END;

-- READ USER BY ID
DROP PROCEDURE IF EXISTS sp_get_user_by_id;
CREATE PROCEDURE sp_get_user_by_id(IN p_id INT)
BEGIN
    SELECT * FROM users WHERE id = p_id;
END;

-- READ USER BY EMAIL
DROP PROCEDURE IF EXISTS sp_get_user_by_email;
CREATE PROCEDURE sp_get_user_by_email(IN p_email VARCHAR(191))
BEGIN
    SELECT * FROM users WHERE email = p_email;
END;

-- READ ALL USERS
DROP PROCEDURE IF EXISTS sp_get_all_users;
CREATE PROCEDURE sp_get_all_users(
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    IF p_limit IS NULL THEN SET p_limit = 100; END IF;
    IF p_offset IS NULL THEN SET p_offset = 0; END IF;
    SELECT * FROM users ORDER BY createdAt DESC LIMIT p_limit OFFSET p_offset;
END;

-- UPDATE USER
DROP PROCEDURE IF EXISTS sp_update_user;
CREATE PROCEDURE sp_update_user(
    IN p_id INT,
    IN p_email VARCHAR(191),
    IN p_nama VARCHAR(191),
    IN p_role ENUM('ADMIN', 'USER'),
    IN p_isActive BOOLEAN
)
BEGIN
    UPDATE users 
    SET 
        email = IFNULL(p_email, email),
        nama = IFNULL(p_nama, nama),
        role = IFNULL(p_role, role),
        isActive = IFNULL(p_isActive, isActive),
        updatedAt = NOW()
    WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- UPDATE USER PASSWORD
DROP PROCEDURE IF EXISTS sp_update_user_password;
CREATE PROCEDURE sp_update_user_password(
    IN p_id INT,
    IN p_password VARCHAR(191)
)
BEGIN
    UPDATE users 
    SET password = p_password, updatedAt = NOW()
    WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- UPDATE USER LAST LOGIN
DROP PROCEDURE IF EXISTS sp_update_user_last_login;
CREATE PROCEDURE sp_update_user_last_login(IN p_id INT)
BEGIN
    UPDATE users SET lastLogin = NOW() WHERE id = p_id;
END;

-- DELETE USER (SOFT DELETE)
DROP PROCEDURE IF EXISTS sp_delete_user;
CREATE PROCEDURE sp_delete_user(IN p_id INT)
BEGIN
    UPDATE users SET isActive = FALSE, updatedAt = NOW() WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- HARD DELETE USER
DROP PROCEDURE IF EXISTS sp_hard_delete_user;
CREATE PROCEDURE sp_hard_delete_user(IN p_id INT)
BEGIN
    DELETE FROM users WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- =====================================================
-- STORED PROCEDURES UNTUK TABLE PENDUDUK
-- =====================================================

-- CREATE PENDUDUK
DROP PROCEDURE IF EXISTS sp_create_penduduk;
CREATE PROCEDURE sp_create_penduduk(
    IN p_nik VARCHAR(191),
    IN p_nama VARCHAR(191),
    IN p_alamat TEXT,
    IN p_agama ENUM('ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU', 'LAINNYA'),
    IN p_tanggalLahir DATETIME,
    IN p_jenisKelamin ENUM('LAKI_LAKI', 'PEREMPUAN'),
    IN p_pekerjaan VARCHAR(191),
    IN p_statusPerkawinan ENUM('BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'),
    IN p_tempatLahir VARCHAR(191),
    IN p_noTelepon VARCHAR(191),
    IN p_foto VARCHAR(191),
    IN p_namaAyah VARCHAR(191),
    IN p_namaIbu VARCHAR(191),
    IN p_uidKartu VARCHAR(191),
    IN p_userId INT
)
BEGIN
    INSERT INTO penduduk (
        nik, nama, alamat, agama, tanggalLahir, jenisKelamin, 
        pekerjaan, statusPerkawinan, tempatLahir, noTelepon, 
        foto, namaAyah, namaIbu, uidKartu, userId, 
        createdAt, updatedAt
    )
    VALUES (
        p_nik, p_nama, p_alamat, p_agama, p_tanggalLahir, p_jenisKelamin,
        p_pekerjaan, p_statusPerkawinan, p_tempatLahir, p_noTelepon,
        p_foto, p_namaAyah, p_namaIbu, p_uidKartu, p_userId,
        NOW(), NOW()
    );
    SELECT LAST_INSERT_ID() as id;
END;

-- READ PENDUDUK BY ID
DROP PROCEDURE IF EXISTS sp_get_penduduk_by_id;
CREATE PROCEDURE sp_get_penduduk_by_id(IN p_id INT)
BEGIN
    SELECT * FROM penduduk WHERE id = p_id;
END;

-- READ PENDUDUK BY NIK
DROP PROCEDURE IF EXISTS sp_get_penduduk_by_nik;
CREATE PROCEDURE sp_get_penduduk_by_nik(IN p_nik VARCHAR(191))
BEGIN
    SELECT * FROM penduduk WHERE nik = p_nik;
END;

-- READ PENDUDUK BY UID KARTU
DROP PROCEDURE IF EXISTS sp_get_penduduk_by_uid_kartu;
CREATE PROCEDURE sp_get_penduduk_by_uid_kartu(IN p_uidKartu VARCHAR(191))
BEGIN
    SELECT * FROM penduduk WHERE uidKartu = p_uidKartu;
END;

-- READ PENDUDUK BY USER ID
DROP PROCEDURE IF EXISTS sp_get_penduduk_by_user_id;
CREATE PROCEDURE sp_get_penduduk_by_user_id(IN p_userId INT)
BEGIN
    SELECT * FROM penduduk WHERE userId = p_userId;
END;

-- READ ALL PENDUDUK
DROP PROCEDURE IF EXISTS sp_get_all_penduduk;
CREATE PROCEDURE sp_get_all_penduduk(
    IN p_limit INT,
    IN p_offset INT,
    IN p_search VARCHAR(191)
)
BEGIN
    IF p_limit IS NULL THEN SET p_limit = 100; END IF;
    IF p_offset IS NULL THEN SET p_offset = 0; END IF;
    
    IF p_search IS NOT NULL THEN
        SELECT * FROM penduduk 
        WHERE nama LIKE CONCAT('%', p_search, '%')
           OR nik LIKE CONCAT('%', p_search, '%')
           OR alamat LIKE CONCAT('%', p_search, '%')
        ORDER BY nama ASC
        LIMIT p_limit OFFSET p_offset;
    ELSE
        SELECT * FROM penduduk 
        ORDER BY nama ASC
        LIMIT p_limit OFFSET p_offset;
    END IF;
END;

-- UPDATE PENDUDUK
DROP PROCEDURE IF EXISTS sp_update_penduduk;
CREATE PROCEDURE sp_update_penduduk(
    IN p_id INT,
    IN p_nik VARCHAR(191),
    IN p_nama VARCHAR(191),
    IN p_alamat TEXT,
    IN p_agama ENUM('ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU', 'LAINNYA'),
    IN p_tanggalLahir DATETIME,
    IN p_jenisKelamin ENUM('LAKI_LAKI', 'PEREMPUAN'),
    IN p_pekerjaan VARCHAR(191),
    IN p_statusPerkawinan ENUM('BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'),
    IN p_tempatLahir VARCHAR(191),
    IN p_noTelepon VARCHAR(191),
    IN p_foto VARCHAR(191),
    IN p_namaAyah VARCHAR(191),
    IN p_namaIbu VARCHAR(191)
)
BEGIN
    UPDATE penduduk 
    SET 
        nik = IFNULL(p_nik, nik),
        nama = IFNULL(p_nama, nama),
        alamat = IFNULL(p_alamat, alamat),
        agama = IFNULL(p_agama, agama),
        tanggalLahir = IFNULL(p_tanggalLahir, tanggalLahir),
        jenisKelamin = IFNULL(p_jenisKelamin, jenisKelamin),
        pekerjaan = IFNULL(p_pekerjaan, pekerjaan),
        statusPerkawinan = IFNULL(p_statusPerkawinan, statusPerkawinan),
        tempatLahir = IFNULL(p_tempatLahir, tempatLahir),
        noTelepon = IFNULL(p_noTelepon, noTelepon),
        foto = IFNULL(p_foto, foto),
        namaAyah = IFNULL(p_namaAyah, namaAyah),
        namaIbu = IFNULL(p_namaIbu, namaIbu),
        updatedAt = NOW()
    WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- DELETE PENDUDUK
DROP PROCEDURE IF EXISTS sp_delete_penduduk;
CREATE PROCEDURE sp_delete_penduduk(IN p_id INT)
BEGIN
    DELETE FROM penduduk WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- =====================================================
-- STORED PROCEDURES KHUSUS UNTUK UID KARTU
-- =====================================================

-- TAMBAH/ASSIGN UID KARTU KE PENDUDUK
DROP PROCEDURE IF EXISTS sp_assign_uid_kartu;
CREATE PROCEDURE sp_assign_uid_kartu(
    IN p_penduduk_id INT,
    IN p_uidKartu VARCHAR(191)
)
BEGIN
    DECLARE v_uid_used INT;
    SELECT COUNT(*) INTO v_uid_used
    FROM penduduk 
    WHERE uidKartu = p_uidKartu AND id != p_penduduk_id;
    
    IF v_uid_used > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'UID Kartu sudah digunakan oleh penduduk lain';
    ELSE
        UPDATE penduduk 
        SET uidKartu = p_uidKartu, updatedAt = NOW()
        WHERE id = p_penduduk_id;
        
        SELECT 
            id, nama, nik, uidKartu,
            'UID Kartu berhasil ditambahkan/diupdate' as message
        FROM penduduk 
        WHERE id = p_penduduk_id;
    END IF;
END;

-- GANTI UID KARTU PENDUDUK
DROP PROCEDURE IF EXISTS sp_update_uid_kartu;
CREATE PROCEDURE sp_update_uid_kartu(
    IN p_penduduk_id INT,
    IN p_uidKartu_baru VARCHAR(191)
)
BEGIN
    DECLARE v_old_uid VARCHAR(191);
    DECLARE v_uid_used INT;
    
    SELECT uidKartu INTO v_old_uid FROM penduduk WHERE id = p_penduduk_id;
    SELECT COUNT(*) INTO v_uid_used FROM penduduk 
    WHERE uidKartu = p_uidKartu_baru AND id != p_penduduk_id;
    
    IF v_uid_used > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'UID Kartu baru sudah digunakan oleh penduduk lain';
    ELSE
        UPDATE penduduk 
        SET uidKartu = p_uidKartu_baru, updatedAt = NOW()
        WHERE id = p_penduduk_id;
        
        SELECT 
            id, nama, nik, 
            v_old_uid as uid_lama,
            p_uidKartu_baru as uid_baru,
            'UID Kartu berhasil diganti' as message
        FROM penduduk 
        WHERE id = p_penduduk_id;
    END IF;
END;

-- HAPUS UID KARTU DARI PENDUDUK
DROP PROCEDURE IF EXISTS sp_remove_uid_kartu;
CREATE PROCEDURE sp_remove_uid_kartu(IN p_penduduk_id INT)
BEGIN
    UPDATE penduduk 
    SET uidKartu = NULL, updatedAt = NOW()
    WHERE id = p_penduduk_id;
    
    SELECT id, nama, nik, 'UID Kartu berhasil dihapus' as message
    FROM penduduk WHERE id = p_penduduk_id;
END;

-- CARI PENDUDUK TANPA UID KARTU
DROP PROCEDURE IF EXISTS sp_get_penduduk_without_uid;
CREATE PROCEDURE sp_get_penduduk_without_uid(
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    IF p_limit IS NULL THEN SET p_limit = 100; END IF;
    IF p_offset IS NULL THEN SET p_offset = 0; END IF;
    
    SELECT id, nik, nama, alamat, jenisKelamin, tanggalLahir, pekerjaan, createdAt
    FROM penduduk WHERE uidKartu IS NULL
    ORDER BY nama ASC LIMIT p_limit OFFSET p_offset;
END;

-- =====================================================
-- STORED PROCEDURES UNTUK TABLE PENGAJUAN_PENDUDUK
-- =====================================================

-- CREATE PENGAJUAN PENDUDUK
DROP PROCEDURE IF EXISTS sp_create_pengajuan_penduduk;
CREATE PROCEDURE sp_create_pengajuan_penduduk(
    IN p_nik VARCHAR(191),
    IN p_nama VARCHAR(191),
    IN p_alamat TEXT,
    IN p_umur INT,
    IN p_agama ENUM('ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU', 'LAINNYA'),
    IN p_tanggalLahir DATETIME,
    IN p_jenisKelamin ENUM('LAKI_LAKI', 'PEREMPUAN'),
    IN p_pekerjaan VARCHAR(191),
    IN p_statusPerkawinan ENUM('BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'),
    IN p_tempatLahir VARCHAR(191),
    IN p_noTelepon VARCHAR(191),
    IN p_foto VARCHAR(191),
    IN p_namaAyah VARCHAR(191),
    IN p_namaIbu VARCHAR(191),
    IN p_userId INT
)
BEGIN
    INSERT INTO pengajuan_penduduk (
        nik, nama, alamat, umur, agama, tanggalLahir, 
        jenisKelamin, pekerjaan, statusPerkawinan, tempatLahir,
        noTelepon, foto, namaAyah, namaIbu, userId, status,
        createdAt, updatedAt
    )
    VALUES (
        p_nik, p_nama, p_alamat, p_umur, p_agama, p_tanggalLahir,
        p_jenisKelamin, p_pekerjaan, p_statusPerkawinan, p_tempatLahir,
        p_noTelepon, p_foto, p_namaAyah, p_namaIbu, p_userId, 'PENDING',
        NOW(), NOW()
    );
    SELECT LAST_INSERT_ID() as id;
END;

-- READ PENGAJUAN BY ID
DROP PROCEDURE IF EXISTS sp_get_pengajuan_by_id;
CREATE PROCEDURE sp_get_pengajuan_by_id(IN p_id INT)
BEGIN
    SELECT * FROM pengajuan_penduduk WHERE id = p_id;
END;

-- READ PENGAJUAN BY USER ID
DROP PROCEDURE IF EXISTS sp_get_pengajuan_by_user_id;
CREATE PROCEDURE sp_get_pengajuan_by_user_id(IN p_userId INT)
BEGIN
    SELECT * FROM pengajuan_penduduk 
    WHERE userId = p_userId
    ORDER BY createdAt DESC;
END;

-- READ PENGAJUAN BY STATUS
DROP PROCEDURE IF EXISTS sp_get_pengajuan_by_status;
CREATE PROCEDURE sp_get_pengajuan_by_status(
    IN p_status ENUM('PENDING', 'DISETUJUI', 'DITOLAK'),
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    IF p_limit IS NULL THEN SET p_limit = 100; END IF;
    IF p_offset IS NULL THEN SET p_offset = 0; END IF;
    
    SELECT * FROM pengajuan_penduduk 
    WHERE status = p_status
    ORDER BY createdAt DESC
    LIMIT p_limit OFFSET p_offset;
END;

-- READ ALL PENGAJUAN
DROP PROCEDURE IF EXISTS sp_get_all_pengajuan;
CREATE PROCEDURE sp_get_all_pengajuan(
    IN p_limit INT,
    IN p_offset INT
)
BEGIN
    IF p_limit IS NULL THEN SET p_limit = 100; END IF;
    IF p_offset IS NULL THEN SET p_offset = 0; END IF;
    
    SELECT * FROM pengajuan_penduduk 
    ORDER BY createdAt DESC
    LIMIT p_limit OFFSET p_offset;
END;

-- UPDATE PENGAJUAN
DROP PROCEDURE IF EXISTS sp_update_pengajuan;
CREATE PROCEDURE sp_update_pengajuan(
    IN p_id INT,
    IN p_nama VARCHAR(191),
    IN p_alamat TEXT,
    IN p_umur INT,
    IN p_agama ENUM('ISLAM', 'KRISTEN', 'KATOLIK', 'HINDU', 'BUDDHA', 'KONGHUCU', 'LAINNYA'),
    IN p_tanggalLahir DATETIME,
    IN p_jenisKelamin ENUM('LAKI_LAKI', 'PEREMPUAN'),
    IN p_pekerjaan VARCHAR(191),
    IN p_statusPerkawinan ENUM('BELUM_MENIKAH', 'MENIKAH', 'CERAI_HIDUP', 'CERAI_MATI'),
    IN p_tempatLahir VARCHAR(191),
    IN p_noTelepon VARCHAR(191),
    IN p_foto VARCHAR(191),
    IN p_namaAyah VARCHAR(191),
    IN p_namaIbu VARCHAR(191)
)
BEGIN
    UPDATE pengajuan_penduduk 
    SET 
        nama = IFNULL(p_nama, nama),
        alamat = IFNULL(p_alamat, alamat),
        umur = IFNULL(p_umur, umur),
        agama = IFNULL(p_agama, agama),
        tanggalLahir = IFNULL(p_tanggalLahir, tanggalLahir),
        jenisKelamin = IFNULL(p_jenisKelamin, jenisKelamin),
        pekerjaan = IFNULL(p_pekerjaan, pekerjaan),
        statusPerkawinan = IFNULL(p_statusPerkawinan, statusPerkawinan),
        tempatLahir = IFNULL(p_tempatLahir, tempatLahir),
        noTelepon = IFNULL(p_noTelepon, noTelepon),
        foto = IFNULL(p_foto, foto),
        namaAyah = IFNULL(p_namaAyah, namaAyah),
        namaIbu = IFNULL(p_namaIbu, namaIbu),
        updatedAt = NOW()
    WHERE id = p_id AND status = 'PENDING';
    SELECT ROW_COUNT() as affected_rows;
END;

-- APPROVE PENGAJUAN
DROP PROCEDURE IF EXISTS sp_approve_pengajuan;
CREATE PROCEDURE sp_approve_pengajuan(
    IN p_id INT,
    IN p_adminId INT,
    IN p_catatan TEXT
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    
    START TRANSACTION;
    
    UPDATE pengajuan_penduduk 
    SET 
        status = 'DISETUJUI',
        approvedById = p_adminId,
        catatanAdmin = p_catatan,
        approvedAt = NOW(),
        updatedAt = NOW()
    WHERE id = p_id;
    
    INSERT INTO penduduk (
        nik, nama, alamat, agama, tanggalLahir, jenisKelamin,
        pekerjaan, statusPerkawinan, tempatLahir, noTelepon,
        foto, namaAyah, namaIbu, userId, createdAt, updatedAt
    )
    SELECT 
        nik, nama, alamat, agama, tanggalLahir, jenisKelamin,
        pekerjaan, statusPerkawinan, tempatLahir, noTelepon,
        foto, namaAyah, namaIbu, userId, NOW(), NOW()
    FROM pengajuan_penduduk
    WHERE id = p_id;
    
    COMMIT;
    SELECT 'Pengajuan berhasil disetujui dan data penduduk telah dibuat' as message;
END;

-- REJECT PENGAJUAN
DROP PROCEDURE IF EXISTS sp_reject_pengajuan;
CREATE PROCEDURE sp_reject_pengajuan(
    IN p_id INT,
    IN p_adminId INT,
    IN p_catatan TEXT
)
BEGIN
    UPDATE pengajuan_penduduk 
    SET 
        status = 'DITOLAK',
        approvedById = p_adminId,
        catatanAdmin = p_catatan,
        approvedAt = NOW(),
        updatedAt = NOW()
    WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- DELETE PENGAJUAN
DROP PROCEDURE IF EXISTS sp_delete_pengajuan;
CREATE PROCEDURE sp_delete_pengajuan(IN p_id INT)
BEGIN
    DELETE FROM pengajuan_penduduk WHERE id = p_id;
    SELECT ROW_COUNT() as affected_rows;
END;

-- =====================================================
-- STORED PROCEDURES UNTUK STATISTIK
-- =====================================================

-- GET STATISTIK DASHBOARD
DROP PROCEDURE IF EXISTS sp_get_dashboard_stats;
CREATE PROCEDURE sp_get_dashboard_stats()
BEGIN
    SELECT 
        (SELECT COUNT(*) FROM penduduk) as total_penduduk,
        (SELECT COUNT(*) FROM penduduk WHERE jenisKelamin = 'LAKI_LAKI') as total_laki_laki,
        (SELECT COUNT(*) FROM penduduk WHERE jenisKelamin = 'PEREMPUAN') as total_perempuan,
        (SELECT COUNT(*) FROM penduduk WHERE uidKartu IS NOT NULL) as penduduk_dengan_kartu,
        (SELECT COUNT(*) FROM pengajuan_penduduk WHERE status = 'PENDING') as pengajuan_pending,
        (SELECT COUNT(*) FROM pengajuan_penduduk WHERE status = 'DISETUJUI') as pengajuan_disetujui,
        (SELECT COUNT(*) FROM pengajuan_penduduk WHERE status = 'DITOLAK') as pengajuan_ditolak,
        (SELECT COUNT(*) FROM users WHERE role = 'USER') as total_user,
        (SELECT COUNT(*) FROM users WHERE role = 'ADMIN') as total_admin;
END;

-- GET STATISTIK AGAMA
DROP PROCEDURE IF EXISTS sp_get_stats_by_agama;
CREATE PROCEDURE sp_get_stats_by_agama()
BEGIN
    SELECT 
        agama,
        COUNT(*) as jumlah,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM penduduk), 2) as persentase
    FROM penduduk
    GROUP BY agama
    ORDER BY jumlah DESC;
END;

-- GET STATISTIK PEKERJAAN
DROP PROCEDURE IF EXISTS sp_get_stats_by_pekerjaan;
CREATE PROCEDURE sp_get_stats_by_pekerjaan()
BEGIN
    SELECT 
        pekerjaan,
        COUNT(*) as jumlah,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM penduduk), 2) as persentase
    FROM penduduk
    GROUP BY pekerjaan
    ORDER BY jumlah DESC;
END;

-- GET STATISTIK STATUS PERKAWINAN
DROP PROCEDURE IF EXISTS sp_get_stats_by_status_perkawinan;
CREATE PROCEDURE sp_get_stats_by_status_perkawinan()
BEGIN
    SELECT 
        statusPerkawinan,
        COUNT(*) as jumlah,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM penduduk), 2) as persentase
    FROM penduduk
    GROUP BY statusPerkawinan
    ORDER BY jumlah DESC;
END;
