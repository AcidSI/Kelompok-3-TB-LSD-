const AppError = require('./errors');

const editableRoles = new Set(['DOSEN', 'MAHASISWA', 'PRODI']);
const slotStatuses = new Set([
  'TERSEDIA',
  'DIPESAN',
  'DIBATALKAN',
  'SELESAI',
  'TIDAK_HADIR',
]);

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

function validateDateTime(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_DATETIME', 'waktu_mulai wajib berformat tanggal dan waktu lokal.');
  }

  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    throw new AppError(
      400,
      'INVALID_DATETIME',
      'waktu_mulai harus berformat YYYY-MM-DD HH:mm[:ss] tanpa zona waktu.',
    );
  }

  const [, year, month, day, hour, minute, second = '00'] = match;
  const date = new Date(Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
  ));

  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day) ||
    date.getUTCHours() !== Number(hour) ||
    date.getUTCMinutes() !== Number(minute) ||
    date.getUTCSeconds() !== Number(second)
  ) {
    throw new AppError(400, 'INVALID_DATETIME', 'waktu_mulai bukan tanggal dan waktu yang valid.');
  }

  return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
}

function validateLogbookInput(body) {
  requireObject(body);

  if (typeof body.catatan_revisi !== 'string') {
    throw new AppError(400, 'INVALID_LOGBOOK', 'catatan_revisi wajib diisi.');
  }

  const catatanRevisi = body.catatan_revisi.trim();
  if (catatanRevisi.length === 0 || catatanRevisi.length > 10000) {
    throw new AppError(400, 'INVALID_LOGBOOK', 'catatan_revisi harus berisi 1 sampai 10000 karakter.');
  }

  let tautanDraf = null;
  if (body.tautan_draf !== undefined && body.tautan_draf !== null && body.tautan_draf !== '') {
    if (typeof body.tautan_draf !== 'string') {
      throw new AppError(400, 'INVALID_DRAFT_LINK', 'tautan_draf harus berupa URL HTTP atau HTTPS.');
    }

    tautanDraf = body.tautan_draf.trim();
    let url;
    try {
      url = new URL(tautanDraf);
    } catch (error) {
      throw new AppError(400, 'INVALID_DRAFT_LINK', 'tautan_draf harus berupa URL HTTP atau HTTPS.');
    }

    if (!['http:', 'https:'].includes(url.protocol) || tautanDraf.length > 255) {
      throw new AppError(400, 'INVALID_DRAFT_LINK', 'tautan_draf harus berupa URL HTTP/HTTPS maksimal 255 karakter.');
    }
  }

  return { catatan_revisi: catatanRevisi, tautan_draf: tautanDraf };
}

function validateReviewInput(body) {
  requireObject(body);

  if (!['ACC', 'REVISI'].includes(body.status_acc)) {
    throw new AppError(400, 'INVALID_REVIEW_STATUS', 'status_acc harus ACC atau REVISI.');
  }

  let catatanDosen = null;
  if (body.catatan_dosen !== undefined && body.catatan_dosen !== null) {
    if (typeof body.catatan_dosen !== 'string') {
      throw new AppError(400, 'INVALID_REVIEW_NOTE', 'catatan_dosen harus berupa teks.');
    }
    catatanDosen = body.catatan_dosen.trim();
    if (catatanDosen.length > 10000) {
      throw new AppError(400, 'INVALID_REVIEW_NOTE', 'catatan_dosen maksimal 10000 karakter.');
    }
  }

  if (body.status_acc === 'REVISI' && !catatanDosen) {
    throw new AppError(400, 'INVALID_REVIEW_NOTE', 'catatan_dosen wajib diisi untuk status REVISI.');
  }

  return { status_acc: body.status_acc, catatan_dosen: catatanDosen };
}

function validateProdiRecapFilters(query) {
  const filters = {};

  if (query.dosen_id !== undefined) {
    filters.dosen_id = parseId(query.dosen_id, 'dosen_id');
  }

  if (query.status_validasi_prodi !== undefined) {
    if (!['BELUM_LAYAK', 'LAYAK_SIDANG'].includes(query.status_validasi_prodi)) {
      throw new AppError(400, 'INVALID_VALIDATION_STATUS', 'Filter status_validasi_prodi tidak valid.');
    }
    filters.status_validasi_prodi = query.status_validasi_prodi;
  }

  return filters;
}

function validateProdiValidationInput(body) {
  requireObject(body);

  if (!['BELUM_LAYAK', 'LAYAK_SIDANG'].includes(body.status_layak)) {
    throw new AppError(400, 'INVALID_VALIDATION_STATUS', 'status_layak harus BELUM_LAYAK atau LAYAK_SIDANG.');
  }

  let catatanProdi = null;
  if (body.catatan_prodi !== undefined && body.catatan_prodi !== null) {
    if (typeof body.catatan_prodi !== 'string') {
      throw new AppError(400, 'INVALID_VALIDATION_NOTE', 'catatan_prodi harus berupa teks.');
    }
    catatanProdi = body.catatan_prodi.trim() || null;
    if (catatanProdi && catatanProdi.length > 10000) {
      throw new AppError(400, 'INVALID_VALIDATION_NOTE', 'catatan_prodi maksimal 10000 karakter.');
    }
  }

  return { status_layak: body.status_layak, catatan_prodi: catatanProdi };
}

function validateSlotStatus(value) {
  if (typeof value !== 'string' || !slotStatuses.has(value)) {
    throw new AppError(400, 'INVALID_SLOT_STATUS', 'Filter status_slot tidak valid.');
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
  validateDateTime,
  validateLogbookInput,
  validateReviewInput,
  validateProdiRecapFilters,
  validateProdiValidationInput,
  validateSlotStatus,
  parseId,
  parseStatus,
  parsePagination,
};
