require('dotenv').config();

const assert = require('node:assert/strict');
const app = require('../src/app');
const { pool, withTransaction } = require('../src/config/database');

async function main() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('Prodi API checks are restricted to NODE_ENV=development.');
  }
  if (!process.env.SEED_DEMO_PASSWORD) {
    throw new Error('Set SEED_DEMO_PASSWORD before running Prodi API checks.');
  }

  const [accounts] = await pool.execute(
    `SELECT user_id, email
     FROM \`user\`
     WHERE email IN (?, ?, ?)`,
    [
      'prodi@temudosen.test',
      'dina@temudosen.test',
      'rafi@temudosen.test',
    ],
  );
  const ids = new Map(accounts.map((account) => [account.email, account.user_id]));
  for (const email of [
    'prodi@temudosen.test',
    'dina@temudosen.test',
    'rafi@temudosen.test',
  ]) {
    assert.ok(ids.has(email), `Run npm run db:seed first; ${email} is missing.`);
  }

  const [dosenRows] = await pool.execute(
    'SELECT user_id FROM `user` WHERE email = ? LIMIT 1',
    ['budi@temudosen.test'],
  );
  assert.equal(dosenRows.length, 1, 'Run npm run db:seed first; Budi is missing.');
  const dosenId = dosenRows[0].user_id;

  const validationBefore = new Map();
  for (const email of ['dina@temudosen.test', 'rafi@temudosen.test']) {
    const [rows] = await pool.execute(
      `SELECT prodi_id, status_layak, catatan_prodi,
              DATE_FORMAT(tanggal_validasi, '%Y-%m-%d %H:%i:%s') AS tanggal_validasi
       FROM validasi_kelayakan
       WHERE mahasiswa_id = ?
       LIMIT 1`,
      [ids.get(email)],
    );
    validationBefore.set(email, rows[0] || null);
  }

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    instance.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, method, body, token) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, body: await response.json() };
  }

  try {
    const password = process.env.SEED_DEMO_PASSWORD;
    const login = async (email) => {
      const result = await request('/auth/login', 'POST', { email, password });
      assert.equal(result.status, 200, `Demo login failed for ${email}.`);
      return result.body.data.token;
    };

    const unauthenticated = await request('/prodi/rekap', 'GET');
    assert.equal(unauthenticated.status, 401, 'Prodi routes require authentication');

    const prodiToken = await login('prodi@temudosen.test');
    const recap = await request('/prodi/rekap', 'GET', undefined, prodiToken);
    assert.equal(recap.status, 200, 'Prodi recap endpoint');
    const invalidFilter = await request(
      '/prodi/rekap?status_validasi_prodi=UNKNOWN',
      'GET',
      undefined,
      prodiToken,
    );
    assert.equal(invalidFilter.status, 400, 'Invalid recap filters are rejected');

    const rafi = recap.body.data.find((row) => row.nim === '2211521003');
    const dina = recap.body.data.find((row) => row.nim === '2211521002');
    assert.ok(rafi, 'Rafi demo account must appear in Prodi recap.');
    assert.ok(dina, 'Dina demo account must appear in Prodi recap.');
    assert.ok(Number(rafi.total_logbook_acc) >= 8, 'Rafi must have at least 8 ACC logbooks.');
    assert.ok(Number(dina.total_logbook_acc) < 8, 'Dina must have fewer than 8 ACC logbooks.');

    const filtered = await request(
      `/prodi/rekap?dosen_id=${dosenId}&status_validasi_prodi=BELUM_LAYAK`,
      'GET',
      undefined,
      prodiToken,
    );
    assert.equal(filtered.status, 200, 'Filtered Prodi recap');
    assert.ok(filtered.body.data.some((row) => row.mahasiswa_id === dina.mahasiswa_id));

    const detail = await request(
      `/prodi/mahasiswa/${rafi.mahasiswa_id}`,
      'GET',
      undefined,
      prodiToken,
    );
    assert.equal(detail.status, 200, 'Prodi student detail endpoint');
    assert.ok(
      detail.body.data.riwayat_logbook.filter((row) => row.status_acc === 'ACC').length >= 8,
      'Student detail must include the approved logbook history.',
    );

    const approved = await request(
      `/prodi/validasi/${rafi.mahasiswa_id}`,
      'PUT',
      { status_layak: 'LAYAK_SIDANG', catatan_prodi: 'Smoke test Tahap 3' },
      prodiToken,
    );
    assert.equal(approved.status, 200, 'Eligible student validation');
    assert.equal(approved.body.data.status_validasi_prodi, 'LAYAK_SIDANG');

    const rejected = await request(
      `/prodi/validasi/${dina.mahasiswa_id}`,
      'PUT',
      { status_layak: 'LAYAK_SIDANG' },
      prodiToken,
    );
    assert.equal(rejected.status, 409, 'Reject LAYAK_SIDANG below threshold');
    assert.equal(rejected.body.kode, 'INSUFFICIENT_LOGBOOK_ACC');

    const notEligible = await request(
      `/prodi/validasi/${dina.mahasiswa_id}`,
      'PUT',
      { status_layak: 'BELUM_LAYAK' },
      prodiToken,
    );
    assert.equal(notEligible.status, 200, 'BELUM_LAYAK is allowed below threshold');

    const rafiToken = await login('rafi@temudosen.test');
    const progress = await request('/mahasiswa/progres', 'GET', undefined, rafiToken);
    assert.equal(progress.status, 200, 'Student progress endpoint');
    assert.equal(progress.body.data.status_validasi_prodi, 'LAYAK_SIDANG');

    const dosenToken = await login('budi@temudosen.test');
    const forbidden = await request('/prodi/rekap', 'GET', undefined, dosenToken);
    assert.equal(forbidden.status, 403, 'Prodi routes reject other roles');
    console.log('Prodi API checks passed: progress, recap filters, history, RBAC, and eligibility rules.');
  } finally {
    try {
      await withTransaction(async (connection) => {
        for (const email of ['dina@temudosen.test', 'rafi@temudosen.test']) {
          const previous = validationBefore.get(email);
          if (previous) {
            await connection.execute(
              `UPDATE validasi_kelayakan
               SET prodi_id = ?, status_layak = ?, catatan_prodi = ?, tanggal_validasi = ?
               WHERE mahasiswa_id = ?`,
              [
                previous.prodi_id,
                previous.status_layak,
                previous.catatan_prodi,
                previous.tanggal_validasi,
                ids.get(email),
              ],
            );
          } else {
            await connection.execute(
              'DELETE FROM validasi_kelayakan WHERE mahasiswa_id = ?',
              [ids.get(email)],
            );
          }
        }
      });
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await pool.end();
    }
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
