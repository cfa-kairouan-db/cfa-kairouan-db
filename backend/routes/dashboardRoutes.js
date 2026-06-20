const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/authMiddleware');

router.use(authenticate);

router.get('/stats', dashboardController.getDashboardStats);
router.get('/conventions/evolution', dashboardController.getConventionsEvolution);
router.get('/contrats/evolution', dashboardController.getContratsEvolution);
router.get('/activities-by-month', dashboardController.getActivitiesByMonth);
router.get('/modules-total', dashboardController.getModulesTotal);
router.get('/contrats-pie', dashboardController.getContratsPieStats);
router.get('/stages/stats', dashboardController.getStagesStats);
router.get('/tests/success-rate', dashboardController.getTestsSuccessRate);
router.get('/alertes-stock-details', authenticate, dashboardController.getAlertesStockDetails);

module.exports = router;