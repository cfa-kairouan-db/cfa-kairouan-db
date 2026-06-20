const express = require('express');
const router = express.Router();
const stagesController = require('../controllers/stagesController');

// ==================== STAGIAIRES ====================
router.get('/stagiaires', stagesController.getAllStagiaires);
router.get('/stagiaires/:id', stagesController.getStagiaireById);
router.post('/stagiaires', stagesController.createStagiaire);
router.put('/stagiaires/:id', stagesController.updateStagiaire);
router.delete('/stagiaires/:id', stagesController.deleteStagiaire);

// ==================== SOCIETES ====================
router.get('/societes', stagesController.getAllSocietes);
router.get('/societes/:id', stagesController.getSocieteById);
router.post('/societes', stagesController.createSociete);
router.put('/societes/:id', stagesController.updateSociete);
router.delete('/societes/:id', stagesController.deleteSociete);

// ==================== PERSONNELS (TUTEURS CFA) ====================
router.get('/personnels', stagesController.getAllPersonnels);
router.post('/personnels', stagesController.createPersonnel);  // <-- AJOUT INDISPENSABLE

// ==================== STAGES ====================
router.get('/', stagesController.getAllStages);
router.get('/:id', stagesController.getStageById);
router.post('/', stagesController.createStage);
router.put('/:id', stagesController.updateStage);
router.patch('/:id/etat', stagesController.updateEtatStage);
router.patch('/:id/assiduite', stagesController.updateAssiduite);
router.delete('/:id', stagesController.deleteStage);

// ==================== STATISTIQUES ====================
router.get('/stats/global', stagesController.getStatsStages);

module.exports = router;