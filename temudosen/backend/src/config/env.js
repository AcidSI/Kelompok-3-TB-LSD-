const dotenv = require('dotenv');

dotenv.config();

const port = Number(process.env.PORT || 3000);
const dbPort = Number(process.env.DB_PORT || 3306);
const dbConnectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 10);
const dbSsl = process.env.DB_SSL === 'true' || process.env.DB_SSL === '1';
const bcryptRounds = Number(process.env.BCRYPT_ROUNDS || 12);
const jwtSecret = process.env.JWT_SECRET;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error('DB_PORT must be an integer between 1 and 65535.');
}

if (!Number.isInteger(dbConnectionLimit) || dbConnectionLimit < 1) {
  throw new Error('DB_CONNECTION_LIMIT must be a positive integer.');
}

if (!Number.isInteger(bcryptRounds) || bcryptRounds < 10 || bcryptRounds > 15) {
  throw new Error('BCRYPT_ROUNDS must be an integer between 10 and 15.');
}

if (!jwtSecret || Buffer.byteLength(jwtSecret) < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 bytes.');
}

module.exports = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port,
  db: Object.freeze({
    host: process.env.DB_HOST || '127.0.0.1',
    port: dbPort,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'temudosen',
    connectionLimit: dbConnectionLimit,
    ...(dbSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  }),
  jwt: Object.freeze({
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
    issuer: 'temudosen-api',
    audience: 'temudosen-web',
  }),
  bcryptRounds,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
});
