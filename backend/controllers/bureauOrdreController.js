const db = require('../config/database');
const path = require('path');
const fs = require('fs');

// Helper pour convertir les pièces jointes (stockées en JSON) en tableau
const toArray = (value) => {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return value ? [value] : [];
        }
    }
    return [];
};

// ==================== COURRIERS ====================

// Récupérer tous les courriers
exports.getAllCourriers = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT * FROM bureau_ordre ORDER BY date_courrier DESC
        `);
        const courriers = rows.map(c => ({
            ...c,
            pieces_jointes: toArray(c.pieces_jointes)
        }));
        res.json(courriers);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// Récupérer un courrier par ID
exports.getCourrierById = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT * FROM bureau_ordre WHERE id = ?`, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Courrier non trouvé' });
        const courrier = {
            ...rows[0],
            pieces_jointes: toArray(rows[0].pieces_jointes)
        };
        res.json(courrier);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// Créer un courrier (avec pièces jointes et bureau_affecte unique)
exports.createCourrier = async (req, res) => {
    const { numero_courrier, genre, date_courrier, adresse_courrier, nature, description, bureau_affecte } = req.body;
    const pieces_jointes = req.files ? req.files.map(f => f.path.replace(/\\/g, '/')) : [];

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [result] = await connection.query(
            `INSERT INTO bureau_ordre 
             (numero_courrier, genre, date_courrier, adresse_courrier, nature, description, bureau_affecte, pieces_jointes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [numero_courrier, genre, date_courrier, adresse_courrier, nature, description, bureau_affecte || null, JSON.stringify(pieces_jointes)]
        );
        await connection.commit();
        res.status(201).json({ id: result.insertId, message: 'Courrier créé' });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

// Mettre à jour un courrier (gère la suppression/ajout de fichiers)
exports.updateCourrier = async (req, res) => {
    const { id } = req.params;
    const { numero_courrier, genre, date_courrier, adresse_courrier, nature, description, bureau_affecte, existing_files } = req.body;

    // Récupérer les anciens fichiers
    const [old] = await db.query(`SELECT pieces_jointes FROM bureau_ordre WHERE id = ?`, [id]);
    const oldFiles = toArray(old[0]?.pieces_jointes);

    // Fichiers à conserver (ceux qui sont encore cochés)
    let keepFiles = [];
    if (existing_files) {
        try { keepFiles = JSON.parse(existing_files); } catch(e) { keepFiles = []; }
    }

    // Nouveaux fichiers uploadés
    const newFiles = req.files || [];
    const newFilesPaths = newFiles.map(f => f.path.replace(/\\/g, '/'));

    // Ensemble final des fichiers
    const allFiles = [...keepFiles, ...newFilesPaths];

    // Supprimer physiquement les fichiers qui ne sont plus dans la liste
    oldFiles.forEach(file => {
        if (!allFiles.includes(file) && fs.existsSync(file)) {
            fs.unlink(file, (err) => { if (err) console.error('Erreur suppression fichier:', err); });
        }
    });

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(
            `UPDATE bureau_ordre 
             SET numero_courrier=?, genre=?, date_courrier=?, adresse_courrier=?, nature=?, description=?, bureau_affecte=?, pieces_jointes=?
             WHERE id=?`,
            [numero_courrier, genre, date_courrier, adresse_courrier, nature, description, bureau_affecte || null, JSON.stringify(allFiles), id]
        );
        await connection.commit();
        res.json({ message: 'Courrier mis à jour' });
    } catch (error) {
        await connection.rollback();
        // En cas d'erreur, supprimer les nouveaux fichiers uploadés pour ne pas les laisser orphelins
        newFilesPaths.forEach(f => { if (fs.existsSync(f)) fs.unlink(f, () => {}); });
        console.error(error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

// Supprimer un courrier (et ses fichiers physiques)
exports.deleteCourrier = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.query(`SELECT pieces_jointes FROM bureau_ordre WHERE id = ?`, [id]);
        if (rows.length) {
            const files = toArray(rows[0].pieces_jointes);
            files.forEach(file => {
                if (file && fs.existsSync(file)) fs.unlink(file, (err) => { if (err) console.error(err); });
            });
        }
        await db.query(`DELETE FROM bureau_ordre WHERE id = ?`, [id]);
        res.json({ message: 'Courrier supprimé' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// Affecter un courrier à un seul bureau (avec notification)
exports.affecterCourrier = async (req, res) => {
    const { id } = req.params;
    const { bureau_affecte } = req.body; // chaîne simple, par ex "developpement"

    if (!bureau_affecte) {
        return res.status(400).json({ error: 'Le champ bureau_affecte est requis' });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        // Mise à jour du champ bureau_affecte
        await connection.query(
            `UPDATE bureau_ordre SET bureau_affecte = ? WHERE id = ?`,
            [bureau_affecte, id]
        );

        // Récupérer le numéro du courrier pour le message
        const [courrier] = await connection.query(
            `SELECT numero_courrier FROM bureau_ordre WHERE id = ?`,
            [id]
        );
        const numero = courrier[0]?.numero_courrier || 'N° inconnu';

        // Notifier les responsables de ce bureau et le directeur
        const [users] = await connection.query(
            `SELECT id FROM users WHERE (role = 'responsable' AND bureau = ?) OR (role = 'directeur' AND bureau = 'tous')`,
            [bureau_affecte]
        );
        for (const user of users) {
            await connection.query(
                `INSERT INTO notifications (user_id, message, type, lien, lu, created_at)
                 VALUES (?, ?, 'info', ?, 0, NOW())`,
                [user.id, `📬 Courrier ${numero} affecté au bureau ${bureau_affecte}`, `/bureau-ordre?courrier=${id}`]
            );
        }

        await connection.commit();
        res.json({ message: 'Affectation mise à jour' });
    } catch (error) {
        await connection.rollback();
        console.error('Erreur affecterCourrier:', error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

// Télécharger un fichier joint
exports.downloadFile = async (req, res) => {
    const filepath = req.params.filepath;
    // Sécurisation du chemin (ne pas sortir du répertoire uploads)
    const safePath = path.join(__dirname, '..', filepath);
    if (!fs.existsSync(safePath)) {
        return res.status(404).json({ error: 'Fichier non trouvé' });
    }
    res.download(safePath);
};

// ==================== NOTIFICATIONS ====================

exports.getNotifications = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
            [req.user.id]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.markNotificationAsRead = async (req, res) => {
    try {
        await db.query(`UPDATE notifications SET lu = 1 WHERE id = ? AND user_id = ?`, [req.params.id, req.user.id]);
        res.json({ message: 'Notification marquée lue' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.markAllNotificationsAsRead = async (req, res) => {
    try {
        await db.query(`UPDATE notifications SET lu = 1 WHERE user_id = ? AND lu = 0`, [req.user.id]);
        res.json({ message: 'Toutes les notifications marquées lues' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.countUnreadNotifications = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND lu = 0`, [req.user.id]);
        res.json({ count: rows[0].count });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};