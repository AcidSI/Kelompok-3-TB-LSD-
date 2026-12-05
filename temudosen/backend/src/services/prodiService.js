const { pool, withTransaction } = require('../config/database');
const AppError = require('../lib/errors');
const {
  parseId,
  validateProdiRecapFilters,
  validateProdiValidationInput,
} = require('../lib/validators');

async function getProgressRow(connection, mahasiswaId) {
  const [rows] = await connection.execute(
    `SELECT r.mahasiswa_id, r.nama_mahasiswa, r.nim, r.nama_dosen,
            r.total_logbook_acc, r.hasil_evaluasi, r.status_validasi_prodi,
            v.prodi_id, v.catatan_prodi, v.tanggal_validasi
     FROM v_rekap_logbook_acc r
     LEFT JOIN validasi_kelayakan v ON v.mahasiswa_id = r.mahasiswa_id
     WHERE r.mahasiswa_id = ?
     LIMIT 1`,
    [mahasiswaId],
  );
  return rows[0] || null;
}

async function getStudentProgress(mahasiswaIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const row = await getProgressRow(pool, mahasiswaId);
  if (!row) {
    throw new AppError(404, 'STUDENT_NOT_FOUND', 'Mahasiswa tidak ditemukan atau tidak aktif.');
  }
  return row;
}

async function listRecap(query) {
  const filters = validateProdiRecapFilters(query);
  const conditions = [];
  const values = [];

  if (filters.dosen_id !== undefined) {
    conditions.push('p.dosen_id = ?');
    values.push(filters.dosen_id);
  }
  if (filters.status_validasi_prodi !== undefined) {
    conditions.push('r.status_validasi_prodi = ?');
    values.push(filters.status_validasi_prodi);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT r.mahasiswa_id, r.nama_mahasiswa, r.nim, r.nama_dosen,
            r.total_logbook_acc, r.hasil_evaluasi, r.status_validasi_prodi
     FROM v_rekap_logbook_acc r
     LEFT JOIN plotting_pembimbing p
       ON p.mahasiswa_id = r.mahasiswa_id AND p.status_aktif = 1
     ${where}
     ORDER BY r.nama_mahasiswa, r.mahasiswa_id`,
    values,
  );
  return rows;
}

async function getStudentDetail(mahasiswaIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const mahasiswa = await getProgressRow(pool, mahasiswaId);
  if (!mahasiswa) {
    throw new AppError(404, 'STUDENT_NOT_FOUND', 'Mahasiswa tidak ditemukan atau tidak aktif.');
  }

  const [riwayatLogbook] = await pool.execute(
    `SELECT l.logbook_id, l.slot_id, s.dosen_id, d.nama AS nama_dosen,
            s.waktu_mulai, s.status_slot, l.catatan_revisi, l.catatan_dosen,
            l.tautan_draf, l.tanggal_isi, l.status_acc
     FROM logbook l
     JOIN slot_bimbingan s ON s.slot_id = l.slot_id
     JOIN \`user\` d ON d.user_id = s.dosen_id
     WHERE s.mahasiswa_id = ?
     ORDER BY s.waktu_mulai DESC, l.logbook_id DESC`,
    [mahasiswaId],
  );

  return { mahasiswa, riwayat_logbook: riwayatLogbook };
}

async function validateStudent(prodiIdInput, mahasiswaIdInput, body) {
  const prodiId = parseId(prodiIdInput, 'prodi_id');
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const input = validateProdiValidationInput(body);

  await withTransaction(async (connection) => {
    const [studentRows] = await connection.execute(
      `SELECT user_id
       FROM \`user\`
       WHERE user_id = ? AND role = 'MAHASISWA' AND status_aktif = 1
       LIMIT 1
       FOR UPDATE`,
      [mahasiswaId],
    );
    if (studentRows.length === 0) {
      throw new AppError(404, 'STUDENT_NOT_FOUND', 'Mahasiswa tidak ditemukan atau tidak aktif.');
    }

    const progress = await getProgressRow(connection, mahasiswaId);
    if (!progress) {
      throw new AppError(404, 'STUDENT_NOT_FOUND', 'Mahasiswa tidak ditemukan atau tidak aktif.');
    }
    if (
      input.status_layak === 'LAYAK_SIDANG' &&
      Number(progress.total_logbook_acc) < 8
    ) {
      throw new AppError(
        409,
        'INSUFFICIENT_LOGBOOK_ACC',
        `Mahasiswa baru memiliki ${progress.total_logbook_acc} dari minimal 8 logbook ACC.`,
      );
    }

    await connection.execute(
      `INSERT INTO validasi_kelayakan
         (mahasiswa_id, prodi_id, status_layak, catatan_prodi, tanggal_validasi)
       VALUES (?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
         prodi_id = VALUES(prodi_id),
         status_layak = VALUES(status_layak),
         catatan_prodi = VALUES(catatan_prodi),
         tanggal_validasi = VALUES(tanggal_validasi)`,
      [mahasiswaId, prodiId, input.status_layak, input.catatan_prodi],
    );
  });

  const progress = await getProgressRow(pool, mahasiswaId);
  return progress;
}

module.exports = {
  getStudentProgress,
  listRecap,
  getStudentDetail,
  validateStudent,
};
