const express = require('express');
const router = express.Router();
const apprentissageController = require('../controllers/apprentissageController');
const { authenticate, authorize, authorizeBureau } = require('../middleware/authMiddleware');

// Routes principales
router.get('/', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.getAllContrats);
router.post('/', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.createContrat);
router.put('/:id', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.updateContrat);
router.patch('/:id/etat', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.updateEtatContrat);
router.delete('/:id', authenticate, authorize(['directeur', 'responsable']), apprentissageController.deleteContrat);
router.get('/stats', authenticate, apprentissageController.getStatsApprentissage);

// Routes pour les sociétés
router.get('/societes', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.getAllSocietes);
router.post('/societes', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.createSociete);

// Routes pour les apprentis
router.get('/apprentis', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.getAllApprentis);
router.post('/apprentis', authenticate, authorizeBureau(['apprentissage', 'tous']), apprentissageController.createApprenti);

// Routes pour les conseillers
router.get('/conseillers', authenticate, authorizeBureau(['apprentissage', 'actions_speciales', 'tous']), apprentissageController.getAllConseillers);
router.post('/conseillers', authenticate, authorizeBureau(['apprentissage', 'actions_speciales', 'tous']), apprentissageController.createConseiller);

module.exports = router;