const express = require('express');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/users', adminController.listUsers);
router.post('/users', adminController.createUser);
router.put('/users/:id', adminController.updateUser);
router.patch('/users/:id/status', adminController.updateUserStatus);

router.get('/plotting/belum-diplot', adminController.listUnassignedStudents);
router.get('/plotting/riwayat', adminController.listPlottingHistory);
router.get('/plotting', adminController.listPlotting);
router.post('/plotting', adminController.createPlotting);
router.post('/plotting/:mhsId/pindah', adminController.movePlotting);

module.exports = router;
