const bcrypt = require('bcrypt');
const { pool } = require('../config/database');
const env = require('../config/env');
const AppError = require('../lib/errors');
const {
  validateCreateUser,
  validateUpdateUser,
  parseId,
  parsePagination,
  parseStatus,
  validateRole,
} = require('../lib/validators');

const userFields = `user_id, nama, email, role, no_identitas, status_aktif, dibuat_pada`;

async function listUsers(query) {
  const { limit, offset } = parsePagination(query.limit, query.offset);
  const conditions = [];
  const values = [];

  if (query.role !== undefined) {
    conditions.push('role = ?');
    values.push(validateRole(query.role));
  }

  if (query.status_aktif !== undefined) {
    conditions.push('status_aktif = ?');
    values.push(parseStatus(query.status_aktif));
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.execute(
    `SELECT ${userFields}
     FROM \`user\`
     ${where}
     ORDER BY user_id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset],
  );

  return { data: rows, pagination: { limit, offset } };
}

async function findUserById(userId) {
  const [rows] = await pool.execute(
    `SELECT ${userFields} FROM \`user\` WHERE user_id = ? LIMIT 1`,
    [userId],
  );
  return rows[0] || null;
}

async function createUser(body) {
  const input = validateCreateUser(body);
  const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);

  const [result] = await pool.execute(
    `INSERT INTO \`user\` (nama, email, password_hash, role, no_identitas)
     VALUES (?, ?, ?, ?, ?)`,
    [input.nama, input.email, passwordHash, input.role, input.no_identitas],
  );

  return findUserById(result.insertId);
}

async function updateUser(idInput, body) {
  const userId = parseId(idInput, 'user_id');
  const currentUser = await findUserById(userId);

  if (!currentUser) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Akun tidak ditemukan.');
  }
  if (currentUser.role === 'ADMIN') {
    throw new AppError(403, 'ADMIN_ACCOUNT_PROTECTED', 'Akun Admin tidak dikelola melalui endpoint ini.');
  }

  const input = validateUpdateUser(body, currentUser.role);
  await pool.execute(
    `UPDATE \`user\`
     SET nama = ?, email = ?, no_identitas = ?
     WHERE user_id = ?`,
    [input.nama, input.email, input.no_identitas, userId],
  );

  return findUserById(userId);
}

async function updateUserStatus(idInput, statusInput, actorId) {
  const userId = parseId(idInput, 'user_id');
  const status = parseStatus(statusInput);

  if (userId === actorId && status === 0) {
    throw new AppError(409, 'CANNOT_DEACTIVATE_SELF', 'Admin tidak dapat menonaktifkan akunnya sendiri.');
  }

  const currentUser = await findUserById(userId);
  if (!currentUser) {
    throw new AppError(404, 'USER_NOT_FOUND', 'Akun tidak ditemukan.');
  }
  if (currentUser.role === 'ADMIN') {
    throw new AppError(403, 'ADMIN_ACCOUNT_PROTECTED', 'Akun Admin tidak dikelola melalui endpoint ini.');
  }

  await pool.execute(
    'UPDATE `user` SET status_aktif = ? WHERE user_id = ?',
    [status, userId],
  );

  return findUserById(userId);
}

module.exports = {
  listUsers,
  findUserById,
  createUser,
  updateUser,
  updateUserStatus,
};
