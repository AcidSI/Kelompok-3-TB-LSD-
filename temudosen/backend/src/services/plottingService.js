const { pool, withTransaction } = require('../config/database');
const AppError = require('../lib/errors');
const { parseId, validateDate } = require('../lib/validators');

const plottingSelect = `SELECT
    p.plotting_id,
    p.mahasiswa_id,
    m.nama AS nama_mahasiswa,
    m.no_identitas AS nim,
    p.dosen_id,
    d.nama AS nama_dosen,
    d.no_identitas AS nip,
    p.tanggal_penetapan,
    p.status_aktif
  FROM plotting_pembimbing p
  JOIN \`user\` m ON m.user_id = p.mahasiswa_id
  JOIN \`user\` d ON d.user_id = p.dosen_id`;

async function assertActors(connection, mahasiswaId, dosenId) {
  if (mahasiswaId === dosenId) {
    throw new AppError(400, 'INVALID_PLOTTING', 'Mahasiswa dan dosen pembimbing harus merupakan akun berbeda.');
  }

  const [rows] = await connection.execute(
    `SELECT user_id, role, status_aktif
     FROM \`user\`
     WHERE user_id IN (?, ?)
     ORDER BY user_id
     FOR UPDATE`,
    [mahasiswaId, dosenId],
  );
  const mahasiswa = rows.find((row) => row.user_id === mahasiswaId);
  const dosen = rows.find((row) => row.user_id === dosenId);

  if (!mahasiswa || !dosen) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Akun mahasiswa atau dosen tidak ditemukan.');
  }
  if (mahasiswa.role !== 'MAHASISWA' || dosen.role !== 'DOSEN') {
    throw new AppError(422, 'ROLE_MISMATCH', 'Plotting harus menghubungkan akun MAHASISWA dengan DOSEN.');
  }
  if (Number(mahasiswa.status_aktif) !== 1 || Number(dosen.status_aktif) !== 1) {
    throw new AppError(409, 'INACTIVE_ACCOUNT', 'Plotting hanya dapat memakai akun yang aktif.');
  }
}

async function listActive() {
  const [rows] = await pool.execute(
    `${plottingSelect}
     WHERE p.status_aktif = 1
     ORDER BY m.nama, d.nama`,
  );
  return rows;
}

async function listHistory() {
  const [rows] = await pool.execute(
    `${plottingSelect}
     WHERE p.status_aktif = 0
     ORDER BY p.tanggal_penetapan DESC, p.plotting_id DESC`,
  );
  return rows;
}

async function listUnassignedStudents() {
  const [rows] = await pool.execute(
    `SELECT m.user_id, m.nama, m.email, m.no_identitas AS nim
     FROM \`user\` m
     WHERE m.role = 'MAHASISWA'
       AND m.status_aktif = 1
       AND NOT EXISTS (
         SELECT 1
         FROM plotting_pembimbing p
         WHERE p.mahasiswa_id = m.user_id AND p.status_aktif = 1
       )
     ORDER BY m.nama, m.user_id`,
  );
  return rows;
}

async function create(mahasiswaIdInput, dosenIdInput, dateInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const date = validateDate(dateInput);

  const plottingId = await withTransaction(async (connection) => {
    await assertActors(connection, mahasiswaId, dosenId);

    const [activeRows] = await connection.execute(
      `SELECT plotting_id
       FROM plotting_pembimbing
       WHERE mahasiswa_id = ? AND status_aktif = 1
       FOR UPDATE`,
      [mahasiswaId],
    );
    if (activeRows.length > 0) {
      throw new AppError(409, 'ACTIVE_PLOTTING_EXISTS', 'Mahasiswa sudah memiliki dosen pembimbing aktif.');
    }

    const [result] = await connection.execute(
      `INSERT INTO plotting_pembimbing
         (mahasiswa_id, dosen_id, tanggal_penetapan, status_aktif)
       VALUES (?, ?, ?, 1)`,
      [mahasiswaId, dosenId, date],
    );
    return result.insertId;
  });

  return getById(plottingId);
}

async function move(mahasiswaIdInput, dosenIdInput, dateInput) {
  const mahasiswaId = parseId(mahasiswaIdInput, 'mahasiswa_id');
  const dosenId = parseId(dosenIdInput, 'dosen_id');
  const date = validateDate(dateInput);

  const plottingId = await withTransaction(async (connection) => {
    await assertActors(connection, mahasiswaId, dosenId);

    const [activeRows] = await connection.execute(
      `SELECT plotting_id, dosen_id
       FROM plotting_pembimbing
       WHERE mahasiswa_id = ? AND status_aktif = 1
       FOR UPDATE`,
      [mahasiswaId],
    );
    const activePlotting = activeRows[0];

    if (!activePlotting) {
      throw new AppError(409, 'ACTIVE_PLOTTING_NOT_FOUND', 'Mahasiswa belum memiliki plotting aktif untuk dipindahkan.');
    }
    if (activePlotting.dosen_id === dosenId) {
      throw new AppError(409, 'SAME_SUPERVISOR', 'Dosen tersebut sudah menjadi pembimbing aktif mahasiswa.');
    }

    const [updateResult] = await connection.execute(
      `UPDATE plotting_pembimbing
       SET status_aktif = 0
       WHERE plotting_id = ? AND status_aktif = 1`,
      [activePlotting.plotting_id],
    );
    if (updateResult.affectedRows !== 1) {
      throw new AppError(409, 'PLOTTING_CHANGED', 'Plotting aktif berubah; muat ulang data lalu coba kembali.');
    }

    const [insertResult] = await connection.execute(
      `INSERT INTO plotting_pembimbing
         (mahasiswa_id, dosen_id, tanggal_penetapan, status_aktif)
       VALUES (?, ?, ?, 1)`,
      [mahasiswaId, dosenId, date],
    );
    return insertResult.insertId;
  });

  return getById(plottingId);
}

async function getById(plottingId) {
  const [rows] = await pool.execute(
    `${plottingSelect} WHERE p.plotting_id = ? LIMIT 1`,
    [plottingId],
  );
  return rows[0] || null;
}

module.exports = { listActive, listHistory, listUnassignedStudents, create, move };
