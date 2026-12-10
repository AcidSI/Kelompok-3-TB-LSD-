require('dotenv').config();

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const app = require('../src/app');
const { pool, withTransaction } = require('../src/config/database');
const slotService = require('../src/services/slotService');

function localDateTime(minutesAhead) {
  const date = new Date(Date.now() + minutesAhead * 60 * 1000);
  date.setSeconds(0, 0);
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

async function main() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error('API end-to-end checks are restricted to NODE_ENV=development.');
  }
  if (!process.env.SEED_DEMO_PASSWORD) {
    throw new Error('Set SEED_DEMO_PASSWORD and run npm run db:seed first.');
  }

  const suffix = crypto.randomBytes(8).toString('hex');
  const studentEmail = `api-e2e-${suffix}@temudosen.test`;
  const studentNim = String(BigInt(`0x${suffix}`) % 10000000000n).padStart(10, '0');
  const slotIds = new Set();
  let studentId;

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    instance.once('error', reject);
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function request(path, method = 'GET', body, token) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await response.text();
    return {
      status: response.status,
      body: text ? JSON.parse(text) : null,
    };
  }

  async function createSlot(token, minutesAhead) {
    for (let offset = 0; offset < 15; offset += 1) {
      const waktuMulai = localDateTime(minutesAhead + offset);
      const result = await request('/dosen/slot', 'POST', { waktu_mulai: waktuMulai }, token);
      if (result.status === 201) {
        const slot = result.body.data;
        slotIds.add(slot.slot_id);
        return { ...slot, waktu_mulai_input: waktuMulai };
      }
      if (result.status !== 409 || result.body.kode !== 'SLOT_TIME_CONFLICT') {
        assert.fail(`Create slot failed: HTTP ${result.status} ${result.body.pesan}`);
      }
    }
    assert.fail('Unable to find an unused time for the test slot.');
  }

  async function bookSlot(token, slotId) {
    const result = await request(`/mahasiswa/slot/${slotId}/booking`, 'POST', undefined, token);
    assert.equal(result.status, 200, `Booking slot ${slotId}`);
    return result.body.data;
  }

  async function setSlotStartInPast(slotId, minutesAgo) {
    assert.ok(Number.isInteger(minutesAgo) && minutesAgo > 0);
    await pool.execute(
      `UPDATE slot_bimbingan
       SET waktu_mulai = DATE_SUB(NOW(), INTERVAL ${minutesAgo} MINUTE)
       WHERE slot_id = ?`,
      [slotId],
    );
  }

  async function cleanup() {
    await withTransaction(async (connection) => {
      const [users] = await connection.execute(
        'SELECT user_id FROM `user` WHERE email = ? LIMIT 1 FOR UPDATE',
        [studentEmail],
      );
      const id = users[0] && users[0].user_id;
      if (!id) {
        return;
      }

      const [studentSlots] = await connection.execute(
        'SELECT slot_id FROM slot_bimbingan WHERE mahasiswa_id = ? FOR UPDATE',
        [id],
      );
      const allSlotIds = Array.from(new Set([
        ...studentSlots.map((slot) => slot.slot_id),
        ...slotIds,
      ]));
      if (allSlotIds.length > 0) {
        const placeholders = allSlotIds.map(() => '?').join(', ');
        await connection.execute(
          `DELETE FROM logbook WHERE slot_id IN (${placeholders})`,
          allSlotIds,
        );
        await connection.execute(
          `DELETE FROM slot_bimbingan WHERE slot_id IN (${placeholders})`,
          allSlotIds,
        );
      }
      await connection.execute(
        'DELETE FROM validasi_kelayakan WHERE mahasiswa_id = ?',
        [id],
      );
      await connection.execute(
        'DELETE FROM plotting_pembimbing WHERE mahasiswa_id = ?',
        [id],
      );
      await connection.execute(
        'DELETE FROM `user` WHERE user_id = ?',
        [id],
      );
    });
  }

  try {
    const password = process.env.SEED_DEMO_PASSWORD;
    const login = async (email, passwordValue = password) => {
      const result = await request('/auth/login', 'POST', {
        email,
        password: passwordValue,
      });
      assert.equal(result.status, 200, `Demo login failed for ${email}.`);
      return result.body.data;
    };

    const health = await request('/health');
    assert.equal(health.status, 200, 'Health endpoint');
    const unauthenticated = await request('/admin/users');
    assert.equal(unauthenticated.status, 401, 'Protected endpoint requires a token');

    const invalidLogin = await request('/auth/login', 'POST', {
      email: 'admin@temudosen.test',
      password: `${password}-wrong`,
    });
    assert.equal(invalidLogin.status, 401, 'Invalid login is rejected');

    const admin = await login('admin@temudosen.test');
    const budi = await login('budi@temudosen.test');
    const siti = await login('siti@temudosen.test');
    const prodi = await login('prodi@temudosen.test');

    const studentCreate = await request('/admin/users', 'POST', {
      nama: 'Mahasiswa Pengujian API',
      email: studentEmail,
      role: 'MAHASISWA',
      no_identitas: studentNim,
      password,
    }, admin.token);
    assert.equal(studentCreate.status, 201, 'Admin creates an integration-test student');
    studentId = studentCreate.body.data.user_id;
    const student = await login(studentEmail);

    const unassignedStudents = await request(
      '/admin/plotting/belum-diplot',
      'GET',
      undefined,
      admin.token,
    );
    assert.equal(unassignedStudents.status, 200);
    assert.ok(unassignedStudents.body.data.some((item) => item.user_id === studentId));

    const wrongRole = await request('/admin/users', 'GET', undefined, student.token);
    assert.equal(wrongRole.status, 403, 'Non-admin cannot access Admin endpoint');
    const immutableRole = await request(`/admin/users/${studentId}`, 'PUT', {
      nama: 'Mahasiswa Pengujian API',
      email: studentEmail,
      no_identitas: studentNim,
      role: 'DOSEN',
    }, admin.token);
    assert.equal(immutableRole.status, 400, 'Account role cannot be changed');

    const today = new Date();
    const tanggalPenetapan = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const plotting = await request('/admin/plotting', 'POST', {
      mahasiswa_id: studentId,
      dosen_id: budi.user.user_id,
      tanggal_penetapan: tanggalPenetapan,
    }, admin.token);
    assert.equal(plotting.status, 201, 'Admin creates the first supervisor assignment');
    const afterPlotting = await request(
      '/admin/plotting/belum-diplot',
      'GET',
      undefined,
      admin.token,
    );
    assert.ok(!afterPlotting.body.data.some((item) => item.user_id === studentId));

    const duplicatePlotting = await request('/admin/plotting', 'POST', {
      mahasiswa_id: studentId,
      dosen_id: budi.user.user_id,
      tanggal_penetapan: tanggalPenetapan,
    }, admin.token);
    assert.equal(duplicatePlotting.status, 409, 'Duplicate active plotting is rejected');

    const primarySlot = await createSlot(budi.token, 240);
    const duplicateSlot = await request('/dosen/slot', 'POST', {
      waktu_mulai: primarySlot.waktu_mulai_input,
    }, budi.token);
    assert.equal(duplicateSlot.status, 409, 'Duplicate active slot time is rejected');

    const visibleSlots = await request('/mahasiswa/slot', 'GET', undefined, student.token);
    assert.equal(visibleSlots.status, 200, 'Student can list available slots');
    assert.ok(visibleSlots.body.data.some((slot) => slot.slot_id === primarySlot.slot_id));

    const raceResults = await Promise.all(
      Array.from({ length: 12 }, () => request(
        `/mahasiswa/slot/${primarySlot.slot_id}/booking`,
        'POST',
        undefined,
        student.token,
      )),
    );
    assert.equal(raceResults.filter((result) => result.status === 200).length, 1);
    assert.equal(raceResults.filter((result) => result.status === 409).length, 11);

    const bookedSessions = await request('/mahasiswa/sesi', 'GET', undefined, student.token);
    assert.equal(bookedSessions.status, 200);
    assert.equal(
      bookedSessions.body.data.find((item) => item.slot_id === primarySlot.slot_id).status_slot,
      'DIPESAN',
    );
    assert.equal(
      bookedSessions.body.data.find((item) => item.slot_id === primarySlot.slot_id).mahasiswa_id,
      studentId,
      'Booked sessions include the student ID required by the frontend history filter',
    );

    const lateSlot = await createSlot(budi.token, 540);
    await bookSlot(student.token, lateSlot.slot_id);
    await setSlotStartInPast(lateSlot.slot_id, 24 * 60 + 1);
    const lateLogbook = await request('/mahasiswa/logbook', 'POST', {
      slot_id: lateSlot.slot_id,
      catatan_revisi: 'Logbook terlambat untuk pengujian.',
    }, student.token);
    assert.equal(lateLogbook.status, 409, 'Logbook submission is rejected after the 24-hour deadline');
    assert.equal(lateLogbook.body.kode, 'LOGBOOK_DEADLINE_PASSED');

    const beforeStart = await request('/mahasiswa/logbook', 'POST', {
      slot_id: primarySlot.slot_id,
      catatan_revisi: 'Catatan untuk pengujian.',
    }, student.token);
    assert.equal(beforeStart.status, 400, 'Logbook cannot be submitted before session start');
    await setSlotStartInPast(primarySlot.slot_id, 5);

    const createdLogbook = await request('/mahasiswa/logbook', 'POST', {
      slot_id: primarySlot.slot_id,
      catatan_revisi: 'Catatan bimbingan untuk pengujian.',
      tautan_draf: 'https://example.test/draf',
    }, student.token);
    assert.equal(createdLogbook.status, 201, 'Student submits a logbook after session starts');
    const logbookId = createdLogbook.body.data.logbook_id;
    const ownLogbooks = await request('/mahasiswa/logbook', 'GET', undefined, student.token);
    assert.equal(ownLogbooks.status, 200);
    assert.ok(ownLogbooks.body.data.some((item) => item.logbook_id === logbookId));

    const duplicateLogbook = await request('/mahasiswa/logbook', 'POST', {
      slot_id: primarySlot.slot_id,
      catatan_revisi: 'Duplikat.',
    }, student.token);
    assert.equal(duplicateLogbook.status, 409, 'One slot cannot have duplicate logbooks');

    const pendingLogbooks = await request(
      '/dosen/logbook?status_acc=MENUNGGU_ACC',
      'GET',
      undefined,
      budi.token,
    );
    assert.equal(pendingLogbooks.status, 200, 'Supervisor can list pending logbooks');
    assert.equal(
      pendingLogbooks.body.data.find((item) => item.logbook_id === logbookId).bisa_review,
      true,
    );

    const revision = await request(`/dosen/logbook/${logbookId}/review`, 'PATCH', {
      status_acc: 'REVISI',
      catatan_dosen: 'Mohon perbaiki catatan pengujian.',
    }, budi.token);
    assert.equal(revision.status, 200);
    assert.equal(revision.body.data.status_acc, 'REVISI');

    const resubmission = await request(`/mahasiswa/logbook/${logbookId}`, 'PUT', {
      catatan_revisi: 'Catatan sudah diperbaiki.',
    }, student.token);
    assert.equal(resubmission.status, 200);
    assert.equal(resubmission.body.data.status_acc, 'MENUNGGU_ACC');
    assert.equal(resubmission.body.data.catatan_dosen, null);

    const approval = await request(`/dosen/logbook/${logbookId}/review`, 'PATCH', {
      status_acc: 'ACC',
    }, budi.token);
    assert.equal(approval.status, 200);
    assert.equal(approval.body.data.status_acc, 'ACC');
    const approvedLogbooks = await request(
      '/dosen/logbook?status_acc=ACC',
      'GET',
      undefined,
      budi.token,
    );
    assert.equal(
      approvedLogbooks.body.data.find((item) => item.logbook_id === logbookId).bisa_review,
      false,
    );

    const tooLateSlot = await createSlot(budi.token, 90);
    await bookSlot(student.token, tooLateSlot.slot_id);
    const tooLateCancellation = await request(
      `/dosen/slot/${tooLateSlot.slot_id}/batal`,
      'PATCH',
      {},
      budi.token,
    );
    assert.equal(tooLateCancellation.status, 400, 'Cancellation inside two hours is rejected');

    const cancelledSlot = await createSlot(budi.token, 300);
    await bookSlot(student.token, cancelledSlot.slot_id);
    const cancellation = await request(
      `/dosen/slot/${cancelledSlot.slot_id}/batal`,
      'PATCH',
      {},
      budi.token,
    );
    assert.equal(cancellation.status, 200);
    assert.equal(cancellation.body.data.status_slot, 'DIBATALKAN');
    const notifications = await request('/mahasiswa/notifikasi', 'GET', undefined, student.token);
    assert.ok(notifications.body.data.some((item) => item.slot_id === cancelledSlot.slot_id));

    const noShowSlot = await createSlot(budi.token, 360);
    await bookSlot(student.token, noShowSlot.slot_id);
    await setSlotStartInPast(noShowSlot.slot_id, 10);
    const noShow = await request(
      `/dosen/slot/${noShowSlot.slot_id}/tidak-hadir`,
      'PATCH',
      {},
      budi.token,
    );
    assert.equal(noShow.status, 200);
    assert.equal(noShow.body.data.status_slot, 'TIDAK_HADIR');

    const oldSupervisorSlot = await createSlot(budi.token, 420);
    await bookSlot(student.token, oldSupervisorSlot.slot_id);
    await setSlotStartInPast(oldSupervisorSlot.slot_id, 20);
    const oldSupervisorLogbook = await request('/mahasiswa/logbook', 'POST', {
      slot_id: oldSupervisorSlot.slot_id,
      catatan_revisi: 'Logbook sebelum pindah pembimbing.',
    }, student.token);
    assert.equal(oldSupervisorLogbook.status, 201);

    const movedPlotting = await request(
      `/admin/plotting/${studentId}/pindah`,
      'POST',
      { dosen_id: siti.user.user_id, tanggal_penetapan: tanggalPenetapan },
      admin.token,
    );
    assert.equal(movedPlotting.status, 200, 'Admin moves the student to another supervisor');

    const oldReview = await request(
      `/dosen/logbook/${oldSupervisorLogbook.body.data.logbook_id}/review`,
      'PATCH',
      { status_acc: 'ACC' },
      budi.token,
    );
    assert.equal(oldReview.status, 403, 'Former supervisor cannot review a pending logbook');
    const oldSupervisorList = await request(
      '/dosen/logbook?status_acc=MENUNGGU_ACC',
      'GET',
      undefined,
      budi.token,
    );
    assert.equal(
      oldSupervisorList.body.data.find((item) => item.logbook_id === oldSupervisorLogbook.body.data.logbook_id).bisa_review,
      false,
    );

    const newSupervisorSlot = await createSlot(siti.token, 480);
    const movedStudentSlots = await request('/mahasiswa/slot', 'GET', undefined, student.token);
    assert.ok(movedStudentSlots.body.data.some((slot) => slot.slot_id === newSupervisorSlot.slot_id));
    assert.ok(movedStudentSlots.body.data.every((slot) => slot.dosen_id === siti.user.user_id));

    const progress = await request('/mahasiswa/progres', 'GET', undefined, student.token);
    assert.equal(progress.status, 200);
    assert.equal(Number(progress.body.data.total_logbook_acc), 1);

    const recap = await request(
      `/prodi/rekap?dosen_id=${siti.user.user_id}&status_validasi_prodi=BELUM_LAYAK`,
      'GET',
      undefined,
      prodi.token,
    );
    assert.equal(recap.status, 200);
    assert.ok(recap.body.data.some((item) => item.mahasiswa_id === studentId));

    const detail = await request(`/prodi/mahasiswa/${studentId}`, 'GET', undefined, prodi.token);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.data.riwayat_logbook.length, 2);

    const prematureValidation = await request(`/prodi/validasi/${studentId}`, 'PUT', {
      status_layak: 'LAYAK_SIDANG',
    }, prodi.token);
    assert.equal(prematureValidation.status, 409, 'Prodi cannot validate below eight ACC logbooks');
    assert.equal(prematureValidation.body.kode, 'INSUFFICIENT_LOGBOOK_ACC');
    const notEligible = await request(`/prodi/validasi/${studentId}`, 'PUT', {
      status_layak: 'BELUM_LAYAK',
    }, prodi.token);
    assert.equal(notEligible.status, 200, 'BELUM_LAYAK is allowed below the threshold');

    const prodiForbidden = await request('/prodi/rekap', 'GET', undefined, budi.token);
    assert.equal(prodiForbidden.status, 403, 'Dosen cannot access Prodi endpoints');

    const deactivateStudent = await request(
      `/admin/users/${studentId}/status`,
      'PATCH',
      { status_aktif: 0 },
      admin.token,
    );
    assert.equal(deactivateStudent.status, 200);
    const inactiveToken = await request('/mahasiswa/progres', 'GET', undefined, student.token);
    assert.equal(inactiveToken.status, 401, 'Deactivated accounts cannot keep using old tokens');

    console.log('API end-to-end checks passed: auth, admin, plotting, slot race, logbook, no-show, Prodi, and RBAC.');
  } finally {
    try {
      await cleanup();
    } finally {
      await new Promise((resolve) => server.close(resolve));
      await pool.end();
    }
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exitCode = 1;
});
