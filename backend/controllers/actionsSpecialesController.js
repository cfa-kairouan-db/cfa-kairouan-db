const db = require('../config/database');

exports.getAllActions = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT a.*, 
                   CONCAT(p.prenom, ' ', p.nom) AS conseiller_nom
            FROM actions_speciales a
            LEFT JOIN personnels_cfa_kairouan p 
                ON a.conseiller_responsable_id = p.id
            ORDER BY a.date_arrivee_demande DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createAction = async (req, res) => {
    try {
        const { nom_demandeur, prenom_demandeur, cin, telephone, specialite_demandee,
                date_arrivee_demande, date_test, conseiller_responsable_id, remarque } = req.body;
        const [result] = await db.query(
            `INSERT INTO actions_speciales 
             (nom_demandeur, prenom_demandeur, cin, telephone, specialite_demandee,
              date_arrivee_demande, date_test, conseiller_responsable_id, remarque)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [nom_demandeur, prenom_demandeur, cin, telephone, specialite_demandee,
             date_arrivee_demande, date_test, conseiller_responsable_id || null, remarque || null]
        );
        res.status(201).json({ id: result.insertId });
    } catch (error) {
        console.error('Erreur createAction:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateAction = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const fields = [];
        const values = [];

        const allowedFields = [
            'nom_demandeur', 'prenom_demandeur', 'cin', 'telephone',
            'specialite_demandee', 'date_arrivee_demande', 'date_test',
            'conseiller_responsable_id', 'remarque', 'resultat'
        ];

        for (const key of allowedFields) {
            if (updates[key] !== undefined) {
                fields.push(`${key} = ?`);
                values.push(updates[key]);
            }
        }

        if (fields.length === 0) {
            return res.status(400).json({ error: 'Aucun champ à mettre à jour' });
        }

        values.push(id);
        await db.query(`UPDATE actions_speciales SET ${fields.join(', ')} WHERE id = ?`, values);
        res.json({ message: 'Action mise à jour avec succès' });
    } catch (error) {
        console.error('Erreur updateAction:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateResultat = async (req, res) => {
    try {
        const { id } = req.params;
        const { resultat } = req.body;
        // Vérifier que resultat est valide
        if (!['reussi', 'echec', 'en_attente'].includes(resultat)) {
            return res.status(400).json({ error: 'Résultat invalide' });
        }
        await db.query('UPDATE actions_speciales SET resultat = ? WHERE id = ?', [resultat, id]);
        res.json({ message: 'Résultat mis à jour avec succès' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.updateRemark = async (req, res) => {
    try {
        const { id } = req.params;
        const { remarque } = req.body;
        await db.query('UPDATE actions_speciales SET remarque = ? WHERE id = ?', [remarque, id]);
        res.json({ message: 'Remarque mise à jour avec succès' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteAction = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM actions_speciales WHERE id = ?', [id]);
        res.json({ message: 'Action supprimée avec succès' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getStatsActions = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN resultat = 'reussi' THEN 1 ELSE 0 END) as reussis,
                SUM(CASE WHEN resultat = 'echec' THEN 1 ELSE 0 END) as echecs,
                SUM(CASE WHEN resultat = 'en_attente' THEN 1 ELSE 0 END) as en_attente
            FROM actions_speciales
        `);
        res.json(stats[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};