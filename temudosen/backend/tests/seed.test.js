require('dotenv').config();

const assert = require('node:assert/strict');
const test = require('node:test');
const { ensureDemoLogbookHistory } = require('../db/seed');

test('fills missing demo logbooks without duplicating existing entries', async () => {
  const demoNotes = ['Catatan bimbingan demo ke-1.'];
  let nextSlotId = 20;

  const connection = {
    async execute(sql, params) {
      if (sql.includes('SELECT l.catatan_revisi')) {
        return [demoNotes.map((catatan_revisi) => ({ catatan_revisi }))];
      }
      if (sql.includes('WHERE dosen_id = ? AND waktu_mulai = ?')) {
        return [[]];
      }
      if (sql.includes('INSERT INTO slot_bimbingan')) {
        return [{ insertId: nextSlotId++ }];
      }
      if (sql.includes('INSERT INTO logbook')) {
        demoNotes.push(params[1]);
        return [{ affectedRows: 1 }];
      }
      assert.fail(`Unexpected SQL in seed test: ${sql}`);
    },
  };
  const options = { total: 3, approved: 2, daysAgo: 20 };

  assert.equal(await ensureDemoLogbookHistory(connection, 6, 2, options), 2);
  assert.deepEqual(demoNotes, [
    'Catatan bimbingan demo ke-1.',
    'Catatan bimbingan demo ke-2.',
    'Catatan bimbingan demo ke-3.',
  ]);
  assert.equal(await ensureDemoLogbookHistory(connection, 6, 2, options), 0);
});
