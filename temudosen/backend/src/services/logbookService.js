const { pool, withTransaction } = require('../config/database');
const AppError = require('../lib/errors');
const {
  parseId,
  validateLogbookInput,
  validateReviewInput,
} = require('../lib/validators');

async function getById(logbookId) {
  const [rows] = await pool.execute(
    `SELECT l.logbook_id, l.slot_id, l.catatan_revisi, l.catatan_dosen,
            l.tautan_draf, l.tanggal_isi, l.status_acc
     FROM logbook l
     WHERE l.logbook_id = ?
     LIMIT 1`,
    [logbookId],
  );
  return rows[0] || null;
}

async function create(mahasiswaIdInput, slotIdInput, body) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const slotId = parseId(slotIdInput, 'slot_id');
  const input = validateLogbookInput(body);
  let logbookId;

  try {
    logbookId = await withTransaction(async (connection) => {
      const [rows] = await connection.execute(
        `SELECT slot_id, mahasiswa_id, status_slot,
                (NOW() >= waktu_mulai) AS session_started,
                (NOW() <= DATE_ADD(waktu_mulai, INTERVAL 24 HOUR)) AS within_submission_window
         FROM slot_bimbingan
         WHERE slot_id = ?
         FOR UPDATE`,
        [slotId],
      );
      const slot = rows[0];
      if (!slot) {
        throw new AppError(404, 'SLOT_NOT_FOUND', 'Slot bimbingan tidak ditemukan.');
      }
      if (Number(slot.mahasiswa_id) !== mahasiswaId) {
        throw new AppError(403, 'SLOT_NOT_OWNED', 'Slot ini bukan milik kamu.');
      }
      if (slot.status_slot !== 'DIPESAN') {
        throw new AppError(409, 'SLOT_NOT_BOOKED', 'Logbook hanya dapat diisi untuk slot berstatus DIPESAN.');
      }
      if (Number(slot.session_started) !== 1) {
        throw new AppError(400, 'SESSION_NOT_STARTED', 'Logbook hanya dapat diisi setelah waktu sesi dimulai.');
      }
      if (Number(slot.within_submission_window) !== 1) {
        throw new AppError(409, 'LOGBOOK_DEADLINE_PASSED', 'Batas pengisian logbook 24 jam setelah sesi telah berakhir.');
      }

      const [result] = await connection.execute(
        `INSERT INTO logbook (slot_id, catatan_revisi, tautan_draf)
         VALUES (?, ?, ?)`,
        [slotId, input.catatan_revisi, input.tautan_draf],
      );
      return result.insertId;
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY' && error.message.includes('uq_logbook_slot')) {
      throw new AppError(409, 'LOGBOOK_ALREADY_EXISTS', 'Logbook untuk slot ini sudah dibuat; gunakan endpoint kirim ulang jika berstatus REVISI.');
    }
    throw error;
  }

  return getById(logbookId);
}

async function resubmit(mahasiswaIdInput, logbookIdInput, body) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const logbookId = parseId(logbookIdInput, 'logbook_id');
  const input = validateLogbookInput(body);

  await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT l.logbook_id, l.status_acc, s.mahasiswa_id
       FROM logbook l
       JOIN slot_bimbingan s ON s.slot_id = l.slot_id
       WHERE l.logbook_id = ?
       FOR UPDATE`,
      [logbookId],
    );
    const logbook = rows[0];
    if (!logbook) {
      throw new AppError(404, 'LOGBOOK_NOT_FOUND', 'Logbook tidak ditemukan.');
    }
    if (Number(logbook.mahasiswa_id) !== mahasiswaId) {
      throw new AppError(403, 'LOGBOOK_NOT_OWNED', 'Logbook ini bukan milik kamu.');
    }
    if (logbook.status_acc !== 'REVISI') {
      throw new AppError(409, 'LOGBOOK_NOT_REVISION', 'Logbook hanya dapat dikirim ulang setelah mendapat status REVISI.');
    }

    const [result] = await connection.execute(
      `UPDATE logbook
       SET catatan_revisi = ?, tautan_draf = ?, catatan_dosen = NULL,
           tanggal_isi = NOW(), status_acc = 'MENUNGGU_ACC'
       WHERE logbook_id = ? AND status_acc = 'REVISI'`,
      [input.catatan_revisi, input.tautan_draf, logbookId],
    );
    if (result.affectedRows !== 1) {
      throw new AppError(409, 'LOGBOOK_CHANGED', 'Status logbook berubah; muat ulang data lalu coba kembali.');
    }
  });

  return getById(logbookId);
}

async function listForStudent(mahasiswaIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const [rows] = await pool.execute(
    `SELECT l.logbook_id, l.slot_id, s.mahasiswa_id, s.dosen_id,
            d.nama AS nama_dosen, d.no_identitas AS nip, s.waktu_mulai,
            s.status_slot, l.catatan_revisi, l.catatan_dosen, l.tautan_draf,
            l.tanggal_isi, l.status_acc
     FROM logbook l
     JOIN slot_bimbingan s ON s.slot_id = l.slot_id
     JOIN \`user\` d ON d.user_id = s.dosen_id
     WHERE s.mahasiswa_id = ?
     ORDER BY l.tanggal_isi DESC, l.logbook_id DESC`,
    [mahasiswaId],
  );
  return rows;
}

async function listForSupervisor(dosenIdInput, statusInput) {
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const conditions = ['s.dosen_id = ?'];
  const values = [dosenId];

  if (statusInput !== undefined) {
    if (!['MENUNGGU_ACC', 'ACC', 'REVISI'].includes(statusInput)) {
      throw new AppError(400, 'INVALID_LOGBOOK_STATUS', 'Filter status_acc tidak valid.');
    }
    conditions.push('l.status_acc = ?');
    values.push(statusInput);
  }

  const [rows] = await pool.execute(
    `SELECT l.logbook_id, l.slot_id, s.mahasiswa_id, m.nama AS nama_mahasiswa,
            m.no_identitas AS nim, s.waktu_mulai, s.status_slot,
            l.catatan_revisi, l.catatan_dosen, l.tautan_draf,
            l.tanggal_isi, l.status_acc,
            CASE WHEN l.status_acc = 'MENUNGGU_ACC'
                   AND s.status_slot = 'DIPESAN'
                   AND EXISTS (
              SELECT 1
              FROM plotting_pembimbing p
              WHERE p.mahasiswa_id = s.mahasiswa_id
                AND p.dosen_id = s.dosen_id
                AND p.status_aktif = 1
            ) THEN 1 ELSE 0 END AS bisa_review
     FROM logbook l
     JOIN slot_bimbingan s ON s.slot_id = l.slot_id
     JOIN \`user\` m ON m.user_id = s.mahasiswa_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY l.tanggal_isi DESC, l.logbook_id DESC`,
    values,
  );
  return rows.map((row) => ({ ...row, bisa_review: Number(row.bisa_review) === 1 }));
}

async function review(dosenIdInput, logbookIdInput, body) {
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const logbookId = parseId(logbookIdInput, 'logbook_id');
  const input = validateReviewInput(body);

  await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT l.logbook_id, l.status_acc, s.slot_id, s.mahasiswa_id,
              s.dosen_id, s.status_slot
       FROM logbook l
       JOIN slot_bimbingan s ON s.slot_id = l.slot_id
       WHERE l.logbook_id = ?
       FOR UPDATE`,
      [logbookId],
    );
    const logbook = rows[0];
    if (!logbook) {
      throw new AppError(404, 'LOGBOOK_NOT_FOUND', 'Logbook tidak ditemukan.');
    }
    if (Number(logbook.dosen_id) !== dosenId) {
      throw new AppError(403, 'LOGBOOK_NOT_OWNED_BY_DOSEN', 'Logbook ini bukan milik slot bimbingan kamu.');
    }

    const [plottingRows] = await connection.execute(
      `SELECT plotting_id
       FROM plotting_pembimbing
       WHERE mahasiswa_id = ? AND dosen_id = ? AND status_aktif = 1
       LIMIT 1
       FOR UPDATE`,
      [logbook.mahasiswa_id, dosenId],
    );
    if (plottingRows.length === 0) {
      throw new AppError(403, 'NOT_ACTIVE_SUPERVISOR', 'Dosen lama tidak dapat meng-ACC atau memberi revisi pada logbook setelah mahasiswa pindah pembimbing.');
    }
    if (logbook.status_slot !== 'DIPESAN') {
      throw new AppError(409, 'SLOT_NOT_BOOKED', 'Logbook hanya dapat ditinjau selama slot berstatus DIPESAN.');
    }
    if (logbook.status_acc !== 'MENUNGGU_ACC') {
      throw new AppError(409, 'LOGBOOK_ALREADY_REVIEWED', 'Logbook ini sudah ditinjau dan tidak sedang menunggu ACC.');
    }

    const [result] = await connection.execute(
      `UPDATE logbook
       SET status_acc = ?, catatan_dosen = ?
       WHERE logbook_id = ? AND status_acc = 'MENUNGGU_ACC'`,
      [input.status_acc, input.catatan_dosen, logbookId],
    );
    if (result.affectedRows !== 1) {
      throw new AppError(409, 'LOGBOOK_CHANGED', 'Status logbook berubah; muat ulang data lalu coba kembali.');
    }

    if (input.status_acc === 'ACC') {
      const [slotResult] = await connection.execute(
        `UPDATE slot_bimbingan
         SET status_slot = 'SELESAI'
         WHERE slot_id = ? AND dosen_id = ? AND status_slot = 'DIPESAN'`,
        [logbook.slot_id, dosenId],
      );
      if (slotResult.affectedRows !== 1) {
        throw new AppError(409, 'SLOT_CHANGED', 'Status slot berubah; peninjauan dibatalkan.');
      }
    }
  });

  return getById(logbookId);
}

module.exports = { create, resubmit, listForStudent, listForSupervisor, review };
