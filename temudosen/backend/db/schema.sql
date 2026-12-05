-- =====================================================================
-- schema.sql : TemuDosen (Sistem Penjadwalan & Logbook Bimbingan Akademik)
-- DBMS       : MySQL 8.0.16+ / MariaDB 10.5+  (engine InnoDB)
-- Versi      : v0.3 (revisi) - disinkronkan dengan PRD v4.0 & SRS v2.0 + notulensi Pertemuan 2
--
-- Cara pakai : mysql -u root -p < schema.sql
--
-- STATUS ASUMSI
--   Sudah menjadi keputusan resmi PRD v4.0 (bukan asumsi lagi):
--     user.status_aktif, logbook.catatan_dosen, status slot TIDAK_HADIR,
--     tautan_draf, batas batal & total logbook ACC tidak disimpan (turunan).
--   Keputusan terbaru (v0.3):
--     [R1] TIDAK ada riwayat putaran revisi logbook (mengikuti dokumen PM):
--          saat mahasiswa kirim ulang, isi logbook ditimpa
--     [R2] baris validasi_kelayakan dibuat oleh Koordinator Prodi saat
--          mengesahkan (tidak dibuat otomatis); tanpa baris = BELUM_LAYAK
--   Masih menunggu keputusan PM/SA (mudah diubah):
--     [ASUMSI-A2] riwayat pembimbing disimpan (mahasiswa_id TIDAK unik di
--                 plotting; yang unik hanya plotting berstatus aktif)
--     [ASUMSI-A6] mahasiswa_id TIDAK disimpan di logbook (diambil dari slot -> 3NF)
--
-- PERUBAHAN v0.3 dari v0.2:
--   - Kolom slot_bimbingan.status diganti nama menjadi status_slot (sama
--     dengan PRD v4.0 & SRS v2.0)
--   - Baris validasi_kelayakan dibuat Prodi saat mengesahkan (R2); kolom
--     prodi_id & tanggal_validasi tetap nullable sesuai PRD v4.0
--   - Data sample: Rafi punya 1 logbook ACC dari pembimbing lama (Budi);
--     sample validasi hanya yang dibuat Prodi
--   - Query baru: (j) perbaikan logbook, (k) pengesahan Prodi
--   - Query (c): dosen hanya bisa meng-ACC jika masih pembimbing AKTIF mahasiswa
--     tersebut (dosen lama tidak berhak meng-ACC logbook yang belum ACC setelah
--     mahasiswa pindah pembimbing; logbook yang sudah ACC tetap valid)
--
-- PERUBAHAN v0.2 dari v0.1 (lihat Draf v2 bagian 9):
--   - HAPUS slot_bimbingan.waktu_selesai (PRD: tanpa durasi baku; bentrok
--     hanya pada waktu_mulai)
--   - UNIQUE slot (dosen, waktu_mulai) kini hanya untuk slot yang BELUM
--     dibatalkan, sehingga jam bekas slot DIBATALKAN bisa dibuka lagi
--   - TAMBAH logbook.tautan_draf (FR-M3-05)
--   - TAMBAH trigger penjaga role (dosen/mahasiswa/prodi harus ber-role benar)
--   - TAMBAH CHECK validasi_kelayakan (LAYAK_SIDANG wajib ada prodi & tanggal)
--   - View rekap memakai LEFT JOIN (mahasiswa tanpa plotting tetap tampil)
--   - Query contoh diperbaiki + ditambah (Tidak Hadir otomatis, notifikasi)
--   - Data sample diselaraskan (tanggal TERSEDIA di masa depan, dll.)
-- =====================================================================

-- Skema ini tidak menghapus database dan tidak memuat data contoh.
CREATE DATABASE IF NOT EXISTS temudosen
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE temudosen;

-- ---------------------------------------------------------------------
-- 1. user : akun untuk 4 aktor (Admin, Dosen, Mahasiswa, Prodi)
-- ---------------------------------------------------------------------
CREATE TABLE user (
  user_id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nama           VARCHAR(100) NOT NULL,
  email          VARCHAR(100) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,              -- hasil hash (bcrypt), BUKAN password asli
  role           ENUM('ADMIN','DOSEN','MAHASISWA','PRODI') NOT NULL,
  no_identitas   VARCHAR(20)  NULL,                  -- NIP (dosen/prodi) atau NIM (mahasiswa)
  status_aktif   TINYINT(1)   NOT NULL DEFAULT 1,    -- 1 = aktif, 0 = nonaktif (FR-M1-02)
  dibuat_pada    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_user_email (email),
  UNIQUE KEY uq_user_no_identitas (no_identitas),    -- NULL boleh berulang (untuk Admin)
  CONSTRAINT chk_user_identitas
    CHECK (role = 'ADMIN' OR no_identitas IS NOT NULL),
  CONSTRAINT chk_user_status CHECK (status_aktif IN (0, 1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. plotting_pembimbing : penyandingan Mahasiswa dengan Dosen Pembimbing
--    (FR-M1-03 plotting, FR-M1-04 pindah pembimbing)
-- ---------------------------------------------------------------------
CREATE TABLE plotting_pembimbing (
  plotting_id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  mahasiswa_id       INT UNSIGNED NOT NULL,
  dosen_id           INT UNSIGNED NOT NULL,
  tanggal_penetapan  DATE         NOT NULL,
  status_aktif       TINYINT(1)   NOT NULL DEFAULT 1,   -- 0 = riwayat lama
  -- [ASUMSI-A2] kolom teknis (bukan atribut bisnis): berisi mahasiswa_id hanya
  -- jika plotting aktif, NULL jika tidak. UNIQUE pada kolom ini menjamin
  -- 1 mahasiswa = 1 pembimbing AKTIF, sementara riwayat lama tetap boleh ada.
  -- Jika PM memutuskan riwayat tidak perlu: hapus kolom ini dan jadikan
  -- mahasiswa_id UNIQUE.
  mahasiswa_aktif_id INT UNSIGNED GENERATED ALWAYS AS
                       (IF(status_aktif = 1, mahasiswa_id, NULL)) STORED,
  PRIMARY KEY (plotting_id),
  UNIQUE KEY uq_plotting_mahasiswa_aktif (mahasiswa_aktif_id),
  KEY idx_plotting_dosen (dosen_id),
  KEY idx_plotting_mahasiswa (mahasiswa_id),
  CONSTRAINT fk_plotting_mahasiswa FOREIGN KEY (mahasiswa_id)
    REFERENCES user (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_plotting_dosen FOREIGN KEY (dosen_id)
    REFERENCES user (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_plotting_beda_user CHECK (mahasiswa_id <> dosen_id),
  CONSTRAINT chk_plotting_status CHECK (status_aktif IN (0, 1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. slot_bimbingan : slot 1-on-1 yang dibuka Dosen (sistem war)
--    Tanpa durasi baku (FR-M2-01). batas_waktu_batal TIDAK disimpan:
--    dihitung = waktu_mulai - 2 jam.
-- ---------------------------------------------------------------------
CREATE TABLE slot_bimbingan (
  slot_id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  dosen_id       INT UNSIGNED NOT NULL,
  mahasiswa_id   INT UNSIGNED NULL,                  -- NULL selama slot belum dipesan
  waktu_mulai    DATETIME     NOT NULL,
  status_slot    ENUM('TERSEDIA','DIPESAN','DIBATALKAN','SELESAI','TIDAK_HADIR')
                 NOT NULL DEFAULT 'TERSEDIA',
  -- kolom teknis: berisi waktu_mulai hanya jika slot belum dibatalkan.
  -- Dengan UNIQUE di bawah, 1 dosen tidak bisa punya 2 slot aktif dengan
  -- waktu_mulai sama (FR-M2-01), tetapi jam bekas slot DIBATALKAN bisa dibuka lagi.
  waktu_mulai_aktif DATETIME GENERATED ALWAYS AS
                       (IF(status_slot <> 'DIBATALKAN', waktu_mulai, NULL)) STORED,
  PRIMARY KEY (slot_id),
  UNIQUE KEY uq_slot_dosen_waktu_aktif (dosen_id, waktu_mulai_aktif),
  KEY idx_slot_status_waktu (status_slot, waktu_mulai),   -- daftar slot 'Tersedia'
  KEY idx_slot_mahasiswa (mahasiswa_id),
  CONSTRAINT fk_slot_dosen FOREIGN KEY (dosen_id)
    REFERENCES user (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_slot_mahasiswa FOREIGN KEY (mahasiswa_id)
    REFERENCES user (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  -- TERSEDIA pasti belum ada pemesan; DIPESAN/SELESAI/TIDAK_HADIR pasti ada
  -- pemesan; DIBATALKAN boleh keduanya (pemesan disimpan untuk notifikasi FR-M2-07).
  CONSTRAINT chk_slot_status_mahasiswa CHECK (
       (status_slot = 'TERSEDIA' AND mahasiswa_id IS NULL)
    OR (status_slot IN ('DIPESAN','SELESAI','TIDAK_HADIR') AND mahasiswa_id IS NOT NULL)
    OR  status_slot = 'DIBATALKAN'
  ),
  CONSTRAINT chk_slot_beda_user CHECK (mahasiswa_id IS NULL OR mahasiswa_id <> dosen_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. logbook : catatan revisi bimbingan (1 slot = maksimal 1 logbook)
--    Pemilik logbook (mahasiswa) diambil dari slot_bimbingan.mahasiswa_id [A6]
-- ---------------------------------------------------------------------
CREATE TABLE logbook (
  logbook_id      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slot_id         INT UNSIGNED NOT NULL,
  catatan_revisi  TEXT         NOT NULL,             -- diisi mahasiswa
  catatan_dosen   TEXT         NULL,                 -- diisi dosen saat ACC / Revisi Ulang
  tautan_draf     VARCHAR(255) NULL,                 -- FR-M3-05 (Could Have): link draf TA
  tanggal_isi     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  status_acc      ENUM('MENUNGGU_ACC','ACC','REVISI') NOT NULL DEFAULT 'MENUNGGU_ACC',
  PRIMARY KEY (logbook_id),
  UNIQUE KEY uq_logbook_slot (slot_id),
  KEY idx_logbook_status (status_acc),
  CONSTRAINT fk_logbook_slot FOREIGN KEY (slot_id)
    REFERENCES slot_bimbingan (slot_id) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. validasi_kelayakan : pengesahan kelayakan sidang oleh Prodi (FR-M4-02)
--    total_logbook_acc TIDAK disimpan; dihitung lewat view v_rekap_logbook_acc.
--    [R2] Baris dibuat oleh Koordinator Prodi saat pertama kali mengesahkan
--    (query k). Jika belum ada baris, mahasiswa dianggap BELUM_LAYAK
--    (view memakai LEFT JOIN + COALESCE).
-- ---------------------------------------------------------------------
CREATE TABLE validasi_kelayakan (
  validasi_id       INT UNSIGNED NOT NULL AUTO_INCREMENT,
  mahasiswa_id      INT UNSIGNED NOT NULL,
  prodi_id          INT UNSIGNED NULL,               -- diisi Prodi saat mengesahkan
  status_layak      ENUM('BELUM_LAYAK','LAYAK_SIDANG') NOT NULL DEFAULT 'BELUM_LAYAK',
  catatan_prodi     TEXT         NULL,
  tanggal_validasi  DATETIME     NULL,
  PRIMARY KEY (validasi_id),
  UNIQUE KEY uq_validasi_mahasiswa (mahasiswa_id),   -- 1 mahasiswa = 1 status kelayakan
  KEY idx_validasi_prodi (prodi_id),
  CONSTRAINT fk_validasi_mahasiswa FOREIGN KEY (mahasiswa_id)
    REFERENCES user (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_validasi_prodi FOREIGN KEY (prodi_id)
    REFERENCES user (user_id) ON DELETE RESTRICT ON UPDATE RESTRICT,
  -- LAYAK_SIDANG wajib punya pengesah dan tanggal pengesahan
  CONSTRAINT chk_validasi_sah CHECK (
    status_layak = 'BELUM_LAYAK' OR (prodi_id IS NOT NULL AND tanggal_validasi IS NOT NULL)
  )
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- TRIGGER penjaga role: kolom dosen_id / mahasiswa_id / prodi_id mengarah
-- ke tabel user yang sama, sehingga FK saja tidak cukup untuk memastikan
-- role-nya benar. Trigger ini menolak (SQLSTATE 45000) jika role salah.
-- Aturan ini juga tetap harus divalidasi di API (NFR-02).
-- ---------------------------------------------------------------------
DELIMITER //

CREATE TRIGGER trg_plotting_role_ins BEFORE INSERT ON plotting_pembimbing
FOR EACH ROW
BEGIN
  IF (SELECT role FROM user WHERE user_id = NEW.mahasiswa_id) <> 'MAHASISWA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'plotting.mahasiswa_id harus user ber-role MAHASISWA';
  END IF;
  IF (SELECT role FROM user WHERE user_id = NEW.dosen_id) <> 'DOSEN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'plotting.dosen_id harus user ber-role DOSEN';
  END IF;
END//

CREATE TRIGGER trg_plotting_role_upd BEFORE UPDATE ON plotting_pembimbing
FOR EACH ROW
BEGIN
  IF (SELECT role FROM user WHERE user_id = NEW.mahasiswa_id) <> 'MAHASISWA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'plotting.mahasiswa_id harus user ber-role MAHASISWA';
  END IF;
  IF (SELECT role FROM user WHERE user_id = NEW.dosen_id) <> 'DOSEN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'plotting.dosen_id harus user ber-role DOSEN';
  END IF;
END//

CREATE TRIGGER trg_slot_role_ins BEFORE INSERT ON slot_bimbingan
FOR EACH ROW
BEGIN
  IF (SELECT role FROM user WHERE user_id = NEW.dosen_id) <> 'DOSEN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'slot.dosen_id harus user ber-role DOSEN';
  END IF;
  IF NEW.mahasiswa_id IS NOT NULL
     AND (SELECT role FROM user WHERE user_id = NEW.mahasiswa_id) <> 'MAHASISWA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'slot.mahasiswa_id harus user ber-role MAHASISWA';
  END IF;
END//

CREATE TRIGGER trg_slot_role_upd BEFORE UPDATE ON slot_bimbingan
FOR EACH ROW
BEGIN
  IF (SELECT role FROM user WHERE user_id = NEW.dosen_id) <> 'DOSEN' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'slot.dosen_id harus user ber-role DOSEN';
  END IF;
  IF NEW.mahasiswa_id IS NOT NULL
     AND (SELECT role FROM user WHERE user_id = NEW.mahasiswa_id) <> 'MAHASISWA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'slot.mahasiswa_id harus user ber-role MAHASISWA';
  END IF;
END//

CREATE TRIGGER trg_validasi_role_ins BEFORE INSERT ON validasi_kelayakan
FOR EACH ROW
BEGIN
  IF (SELECT role FROM user WHERE user_id = NEW.mahasiswa_id) <> 'MAHASISWA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'validasi.mahasiswa_id harus user ber-role MAHASISWA';
  END IF;
  IF NEW.prodi_id IS NOT NULL
     AND (SELECT role FROM user WHERE user_id = NEW.prodi_id) <> 'PRODI' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'validasi.prodi_id harus user ber-role PRODI';
  END IF;
END//

CREATE TRIGGER trg_validasi_role_upd BEFORE UPDATE ON validasi_kelayakan
FOR EACH ROW
BEGIN
  IF (SELECT role FROM user WHERE user_id = NEW.mahasiswa_id) <> 'MAHASISWA' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'validasi.mahasiswa_id harus user ber-role MAHASISWA';
  END IF;
  IF NEW.prodi_id IS NOT NULL
     AND (SELECT role FROM user WHERE user_id = NEW.prodi_id) <> 'PRODI' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'validasi.prodi_id harus user ber-role PRODI';
  END IF;
END//

DELIMITER ;

-- ---------------------------------------------------------------------
-- VIEW rekap logbook ACC per mahasiswa
-- Dipakai untuk FR-M3-04 (progres X/8), FR-M4-01 (rekap Prodi) dan
-- FR-M4-02 (evaluasi otomatis >= 8 ACC).
-- LEFT JOIN: mahasiswa aktif yang belum diplot tetap tampil (nama_dosen NULL).
-- Catatan: ACC dari semua dosen (termasuk pembimbing lama) ikut dihitung
-- (keputusan rapat 2); logbook yang belum ACC tidak dihitung.
-- ---------------------------------------------------------------------
CREATE VIEW v_rekap_logbook_acc AS
SELECT
  m.user_id        AS mahasiswa_id,
  m.nama           AS nama_mahasiswa,
  m.no_identitas   AS nim,
  d.nama           AS nama_dosen,
  COUNT(CASE WHEN l.status_acc = 'ACC' THEN 1 END) AS total_logbook_acc,
  CASE WHEN COUNT(CASE WHEN l.status_acc = 'ACC' THEN 1 END) >= 8
       THEN 'MEMENUHI_SYARAT' ELSE 'BELUM_MEMENUHI' END AS hasil_evaluasi,
  COALESCE(v.status_layak, 'BELUM_LAYAK') AS status_validasi_prodi
FROM user m
LEFT JOIN plotting_pembimbing p ON p.mahasiswa_id = m.user_id AND p.status_aktif = 1
LEFT JOIN user d                ON d.user_id = p.dosen_id
LEFT JOIN slot_bimbingan s      ON s.mahasiswa_id = m.user_id
LEFT JOIN logbook l             ON l.slot_id = s.slot_id
LEFT JOIN validasi_kelayakan v  ON v.mahasiswa_id = m.user_id
WHERE m.role = 'MAHASISWA' AND m.status_aktif = 1
GROUP BY m.user_id, m.nama, m.no_identitas, d.nama, v.status_layak;

-- =====================================================================
-- Data contoh dimasukkan terpisah melalui db/seed.js.

-- CONTOH QUERY UNTUK BACKEND (dalam komentar; :nama = parameter dari aplikasi)
-- Semua aturan di bawah juga wajib divalidasi di sisi server (NFR-02).
-- =====================================================================

-- (a) Booking slot sistem war - ATOMIK, mencegah double-booking (NFR-01).
--     Berhasil hanya jika slot masih TERSEDIA, belum lewat waktunya, dan milik
--     dosen pembimbing aktif mahasiswa tersebut. Cek affectedRows:
--     1 = berhasil, 0 = gagal ("Slot Sudah Dipesan" / bukan pembimbingnya / sudah lewat).
--   UPDATE slot_bimbingan
--      SET status_slot = 'DIPESAN', mahasiswa_id = :mahasiswa_id
--    WHERE slot_id = :slot_id
--      AND status_slot = 'TERSEDIA'
--      AND waktu_mulai > NOW()
--      AND dosen_id = (SELECT dosen_id FROM plotting_pembimbing
--                       WHERE mahasiswa_id = :mahasiswa_id AND status_aktif = 1);

-- (b) Dosen membatalkan slot - paling lambat 2 jam sebelum waktu mulai (FR-M2-05).
--     mahasiswa_id sengaja dibiarkan agar notifikasi FR-M2-07 bisa dibuat.
--   UPDATE slot_bimbingan
--      SET status_slot = 'DIBATALKAN'
--    WHERE slot_id = :slot_id AND dosen_id = :dosen_id
--      AND status_slot IN ('TERSEDIA','DIPESAN')
--      AND NOW() <= DATE_SUB(waktu_mulai, INTERVAL 2 HOUR);

-- (c) Dosen meng-ACC logbook + slot otomatis SELESAI (FR-M3-03), 1 transaksi.
--     Hanya untuk slot milik dosen tsb yang berstatus DIPESAN DAN dosen tsb masih
--     pembimbing AKTIF mahasiswa pemilik slot (rapat 2 poin 2: setelah mahasiswa
--     pindah pembimbing, dosen lama tidak berhak lagi meng-ACC logbook yang belum ACC).
--   START TRANSACTION;
--   UPDATE logbook l JOIN slot_bimbingan s ON s.slot_id = l.slot_id
--      SET l.status_acc = 'ACC', l.catatan_dosen = :catatan
--    WHERE l.logbook_id = :logbook_id AND s.dosen_id = :dosen_id AND s.status_slot = 'DIPESAN'
--      AND EXISTS (SELECT 1 FROM plotting_pembimbing p
--                   WHERE p.dosen_id = s.dosen_id AND p.mahasiswa_id = s.mahasiswa_id
--                     AND p.status_aktif = 1);
--   -- jika affectedRows = 0 -> ROLLBACK (bukan slot dosen ini / bukan pembimbing aktif / status tidak sesuai)
--   UPDATE slot_bimbingan s JOIN logbook l ON l.slot_id = s.slot_id
--      SET s.status_slot = 'SELESAI' WHERE l.logbook_id = :logbook_id;
--   COMMIT;

-- (d) Cek bentrok sebelum dosen menyimpan slot baru (FR-M2-01): bentrok hanya
--     jika waktu_mulai SAMA dengan slot aktif lain. Ada hasil = bentrok.
--     (Constraint uq_slot_dosen_waktu_aktif juga menolak di level database.)
--   SELECT slot_id FROM slot_bimbingan
--    WHERE dosen_id = :dosen_id AND status_slot <> 'DIBATALKAN'
--      AND waktu_mulai = :waktu_mulai_baru
--    LIMIT 1;

-- (e) Jumlah slot dosen pada minggu berjalan (peringatan "< 3 slot", FR-M2-02).
--   SELECT COUNT(*) FROM slot_bimbingan
--    WHERE dosen_id = :dosen_id AND status_slot <> 'DIBATALKAN'
--      AND waktu_mulai >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
--      AND waktu_mulai <  DATE_ADD(DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY), INTERVAL 7 DAY);

-- (f) Rekap kelayakan untuk Prodi / progres X/8 mahasiswa (FR-M3-04, FR-M4-01).
--   SELECT * FROM v_rekap_logbook_acc;

-- (g) Tandai TIDAK_HADIR otomatis (FR-M2-06): slot DIPESAN yang belum punya
--     logbook lewat 24 jam sejak waktu mulai. Jalankan berkala (cron/job).
--   UPDATE slot_bimbingan s
--      LEFT JOIN logbook l ON l.slot_id = s.slot_id
--      SET s.status_slot = 'TIDAK_HADIR'
--    WHERE s.status_slot = 'DIPESAN' AND l.logbook_id IS NULL
--      AND NOW() > DATE_ADD(s.waktu_mulai, INTERVAL 24 HOUR);

-- (h) Mahasiswa mengisi logbook (FR-M3-01): hanya untuk slot miliknya yang
--     DIPESAN dan sesinya sudah dimulai.
--   INSERT INTO logbook (slot_id, catatan_revisi, tautan_draf)
--   SELECT s.slot_id, :catatan, :tautan FROM slot_bimbingan s
--    WHERE s.slot_id = :slot_id AND s.mahasiswa_id = :mahasiswa_id
--      AND s.status_slot = 'DIPESAN' AND NOW() >= s.waktu_mulai;

-- (i) Notifikasi in-app mahasiswa untuk slot yang dibatalkan dosen (FR-M2-07).
--   SELECT slot_id, dosen_id, waktu_mulai FROM slot_bimbingan
--    WHERE mahasiswa_id = :mahasiswa_id AND status_slot = 'DIBATALKAN';

-- (j) Mahasiswa mengirim ulang logbook setelah dosen memberi REVISI (UC-09 3a).
--     Isi lama ditimpa (tanpa riwayat putaran, mengikuti dokumen PM) dan
--     status kembali MENUNGGU_ACC. catatan_dosen dikosongkan untuk putaran baru.
--   UPDATE logbook l JOIN slot_bimbingan s ON s.slot_id = l.slot_id
--      SET l.catatan_revisi = :catatan, l.tautan_draf = :tautan,
--          l.catatan_dosen = NULL, l.tanggal_isi = NOW(), l.status_acc = 'MENUNGGU_ACC'
--    WHERE l.logbook_id = :logbook_id AND s.mahasiswa_id = :mahasiswa_id
--      AND l.status_acc = 'REVISI';

-- (k) Prodi mengesahkan / memperbarui status kelayakan [R2, FR-M4-02].
--     Baris dibuat saat pertama kali Prodi menetapkan status. LAYAK_SIDANG hanya
--     berhasil jika view menyatakan MEMENUHI_SYARAT (>= 8 ACC); affectedRows 0 = ditolak.
--   INSERT INTO validasi_kelayakan (mahasiswa_id, prodi_id, status_layak, catatan_prodi, tanggal_validasi)
--   SELECT :mahasiswa_id, :prodi_id, 'LAYAK_SIDANG', :catatan, NOW()
--     FROM v_rekap_logbook_acc
--    WHERE mahasiswa_id = :mahasiswa_id AND hasil_evaluasi = 'MEMENUHI_SYARAT'
--   ON DUPLICATE KEY UPDATE prodi_id = VALUES(prodi_id), status_layak = VALUES(status_layak),
--                           catatan_prodi = VALUES(catatan_prodi), tanggal_validasi = VALUES(tanggal_validasi);
--   -- Untuk menetapkan BELUM_LAYAK: INSERT ... VALUES (..., 'BELUM_LAYAK', ...) dengan
--   -- ON DUPLICATE KEY UPDATE yang sama (tanpa syarat 8 ACC).
