const AppError = require('./errors');

const editableRoles = new Set(['DOSEN', 'MAHASISWA', 'PRODI']);

function requireObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(400, 'INVALID_BODY', 'Body permintaan harus berupa objek JSON.');
  }
}

function normalizeEmail(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_EMAIL', 'Email wajib diisi.');
  }

  const email = value.trim().toLowerCase();

  if (
    email.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new AppError(400, 'INVALID_EMAIL', 'Format email tidak valid.');
  }

  return email;
}

function validateName(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_NAME', 'Nama wajib diisi.');
  }

  const name = value.trim();
  if (name.length === 0 || name.length > 100) {
    throw new AppError(400, 'INVALID_NAME', 'Nama harus berisi 1 sampai 100 karakter.');
  }

  return name;
}

function validateRole(value) {
  if (typeof value !== 'string' || !editableRoles.has(value)) {
    throw new AppError(400, 'INVALID_ROLE', 'Role akun baru harus DOSEN, MAHASISWA, atau PRODI.');
  }

  return value;
}

function validateIdentity(role, value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_IDENTITY', 'NIM atau NIP wajib diisi.');
  }

  const identity = value.trim();
  const expectedLength = role === 'MAHASISWA' ? 10 : 18;

  if (!new RegExp(`^\\d{${expectedLength}}$`).test(identity)) {
    const label = role === 'MAHASISWA' ? 'NIM' : 'NIP';
    throw new AppError(
      400,
      'INVALID_IDENTITY',
      `${label} harus terdiri dari ${expectedLength} digit.`,
    );
  }

  return identity;
}

function validatePassword(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password wajib diisi.');
  }

  const bytes = Buffer.byteLength(value, 'utf8');
  if (bytes < 8 || bytes > 72) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password harus berukuran 8 sampai 72 byte.');
  }

  return value;
}

function validateCreateUser(body) {
  requireObject(body);
  const role = validateRole(body.role);

  return {
    nama: validateName(body.nama),
    email: normalizeEmail(body.email),
    role,
    no_identitas: validateIdentity(role, body.no_identitas),
    password: validatePassword(body.password),
  };
}

function validateUpdateUser(body, role) {
  requireObject(body);

  if (Object.prototype.hasOwnProperty.call(body, 'role')) {
    throw new AppError(400, 'ROLE_IMMUTABLE', 'Role akun tidak dapat diubah setelah akun dibuat.');
  }

  return {
    nama: validateName(body.nama),
    email: normalizeEmail(body.email),
    no_identitas: validateIdentity(role, body.no_identitas),
  };
}

function validateDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)) ||
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) !== value
  ) {
    throw new AppError(400, 'INVALID_DATE', 'Tanggal penetapan harus berformat YYYY-MM-DD.');
  }

  return value;
}

function parseId(value, label = 'ID') {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new AppError(400, 'INVALID_ID', `${label} tidak valid.`);
  }

  return id;
}

function parseStatus(value) {
  if (value === true || value === 1 || value === '1') {
    return 1;
  }
  if (value === false || value === 0 || value === '0') {
    return 0;
  }

  throw new AppError(400, 'INVALID_STATUS', 'status_aktif harus bernilai 0 atau 1.');
}

function parsePagination(limitValue, offsetValue) {
  const limit = limitValue === undefined ? 50 : Number(limitValue);
  const offset = offsetValue === undefined ? 0 : Number(offsetValue);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new AppError(400, 'INVALID_LIMIT', 'limit harus berupa bilangan bulat 1 sampai 100.');
  }
  if (!Number.isInteger(offset) || offset < 0) {
    throw new AppError(400, 'INVALID_OFFSET', 'offset harus berupa bilangan bulat nol atau lebih.');
  }

  return { limit, offset };
}

module.exports = {
  requireObject,
  normalizeEmail,
  validateName,
  validateRole,
  validateIdentity,
  validatePassword,
  validateCreateUser,
  validateUpdateUser,
  validateDate,
  parseId,
  parseStatus,
  parsePagination,
};
