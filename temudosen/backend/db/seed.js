require('dotenv').config();

const bcrypt = require('bcrypt');
const env = require('../src/config/env');
const { pool, withTransaction } = require('../src/config/database');

const demoUsers = [
  {
    nama: 'Admin Akademik',
    email: 'admin@temudosen.test',
    role: 'ADMIN',
    no_identitas: null,
  },
  {
    nama: 'Dr. Budi Santoso, M.Kom.',
    email: 'budi@temudosen.test',
    role: 'DOSEN',
    no_identitas: '198001012005011001',
  },
  {
    nama: 'Dr. Siti Rahma, M.T.',
    email: 'siti@temudosen.test',
    role: 'DOSEN',
    no_identitas: '198203152006042002',
  },
  {
    nama: 'Koordinator Prodi SI',
    email: 'prodi@temudosen.test',
    role: 'PRODI',
    no_identitas: '197905202003121003',
  },
  {
    nama: 'Andi Pratama',
    email: 'andi@temudosen.test',
    role: 'MAHASISWA',
    no_identitas: '2211521001',
  },
  {
    nama: 'Dina Lestari',
    email: 'dina@temudosen.test',
    role: 'MAHASISWA',
    no_identitas: '2211521002',
  },
  {
    nama: 'Rafi Hidayat',
    email: 'rafi@temudosen.test',
    role: 'MAHASISWA',
    no_identitas: '2211521003',
  },
];

async function getOrCreateUser(connection, user, passwordHash) {
  const [existingRows] = await connection.execute(
    'SELECT user_id, role, no_identitas FROM `user` WHERE email = ? LIMIT 1 FOR UPDATE',
    [user.email],
  );
  const existing = existingRows[0];

  if (existing) {
    if (existing.role !== user.role || existing.no_identitas !== user.no_identitas) {
      throw new Error(`Seed account ${user.email} conflicts with an existing account.`);
    }
    return existing.user_id;
  }

  if (user.no_identitas !== null) {
    const [identityRows] = await connection.execute(
      'SELECT user_id FROM `user` WHERE no_identitas = ? LIMIT 1 FOR UPDATE',
      [user.no_identitas],
    );
    if (identityRows.length > 0) {
      throw new Error(`Seed identity for ${user.email} is already assigned.`);
    }
  }

  const [result] = await connection.execute(
    `INSERT INTO \`user\` (nama, email, password_hash, role, no_identitas)
     VALUES (?, ?, ?, ?, ?)`,
    [user.nama, user.email, passwordHash, user.role, user.no_identitas],
  );

  return result.insertId;
}

async function ensureActivePlotting(connection, mahasiswaId, dosenId, date) {
  const [rows] = await connection.execute(
    `SELECT plotting_id
     FROM plotting_pembimbing
     WHERE mahasiswa_id = ? AND status_aktif = 1
     LIMIT 1
     FOR UPDATE`,
    [mahasiswaId],
  );
  if (rows.length === 0) {
    await connection.execute(
      `INSERT INTO plotting_pembimbing
         (mahasiswa_id, dosen_id, tanggal_penetapan, status_aktif)
       VALUES (?, ?, ?, 1)`,
      [mahasiswaId, dosenId, date],
    );
  }
}

function dateTimeDaysAgo(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(10, 0, 0, 0);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

async function findDemoSlotTime(connection, dosenId, daysAgo) {
  for (let offset = 0; offset < 366; offset += 1) {
    const waktuMulai = dateTimeDaysAgo(daysAgo + offset);
    const [rows] = await connection.execute(
      `SELECT slot_id
       FROM slot_bimbingan
       WHERE dosen_id = ? AND waktu_mulai = ? AND status_slot <> 'DIBATALKAN'
       LIMIT 1`,
      [dosenId, waktuMulai],
    );
    if (rows.length === 0) {
      return waktuMulai;
    }
  }
  throw new Error(`Unable to find an unused demo slot time for supervisor ${dosenId}.`);
}

async function ensureDemoLogbookHistory(connection, mahasiswaId, dosenId, options) {
  const [existingRows] = await connection.execute(
    `SELECT l.catatan_revisi
     FROM logbook l
     JOIN slot_bimbingan s ON s.slot_id = l.slot_id
     WHERE s.mahasiswa_id = ? AND s.dosen_id = ?
       AND l.catatan_revisi LIKE 'Catatan bimbingan demo ke-%'
     FOR UPDATE`,
    [mahasiswaId, dosenId],
  );
  const existingDemoIndexes = new Set(
    existingRows
      .map(({ catatan_revisi }) => {
        const match = /^Catatan bimbingan demo ke-(\d+)\.$/.exec(catatan_revisi);
        return match ? Number(match[1]) : null;
      })
      .filter((index) => Number.isInteger(index) && index >= 1 && index <= options.total),
  );
  let createdCount = 0;

  for (let index = 0; index < options.total; index += 1) {
    if (existingDemoIndexes.has(index + 1)) {
      continue;
    }

    const waktuMulai = await findDemoSlotTime(
      connection,
      dosenId,
      options.daysAgo + ((options.total - 1 - index) * 2),
    );
    const statusAcc = index < options.approved ? 'ACC' : 'REVISI';
    const statusSlot = statusAcc === 'ACC' ? 'SELESAI' : 'DIPESAN';
    const [slotResult] = await connection.execute(
      `INSERT INTO slot_bimbingan (dosen_id, mahasiswa_id, waktu_mulai, status_slot)
       VALUES (?, ?, ?, ?)`,
      [dosenId, mahasiswaId, waktuMulai, statusSlot],
    );
    await connection.execute(
      `INSERT INTO logbook
         (slot_id, catatan_revisi, catatan_dosen, status_acc, tanggal_isi)
       VALUES (?, ?, ?, ?, ?)`,
      [
        slotResult.insertId,
        `Catatan bimbingan demo ke-${index + 1}.`,
        statusAcc === 'REVISI' ? 'Mohon lengkapi bagian pembahasan.' : null,
        statusAcc,
        waktuMulai,
      ],
    );
    createdCount += 1;
  }

  return createdCount;
}

async function seed() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Development seed is only allowed when NODE_ENV=development.');
  }

  const password = process.env.SEED_DEMO_PASSWORD;
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') < 8) {
    throw new Error('SEED_DEMO_PASSWORD must contain at least 8 bytes.');
  }

  const hashes = await Promise.all(
    demoUsers.map(() => bcrypt.hash(password, env.bcryptRounds)),
  );
  const userIds = new Map();
  let demoLogbooks = 0;

  await withTransaction(async (connection) => {
    for (let index = 0; index < demoUsers.length; index += 1) {
      const user = demoUsers[index];
      userIds.set(user.email, await getOrCreateUser(connection, user, hashes[index]));
    }

    await ensureActivePlotting(
      connection,
      userIds.get('andi@temudosen.test'),
      userIds.get('budi@temudosen.test'),
      '2026-08-10',
    );
    await ensureActivePlotting(
      connection,
      userIds.get('dina@temudosen.test'),
      userIds.get('budi@temudosen.test'),
      '2026-08-10',
    );
    await ensureActivePlotting(
      connection,
      userIds.get('rafi@temudosen.test'),
      userIds.get('siti@temudosen.test'),
      '2026-09-01',
    );

    demoLogbooks += await ensureDemoLogbookHistory(
      connection,
      userIds.get('andi@temudosen.test'),
      userIds.get('budi@temudosen.test'),
      { total: 8, approved: 8, daysAgo: 60 },
    );
    demoLogbooks += await ensureDemoLogbookHistory(
      connection,
      userIds.get('dina@temudosen.test'),
      userIds.get('budi@temudosen.test'),
      { total: 3, approved: 2, daysAgo: 20 },
    );
    demoLogbooks += await ensureDemoLogbookHistory(
      connection,
      userIds.get('rafi@temudosen.test'),
      userIds.get('siti@temudosen.test'),
      { total: 8, approved: 8, daysAgo: 60 },
    );
  });

  console.info(`Seeded ${demoUsers.length} development accounts.`);
  console.info(`Created ${demoLogbooks} demo logbooks where no student booking history existed.`);
}

if (require.main === module) {
  seed()
    .catch((error) => {
      console.error('Unable to seed development accounts', {
        name: error.name,
        code: error.code,
        message: error.message,
      });
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}

module.exports = { ensureDemoLogbookHistory };
