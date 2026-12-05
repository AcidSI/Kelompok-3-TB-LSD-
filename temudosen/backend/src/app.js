const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const dosenRoutes = require('./routes/dosenRoutes');
const mahasiswaRoutes = require('./routes/mahasiswaRoutes');
const prodiRoutes = require('./routes/prodiRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { pool } = require('./config/database');

const app = express();

app.disable('x-powered-by');
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

app.get('/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/admin', adminRoutes);
app.use('/dosen', dosenRoutes);
app.use('/mahasiswa', mahasiswaRoutes);
app.use('/prodi', prodiRoutes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
