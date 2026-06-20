const db = require('../config/database');

// ==================== ENTREPRISES ====================

exports.getAllCompanies = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM societes ORDER BY nom_societe ASC');
        res.json(rows);
    } catch (error) {
        console.error('Erreur getAllCompanies:', error);
        res.status(500).json({ error: 'Erreur lors du chargement des sociétés' });
    }
};

exports.getCompanyById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query('SELECT * FROM societes WHERE id = ?', [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Société non trouvée' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error('Erreur getCompanyById:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération de la société' });
    }
};

exports.createCompany = async (req, res) => {
    try {
        const { nom_societe, adresse, telephone, email, secteur_activite, responsable } = req.body;
        const [result] = await db.query(
            'INSERT INTO societes (nom_societe, adresse, telephone, email, secteur_activite, responsable) VALUES (?, ?, ?, ?, ?, ?)',
            [nom_societe, adresse, telephone, email, secteur_activite, responsable]
        );
        // Retourner l'objet complet avec l'ID généré
        res.status(201).json({
            id: result.insertId,
            nom_societe,
            adresse,
            telephone,
            email,
            secteur_activite,
            responsable
        });
    } catch (error) {
        console.error('Erreur createCompany:', error);
        res.status(500).json({ error: 'Erreur lors de la création de la société' });
    }
};

exports.updateCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const { nom_societe, adresse, telephone, email, secteur_activite, responsable } = req.body;
        const [result] = await db.query(
            'UPDATE societes SET nom_societe = ?, adresse = ?, telephone = ?, email = ?, secteur_activite = ?, responsable = ? WHERE id = ?',
            [nom_societe, adresse, telephone, email, secteur_activite, responsable, id]
        );
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Société non trouvée' });
        }
        res.json({ message: 'Société mise à jour avec succès' });
    } catch (error) {
        console.error('Erreur updateCompany:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de la société' });
    }
};

exports.deleteCompany = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.query('DELETE FROM societes WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Société non trouvée' });
        }
        res.json({ message: 'Société supprimée avec succès' });
    } catch (error) {
        console.error('Erreur deleteCompany:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression de la société' });
    }
};

// ==================== CONVENTIONS ====================

exports.getAllConventions = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, s.nom_societe 
            FROM conventions c 
            LEFT JOIN societes s ON c.societe_id = s.id 
            ORDER BY c.date_debut DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Erreur getAllConventions:', error);
        res.status(500).json({ error: 'Erreur lors du chargement des conventions' });
    }
};

exports.getConventionById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await db.query(`
            SELECT c.*, s.nom_societe 
            FROM conventions c 
            LEFT JOIN societes s ON c.societe_id = s.id 
            WHERE c.id = ?
        `, [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Convention non trouvée' });
        }
        res.json(rows[0]);
    } catch (error) {
        console.error('Erreur getConventionById:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération de la convention' });
    }
};

exports.createConvention = async (req, res) => {
    try {
        const { societe_id, date_debut, date_fin, description_convention, etat } = req.body;
        
        // Vérifier que la société existe
        const [companyCheck] = await db.query('SELECT id FROM societes WHERE id = ?', [societe_id]);
        if (companyCheck.length === 0) {
            return res.status(400).json({ error: 'La société spécifiée n\'existe pas' });
        }
        
        const [result] = await db.query(
            'INSERT INTO conventions (societe_id, date_debut, date_fin, description_convention, etat) VALUES (?, ?, ?, ?, ?)',
            [societe_id, date_debut, date_fin, description_convention, etat]
        );
        res.status(201).json({ id: result.insertId, ...req.body });
    } catch (error) {
        console.error('Erreur createConvention:', error);
        res.status(500).json({ error: 'Erreur lors de la création de la convention' });
    }
};

exports.updateConvention = async (req, res) => {
    try {
        const { id } = req.params;
        const { societe_id, date_debut, date_fin, description_convention, etat } = req.body;
        
        // Vérifier que la convention existe
        const [convCheck] = await db.query('SELECT id FROM conventions WHERE id = ?', [id]);
        if (convCheck.length === 0) {
            return res.status(404).json({ error: 'Convention non trouvée' });
        }
        
        // Vérifier que la société existe
        const [companyCheck] = await db.query('SELECT id FROM societes WHERE id = ?', [societe_id]);
        if (companyCheck.length === 0) {
            return res.status(400).json({ error: 'La société spécifiée n\'existe pas' });
        }
        
        await db.query(
            'UPDATE conventions SET societe_id = ?, date_debut = ?, date_fin = ?, description_convention = ?, etat = ? WHERE id = ?',
            [societe_id, date_debut, date_fin, description_convention, etat, id]
        );
        res.json({ message: 'Convention mise à jour avec succès' });
    } catch (error) {
        console.error('Erreur updateConvention:', error);
        res.status(500).json({ error: 'Erreur lors de la mise à jour de la convention' });
    }
};

exports.deleteConvention = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await db.query('DELETE FROM conventions WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Convention non trouvée' });
        }
        res.json({ message: 'Convention supprimée avec succès' });
    } catch (error) {
        console.error('Erreur deleteConvention:', error);
        res.status(500).json({ error: 'Erreur lors de la suppression de la convention' });
    }
};

// ==================== STATISTIQUES ====================

exports.getStats = async (req, res) => {
    try {
        const [totalResult] = await db.query('SELECT COUNT(*) as total FROM conventions');
        const [enVigueurResult] = await db.query('SELECT COUNT(*) as en_vigueur FROM conventions WHERE etat = "en_vigueur"');
        const [expireResult] = await db.query('SELECT COUNT(*) as expire FROM conventions WHERE etat = "expire"');
        const [enNegociationResult] = await db.query('SELECT COUNT(*) as en_negociation FROM conventions WHERE etat = "en_negociation"');
        
        const stats = {
            total: totalResult[0]?.total || 0,
            en_vigueur: enVigueurResult[0]?.en_vigueur || 0,
            expire: expireResult[0]?.expire || 0,
            en_negociation: enNegociationResult[0]?.en_negociation || 0
        };
        
        res.json(stats);
    } catch (error) {
        console.error('Erreur getStats:', error);
        // En cas d'erreur (ex: table conventions inexistante), retourner des stats vides
        res.status(500).json({ error: 'Erreur lors du chargement des statistiques' });
    }
};