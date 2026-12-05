const AppError = require('../lib/errors');

function notFound(req, res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Endpoint tidak ditemukan.'));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      pesan: 'Body JSON tidak valid.',
      kode: 'INVALID_JSON',
    });
  }

  if (error.code === 'ER_DUP_ENTRY') {
    const duplicateEmail = error.message.includes('uq_user_email');
    const duplicateIdentity = error.message.includes('uq_user_no_identitas');

    return res.status(409).json({
      pesan: duplicateEmail
        ? 'Email sudah digunakan.'
        : duplicateIdentity
          ? 'NIM atau NIP sudah digunakan.'
          : 'Data bertabrakan dengan data yang sudah ada.',
      kode: duplicateEmail
        ? 'EMAIL_ALREADY_EXISTS'
        : duplicateIdentity
          ? 'IDENTITY_ALREADY_EXISTS'
          : 'DUPLICATE_VALUE',
    });
  }

  if (error.sqlState === '45000') {
    return res.status(422).json({
      pesan: 'Relasi role pada data tidak sesuai.',
      kode: 'ROLE_CONSTRAINT_VIOLATION',
    });
  }

  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(404).json({
      pesan: 'Akun yang dimaksud tidak ditemukan.',
      kode: 'RELATED_USER_NOT_FOUND',
    });
  }

  if (error instanceof AppError) {
    return res.status(error.status).json({
      pesan: error.message,
      kode: error.code,
    });
  }

  console.error('Unhandled API error', {
    method: req.method,
    path: req.path,
    name: error.name,
    code: error.code,
  });

  return res.status(500).json({
    pesan: 'Terjadi kesalahan pada server.',
    kode: 'INTERNAL_ERROR',
  });
}

module.exports = { notFound, errorHandler };
