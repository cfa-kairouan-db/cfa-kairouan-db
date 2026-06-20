const express = require('express');
const router = express.Router();
const bureauOrdreController = require('../controllers/bureauOrdreController');
const { authenticate, authorizeBureau } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configuration multer
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads/bureau_ordre';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, unique + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { files: 5, fileSize: 5 * 1024 * 1024 } });

// Routes publiques (accessibles à tous)
router.get('/courrier/:id', authenticate, bureauOrdreController.getCourrierById);
router.get('/notifications', authenticate, bureauOrdreController.getNotifications);
router.put('/notifications/:id/lire', authenticate, bureauOrdreController.markNotificationAsRead);
router.put('/notifications/lire-tout', authenticate, bureauOrdreController.markAllNotificationsAsRead);
router.get('/notifications/non-lues/count', authenticate, bureauOrdreController.countUnreadNotifications);
router.get('/download/:filepath(*)', authenticate, bureauOrdreController.downloadFile);

// Routes réservées au bureau d'ordre
router.use(authenticate);
router.use(authorizeBureau(['bureau_ordre', 'tous']));

router.get('/', bureauOrdreController.getAllCourriers);
router.post('/', upload.array('pieces_jointes', 5), bureauOrdreController.createCourrier);
router.put('/:id', upload.array('pieces_jointes', 5), bureauOrdreController.updateCourrier);
router.delete('/:id', bureauOrdreController.deleteCourrier);
router.put('/:id/affecter', bureauOrdreController.affecterCourrier);   // une seule fois

module.exports = router;