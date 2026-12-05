const test = require('node:test');
const assert = require('node:assert/strict');
const AppError = require('../src/lib/errors');
const {
  normalizeEmail,
  validateIdentity,
  validateDate,
  validateDateTime,
  validateLogbookInput,
  validateReviewInput,
  validateProdiRecapFilters,
  validateProdiValidationInput,
  validateSlotStatus,
  parseId,
  parseStatus,
} = require('../src/lib/validators');

function assertAppError(action, expectedCode) {
  assert.throws(action, (error) => {
    assert.ok(error instanceof AppError);
    assert.equal(error.code, expectedCode);
    return true;
  });
}

test('normalizes email before persistence and lookup', () => {
  assert.equal(normalizeEmail('  User@Example.Test '), 'user@example.test');
  assertAppError(() => normalizeEmail('not-an-email'), 'INVALID_EMAIL');
});

test('validates role-specific student and staff identity lengths', () => {
  assert.equal(validateIdentity('MAHASISWA', '2211521001'), '2211521001');
  assert.equal(validateIdentity('DOSEN', '198001012005011001'), '198001012005011001');
  assertAppError(() => validateIdentity('MAHASISWA', '123456789'), 'INVALID_IDENTITY');
  assertAppError(() => validateIdentity('PRODI', '19800101200501100A'), 'INVALID_IDENTITY');
});

test('rejects invalid calendar dates and identifiers', () => {
  assert.equal(validateDate('2026-12-05'), '2026-12-05');
  assertAppError(() => validateDate('2026-02-30'), 'INVALID_DATE');
  assert.equal(parseId('17'), 17);
  assertAppError(() => parseId('0'), 'INVALID_ID');
});

test('parses only supported account status values', () => {
  assert.equal(parseStatus(false), 0);
  assert.equal(parseStatus('1'), 1);
  assertAppError(() => parseStatus('active'), 'INVALID_STATUS');
});

test('validates local SQL and datetime-local values for slots', () => {
  assert.equal(validateDateTime('2026-12-06 09:30'), '2026-12-06 09:30:00');
  assert.equal(validateDateTime('2026-12-06T09:30:15'), '2026-12-06 09:30:15');
  assertAppError(() => validateDateTime('2026-02-30 09:30'), 'INVALID_DATETIME');
  assertAppError(() => validateDateTime('2026-12-06T09:30:00Z'), 'INVALID_DATETIME');
});

test('validates logbook notes and optional HTTP draft links', () => {
  assert.deepEqual(
    validateLogbookInput({
      catatan_revisi: '  Diskusi Bab 1  ',
      tautan_draf: 'https://example.test/draft',
    }),
    {
      catatan_revisi: 'Diskusi Bab 1',
      tautan_draf: 'https://example.test/draft',
    },
  );
  assert.deepEqual(
    validateLogbookInput({ catatan_revisi: 'Diskusi', tautan_draf: '' }),
    { catatan_revisi: 'Diskusi', tautan_draf: null },
  );
  assertAppError(
    () => validateLogbookInput({ catatan_revisi: '   ' }),
    'INVALID_LOGBOOK',
  );
  assertAppError(
    () => validateLogbookInput({ catatan_revisi: 'Diskusi', tautan_draf: 'javascript:alert(1)' }),
    'INVALID_DRAFT_LINK',
  );
});

test('validates review decisions and slot status filters', () => {
  assert.deepEqual(
    validateReviewInput({ status_acc: 'REVISI', catatan_dosen: 'Mohon lengkapi metode.' }),
    { status_acc: 'REVISI', catatan_dosen: 'Mohon lengkapi metode.' },
  );
  assertAppError(
    () => validateReviewInput({ status_acc: 'REVISI' }),
    'INVALID_REVIEW_NOTE',
  );
  assert.equal(validateSlotStatus('TERSEDIA'), 'TERSEDIA');
  assertAppError(() => validateSlotStatus('UNKNOWN'), 'INVALID_SLOT_STATUS');
});

test('validates Prodi recap filters', () => {
  assert.deepEqual(
    validateProdiRecapFilters({ dosen_id: '12', status_validasi_prodi: 'BELUM_LAYAK' }),
    { dosen_id: 12, status_validasi_prodi: 'BELUM_LAYAK' },
  );
  assertAppError(
    () => validateProdiRecapFilters({ dosen_id: '0' }),
    'INVALID_ID',
  );
  assertAppError(
    () => validateProdiRecapFilters({ status_validasi_prodi: 'UNKNOWN' }),
    'INVALID_VALIDATION_STATUS',
  );
});

test('validates Prodi eligibility decisions and notes', () => {
  assert.deepEqual(
    validateProdiValidationInput({
      status_layak: 'LAYAK_SIDANG',
      catatan_prodi: ' Siap sidang ',
    }),
    { status_layak: 'LAYAK_SIDANG', catatan_prodi: 'Siap sidang' },
  );
  assert.deepEqual(
    validateProdiValidationInput({ status_layak: 'BELUM_LAYAK' }),
    { status_layak: 'BELUM_LAYAK', catatan_prodi: null },
  );
  assertAppError(
    () => validateProdiValidationInput({ status_layak: 'UNKNOWN' }),
    'INVALID_VALIDATION_STATUS',
  );
  assertAppError(
    () => validateProdiValidationInput({ status_layak: 'BELUM_LAYAK', catatan_prodi: 1 }),
    'INVALID_VALIDATION_NOTE',
  );
});
