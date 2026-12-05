const express = require('express');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const mahasiswaController = require('../controllers/mahasiswaController');

const router = express.Router();

router.use(authenticate, authorize('MAHASISWA'));

router.get('/slot', mahasiswaController.listAvailableSlots);
router.get('/sesi', mahasiswaController.listBookedSessions);
router.get('/progres', mahasiswaController.getProgress);
router.post('/slot/:id/booking', mahasiswaController.bookSlot);
router.get('/notifikasi', mahasiswaController.listNotifications);
router.get('/logbook', mahasiswaController.listLogbooks);
router.post('/logbook', mahasiswaController.createLogbook);
router.put('/logbook/:id', mahasiswaController.resubmitLogbook);

module.exports = router;
