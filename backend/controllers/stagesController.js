const db = require('../config/database');

// ==================== STAGIAIRES ====================
exports.getAllStagiaires = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, nom, prenom, telephone, specialite, groupe FROM stagiaires ORDER BY nom');
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.getStagiaireById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query('SELECT * FROM stagiaires WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Stagiaire non trouvé' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createStagiaire = async (req, res) => {
    try {
        const { nom, prenom, telephone, specialite, groupe } = req.body;
        if (!nom || !prenom || !specialite || !groupe) {
            return res.status(400).json({ error: 'Nom, prénom, spécialité et groupe requis' });
        }
        const [result] = await db.query(
            'INSERT INTO stagiaires (nom, prenom, telephone, specialite, groupe) VALUES (?, ?, ?, ?, ?)',
            [nom, prenom, telephone || null, specialite, groupe]
        );
        res.status(201).json({ id: result.insertId, nom, prenom, telephone, specialite, groupe });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateStagiaire = async (req, res) => {
    try {
        const { id } = req.params;
        const { nom, prenom, telephone, specialite, groupe } = req.body;
        const [result] = await db.query(
            'UPDATE stagiaires SET nom = ?, prenom = ?, telephone = ?, specialite = ?, groupe = ? WHERE id = ?',
            [nom, prenom, telephone, specialite, groupe, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Stagiaire non trouvé' });
        res.json({ message: 'Stagiaire mis à jour' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteStagiaire = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.query('DELETE FROM stagiaires WHERE id = ?', [id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Stagiaire non trouvé' });
        res.json({ message: 'Stagiaire supprimé' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==================== PERSONNELS CFA ====================
exports.getAllPersonnels = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, nom, prenom, tache, role 
             FROM personnels_cfa_kairouan 
             ORDER BY nom`
        );
        // Ajouter un champ 'fonction' pour le frontend
        const formatted = rows.map(p => ({
            ...p,
            fonction: p.tache || p.role || 'Personnel CFA'
        }));
        res.json(formatted);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.createPersonnel = async (req, res) => {
    try {
        const { nom, prenom, fonction } = req.body;
        if (!nom || !prenom) {
            return res.status(400).json({ error: 'Nom et prénom requis' });
        }
        const [result] = await db.query(
            'INSERT INTO personnels_cfa_kairouan (nom, prenom, tache, role) VALUES (?, ?, ?, ?)',
            [nom, prenom, fonction || null, 'conseiller_pedagogique']
        );
        res.status(201).json({ 
            id: result.insertId, 
            nom, 
            prenom, 
            fonction: fonction || 'Conseiller pédagogique' 
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// Nouvelle méthode pour créer un personnel (tuteur CFA)
exports.createPersonnel = async (req, res) => {
    try {
        const { nom, prenom, fonction, email, telephone } = req.body;
        if (!nom || !prenom) {
            return res.status(400).json({ error: 'Nom et prénom requis' });
        }
        const [result] = await db.query(
            'INSERT INTO personnels_cfa_kairouan (nom, prenom, fonction, email, telephone, actif) VALUES (?, ?, ?, ?, ?, 1)',
            [nom, prenom, fonction || null, email || null, telephone || null]
        );
        res.status(201).json({ id: result.insertId, nom, prenom, fonction, email, telephone });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== SOCIETES ====================
exports.getAllSocietes = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, nom_societe, adresse, telephone, responsable FROM societes ORDER BY nom_societe');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getSocieteById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query('SELECT * FROM societes WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Société non trouvée' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createSociete = async (req, res) => {
    try {
        const { nom_societe, adresse, telephone, email, secteur_activite, responsable } = req.body;
        if (!nom_societe) return res.status(400).json({ error: 'Nom société requis' });
        const [result] = await db.query(
            'INSERT INTO societes (nom_societe, adresse, telephone, email, secteur_activite, responsable) VALUES (?, ?, ?, ?, ?, ?)',
            [nom_societe, adresse || null, telephone || null, email || null, secteur_activite || 'autre', responsable || null]
        );
        res.status(201).json({
            id: result.insertId,
            nom_societe,
            adresse,
            telephone,
            responsable
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateSociete = async (req, res) => {
    try {
        const { id } = req.params;
        const { nom_societe, adresse, telephone, email, secteur_activite, responsable } = req.body;
        const [result] = await db.query(
            'UPDATE societes SET nom_societe = ?, adresse = ?, telephone = ?, email = ?, secteur_activite = ?, responsable = ? WHERE id = ?',
            [nom_societe, adresse, telephone, email, secteur_activite, responsable, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Société non trouvée' });
        res.json({ message: 'Société mise à jour' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteSociete = async (req, res) => {
    try {
        const { id } = req.params;
        const [stages] = await db.query('SELECT id FROM stages WHERE societe_id = ?', [id]);
        if (stages.length > 0) {
            return res.status(400).json({ error: 'Impossible de supprimer cette société car elle a des stages associés' });
        }
        const [result] = await db.query('DELETE FROM societes WHERE id = ?', [id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Société non trouvée' });
        res.json({ message: 'Société supprimée' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==================== STAGES ====================
exports.getAllStages = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                s.*,
                st.nom AS nom_stagiaire,
                st.prenom AS prenom_stagiaire,
                st.telephone AS telephone_stagiaire,
                st.specialite,
                st.groupe,
                soc.nom_societe AS entreprise,
                soc.adresse AS adresse_entreprise,
                soc.telephone AS telephone_entreprise,
                s.tuteur_entreprise AS responsable_stage,
                p.nom AS tuteur_cfa_nom,
                p.prenom AS tuteur_cfa_prenom
            FROM stages s
            LEFT JOIN stagiaires st ON s.stagiaire_id = st.id
            LEFT JOIN societes soc ON s.societe_id = soc.id
            LEFT JOIN personnels_cfa_kairouan p ON s.tuteur_cfa_id = p.id
            ORDER BY s.created_at DESC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getStageById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query(`
            SELECT 
                s.*,
                st.nom AS nom_stagiaire,
                st.prenom AS prenom_stagiaire,
                st.telephone AS telephone_stagiaire,
                st.specialite,
                st.groupe,
                soc.nom_societe AS entreprise,
                soc.adresse AS adresse_entreprise,
                soc.telephone AS telephone_entreprise,
                s.tuteur_entreprise AS responsable_stage,
                p.nom AS tuteur_cfa_nom,
                p.prenom AS tuteur_cfa_prenom
            FROM stages s
            LEFT JOIN stagiaires st ON s.stagiaire_id = st.id
            LEFT JOIN societes soc ON s.societe_id = soc.id
            LEFT JOIN personnels_cfa_kairouan p ON s.tuteur_cfa_id = p.id
            WHERE s.id = ?
        `, [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Stage non trouvé' });
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createStage = async (req, res) => {
    try {
        const { 
            stagiaire_id, societe_id, date_debut, date_fin, tuteur_entreprise, 
            tuteur_cfa_id, assiduite, convention_signe, rapport_remis, 
            evaluation_entreprise, etat_stage 
        } = req.body;
        
        if (!stagiaire_id || !societe_id) {
            return res.status(400).json({ error: 'stagiaire_id et societe_id sont requis' });
        }
        
        const [result] = await db.query(
            `INSERT INTO stages 
            (stagiaire_id, societe_id, date_debut, date_fin, tuteur_entreprise, tuteur_cfa_id, 
             assiduite, convention_signe, rapport_remis, evaluation_entreprise, etat_stage)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                stagiaire_id, societe_id, date_debut || null, date_fin || null, 
                tuteur_entreprise || null, tuteur_cfa_id || null, 
                assiduite || 100, 
                convention_signe === undefined ? 0 : (convention_signe ? 1 : 0),
                rapport_remis === undefined ? 0 : (rapport_remis ? 1 : 0),
                evaluation_entreprise || null,
                etat_stage || 'en_cours'
            ]
        );
        res.status(201).json({ id: result.insertId, message: 'Stage créé' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateStage = async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            date_debut, date_fin, tuteur_entreprise, tuteur_cfa_id, 
            assiduite, convention_signe, rapport_remis, evaluation_entreprise, 
            etat_stage 
        } = req.body;
        
        const [result] = await db.query(
            `UPDATE stages SET 
                date_debut = ?, date_fin = ?, tuteur_entreprise = ?, tuteur_cfa_id = ?,
                assiduite = ?, convention_signe = ?, rapport_remis = ?, 
                evaluation_entreprise = ?, etat_stage = ?
            WHERE id = ?`,
            [
                date_debut || null, date_fin || null, tuteur_entreprise || null, tuteur_cfa_id || null,
                assiduite, 
                convention_signe === undefined ? 0 : (convention_signe ? 1 : 0),
                rapport_remis === undefined ? 0 : (rapport_remis ? 1 : 0),
                evaluation_entreprise || null,
                etat_stage, id
            ]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Stage non trouvé' });
        res.json({ message: 'Stage mis à jour' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateEtatStage = async (req, res) => {
    try {
        const { id } = req.params;
        const { etat_stage } = req.body;
        if (!['en_cours', 'approuve', 'non_approuve'].includes(etat_stage)) {
            return res.status(400).json({ error: 'État invalide' });
        }
        await db.query('UPDATE stages SET etat_stage = ? WHERE id = ?', [etat_stage, id]);
        res.json({ message: 'État mis à jour' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.updateAssiduite = async (req, res) => {
    try {
        const { id } = req.params;
        const { assiduite } = req.body;
        if (assiduite === undefined || assiduite < 0 || assiduite > 100) {
            return res.status(400).json({ error: 'Assiduité entre 0 et 100' });
        }
        await db.query('UPDATE stages SET assiduite = ? WHERE id = ?', [assiduite, id]);
        res.json({ message: 'Assiduité mise à jour' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteStage = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.query('DELETE FROM stages WHERE id = ?', [id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Stage non trouvé' });
        res.json({ message: 'Stage supprimé' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getStatsStages = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total,
                AVG(assiduite) as moyenne_assiduite,
                SUM(CASE WHEN etat_stage = 'approuve' THEN 1 ELSE 0 END) as approuves,
                SUM(CASE WHEN etat_stage = 'non_approuve' THEN 1 ELSE 0 END) as non_approuves,
                SUM(CASE WHEN etat_stage = 'en_cours' THEN 1 ELSE 0 END) as en_cours
            FROM stages
        `);
        res.json({
            total: stats[0].total || 0,
            moyenne_assiduite: Math.round(stats[0].moyenne_assiduite || 0),
            approuves: stats[0].approuves || 0,
            non_approuves: stats[0].non_approuves || 0,
            en_cours: stats[0].en_cours || 0
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};