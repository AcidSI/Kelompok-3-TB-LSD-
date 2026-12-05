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
  });

  console.info(`Seeded ${demoUsers.length} development accounts.`);
}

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
