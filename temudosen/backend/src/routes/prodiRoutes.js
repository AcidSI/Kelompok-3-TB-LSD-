const express = require('express');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const prodiController = require('../controllers/prodiController');

const router = express.Router();

router.use(authenticate, authorize('PRODI'));

router.get('/rekap', prodiController.listRecap);
router.get('/mahasiswa/:id', prodiController.getStudentDetail);
router.put('/validasi/:mhsId', prodiController.validateStudent);

module.exports = router;
