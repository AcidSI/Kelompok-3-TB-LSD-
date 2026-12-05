const test = require('node:test');
const assert = require('node:assert/strict');
const AppError = require('../src/lib/errors');
const {
  normalizeEmail,
  validateIdentity,
  validateDate,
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
