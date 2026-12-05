const app = require('./app');
const env = require('./config/env');
const { pool } = require('./config/database');

async function start() {
  await pool.query('SELECT 1');

  const server = app.listen(env.port, () => {
    console.info(`TemuDosen API listening on port ${env.port}`);
  });

  async function shutdown() {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  }

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Unable to start TemuDosen API', {
    name: error.name,
    code: error.code,
  });
  process.exitCode = 1;
});
