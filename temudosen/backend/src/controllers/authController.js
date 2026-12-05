const authService = require('../services/authService');

async function login(req, res) {
  const result = await authService.login(
    req.body && req.body.email,
    req.body && req.body.password,
  );
  res.json({ data: result });
}

function logout(req, res) {
  res.json({ pesan: 'Logout berhasil. Hapus token dari penyimpanan klien.' });
}

function me(req, res) {
  res.json({ data: req.user });
}

module.exports = { login, logout, me };
