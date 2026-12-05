const { parseId } = require('../lib/validators');
const prodiService = require('../services/prodiService');

async function listRecap(req, res) {
  const rows = await prodiService.listRecap(req.query);
  res.json({ data: rows });
}

async function getStudentDetail(req, res) {
  const mahasiswaId = parseId(req.params.id, 'mahasiswa_id');
  const result = await prodiService.getStudentDetail(mahasiswaId);
  res.json({ data: result });
}

async function validateStudent(req, res) {
  const mahasiswaId = parseId(req.params.mhsId, 'mahasiswa_id');
  const result = await prodiService.validateStudent(
    req.user.user_id,
    mahasiswaId,
    req.body,
  );
  res.json({ data: result });
}

module.exports = { listRecap, getStudentDetail, validateStudent };
