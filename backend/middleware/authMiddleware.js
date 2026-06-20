// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const db = require('../config/database'); // adaptez si votre fichier db s'appelle différemment

// Middleware d'authentification
exports.authenticate = (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) {
            return res.status(401).json({ error: 'Accès non autorisé. Token manquant.' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        // decoded doit contenir { id, role, bureau, nom, prenom, ... }
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Token invalide ou expiré' });
    }
};

// Middleware d'autorisation par rôle
exports.authorize = (roles = []) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Utilisateur non authentifié' });
        }
        if (roles.length && !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Accès non autorisé pour ce rôle' });
        }
        next();
    };
};

// Middleware d'autorisation par bureau
exports.authorizeBureau = (bureaux = []) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Utilisateur non authentifié' });
        }
        // Le directeur ou responsable "tous bureaux" a accès à tout
        if (req.user.role === 'directeur' || req.user.bureau === 'tous') {
            return next();
        }
        if (bureaux.length && !bureaux.includes(req.user.bureau)) {
            return res.status(403).json({ 
                error: `Accès non autorisé. Ce module est réservé au bureau: ${bureaux.join(', ')}` 
            });
        }
        next();
    };
};

// Middleware de vérification du statut utilisateur
exports.checkUserStatus = async (req, res, next) => {
    try {
        const [users] = await db.query('SELECT status FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0 || users[0].status !== 'actif') {
            return res.status(401).json({ error: 'Compte désactivé. Contactez le directeur.' });
        }
        next();
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};