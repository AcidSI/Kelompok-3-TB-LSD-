const AppError = require('../lib/errors');
const { parseId, requireObject } = require('../lib/validators');
const slotService = require('../services/slotService');
const logbookService = require('../services/logbookService');
const prodiService = require('../services/prodiService');

async function getProgress(req, res) {
  const progress = await prodiService.getStudentProgress(req.user.user_id);
  res.json({ data: progress });
}

async function listAvailableSlots(req, res) {
  const rows = await slotService.listAvailableForStudent(req.user.user_id);
  res.json({ data: rows });
}

async function listBookedSessions(req, res) {
  const rows = await slotService.listBookedForStudent(req.user.user_id);
  res.json({ data: rows });
}

async function bookSlot(req, res) {
  const slotId = parseId(req.params.id, 'slot_id');
  const slot = await slotService.book(req.user.user_id, slotId);
  res.json({ data: slot });
}

async function listNotifications(req, res) {
  const rows = await slotService.listNotifications(req.user.user_id);
  res.json({ data: rows });
}

async function listLogbooks(req, res) {
  const rows = await logbookService.listForStudent(req.user.user_id);
  res.json({ data: rows });
}

async function createLogbook(req, res) {
  requireObject(req.body);
  if (!Object.prototype.hasOwnProperty.call(req.body, 'slot_id')) {
    throw new AppError(400, 'INVALID_ID', 'slot_id wajib diisi.');
  }
  const slotId = parseId(req.body.slot_id, 'slot_id');
  const logbook = await logbookService.create(req.user.user_id, slotId, req.body);
  res.status(201).json({ data: logbook });
}

async function resubmitLogbook(req, res) {
  requireObject(req.body);
  const logbookId = parseId(req.params.id, 'logbook_id');
  const logbook = await logbookService.resubmit(req.user.user_id, logbookId, req.body);
  res.json({ data: logbook });
}

module.exports = {
  getProgress,
  listAvailableSlots,
  listBookedSessions,
  bookSlot,
  listNotifications,
  listLogbooks,
  createLogbook,
  resubmitLogbook,
};
