const db = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Numéro de téléphone du directeur (fixe)
const DIRECTOR_PHONE = '+216 55210410';
// Email par défaut du directeur (modifiable)
const DIRECTOR_EMAIL = 'directeur@cfa-kairouan.tn';

// ==================== Validation du domaine email ====================
const validateCFAEmail = (email) => {
    const allowedDomain = '@cfa-kairouan.tn';
    const emailPattern = /^[a-zA-Z0-9._-]+@cfa-kairouan\.tn$/;
    
    if (!email || typeof email !== 'string') {
        return { valid: false, message: "L'email est requis" };
    }
    
    if (!email.endsWith(allowedDomain)) {
        return { 
            valid: false, 
            message: `Seuls les emails du domaine ${allowedDomain} sont autorisés. Exemple: prenom.nom@cfa-kairouan.tn` 
        };
    }
    
    if (!emailPattern.test(email)) {
        return { 
            valid: false, 
            message: "Format d'email invalide. Utilisez uniquement des lettres, chiffres, points et tirets avant @cfa-kairouan.tn" 
        };
    }
    
    return { valid: true, message: "Email valide" };
};

// ==================== INSCRIPTION ====================
exports.register = async (req, res) => {
    try {
        const { nom, prenom, email, password, role, bureau } = req.body;
        
        const emailValidation = validateCFAEmail(email);
        if (!emailValidation.valid) {
            return res.status(400).json({ error: emailValidation.message });
        }
        
        const [existingUser] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Cet email est déjà utilisé' });
        }
        
        if (password.length < 6) {
            return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        
        const userRole = role || 'secretaire';
        const userBureau = bureau || 'bureau_ordre';
        
        const [result] = await db.query(
            'INSERT INTO users (nom, prenom, email, password, role, bureau, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [nom, prenom, email, hashedPassword, userRole, userBureau, 'inactif']
        );
        
        console.log(`📨 Nouvelle inscription: ${prenom} ${nom} (${email}) en attente de validation.`);
        
        res.status(201).json({ 
            success: true,
            message: '✅ Votre demande d\'inscription a été envoyée avec succès. Le directeur du CFA Kairouan doit activer votre compte avant la première connexion.',
            userId: result.insertId,
            email: email
        });
        
    } catch (error) {
        console.error('Erreur register:', error);
        res.status(500).json({ error: `Erreur lors de l'inscription: ${error.message}` });
    }
};

// ==================== CONNEXION ====================
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
        }
        
        const user = users[0];
        
        if (user.status !== 'actif') {
            const [directors] = await db.query(
                'SELECT email FROM users WHERE role = "directeur" AND status = "actif" LIMIT 1'
            );
            const directorEmail = directors.length > 0 ? directors[0].email : DIRECTOR_EMAIL;
            
            return res.status(401).json({ 
                status: 'inactive',
                message: 'Votre compte est inactif. Veuillez contacter le directeur pour l\'activer.',
                directorEmail: directorEmail,
                directorPhone: DIRECTOR_PHONE
            });
        }
        
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
        }
        
        await db.query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);
        
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role,
                bureau: user.bureau,
                nom: user.nom,
                prenom: user.prenom
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );
        
        const { password: _, ...userWithoutPassword } = user;
        
        res.json({
            message: 'Connexion réussie',
            token,
            user: userWithoutPassword
        });
    } catch (error) {
        console.error('Erreur login:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== PROFIL ====================
exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const [users] = await db.query(
            `SELECT 
                id, 
                nom, 
                prenom, 
                email, 
                role, 
                bureau, 
                status,
                created_at,
                last_login,
                DATE_FORMAT(created_at, '%d/%m/%Y à %H:%i') AS date_creation_formatee,
                DATE_FORMAT(last_login, '%d/%m/%Y à %H:%i') AS dernier_connexion_formatee
            FROM users 
            WHERE id = ?`, 
            [userId]
        );
        
        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        
        res.json(users[0]);
    } catch (error) {
        console.error('Erreur getProfile:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== MODIFICATION PROFIL ====================
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const { nom, prenom, email } = req.body;
        
        const emailValidation = validateCFAEmail(email);
        if (!emailValidation.valid) {
            return res.status(400).json({ error: emailValidation.message });
        }
        
        const [existingUser] = await db.query(
            'SELECT id FROM users WHERE email = ? AND id != ?', 
            [email, userId]
        );
        
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Cet email est déjà utilisé par un autre compte' });
        }
        
        await db.query(
            'UPDATE users SET nom = ?, prenom = ?, email = ? WHERE id = ?',
            [nom, prenom, email, userId]
        );
        
        const [updatedUser] = await db.query(
            'SELECT id, nom, prenom, email, role, bureau, status, created_at, last_login FROM users WHERE id = ?',
            [userId]
        );
        
        res.json({ 
            message: 'Profil mis à jour avec succès',
            user: updatedUser[0]
        });
    } catch (error) {
        console.error('Erreur updateProfile:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== CHANGEMENT MOT DE PASSE ====================
exports.changePassword = async (req, res) => {
    try {
        const userId = req.user.id;
        const { currentPassword, newPassword } = req.body;
        
        if (newPassword.length < 6) {
            return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 6 caractères' });
        }
        
        const [users] = await db.query('SELECT password FROM users WHERE id = ?', [userId]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        
        const validPassword = await bcrypt.compare(currentPassword, users[0].password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Mot de passe actuel incorrect' });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId]);
        
        res.json({ message: 'Mot de passe changé avec succès' });
    } catch (error) {
        console.error('Erreur changePassword:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== LISTE DES UTILISATEURS ====================
exports.getAllUsers = async (req, res) => {
    try {
        if (req.user.role !== 'directeur') {
            return res.status(403).json({ error: 'Accès non autorisé' });
        }
        
        const [users] = await db.query(
            'SELECT id, nom, prenom, email, role, bureau, created_at, status, last_login FROM users ORDER BY created_at DESC'
        );
        res.json(users);
    } catch (error) {
        console.error('Erreur getAllUsers:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== ACTIVER/DÉSACTIVER UN UTILISATEUR ====================
exports.toggleUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        if (req.user.role !== 'directeur') {
            return res.status(403).json({ error: 'Accès non autorisé' });
        }
        
        if (!['actif', 'inactif'].includes(status)) {
            return res.status(400).json({ error: 'Statut invalide. Utilisez "actif" ou "inactif"' });
        }
        
        const [users] = await db.query('SELECT id, role, email, nom, prenom FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        
        if (parseInt(id) === req.user.id && status === 'inactif') {
            return res.status(400).json({ error: 'Vous ne pouvez pas désactiver votre propre compte' });
        }
        
        await db.query('UPDATE users SET status = ? WHERE id = ?', [status, id]);
        
        const message = status === 'actif' 
            ? `✅ Compte de ${users[0].email} activé avec succès.` 
            : `❌ Compte de ${users[0].email} désactivé avec succès.`;
        
        res.json({ message, status });
    } catch (error) {
        console.error('Erreur toggleUserStatus:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== SUPPRIMER UN UTILISATEUR ====================
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        
        if (req.user.role !== 'directeur') {
            return res.status(403).json({ error: 'Accès non autorisé' });
        }
        
        const [users] = await db.query('SELECT id, role, email FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
        }
        
        await db.query('DELETE FROM users WHERE id = ?', [id]);
        
        res.json({ message: `Utilisateur ${users[0].email} supprimé avec succès` });
    } catch (error) {
        console.error('Erreur deleteUser:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== MODIFIER UN UTILISATEUR (Directeur seulement) ====================
exports.updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { nom, prenom, email, role, bureau } = req.body;
        
        if (req.user.role !== 'directeur') {
            return res.status(403).json({ error: 'Accès non autorisé' });
        }
        
        const [users] = await db.query('SELECT id, role FROM users WHERE id = ?', [id]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }
        
        const [existingUser] = await db.query(
            'SELECT id FROM users WHERE email = ? AND id != ?', 
            [email, id]
        );
        
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Cet email est déjà utilisé par un autre compte' });
        }
        
        await db.query(
            'UPDATE users SET nom = ?, prenom = ?, email = ?, role = ?, bureau = ? WHERE id = ?',
            [nom, prenom, email, role, bureau, id]
        );
        
        res.json({ 
            success: true,
            message: 'Utilisateur modifié avec succès',
            user: { id, nom, prenom, email, role, bureau }
        });
        
    } catch (error) {
        console.error('Erreur updateUser:', error);
        res.status(500).json({ error: 'Erreur lors de la modification de l\'utilisateur' });
    }
};

// ==================== VÉRIFIER EMAIL ====================
exports.checkEmailAvailability = async (req, res) => {
    try {
        const { email } = req.params;
        
        const emailValidation = validateCFAEmail(email);
        if (!emailValidation.valid) {
            return res.status(400).json({ 
                available: false, 
                message: emailValidation.message 
            });
        }
        
        const [existingUser] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
        
        res.json({
            available: existingUser.length === 0,
            message: existingUser.length === 0 ? 'Email disponible' : 'Cet email est déjà utilisé'
        });
    } catch (error) {
        console.error('Erreur checkEmailAvailability:', error);
        res.status(500).json({ error: error.message });
    }
};