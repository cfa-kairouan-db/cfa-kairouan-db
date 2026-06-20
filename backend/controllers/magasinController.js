const db = require('../config/database');
const axios = require('axios');

const IA_SERVICE_URL = process.env.IA_SERVICE_URL || 'http://localhost:5002/predict';
const MOCK_IA = process.env.MOCK_IA === 'true';

function genererNumero(prefix) {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

// ==================== PRODUITS ====================
exports.getProduits = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.*, f.raison_sociale AS fournisseur_nom
            FROM produits p
            LEFT JOIN fournisseurs f ON p.fournisseur_id = f.id
            ORDER BY p.code
        `);
        // Option : renommer prix_unitaire_ht en prix_ht pour le front
        const produits = rows.map(p => ({
            ...p,
            prix_ht: p.prix_unitaire_ht
        }));
        res.json(produits);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createProduit = async (req, res) => {
    const { code, designation, categorie, unite, prix_ht, tva, seuil_alerte, stock_actuel, fournisseur_id } = req.body;
    try {
        const [result] = await db.query(
            `INSERT INTO produits (code, designation, categorie, unite, prix_unitaire_ht, tva, seuil_alerte, stock_actuel, fournisseur_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [code, designation, categorie, unite, prix_ht || 0, tva || 19, seuil_alerte || 5, stock_actuel || 0, fournisseur_id || null]
        );
        res.status(201).json({ id: result.insertId, message: 'Produit créé' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateProduit = async (req, res) => {
    const { code, designation, categorie, unite, prix_ht, tva, seuil_alerte, stock_actuel, fournisseur_id } = req.body;
    try {
        await db.query(
            `UPDATE produits 
             SET code=?, designation=?, categorie=?, unite=?, prix_unitaire_ht=?, tva=?, seuil_alerte=?, stock_actuel=?, fournisseur_id=?
             WHERE id=?`,
            [code, designation, categorie, unite, prix_ht || 0, tva || 19, seuil_alerte || 5, stock_actuel || 0, fournisseur_id || null, req.params.id]
        );
        res.json({ message: 'Produit mis à jour' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.deleteProduit = async (req, res) => {
    try {
        await db.query(`DELETE FROM produits WHERE id = ?`, [req.params.id]);
        res.json({ message: 'Produit supprimé' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==================== FOURNISSEURS ====================
exports.getFournisseurs = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id, raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib
            FROM fournisseurs
            ORDER BY raison_sociale
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.createFournisseur = async (req, res) => {
    const { raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib } = req.body;
    try {
        const [result] = await db.query(
            `INSERT INTO fournisseurs (raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib]
        );
        res.status(201).json({ id: result.insertId, raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.updateFournisseur = async (req, res) => {
    const { raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib } = req.body;
    try {
        await db.query(
            `UPDATE fournisseurs
             SET raison_sociale=?, personne_contact=?, telephone=?, email=?, adresse=?, matricule_fiscale=?, rib=?
             WHERE id=?`,
            [raison_sociale, personne_contact, telephone, email, adresse, matricule_fiscale, rib, req.params.id]
        );
        res.json({ message: 'Fournisseur mis à jour' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.deleteFournisseur = async (req, res) => {
    try {
        await db.query(`DELETE FROM fournisseurs WHERE id = ?`, [req.params.id]);
        res.json({ message: 'Fournisseur supprimé' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== COMMANDES ====================
exports.getCommandes = async (req, res) => {
    try {
        const query = `
            SELECT bc.*, f.raison_sociale as fournisseur_nom
            FROM bons_commande bc
            JOIN fournisseurs f ON bc.fournisseur_id = f.id
            ORDER BY bc.date_commande DESC
        `;
        const [rows] = await db.query(query);
        for (let cmd of rows) {
            const [lignes] = await db.query(`
                SELECT lc.*, p.designation, p.code, p.unite
                FROM ligne_commande lc
                JOIN produits p ON lc.produit_id = p.id
                WHERE lc.commande_id = ?
            `, [cmd.id]);
            cmd.lignes = lignes;
        }
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.getCommandeById = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT bc.*, f.raison_sociale as fournisseur_nom
            FROM bons_commande bc
            JOIN fournisseurs f ON bc.fournisseur_id = f.id
            WHERE bc.id = ?
        `, [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Commande non trouvée' });
        const commande = rows[0];
        const [lignes] = await db.query(`
            SELECT lc.*, p.designation, p.code, p.unite
            FROM ligne_commande lc
            JOIN produits p ON lc.produit_id = p.id
            WHERE lc.commande_id = ?
        `, [commande.id]);
        commande.lignes = lignes;
        res.json(commande);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createCommande = async (req, res) => {
    const { fournisseur_id, numero_commande, date_commande, commentaire, lignes } = req.body;
    const numero = numero_commande || genererNumero('BC');
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [cmdResult] = await connection.query(
            `INSERT INTO bons_commande (numero, fournisseur_id, date_commande, commentaire, statut)
             VALUES (?, ?, ?, ?, 'envoye')`,
            [numero, fournisseur_id, date_commande, commentaire]
        );
        const commande_id = cmdResult.insertId;
        for (const ligne of lignes) {
            await connection.query(
                `INSERT INTO ligne_commande (commande_id, produit_id, quantite_commandee, prix_unitaire_ht, quantite_recue)
                 VALUES (?, ?, ?, ?, 0)`,
                [commande_id, ligne.produit_id, ligne.quantite, ligne.prix_unitaire_ht]
            );
        }
        await connection.commit();
        res.status(201).json({ message: 'Commande créée', commande_id, numero });
    } catch (error) {
        await connection.rollback();
        console.error('Erreur SQL dans createCommande:', error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

exports.deleteCommande = async (req, res) => {
    try {
        await db.query(`DELETE FROM bons_commande WHERE id = ?`, [req.params.id]);
        res.json({ message: 'Commande supprimée' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.updateCommande = async (req, res) => {
    const { fournisseur_id, numero_commande, date_commande, commentaire, lignes } = req.body;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        await connection.query(
            `UPDATE bons_commande
             SET fournisseur_id = ?, numero = ?, date_commande = ?, commentaire = ?
             WHERE id = ?`,
            [fournisseur_id, numero_commande, date_commande, commentaire, req.params.id]
        );
        await connection.query(`DELETE FROM ligne_commande WHERE commande_id = ?`, [req.params.id]);
        for (const ligne of lignes) {
            const quantite = parseInt(ligne.quantite) || 0;
            if (quantite <= 0) continue;
            await connection.query(
                `INSERT INTO ligne_commande (commande_id, produit_id, quantite_commandee, prix_unitaire_ht, quantite_recue)
                 VALUES (?, ?, ?, ?, 0)`,
                [req.params.id, ligne.produit_id, quantite, parseFloat(ligne.prix_unitaire_ht) || 0]
            );
        }
        await connection.commit();
        res.json({ message: 'Commande mise à jour' });
    } catch (error) {
        await connection.rollback();
        console.error('Erreur updateCommande:', error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

// ==================== RÉCEPTIONS ====================
exports.getReceptions = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, bc.numero as commande_numero, f.raison_sociale as fournisseur_nom
            FROM receptions r
            JOIN bons_commande bc ON r.commande_id = bc.id
            JOIN fournisseurs f ON bc.fournisseur_id = f.id
            ORDER BY r.date_reception DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.createReception = async (req, res) => {
    const { commande_id, numero_reception, date_reception, conforme_qualitative, conforme_quantitative, observations } = req.body;
    const numero = numero_reception || genererNumero('BR');
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [recResult] = await connection.query(
            `INSERT INTO receptions (commande_id, numero_reception, date_reception, conforme_qualitative, conforme_quantitative, observations)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [commande_id, numero, date_reception, conforme_qualitative, conforme_quantitative, observations]
        );

        if (conforme_qualitative && conforme_quantitative) {
            const [lignes] = await connection.query(
                `SELECT produit_id, quantite_commandee FROM ligne_commande WHERE commande_id = ?`,
                [commande_id]
            );
            for (const ligne of lignes) {
                await connection.query(
                    `UPDATE ligne_commande SET quantite_recue = quantite_recue + ? WHERE commande_id = ? AND produit_id = ?`,
                    [ligne.quantite_commandee, commande_id, ligne.produit_id]
                );
                const [prod] = await connection.query(`SELECT stock_actuel FROM produits WHERE id = ?`, [ligne.produit_id]);
                const stockAvant = prod[0].stock_actuel;
                const stockApres = stockAvant + ligne.quantite_commandee;
                await connection.query(`UPDATE produits SET stock_actuel = ? WHERE id = ?`, [stockApres, ligne.produit_id]);
                await connection.query(
                    `INSERT INTO mouvements_stock (produit_id, type, quantite, reference, stock_avant, stock_apres)
                     VALUES (?, 'entree', ?, ?, ?, ?)`,
                    [ligne.produit_id, ligne.quantite_commandee, commande_id, stockAvant, stockApres]
                );
            }
            await connection.query(`UPDATE bons_commande SET statut = 'recu' WHERE id = ?`, [commande_id]);
        } else {
            await connection.query(`UPDATE bons_commande SET statut = 'partiellement_recu' WHERE id = ?`, [commande_id]);
        }

        await connection.commit();
        res.status(201).json({ message: 'Réception enregistrée', reception_id: recResult.insertId, numero });
    } catch (error) {
        await connection.rollback();
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

exports.updateReception = async (req, res) => {
    const { conforme_qualitative, conforme_quantitative, observations } = req.body;
    const reception_id = req.params.id;
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [rec] = await connection.query(`SELECT commande_id, conforme_qualitative, conforme_quantitative FROM receptions WHERE id = ?`, [reception_id]);
        if (!rec.length) throw new Error('Réception non trouvée');
        const oldQual = rec[0].conforme_qualitative;
        const oldQuant = rec[0].conforme_quantitative;
        const commande_id = rec[0].commande_id;

        await connection.query(
            `UPDATE receptions SET conforme_qualitative = ?, conforme_quantitative = ?, observations = ? WHERE id = ?`,
            [conforme_qualitative, conforme_quantitative, observations, reception_id]
        );

        if (conforme_qualitative && conforme_quantitative && (!oldQual || !oldQuant)) {
            const [lignes] = await connection.query(
                `SELECT produit_id, quantite_commandee - quantite_recue AS reste FROM ligne_commande WHERE commande_id = ? AND quantite_commandee > quantite_recue`,
                [commande_id]
            );
            for (const ligne of lignes) {
                const qte = ligne.reste;
                if (qte <= 0) continue;
                await connection.query(
                    `UPDATE ligne_commande SET quantite_recue = quantite_recue + ? WHERE commande_id = ? AND produit_id = ?`,
                    [qte, commande_id, ligne.produit_id]
                );
                const [prod] = await connection.query(`SELECT stock_actuel FROM produits WHERE id = ? FOR UPDATE`, [ligne.produit_id]);
                const stockAvant = prod[0].stock_actuel;
                const stockApres = stockAvant + qte;
                await connection.query(`UPDATE produits SET stock_actuel = ? WHERE id = ?`, [stockApres, ligne.produit_id]);
                await connection.query(
                    `INSERT INTO mouvements_stock (produit_id, type, quantite, reference, stock_avant, stock_apres)
                     VALUES (?, 'entree', ?, ?, ?, ?)`,
                    [ligne.produit_id, qte, commande_id, stockAvant, stockApres]
                );
            }
            const [totaux] = await connection.query(
                `SELECT SUM(quantite_commandee) AS total_cmd, SUM(quantite_recue) AS total_recu FROM ligne_commande WHERE commande_id = ?`,
                [commande_id]
            );
            if (totaux[0].total_recu >= totaux[0].total_cmd) {
                await connection.query(`UPDATE bons_commande SET statut = 'recu' WHERE id = ?`, [commande_id]);
            } else {
                await connection.query(`UPDATE bons_commande SET statut = 'partiellement_recu' WHERE id = ?`, [commande_id]);
            }
        }

        await connection.commit();
        res.json({ message: 'Réception mise à jour' });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

// ==================== SORTIES (BSM) ====================
exports.getSorties = async (req, res) => {
    try {
        const [sorties] = await db.query(`
            SELECT b.*, 
                   p.nom AS demandeur_nom, 
                   p.prenom AS demandeur_prenom,
                   p.categorie_demandeur
            FROM bons_sortie b
            LEFT JOIN personnels_cfa_kairouan p ON b.demandeur_id = p.id
            ORDER BY b.date_demande DESC
        `);

        for (let sortie of sorties) {
            const [lignes] = await db.query(`
                SELECT l.*, 
                       pr.designation AS produit_designation,
                       pr.unite
                FROM ligne_sortie l
                JOIN produits pr ON l.produit_id = pr.id
                WHERE l.sortie_id = ?
            `, [sortie.id]);
            sortie.lignes = lignes;
        }

        res.json(sorties);
    } catch (error) {
        console.error('Erreur getSorties:', error);
        res.status(500).json({ error: 'Erreur récupération sorties', details: error.message });
    }
};

exports.createSortie = async (req, res) => {
    const { demandeur_id, lignes } = req.body;
    const numero = genererNumero('BSM');
    const date_demande = new Date().toISOString().slice(0,10);
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [sortieResult] = await connection.query(
            `INSERT INTO bons_sortie (numero, demandeur_id, date_demande, statut)
             VALUES (?, ?, ?, 'en_attente')`,
            [numero, demandeur_id, date_demande]
        );
        const sortie_id = sortieResult.insertId;
        for (const ligne of lignes) {
            await connection.query(
                `INSERT INTO ligne_sortie (sortie_id, produit_id, quantite) VALUES (?, ?, ?)`,
                [sortie_id, ligne.produit_id, ligne.quantite]
            );
        }
        await connection.commit();
        res.status(201).json({ message: 'Demande de sortie créée', sortie_id });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

exports.validerSortie = async (req, res) => {
    const sortie_id = req.params.id;
    try {
        await db.query(`UPDATE bons_sortie SET statut = 'valide' WHERE id = ?`, [sortie_id]);
        res.json({ message: 'BSM validé' });
    } catch (error) {
        console.error('Erreur validation:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.executerSortie = async (req, res) => {
    const sortie_id = req.params.id;
    const date_sortie = new Date().toISOString().slice(0,10);
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [sortie] = await connection.query(
            `SELECT statut FROM bons_sortie WHERE id = ? FOR UPDATE`,
            [sortie_id]
        );
        if (!sortie.length) throw new Error('BSM inexistant');
        if (sortie[0].statut !== 'valide') throw new Error('Le BSM doit être validé avant sortie');

        const [lignes] = await connection.query(
            `SELECT produit_id, quantite FROM ligne_sortie WHERE sortie_id = ?`,
            [sortie_id]
        );

        for (const ligne of lignes) {
            const [produit] = await connection.query(
                `SELECT stock_actuel FROM produits WHERE id = ? FOR UPDATE`,
                [ligne.produit_id]
            );
            const stockActuel = produit[0].stock_actuel;
            if (stockActuel < ligne.quantite) {
                throw new Error(`Stock insuffisant pour le produit id ${ligne.produit_id}`);
            }
            const nouveauStock = stockActuel - ligne.quantite;
            await connection.query(
                `UPDATE produits SET stock_actuel = ? WHERE id = ?`,
                [nouveauStock, ligne.produit_id]
            );
           await connection.query(
                 `INSERT INTO mouvements_stock (produit_id, type, quantite, reference, stock_avant, stock_apres)
                 VALUES (?, 'sortie', ?, ?, ?, ?)`,
                 [ligne.produit_id, ligne.quantite, `BSM-${sortie_id}`, stockActuel, nouveauStock]
            );
            
        }

        await connection.query(
            `UPDATE bons_sortie SET statut = 'sorti', date_sortie = ? WHERE id = ?`,
            [date_sortie, sortie_id]
        );

        await connection.commit();
        res.json({ message: 'Sortie effectuée avec succès' });
    } catch (error) {
        await connection.rollback();
        console.error('Erreur executerSortie:', error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};

// ==================== PERSONNELS (demandeurs) ====================
exports.getPersonnels = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id, nom, prenom, role, categorie_demandeur
            FROM personnels_cfa_kairouan
            ORDER BY nom, prenom
        `);
        res.json(rows);
    } catch (error) {
        console.error('Erreur getPersonnels:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.createPersonnel = async (req, res) => {
    const { nom, prenom, role, categorie_demandeur, identifiant_unique } = req.body;
    if (!nom || !prenom) {
        return res.status(400).json({ error: 'Le nom et le prénom sont requis' });
    }
    try {
        const [result] = await db.query(
            `INSERT INTO personnels_cfa_kairouan (nom, prenom, role, categorie_demandeur, identifiant_unique)
             VALUES (?, ?, ?, ?, ?)`,
            [nom, prenom, role || 'agent_administratif', categorie_demandeur || 'agent_administratif', identifiant_unique || null]
        );
        const [newPersonnel] = await db.query(
            `SELECT id, nom, prenom, role, categorie_demandeur, identifiant_unique
             FROM personnels_cfa_kairouan WHERE id = ?`,
            [result.insertId]
        );
        res.status(201).json(newPersonnel[0]);
    } catch (error) {
        console.error('Erreur createPersonnel:', error);
        res.status(500).json({ error: 'Erreur lors de la création du personnel' });
    }
};

// ==================== MOUVEMENTS STOCK ====================
exports.getMouvements = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT m.*, p.designation, p.code
            FROM mouvements_stock m
            JOIN produits p ON m.produit_id = p.id
            ORDER BY m.date_mouvement DESC
            LIMIT 100
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==================== ALERTES STOCK ====================
exports.getAlertes = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.id, p.code, p.designation, p.stock_actuel, p.seuil_alerte,
                   (p.stock_actuel <= p.seuil_alerte) AS alerte
            FROM produits p
            WHERE p.stock_actuel <= p.seuil_alerte
            ORDER BY (p.stock_actuel / p.seuil_alerte) ASC
        `);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==================== IA RÉAPPROVISIONNEMENT ====================

exports.recommandationIA = async (req, res) => {
    const periode = parseInt(req.query.periode) || 30;
    try {
        const db = require('../config/database');
        const [produits] = await db.query(`
            SELECT 
                p.id,
                p.code,
                p.designation,
                p.stock_actuel,
                p.seuil_alerte,
                p.fournisseur_id,
                f.raison_sociale AS fournisseur_nom,
                p.prix_unitaire_ht,
                COALESCE(SUM(m.quantite), 0) AS conso_periode
            FROM produits p
            LEFT JOIN fournisseurs f ON p.fournisseur_id = f.id
            LEFT JOIN mouvements_stock m 
                ON m.produit_id = p.id
                AND m.type = 'sortie'
                AND m.date_mouvement >= DATE_SUB(NOW(), INTERVAL ? DAY)
            GROUP BY p.id
        `, [periode]);

        const predictions = produits
            .filter(p => p.stock_actuel <= p.seuil_alerte) // seulement ceux sous seuil
            .map(p => {
                const stock = p.stock_actuel;
                const seuil = p.seuil_alerte;
                const conso = p.conso_periode;
                const consoJournaliere = conso / periode;
                // Quantité recommandée = consommation sur 30 jours - stock actuel (ne pas descendre sous 0)
                let quantite_recommandee = Math.max(0, Math.ceil(consoJournaliere * 30 - stock));
                // Si le stock est inférieur au seuil et que la conso est nulle, on recommande au moins le seuil ?
                // Pour éviter d'avoir toujours 0, on recommande seuil - stock si stock < seuil.
                if (stock < seuil && quantite_recommandee === 0) {
                    quantite_recommandee = seuil - stock;
                }
                const niveau_alerte = (stock <= seuil) ? 'danger' : 'warning';
                const priorite = (stock <= seuil) ? 1 : 2;
                return {
                    produit_id: p.id,
                    code: p.code,
                    designation: p.designation,
                    stock_actuel: stock,
                    seuil_alerte: seuil,
                    consommation_periode: conso,
                    fournisseur_id: p.fournisseur_id,
                    fournisseur_nom: p.fournisseur_nom || '—',
                    prix_unitaire_ht: parseFloat(p.prix_unitaire_ht) || 0,
                    niveau_alerte,
                    quantite_recommandee,
                    priorite
                };
            });

        // Insérer les prédictions dans la table predictions_ia (historique)
        for (const p of predictions) {
            await db.query(
                `INSERT INTO predictions_ia 
                 (produit_id, fournisseur_id, date_prediction, quantite_recommandee, prix_unitaire_ht, priorite)
                 VALUES (?, ?, CURDATE(), ?, ?, ?)`,
                [p.produit_id, p.fournisseur_id, p.quantite_recommandee, p.prix_unitaire_ht, p.priorite]
            );
        }

        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.json({ predictions, periode });
    } catch (error) {
        console.error('Erreur IA:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.autoCreateCommandes = async (req, res) => {
    const { suggestions } = req.body;
    if (!suggestions || suggestions.length === 0) {
        return res.status(400).json({ error: "Aucune suggestion" });
    }
    const db = require('../config/database');
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        // Filtrer les suggestions avec quantité > 0 et fournisseur existant
        const validSuggestions = suggestions.filter(s => s.quantite_recommandee > 0 && s.fournisseur_id);
        if (validSuggestions.length === 0) {
            await connection.rollback();
            return res.status(400).json({ error: "Aucune suggestion valide (quantité=0 ou fournisseur manquant)" });
        }

        // Regrouper par fournisseur
        const grouped = {};
        for (const s of validSuggestions) {
            const fid = s.fournisseur_id;
            if (!grouped[fid]) grouped[fid] = [];
            grouped[fid].push(s);
        }

        const createdCommandes = [];
        for (const [fournisseurId, produits] of Object.entries(grouped)) {
            const commandeNumero = `AUTO-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
            const date = new Date().toISOString().slice(0, 10);
            const [cmdResult] = await connection.query(
                `INSERT INTO bons_commande (numero, fournisseur_id, date_commande, commentaire, statut)
                 VALUES (?, ?, ?, 'Commande auto IA', 'envoye')`,
                [commandeNumero, fournisseurId, date]
            );
            const commandeId = cmdResult.insertId;

            for (const p of produits) {
                // Récupérer le prix unitaire du produit (si non fourni dans la suggestion)
                let prix = p.prix_unitaire_ht;
                if (!prix || prix === 0) {
                    const [prod] = await connection.query(`SELECT prix_unitaire_ht FROM produits WHERE id = ?`, [p.produit_id]);
                    prix = prod[0]?.prix_unitaire_ht || 0;
                }
                await connection.query(
                    `INSERT INTO ligne_commande (commande_id, produit_id, quantite_commandee, prix_unitaire_ht, quantite_recue)
                     VALUES (?, ?, ?, ?, 0)`,
                    [commandeId, p.produit_id, p.quantite_recommandee, prix]
                );
                // Lier cette commande à la prédiction du jour (la plus récente pour ce produit)
                await connection.query(
                    `UPDATE predictions_ia 
                     SET commande_generee_id = ? 
                     WHERE produit_id = ? 
                       AND date_prediction = CURDATE() 
                       AND commande_generee_id IS NULL
                     ORDER BY id DESC 
                     LIMIT 1`,
                    [commandeId, p.produit_id]
                );
            }
            createdCommandes.push({ fournisseurId, commandeId, numero: commandeNumero });
        }

        await connection.commit();
        res.json({ message: `${createdCommandes.length} commande(s) créée(s)`, commandes: createdCommandes });
    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ error: error.message });
    } finally {
        connection.release();
    }
};