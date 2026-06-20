const express = require('express');
const router = express.Router();
const actionsSpecialesController = require('../controllers/actionsSpecialesController');
const { authenticate, authorize, authorizeBureau } = require('../middleware/authMiddleware');

router.get('/', authenticate, authorizeBureau(['actions_speciales', 'tous']), actionsSpecialesController.getAllActions);
router.post('/', authenticate, authorizeBureau(['actions_speciales', 'tous']), actionsSpecialesController.createAction);
router.put('/:id', authenticate, authorizeBureau(['actions_speciales', 'tous']), actionsSpecialesController.updateAction);
router.patch('/:id/resultat', authenticate, authorizeBureau(['actions_speciales', 'tous']), actionsSpecialesController.updateResultat);
router.delete('/:id', authenticate, authorize(['directeur', 'responsable']), actionsSpecialesController.deleteAction);
router.get('/stats', authenticate, actionsSpecialesController.getStatsActions);
router.patch('/actions-speciales/:id/remark', actionsSpecialesController.updateRemark);
module.exports = router;