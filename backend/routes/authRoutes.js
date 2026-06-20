const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, authorize } = require('../middleware/authMiddleware');

// Routes publiques
router.post('/register', authController.register);
router.post('/login', authController.login);

// Routes protégées
router.get('/profile', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);
router.put('/change-password', authenticate, authController.changePassword);

// Routes admin (Directeur seulement)
router.get('/users', authenticate, authorize(['directeur']), authController.getAllUsers);
router.patch('/users/:id/status', authenticate, authorize(['directeur']), authController.toggleUserStatus);
router.delete('/users/:id', authenticate, authorize(['directeur']), authController.deleteUser);
router.put('/users/:id', authenticate, authorize(['directeur']), authController.updateUser);

module.exports = router;