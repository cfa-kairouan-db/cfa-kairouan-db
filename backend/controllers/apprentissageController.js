const db = require('../config/database');

exports.getAllContrats = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT 
                ca.*,
                s.nom_societe as societe_nom,
                a.nom as apprenti_nom,
                a.prenom as apprenti_prenom,
                p.nom as conseiller_nom,
                p.prenom as conseiller_prenom
            FROM contrats_apprentissage ca
            LEFT JOIN societes s ON ca.societe_id = s.id
            LEFT JOIN apprentis a ON ca.apprenti_id = a.id
            LEFT JOIN personnels_cfa_kairouan p ON ca.conseiller_pedagogique_id = p.id
            ORDER BY ca.date_debut DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error('Erreur getAllContrats:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.createContrat = async (req, res) => {
    try {
        const {
            numero_contrat, date_debut, date_fin, societe_id, apprenti_id, 
            conseiller_pedagogique_id, etat_contrat
        } = req.body;
        
        const [result] = await db.query(
            `INSERT INTO contrats_apprentissage 
            (numero_contrat, date_debut, date_fin, societe_id, apprenti_id, 
            conseiller_pedagogique_id, etat_contrat) 
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                numero_contrat, date_debut, date_fin, societe_id, apprenti_id, 
                conseiller_pedagogique_id || null, etat_contrat || 'en_cours'
            ]
        );
        res.status(201).json({ id: result.insertId });
    } catch (error) {
        console.error('Erreur createContrat:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateContrat = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
        const values = Object.values(updates);
        values.push(id);
        
        await db.query(`UPDATE contrats_apprentissage SET ${fields} WHERE id = ?`, values);
        res.json({ message: 'Contrat mis à jour avec succès' });
    } catch (error) {
        console.error('Erreur updateContrat:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateEtatContrat = async (req, res) => {
    try {
        const { id } = req.params;
        const { etat_contrat } = req.body;
        
        await db.query('UPDATE contrats_apprentissage SET etat_contrat = ? WHERE id = ?', [etat_contrat, id]);
        res.json({ message: 'État du contrat mis à jour avec succès' });
    } catch (error) {
        console.error('Erreur updateEtatContrat:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.deleteContrat = async (req, res) => {
    try {
        const { id } = req.params;
        await db.query('DELETE FROM contrats_apprentissage WHERE id = ?', [id]);
        res.json({ message: 'Contrat supprimé avec succès' });
    } catch (error) {
        console.error('Erreur deleteContrat:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.getStatsApprentissage = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN etat_contrat = 'en_cours' THEN 1 ELSE 0 END) as en_cours,
                SUM(CASE WHEN etat_contrat = 'resilie' THEN 1 ELSE 0 END) as resilie,
                SUM(CASE WHEN etat_contrat = 'termine' THEN 1 ELSE 0 END) as termine
            FROM contrats_apprentissage
        `);
        res.json(stats[0]);
    } catch (error) {
        console.error('Erreur getStatsApprentissage:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.getAllSocietes = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM societes ORDER BY nom_societe ASC');
        res.json(rows);
    } catch (error) {
        console.error('Erreur getAllSocietes:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.getAllApprentis = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM apprentis ORDER BY nom ASC, prenom ASC');
        res.json(rows);
    } catch (error) {
        console.error('Erreur getAllApprentis:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.getAllConseillers = async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id, nom, prenom FROM personnels_cfa_kairouan ORDER BY nom ASC, prenom ASC');
        res.json(rows);
    } catch (error) {
        console.error('Erreur getAllConseillers:', error);
        res.status(500).json({ error: error.message });
    }
};

// ========== CRÉATION SOCIÉTÉ - VERSION CORRIGÉE ==========
exports.createSociete = async (req, res) => {
    try {
        console.log('=== createSociete CALLED ===');
        console.log('Request body:', req.body);
        
        const { nom_societe, adresse, telephone, email, responsable, secteur_activite } = req.body;
        
        // Validation
        if (!nom_societe || nom_societe.trim() === '') {
            return res.status(400).json({ 
                error: 'Le nom de la société est requis',
                success: false 
            });
        }
        
        const nom_societe_clean = nom_societe.trim();
        
        // Insertion
        const [result] = await db.query(
            `INSERT INTO societes (nom_societe, adresse, telephone, email, responsable, secteur_activite) 
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                nom_societe_clean,
                adresse || null,
                telephone || null,
                email || null,
                responsable || null,
                secteur_activite || null
            ]
        );
        
        // Récupérer la société créée
        const [newCompany] = await db.query(
            'SELECT id, nom_societe FROM societes WHERE id = ?', 
            [result.insertId]
        );
        
        console.log('Société créée avec succès:', newCompany[0]);
        
        // Retourner la réponse
        return res.status(201).json({
            success: true,
            id: newCompany[0].id,
            nom_societe: newCompany[0].nom_societe
        });
        
    } catch (error) {
        console.error('ERREUR createSociete:', error);
        
        // Gestion erreur doublon
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ 
                error: 'Cette société existe déjà',
                success: false 
            });
        }
        
        return res.status(500).json({ 
            error: 'Erreur lors de la création de la société: ' + error.message,
            success: false
        });
    }
};

// ========== CRÉATION APPRENTI ==========
exports.createApprenti = async (req, res) => {
    try {
        console.log('=== createApprenti CALLED ===');
        console.log('Request body:', req.body);
        
        const { nom, prenom, cin, telephone, adresse, date_naissance, niveau_etude, nom_parent_tuteur, telephone_parent_tuteur } = req.body;
        
        if (!nom || nom.trim() === '') {
            return res.status(400).json({ error: 'Le nom est requis', success: false });
        }
        if (!prenom || prenom.trim() === '') {
            return res.status(400).json({ error: 'Le prénom est requis', success: false });
        }
        if (!cin || cin.trim() === '') {
            return res.status(400).json({ error: 'Le CIN est requis', success: false });
        }
        if (!date_naissance || date_naissance.trim() === '') {
            return res.status(400).json({ error: 'La date de naissance est requise', success: false });
        }

        const birthDate = new Date(date_naissance);
        if (Number.isNaN(birthDate.getTime())) {
            return res.status(400).json({ error: 'La date de naissance est invalide', success: false });
        }

        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age -= 1;
        }

        if (age < 15) {
            return res.status(400).json({ error: 'L\'apprenti doit avoir au moins 15 ans', success: false });
        }
        
        const [result] = await db.query(
            `INSERT INTO apprentis (nom, prenom, cin, telephone, adresse, date_naissance, niveau_etude, nom_parent_tuteur, telephone_parent_tuteur) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                nom.trim(), prenom.trim(), 
                cin || null, telephone || null, adresse || null, 
                date_naissance || null, niveau_etude || null, 
                nom_parent_tuteur || null, telephone_parent_tuteur || null
            ]
        );
        
        const [newApprenti] = await db.query('SELECT id, nom, prenom FROM apprentis WHERE id = ?', [result.insertId]);
        
        console.log('Apprenti créé:', newApprenti[0]);
        
        res.status(201).json({
            success: true,
            id: newApprenti[0].id,
            nom: newApprenti[0].nom,
            prenom: newApprenti[0].prenom
        });
        
    } catch (error) {
        console.error('Erreur createApprenti:', error);
        res.status(500).json({ error: error.message, success: false });
    }
};

// ========== CRÉATION CONSEILLER ==========
exports.createConseiller = async (req, res) => {
    try {
        console.log('=== createConseiller CALLED ===');
        console.log('Request body:', req.body);
        
        const { identifiant_unique, nom, prenom, tache } = req.body;
        
        if (!identifiant_unique || identifiant_unique.trim() === '') {
            return res.status(400).json({ error: 'L\'identifiant unique est requis', success: false });
        }
        if (!nom || nom.trim() === '') {
            return res.status(400).json({ error: 'Le nom est requis', success: false });
        }
        if (!prenom || prenom.trim() === '') {
            return res.status(400).json({ error: 'Le prénom est requis', success: false });
        }
        
        const [result] = await db.query(
            `INSERT INTO personnels_cfa_kairouan (identifiant_unique, nom, prenom, tache) 
            VALUES (?, ?, ?, ?)`,
            [
                identifiant_unique.trim(),
                nom.trim(),
                prenom.trim(),
                tache || null
            ]
        );
        
        const [newConseiller] = await db.query('SELECT id, nom, prenom FROM personnels_cfa_kairouan WHERE id = ?', [result.insertId]);
        
        console.log('Conseiller créé:', newConseiller[0]);
        
        res.status(201).json({
            success: true,
            id: newConseiller[0].id,
            nom: newConseiller[0].nom,
            prenom: newConseiller[0].prenom
        });
        
    } catch (error) {
        console.error('Erreur createConseiller:', error);
        res.status(500).json({ error: error.message, success: false });
    }
};