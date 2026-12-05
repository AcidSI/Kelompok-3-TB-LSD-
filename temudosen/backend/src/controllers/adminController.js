const AppError = require('../lib/errors');
const { parseId, requireObject } = require('../lib/validators');
const userService = require('../services/userService');
const plottingService = require('../services/plottingService');

async function listUsers(req, res) {
  const result = await userService.listUsers(req.query);
  res.json(result);
}

async function createUser(req, res) {
  const user = await userService.createUser(req.body);
  res.status(201).json({ data: user });
}

async function updateUser(req, res) {
  const user = await userService.updateUser(req.params.id, req.body);
  res.json({ data: user });
}

async function updateUserStatus(req, res) {
  requireObject(req.body);
  if (!Object.prototype.hasOwnProperty.call(req.body, 'status_aktif')) {
    throw new AppError(400, 'INVALID_STATUS', 'status_aktif wajib diisi.');
  }

  const user = await userService.updateUserStatus(
    req.params.id,
    req.body.status_aktif,
    req.user.user_id,
  );
  res.json({ data: user });
}

async function listPlotting(req, res) {
  const rows = await plottingService.listActive();
  res.json({ data: rows });
}

async function listPlottingHistory(req, res) {
  const rows = await plottingService.listHistory();
  res.json({ data: rows });
}

async function listUnassignedStudents(req, res) {
  const rows = await plottingService.listUnassignedStudents();
  res.json({ data: rows });
}

async function createPlotting(req, res) {
  requireObject(req.body);
  const result = await plottingService.create(
    req.body.mahasiswa_id,
    req.body.dosen_id,
    req.body.tanggal_penetapan,
  );
  res.status(201).json({ data: result });
}

async function movePlotting(req, res) {
  requireObject(req.body);
  const mahasiswaId = parseId(req.params.mhsId, 'mahasiswa_id');
  const result = await plottingService.move(
    mahasiswaId,
    req.body.dosen_id,
    req.body.tanggal_penetapan,
  );
  res.json({ data: result });
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  updateUserStatus,
  listPlotting,
  listPlottingHistory,
  listUnassignedStudents,
  createPlotting,
  movePlotting,
};
