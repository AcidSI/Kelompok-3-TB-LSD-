const mysql = require('mysql2/promise');
const env = require('./env');

const DB_TIMEZONE = process.env.DB_TIMEZONE || '+07:00';

const pool = mysql.createPool({
  ...env.db,
  dateStrings: true,
  timezone: DB_TIMEZONE,
  waitForConnections: true,
  queueLimit: 0,
});

pool.on('connection', (connection) => {
  connection.query('SET time_zone = ?', [DB_TIMEZONE]);
});

async function withTransaction(work) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      error.rollbackError = rollbackError;
    }

    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { pool, withTransaction };
