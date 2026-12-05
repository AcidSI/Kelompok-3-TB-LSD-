const AppError = require('../lib/errors');
const { parseId, requireObject } = require('../lib/validators');
const slotService = require('../services/slotService');
const logbookService = require('../services/logbookService');

async function createSlot(req, res) {
  requireObject(req.body);
  if (!Object.prototype.hasOwnProperty.call(req.body, 'waktu_mulai')) {
    throw new AppError(400, 'INVALID_DATETIME', 'waktu_mulai wajib diisi.');
  }

  const result = await slotService.create(req.user.user_id, req.body.waktu_mulai);
  res.status(201).json(result);
}

async function listSlots(req, res) {
  const rows = await slotService.listForSupervisor(req.user.user_id, req.query.status);
  res.json({ data: rows });
}

async function cancelSlot(req, res) {
  const slotId = parseId(req.params.id, 'slot_id');
  const slot = await slotService.cancel(req.user.user_id, slotId);
  res.json({ data: slot });
}

async function markNoShow(req, res) {
  const slotId = parseId(req.params.id, 'slot_id');
  const slot = await slotService.markNoShow(req.user.user_id, slotId);
  res.json({ data: slot });
}

async function listLogbooks(req, res) {
  const rows = await logbookService.listForSupervisor(req.user.user_id, req.query.status_acc);
  res.json({ data: rows });
}

async function reviewLogbook(req, res) {
  requireObject(req.body);
  const logbookId = parseId(req.params.id, 'logbook_id');
  const logbook = await logbookService.review(req.user.user_id, logbookId, req.body);
  res.json({ data: logbook });
}

module.exports = {
  createSlot,
  listSlots,
  cancelSlot,
  markNoShow,
  listLogbooks,
  reviewLogbook,
};
