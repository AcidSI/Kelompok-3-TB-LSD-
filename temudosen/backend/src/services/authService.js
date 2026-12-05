const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const env = require('../config/env');
const AppError = require('../lib/errors');
const { normalizeEmail } = require('../lib/validators');

async function login(emailInput, password) {
  const email = normalizeEmail(emailInput);
  if (typeof password !== 'string' || password.length === 0) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password wajib diisi.');
  }

  const [rows] = await pool.execute(
    `SELECT user_id, nama, email, password_hash, role, no_identitas, status_aktif
     FROM \`user\`
     WHERE email = ?
     LIMIT 1`,
    [email],
  );
  const user = rows[0];

  if (
    !user ||
    Number(user.status_aktif) !== 1 ||
    !(await bcrypt.compare(password, user.password_hash))
  ) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email atau password tidak valid.');
  }

  const token = jwt.sign(
    { user_id: user.user_id, role: user.role },
    env.jwt.secret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwt.expiresIn,
      issuer: env.jwt.issuer,
      audience: env.jwt.audience,
    },
  );

  return {
    token,
    user: {
      user_id: user.user_id,
      nama: user.nama,
      email: user.email,
      role: user.role,
      no_identitas: user.no_identitas,
    },
  };
}

module.exports = { login };
