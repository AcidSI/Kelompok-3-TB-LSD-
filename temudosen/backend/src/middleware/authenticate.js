const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const env = require('../config/env');
const AppError = require('../lib/errors');

async function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);

  if (!match) {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Token autentikasi wajib disertakan.'));
  }

  let payload;
  try {
    payload = jwt.verify(match[1], env.jwt.secret, {
      algorithms: ['HS256'],
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
    });
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.NotBeforeError
    ) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Token tidak valid atau sudah kedaluwarsa.'));
    }

    return next(error);
  }

  if (!Number.isSafeInteger(payload.user_id) || typeof payload.role !== 'string') {
    return next(new AppError(401, 'INVALID_TOKEN', 'Token tidak valid.'));
  }

  try {
    const [rows] = await pool.execute(
      `SELECT user_id, nama, email, role, no_identitas, status_aktif
       FROM \`user\`
       WHERE user_id = ?
       LIMIT 1`,
      [payload.user_id],
    );
    const user = rows[0];

    if (!user || Number(user.status_aktif) !== 1 || user.role !== payload.role) {
      return next(new AppError(401, 'INVALID_TOKEN', 'Akun tidak aktif atau token sudah tidak berlaku.'));
    }

    req.user = {
      user_id: user.user_id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      no_identitas: user.no_identitas,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = authenticate;
