const { pool, withTransaction } = require('../config/database');
const AppError = require('../lib/errors');
const { parseId, validateDateTime, validateSlotStatus } = require('../lib/validators');

const slotFields = `slot_id, dosen_id, mahasiswa_id, waktu_mulai, status_slot`;

async function getById(slotId) {
  const [rows] = await pool.execute(
    `SELECT ${slotFields} FROM slot_bimbingan WHERE slot_id = ? LIMIT 1`,
    [slotId],
  );
  return rows[0] || null;
}

async function countThisWeek(dosenId, executor = pool) {
  const [rows] = await executor.execute(
    `SELECT COUNT(*) AS jumlah
     FROM slot_bimbingan
     WHERE dosen_id = ?
       AND status_slot <> 'DIBATALKAN'
       AND waktu_mulai >= DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY)
       AND waktu_mulai < DATE_ADD(
         DATE_SUB(CURDATE(), INTERVAL WEEKDAY(CURDATE()) DAY),
         INTERVAL 7 DAY
       )`,
    [dosenId],
  );
  return Number(rows[0].jumlah);
}

async function create(dosenIdInput, waktuMulaiInput) {
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const waktuMulai = validateDateTime(waktuMulaiInput);
  let slotId;

  try {
    slotId = await withTransaction(async (connection) => {
      const [timeRows] = await connection.execute(
        'SELECT ? > NOW() AS is_future',
        [waktuMulai],
      );
      if (Number(timeRows[0].is_future) !== 1) {
        throw new AppError(400, 'SLOT_TIME_NOT_FUTURE', 'Waktu slot harus berada di masa depan.');
      }

      const [existingRows] = await connection.execute(
        `SELECT slot_id
         FROM slot_bimbingan
         WHERE dosen_id = ? AND waktu_mulai = ? AND status_slot <> 'DIBATALKAN'
         LIMIT 1`,
        [dosenId, waktuMulai],
      );
      if (existingRows.length > 0) {
        throw new AppError(409, 'SLOT_TIME_CONFLICT', 'Dosen sudah memiliki slot aktif pada waktu tersebut.');
      }

      const [result] = await connection.execute(
        `INSERT INTO slot_bimbingan (dosen_id, waktu_mulai, status_slot)
         VALUES (?, ?, 'TERSEDIA')`,
        [dosenId, waktuMulai],
      );
      return result.insertId;
    });
  } catch (error) {
    if (
      error.code === 'ER_DUP_ENTRY' &&
      error.message.includes('uq_slot_dosen_waktu_aktif')
    ) {
      throw new AppError(409, 'SLOT_TIME_CONFLICT', 'Dosen sudah memiliki slot aktif pada waktu tersebut.');
    }
    throw error;
  }

  const [slot, jumlahSlotMingguIni] = await Promise.all([
    getById(slotId),
    countThisWeek(dosenId),
  ]);
  return {
    data: slot,
    jumlah_slot_minggu_ini: jumlahSlotMingguIni,
    peringatan_kurang_dari_3: jumlahSlotMingguIni < 3,
  };
}

async function listForSupervisor(dosenIdInput, statusInput) {
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const conditions = ['s.dosen_id = ?'];
  const values = [dosenId];

  if (statusInput !== undefined) {
    conditions.push('s.status_slot = ?');
    values.push(validateSlotStatus(statusInput));
  }

  const [rows] = await pool.execute(
    `SELECT s.slot_id, s.dosen_id, s.mahasiswa_id, s.waktu_mulai, s.status_slot,
            m.nama AS nama_mahasiswa, m.no_identitas AS nim
     FROM slot_bimbingan s
     LEFT JOIN \`user\` m ON m.user_id = s.mahasiswa_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY s.waktu_mulai DESC, s.slot_id DESC`,
    values,
  );
  return rows;
}

async function listAvailableForStudent(mahasiswaIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const [plottingRows] = await pool.execute(
    `SELECT p.dosen_id
     FROM plotting_pembimbing p
     JOIN \`user\` d ON d.user_id = p.dosen_id AND d.status_aktif = 1
     WHERE p.mahasiswa_id = ? AND p.status_aktif = 1
     LIMIT 1`,
    [mahasiswaId],
  );

  if (plottingRows.length === 0) {
    throw new AppError(
      409,
      'NO_ACTIVE_SUPERVISOR',
      'Kamu belum memiliki dosen pembimbing aktif. Silakan hubungi Admin.',
    );
  }

  const [rows] = await pool.execute(
    `SELECT s.slot_id, s.dosen_id, d.nama AS nama_dosen, d.no_identitas AS nip,
            s.waktu_mulai, s.status_slot
     FROM slot_bimbingan s
     JOIN \`user\` d ON d.user_id = s.dosen_id
     WHERE s.dosen_id = ?
       AND s.status_slot = 'TERSEDIA'
       AND s.waktu_mulai > NOW()
     ORDER BY s.waktu_mulai, s.slot_id`,
    [plottingRows[0].dosen_id],
  );
  return rows;
}

async function listBookedForStudent(mahasiswaIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const [rows] = await pool.execute(
    `SELECT s.slot_id, s.dosen_id, s.mahasiswa_id, d.nama AS nama_dosen,
            d.no_identitas AS nip, s.waktu_mulai, s.status_slot,
            l.logbook_id, l.status_acc, l.catatan_dosen, l.tautan_draf
     FROM slot_bimbingan s
     JOIN \`user\` d ON d.user_id = s.dosen_id
     LEFT JOIN logbook l ON l.slot_id = s.slot_id
     WHERE s.mahasiswa_id = ?
       AND s.status_slot IN ('DIPESAN', 'SELESAI', 'TIDAK_HADIR')
     ORDER BY
       CASE
         WHEN s.status_slot = 'DIPESAN' AND s.waktu_mulai >= NOW() THEN 0
         ELSE 1
       END,
       CASE
         WHEN s.status_slot = 'DIPESAN' AND s.waktu_mulai >= NOW()
           THEN s.waktu_mulai
         ELSE NULL
       END,
       s.waktu_mulai DESC, s.slot_id DESC`,
    [mahasiswaId],
  );
  return rows;
}

async function book(mahasiswaIdInput, slotIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const slotId = parseId(slotIdInput, 'slot_id');

  await withTransaction(async (connection) => {
    const [plottingRows] = await connection.execute(
      `SELECT dosen_id
       FROM plotting_pembimbing
       WHERE mahasiswa_id = ? AND status_aktif = 1
       LIMIT 1
       FOR UPDATE`,
      [mahasiswaId],
    );
    if (plottingRows.length === 0) {
      throw new AppError(
        409,
        'NO_ACTIVE_SUPERVISOR',
        'Kamu belum memiliki dosen pembimbing aktif. Silakan hubungi Admin.',
      );
    }

    const [slotRows] = await connection.execute(
      `SELECT slot_id, dosen_id, status_slot, (waktu_mulai > NOW()) AS is_future
       FROM slot_bimbingan
       WHERE slot_id = ?
       FOR UPDATE`,
      [slotId],
    );
    const slot = slotRows[0];
    if (!slot) {
      throw new AppError(404, 'SLOT_NOT_FOUND', 'Slot bimbingan tidak ditemukan.');
    }
    if (Number(slot.dosen_id) !== Number(plottingRows[0].dosen_id)) {
      throw new AppError(409, 'SLOT_NOT_AVAILABLE', 'Slot bukan milik dosen pembimbing aktif kamu.');
    }
    if (slot.status_slot !== 'TERSEDIA') {
      throw new AppError(409, 'SLOT_ALREADY_BOOKED', 'Slot sudah dipesan atau tidak tersedia.');
    }
    if (Number(slot.is_future) !== 1) {
      throw new AppError(409, 'SLOT_TIME_PASSED', 'Waktu slot sudah lewat dan tidak dapat dipesan.');
    }

    const [result] = await connection.execute(
      `UPDATE slot_bimbingan
       SET mahasiswa_id = ?, status_slot = 'DIPESAN'
       WHERE slot_id = ? AND dosen_id = ? AND status_slot = 'TERSEDIA'
         AND waktu_mulai > NOW()
         AND EXISTS (
           SELECT 1 FROM plotting_pembimbing p
           WHERE p.mahasiswa_id = ? AND p.dosen_id = slot_bimbingan.dosen_id
             AND p.status_aktif = 1
         )`,
      [mahasiswaId, slotId, plottingRows[0].dosen_id, mahasiswaId],
    );
    if (result.affectedRows !== 1) {
      throw new AppError(409, 'SLOT_ALREADY_BOOKED', 'Slot sudah dipesan mahasiswa lain.');
    }
  });

  return getById(slotId);
}

async function cancel(dosenIdInput, slotIdInput) {
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const slotId = parseId(slotIdInput, 'slot_id');

  await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT slot_id, status_slot, (NOW() <= DATE_SUB(waktu_mulai, INTERVAL 2 HOUR)) AS within_window
       FROM slot_bimbingan
       WHERE slot_id = ? AND dosen_id = ?
       FOR UPDATE`,
      [slotId, dosenId],
    );
    const slot = rows[0];
    if (!slot) {
      throw new AppError(404, 'SLOT_NOT_FOUND', 'Slot bimbingan tidak ditemukan.');
    }
    if (!['TERSEDIA', 'DIPESAN'].includes(slot.status_slot)) {
      throw new AppError(409, 'SLOT_CANNOT_BE_CANCELLED', 'Status slot tidak dapat dibatalkan.');
    }
    if (Number(slot.within_window) !== 1) {
      throw new AppError(400, 'CANCELLATION_TOO_LATE', 'Slot hanya dapat dibatalkan paling lambat 2 jam sebelum dimulai.');
    }

    const [result] = await connection.execute(
      `UPDATE slot_bimbingan
       SET status_slot = 'DIBATALKAN'
       WHERE slot_id = ? AND dosen_id = ?
         AND status_slot IN ('TERSEDIA', 'DIPESAN')
         AND NOW() <= DATE_SUB(waktu_mulai, INTERVAL 2 HOUR)`,
      [slotId, dosenId],
    );
    if (result.affectedRows !== 1) {
      throw new AppError(409, 'SLOT_CHANGED', 'Slot berubah; muat ulang data lalu coba kembali.');
    }
  });

  return getById(slotId);
}

async function markNoShow(dosenIdInput, slotIdInput) {
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const slotId = parseId(slotIdInput, 'slot_id');

  await withTransaction(async (connection) => {
    const [rows] = await connection.execute(
      `SELECT s.slot_id, s.mahasiswa_id, s.status_slot,
              (NOW() >= s.waktu_mulai) AS session_started,
              EXISTS (
                SELECT 1 FROM logbook l WHERE l.slot_id = s.slot_id
              ) AS has_logbook,
              EXISTS (
                SELECT 1 FROM plotting_pembimbing p
                WHERE p.mahasiswa_id = s.mahasiswa_id
                  AND p.dosen_id = s.dosen_id
                  AND p.status_aktif = 1
              ) AS is_active_supervisor
       FROM slot_bimbingan s
       WHERE s.slot_id = ? AND s.dosen_id = ?
       FOR UPDATE`,
      [slotId, dosenId],
    );
    const slot = rows[0];
    if (!slot) {
      throw new AppError(404, 'SLOT_NOT_FOUND', 'Slot bimbingan tidak ditemukan.');
    }
    if (slot.status_slot !== 'DIPESAN') {
      throw new AppError(409, 'SLOT_NOT_BOOKED', 'Hanya slot berstatus DIPESAN yang dapat ditandai tidak hadir.');
    }
    if (Number(slot.session_started) !== 1) {
      throw new AppError(400, 'SESSION_NOT_STARTED', 'Slot belum mulai.');
    }
    if (Number(slot.is_active_supervisor) !== 1) {
      throw new AppError(403, 'NOT_ACTIVE_SUPERVISOR', 'Hanya pembimbing aktif mahasiswa yang dapat menandai tidak hadir.');
    }
    if (Number(slot.has_logbook) === 1) {
      throw new AppError(409, 'LOGBOOK_ALREADY_EXISTS', 'Slot memiliki logbook, sehingga tidak dapat ditandai tidak hadir.');
    }

    const [result] = await connection.execute(
      `UPDATE slot_bimbingan s
       SET s.status_slot = 'TIDAK_HADIR'
       WHERE s.slot_id = ? AND s.dosen_id = ? AND s.status_slot = 'DIPESAN'
         AND NOW() >= s.waktu_mulai
         AND NOT EXISTS (SELECT 1 FROM logbook l WHERE l.slot_id = s.slot_id)
         AND EXISTS (
           SELECT 1 FROM plotting_pembimbing p
           WHERE p.mahasiswa_id = s.mahasiswa_id AND p.dosen_id = s.dosen_id
             AND p.status_aktif = 1
         )`,
      [slotId, dosenId],
    );
    if (result.affectedRows !== 1) {
      throw new AppError(409, 'SLOT_CHANGED', 'Slot berubah; muat ulang data lalu coba kembali.');
    }
  });

  return getById(slotId);
}

async function listNotifications(mahasiswaIdInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const [rows] = await pool.execute(
    `SELECT s.slot_id, s.dosen_id, d.nama AS nama_dosen, s.waktu_mulai, s.status_slot
     FROM slot_bimbingan s
     JOIN \`user\` d ON d.user_id = s.dosen_id
     WHERE s.mahasiswa_id = ? AND s.status_slot = 'DIBATALKAN'
     ORDER BY s.waktu_mulai DESC, s.slot_id DESC`,
    [mahasiswaId],
  );
  return rows;
}

async function markMissedWithoutLogbook() {
  const [result] = await pool.execute(
    `UPDATE slot_bimbingan s
     LEFT JOIN logbook l ON l.slot_id = s.slot_id
     SET s.status_slot = 'TIDAK_HADIR'
     WHERE s.status_slot = 'DIPESAN'
       AND l.logbook_id IS NULL
       AND NOW() > DATE_ADD(s.waktu_mulai, INTERVAL 24 HOUR)`,
  );
  return result.affectedRows;
}

module.exports = {
  create,
  listForSupervisor,
  listAvailableForStudent,
  listBookedForStudent,
  book,
  cancel,
  markNoShow,
  listNotifications,
  markMissedWithoutLogbook,
  countThisWeek,
};
