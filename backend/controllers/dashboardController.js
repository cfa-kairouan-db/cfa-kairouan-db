const db = require('../config/database');

// ==================== STATISTIQUES PRINCIPALES ====================
exports.getDashboardStats = async (req, res) => {
    try {
        const [convTotal] = await db.query('SELECT COUNT(*) as total FROM conventions');
        const [contratsTotal] = await db.query('SELECT COUNT(*) as total FROM contrats_apprentissage');
        const [stagesTotal] = await db.query('SELECT COUNT(*) as total FROM stages');
        // Correction : table 'produits' au lieu de 'magasin'
        const [alertesStock] = await db.query('SELECT COUNT(*) as total FROM produits WHERE stock_actuel <= seuil_alerte');
        
        const [contratsStats] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN etat_contrat = 'termine' THEN 1 ELSE 0 END) as termines
            FROM contrats_apprentissage
        `);
        let tauxReussiteContrats = 0;
        if (contratsStats[0].total > 0) {
            tauxReussiteContrats = Math.round((contratsStats[0].termines / contratsStats[0].total) * 100);
        }
        
        const [testsStats] = await db.query(`
            SELECT COUNT(*) as total, SUM(CASE WHEN resultat = 'reussi' THEN 1 ELSE 0 END) as reussis
            FROM actions_speciales
        `);
        let tauxReussiteTests = 0;
        if (testsStats[0].total > 0) {
            tauxReussiteTests = Math.round((testsStats[0].reussis / testsStats[0].total) * 100);
        }

        const stats = {
            totalConventions: convTotal[0].total || 0,
            totalContrats: contratsTotal[0].total || 0,
            totalStages: stagesTotal[0].total || 0,
            alertesStock: alertesStock[0].total || 0,
            tauxReussiteContrats: tauxReussiteContrats,
            tauxReussiteTests: tauxReussiteTests
        };
        res.json(stats);
    } catch (error) {
        console.error('Erreur getDashboardStats:', error);
        res.status(500).json({ error: error.message });
    }
};

// Taux de réussite des tests professionnels (Actions Spéciales)
exports.getTestsSuccessRate = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN resultat = 'reussi' THEN 1 ELSE 0 END) as reussis
            FROM actions_speciales
        `);
        const total = stats[0].total || 0;
        const tauxReussite = total > 0 ? Math.round((stats[0].reussis / total) * 100) : 0;
        res.json({ tauxReussite });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// ==================== ÉVOLUTION DES CONVENTIONS ====================
exports.getConventionsEvolution = async (req, res) => {
    try {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({ year: d.getFullYear(), month: d.getMonth()+1, label: d.toLocaleString('fr-FR', { month: 'short' }) });
        }
        let result = [];
        for (let m of months) {
            const start = `${m.year}-${String(m.month).padStart(2,'0')}-01`;
            const end = `${m.year}-${String(m.month).padStart(2,'0')}-31`;
            const [total] = await db.query(`SELECT COUNT(*) as total FROM conventions WHERE date_debut BETWEEN ? AND ?`, [start, end]);
            const [vigueur] = await db.query(`SELECT COUNT(*) as en_vigueur FROM conventions WHERE date_debut BETWEEN ? AND ? AND etat = 'en_vigueur'`, [start, end]);
            result.push({ mois: m.label, total: total[0].total || 0, en_vigueur: vigueur[0].en_vigueur || 0 });
        }
        res.json(result);
    } catch (error) {
        console.error('Erreur getConventionsEvolution:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== ÉVOLUTION DES CONTRATS D'APPRENTISSAGE ====================
exports.getContratsEvolution = async (req, res) => {
    try {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({ year: d.getFullYear(), month: d.getMonth()+1, label: d.toLocaleString('fr-FR', { month: 'short' }) });
        }
        let result = [];
        for (let m of months) {
            const start = `${m.year}-${String(m.month).padStart(2,'0')}-01`;
            const end = `${m.year}-${String(m.month).padStart(2,'0')}-31`;
            const [total] = await db.query(`SELECT COUNT(*) as total FROM contrats_apprentissage WHERE date_debut BETWEEN ? AND ?`, [start, end]);
            const [encours] = await db.query(`SELECT COUNT(*) as en_cours FROM contrats_apprentissage WHERE date_debut BETWEEN ? AND ? AND etat_contrat = 'en_cours'`, [start, end]);
            result.push({ mois: m.label, total: total[0].total || 0, en_cours: encours[0].en_cours || 0 });
        }
        res.json(result);
    } catch (error) {
        console.error('Erreur getContratsEvolution:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== ACTIVITÉS PAR MOIS POUR LES 4 MODULES ====================
exports.getActivitiesByMonth = async (req, res) => {
    try {
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({ year: d.getFullYear(), month: d.getMonth()+1, label: d.toLocaleString('fr-FR', { month: 'short' }) });
        }
        let result = [];
        for (let m of months) {
            const start = `${m.year}-${String(m.month).padStart(2,'0')}-01`;
            const end = `${m.year}-${String(m.month).padStart(2,'0')}-31`;
            const [bo] = await db.query(`SELECT COUNT(*) as count FROM bureau_ordre WHERE date_courrier BETWEEN ? AND ?`, [start, end]);
            const [dev] = await db.query(`SELECT COUNT(*) as count FROM conventions WHERE date_debut BETWEEN ? AND ?`, [start, end]);
            const [app] = await db.query(`SELECT COUNT(*) as count FROM contrats_apprentissage WHERE date_debut BETWEEN ? AND ?`, [start, end]);
            const [as] = await db.query(`SELECT COUNT(*) as count FROM actions_speciales WHERE date_arrivee_demande BETWEEN ? AND ?`, [start, end]);
            result.push({
                mois: m.label,
                bureau_ordre: bo[0].count || 0,
                developpement: dev[0].count || 0,
                apprentissage: app[0].count || 0,
                actions_speciales: as[0].count || 0
            });
        }
        res.json(result);
    } catch (error) {
        console.error('Erreur getActivitiesByMonth:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== TOTAL DES ACTIVITÉS PAR MODULE ====================
exports.getModulesTotal = async (req, res) => {
    try {
        const [bo] = await db.query('SELECT COUNT(*) as count FROM bureau_ordre');
        const [dev] = await db.query('SELECT COUNT(*) as count FROM conventions');
        const [app] = await db.query('SELECT COUNT(*) as count FROM contrats_apprentissage');
        const [as] = await db.query('SELECT COUNT(*) as count FROM actions_speciales');
        const [stages] = await db.query('SELECT COUNT(*) as count FROM stages');
        res.json({
            'Bureau Ordre': bo[0].count || 0,
            'Développement': dev[0].count || 0,
            'Apprentissage': app[0].count || 0,
            'Actions Spéciales': as[0].count || 0,
            'Stages': stages[0].count || 0
        });
    } catch (error) {
        console.error('Erreur getModulesTotal:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== STATUT DES CONTRATS (CAMEMBERT) ====================
exports.getContratsPieStats = async (req, res) => {
    try {
        const [stats] = await db.query(`
            SELECT 
                SUM(CASE WHEN etat_contrat = 'en_cours' THEN 1 ELSE 0 END) as en_cours,
                SUM(CASE WHEN etat_contrat = 'termine' THEN 1 ELSE 0 END) as termine,
                SUM(CASE WHEN etat_contrat = 'resilie' THEN 1 ELSE 0 END) as resilie
            FROM contrats_apprentissage
        `);
        res.json({
            en_cours: stats[0].en_cours || 0,
            termine: stats[0].termine || 0,
            resilie: stats[0].resilie || 0
        });
    } catch (error) {
        console.error('Erreur getContratsPieStats:', error);
        res.status(500).json({ error: error.message });
    }
};

// ==================== STATISTIQUES SPÉCIFIQUES AUX STAGES ====================
exports.getStagesStats = async (req, res) => {
    try {
        const [stagesData] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN etat_stage = 'approuve' THEN 1 ELSE 0 END) as approuves
            FROM stages
        `);
        const totalStages = stagesData[0].total || 0;
        const tauxReussite = totalStages > 0 ? Math.round((stagesData[0].approuves / totalStages) * 100) : 0;

        // Taux d'assiduité : moyenne des valeurs renseignées
        let tauxAssiduite = null;   // null = donnée non renseignée
try {
    const [assiduiteData] = await db.query(`
        SELECT AVG(assiduite) as moyenne 
        FROM stages 
        WHERE assiduite IS NOT NULL
    `);
    if (assiduiteData[0].moyenne !== null) {
        tauxAssiduite = Math.round(assiduiteData[0].moyenne);
    }
} catch(e) {
    console.warn("Colonne 'assiduite' absente, assiduité non disponible");
}

        // Évolution mensuelle (inchangée)
        const months = [];
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            months.push({ year: d.getFullYear(), month: d.getMonth()+1, label: d.toLocaleString('fr-FR', { month: 'short' }) });
        }
        let evolution = [];
        for (let m of months) {
            const start = `${m.year}-${String(m.month).padStart(2,'0')}-01`;
            const end = `${m.year}-${String(m.month).padStart(2,'0')}-31`;
            const [total] = await db.query(`SELECT COUNT(*) as total FROM stages WHERE date_debut BETWEEN ? AND ?`, [start, end]);
            const [approuves] = await db.query(`SELECT COUNT(*) as approuves FROM stages WHERE date_debut BETWEEN ? AND ? AND etat_stage = 'approuve'`, [start, end]);
            evolution.push({ mois: m.label, total: total[0].total || 0, approuves: approuves[0].approuves || 0 });
        }

        res.json({
            tauxReussite,
            tauxAssiduite,        // peut être null
            totalStages,
            evolution
        });
    } catch (error) {
        console.error('Erreur getStagesStats:', error);
        // En cas d'erreur, renvoyer null pour l'assiduité
        res.json({ tauxReussite: 0, tauxAssiduite: null, totalStages: 0, evolution: [] });
    }
};

// Récupérer la liste des produits en alerte (stock_actuel <= seuil_alerte)
exports.getAlertesStockDetails = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id, code, designation, stock_actuel, seuil_alerte 
            FROM produits 
            WHERE stock_actuel <= seuil_alerte
            ORDER BY (stock_actuel / seuil_alerte) ASC
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};