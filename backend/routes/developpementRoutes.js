const express = require('express');
const router = express.Router();
const developpementController = require('../controllers/developpementController');
const { authenticate, authorize, authorizeBureau } = require('../middleware/authMiddleware');

// Companies routes
router.get('/companies', authenticate, authorizeBureau(['developpement', 'tous']), developpementController.getAllCompanies);
router.post('/companies', authenticate, authorize(['directeur', 'responsable']), developpementController.createCompany);
router.get('/companies/:id', authenticate, authorizeBureau(['developpement', 'tous']), developpementController.getCompanyById);
router.put('/companies/:id', authenticate, authorize(['directeur', 'responsable']), developpementController.updateCompany);
router.delete('/companies/:id', authenticate, authorize(['directeur', 'responsable']), developpementController.deleteCompany);

// Conventions routes
router.get('/conventions', authenticate, authorizeBureau(['developpement', 'tous']), developpementController.getAllConventions);
router.post('/conventions', authenticate, authorizeBureau(['developpement', 'tous']), developpementController.createConvention);
router.get('/conventions/:id', authenticate, authorizeBureau(['developpement', 'tous']), developpementController.getConventionById);
router.put('/conventions/:id', authenticate, authorizeBureau(['developpement', 'tous']), developpementController.updateConvention);
router.delete('/conventions/:id', authenticate, authorize(['directeur', 'responsable']), developpementController.deleteConvention);
router.get('/conventions/stats', developpementController.getStats);
router.get('/conventions/stats/public', developpementController.getStats);

module.exports = router;