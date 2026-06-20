const express = require('express');
const router = express.Router();
const magasinController = require('../controllers/magasinController');
const { authenticate: protect, authorize, authorizeBureau } = require('../middleware/authMiddleware');

router.use(protect);

// Produits
router.get('/produits', magasinController.getProduits);
router.post('/produits', authorizeBureau(['magasin']), magasinController.createProduit);
router.put('/produits/:id', authorizeBureau(['magasin']), magasinController.updateProduit);
router.delete('/produits/:id', authorizeBureau(['magasin']), magasinController.deleteProduit);

// Fournisseurs
router.get('/fournisseurs', magasinController.getFournisseurs);
router.post('/fournisseurs', authorizeBureau(['magasin']), magasinController.createFournisseur);
router.put('/fournisseurs/:id', authorizeBureau(['magasin']), magasinController.updateFournisseur);
router.delete('/fournisseurs/:id', authorizeBureau(['magasin']), magasinController.deleteFournisseur);

// Commandes
router.get('/commandes', magasinController.getCommandes);
router.get('/commandes/:id', magasinController.getCommandeById);   
router.post('/commandes', authorizeBureau(['magasin']), magasinController.createCommande);
router.put('/commandes/:id', authorizeBureau(['magasin']), magasinController.updateCommande); 
router.delete('/commandes/:id', authorizeBureau(['magasin']), magasinController.deleteCommande);

// Réceptions
router.get('/receptions', magasinController.getReceptions);
router.post('/receptions', authorizeBureau(['magasin']), magasinController.createReception);
router.put('/receptions/:id', authorizeBureau(['magasin']), magasinController.updateReception);

// Sorties (BSM)
router.get('/sorties', magasinController.getSorties);
router.post('/sorties', authorizeBureau(['magasin']), magasinController.createSortie);
router.put('/sorties/:id/valider', authorizeBureau(['magasin']), magasinController.validerSortie);
router.put('/sorties/:id/executer', authorizeBureau(['magasin']), magasinController.executerSortie);

// Personnels (demandeurs)
router.get('/personnels', magasinController.getPersonnels);
router.post('/personnels', authorizeBureau(['magasin']), magasinController.createPersonnel);

// IA réapprovisionnement
router.post('/ia/reappro', authorizeBureau(['magasin']), magasinController.recommandationIA);
router.post('/commandes/auto', authorizeBureau(['magasin']), magasinController.autoCreateCommandes);
// IA réapprovisionnement (version GET avec période)
router.get('/ia/reappro', magasinController.recommandationIA);
module.exports = router;