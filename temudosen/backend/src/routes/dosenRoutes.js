const express = require('express');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const dosenController = require('../controllers/dosenController');

const router = express.Router();

router.use(authenticate, authorize('DOSEN'));

router.get('/slot', dosenController.listSlots);
router.post('/slot', dosenController.createSlot);
router.patch('/slot/:id/batal', dosenController.cancelSlot);
router.patch('/slot/:id/tidak-hadir', dosenController.markNoShow);
router.get('/logbook', dosenController.listLogbooks);
router.patch('/logbook/:id/review', dosenController.reviewLogbook);

module.exports = router;
