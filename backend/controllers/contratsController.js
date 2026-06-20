// controllers/contratsController.js

// Récupérer tous les contrats
exports.getAllContrats = async (req, res) => {
  try {
    const contrats = await db.ContratApprentissage.findAll({
      include: [
        {
          model: db.Apprenti,
          as: 'apprenti',
          attributes: ['id', 'nom', 'prenom', 'cin', 'telephone', 'niveau_etude']
        },
        {
          model: db.Societe,
          as: 'societe',
          attributes: ['id', 'nom_societe', 'adresse', 'telephone']
        },
        {
          model: db.Personnel,
          as: 'conseiller',
          attributes: ['id', 'nom', 'prenom', 'tache', 'telephone', 'email']
        }
      ]
    });
    
    // Transformer les données pour le frontend
    const contratsFormatted = contrats.map(contrat => ({
      id: contrat.id,
      numero_contrat: contrat.numero_contrat,
      date_debut: contrat.date_debut,
      date_fin: contrat.date_fin,
      societe_id: contrat.societe_id,
      apprenti_id: contrat.apprenti_id,
      conseiller_apprentissage_id: contrat.conseiller_apprentissage_id, // ⚠️ Nouveau nom
      etat_contrat: contrat.etat_contrat,
      created_at: contrat.created_at,
      // Données de l'apprenti
      apprenti_nom: contrat.apprenti?.nom,
      apprenti_prenom: contrat.apprenti?.prenom,
      apprenti_cin: contrat.apprenti?.cin,
      apprenti_telephone: contrat.apprenti?.telephone,
      niveau_etude: contrat.apprenti?.niveau_etude,
      // Données de la société
      nom_societe: contrat.societe?.nom_societe,
      societe_adresse: contrat.societe?.adresse,
      // Données du conseiller
      conseiller_nom: contrat.conseiller?.nom,
      conseiller_prenom: contrat.conseiller?.prenom,
      conseiller_tache: contrat.conseiller?.tache
    }));
    
    res.json(contratsFormatted);
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ error: error.message });
  }
};

// Récupérer un contrat par ID
exports.getContratById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const contrat = await db.ContratApprentissage.findByPk(id, {
      include: [
        {
          model: db.Apprenti,
          as: 'apprenti',
          attributes: ['id', 'nom', 'prenom', 'cin', 'telephone', 'niveau_etude']
        },
        {
          model: db.Societe,
          as: 'societe',
          attributes: ['id', 'nom_societe', 'adresse', 'telephone']
        },
        {
          model: db.Personnel,
          as: 'conseiller',
          attributes: ['id', 'nom', 'prenom', 'tache']
        }
      ]
    });
    
    if (!contrat) {
      return res.status(404).json({ error: 'Contrat non trouvé' });
    }
    
    const contratFormatted = {
      id: contrat.id,
      numero_contrat: contrat.numero_contrat,
      date_debut: contrat.date_debut,
      date_fin: contrat.date_fin,
      societe_id: contrat.societe_id,
      apprenti_id: contrat.apprenti_id,
      conseiller_apprentissage_id: contrat.conseiller_apprentissage_id, // ⚠️ Nouveau nom
      etat_contrat: contrat.etat_contrat,
      apprenti_nom: contrat.apprenti?.nom,
      apprenti_prenom: contrat.apprenti?.prenom,
      apprenti_cin: contrat.apprenti?.cin,
      nom_societe: contrat.societe?.nom_societe,
      conseiller_nom: contrat.conseiller?.nom,
      conseiller_prenom: contrat.conseiller?.prenom
    };
    
    res.json(contratFormatted);
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ error: error.message });
  }
};

// Créer un contrat
exports.createContrat = async (req, res) => {
  const transaction = await db.sequelize.transaction();
  
  try {
    const {
      numero_contrat,
      date_debut,
      date_fin,
      societe_id,
      apprenti_id,
      conseiller_apprentissage_id, // ⚠️ Nouveau nom
      // Données pour création d'apprenti
      nom_apprenti,
      prenom_apprenti,
      cin_apprenti,
      telephone_apprenti,
      adresse_apprenti,
      date_naissance,
      niveau_etude,
      nom_parent_tuteur,
      telephone_parent_tuteur,
      // Données pour création de société
      nom_societe,
      societe_adresse,
      societe_telephone,
      societe_email,
      societe_responsable,
      secteur_activite,
      // Données pour création de conseiller
      nom_conseiller,
      prenom_conseiller,
      tache_conseiller,
      telephone_conseiller,
      email_conseiller
    } = req.body;
    
    let finalSocieteId = societe_id;
    let finalApprentiId = apprenti_id;
    let finalConseillerId = conseiller_apprentissage_id;
    
    // Créer une nouvelle société si nécessaire
    if (!finalSocieteId && nom_societe) {
      const newSociete = await db.Societe.create({
        nom_societe,
        adresse: societe_adresse,
        telephone: societe_telephone,
        email: societe_email,
        responsable: societe_responsable,
        secteur_activite
      }, { transaction });
      finalSocieteId = newSociete.id;
    }
    
    // Créer un nouvel apprenti si nécessaire
    if (!finalApprentiId && nom_apprenti && prenom_apprenti && cin_apprenti) {
      const newApprenti = await db.Apprenti.create({
        nom: nom_apprenti,
        prenom: prenom_apprenti,
        cin: cin_apprenti,
        telephone: telephone_apprenti,
        adresse: adresse_apprenti,
        date_naissance,
        niveau_etude,
        nom_parent_tuteur,
        telephone_parent_tuteur
      }, { transaction });
      finalApprentiId = newApprenti.id;
    }
    
    // Créer un nouveau conseiller si nécessaire
    if (!finalConseillerId && nom_conseiller && prenom_conseiller) {
      const newConseiller = await db.Personnel.create({
        nom: nom_conseiller,
        prenom: prenom_conseiller,
        tache: tache_conseiller || 'Conseiller pédagogique',
        telephone: telephone_conseiller,
        email: email_conseiller
      }, { transaction });
      finalConseillerId = newConseiller.id;
    }
    
    // Créer le contrat
    const contrat = await db.ContratApprentissage.create({
      numero_contrat,
      date_debut,
      date_fin: date_fin || null,
      societe_id: finalSocieteId,
      apprenti_id: finalApprentiId,
      conseiller_apprentissage_id: finalConseillerId, // ⚠️ Nouveau nom
      etat_contrat: 'en_cours'
    }, { transaction });
    
    await transaction.commit();
    
    res.status(201).json({
      message: 'Contrat créé avec succès',
      contrat: {
        id: contrat.id,
        numero_contrat: contrat.numero_contrat
      }
    });
  } catch (error) {
    await transaction.rollback();
    console.error('Erreur:', error);
    res.status(500).json({ error: error.message });
  }
};

// Mettre à jour un contrat
exports.updateContrat = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      numero_contrat,
      date_debut,
      date_fin,
      societe_id,
      apprenti_id,
      conseiller_apprentissage_id, // ⚠️ Nouveau nom
      etat_contrat
    } = req.body;
    
    const contrat = await db.ContratApprentissage.findByPk(id);
    
    if (!contrat) {
      return res.status(404).json({ error: 'Contrat non trouvé' });
    }
    
    // Mise à jour
    await contrat.update({
      numero_contrat: numero_contrat || contrat.numero_contrat,
      date_debut: date_debut || contrat.date_debut,
      date_fin: date_fin !== undefined ? date_fin : contrat.date_fin,
      societe_id: societe_id || contrat.societe_id,
      apprenti_id: apprenti_id || contrat.apprenti_id,
      conseiller_apprentissage_id: conseiller_apprentissage_id || contrat.conseiller_apprentissage_id, // ⚠️ Nouveau nom
      etat_contrat: etat_contrat || contrat.etat_contrat
    });
    
    res.json({
      message: 'Contrat mis à jour avec succès',
      contrat: {
        id: contrat.id,
        numero_contrat: contrat.numero_contrat
      }
    });
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ error: error.message });
  }
};

// Mettre à jour l'état du contrat
exports.updateContratEtat = async (req, res) => {
  try {
    const { id } = req.params;
    const { etat_contrat } = req.body;
    
    const contrat = await db.ContratApprentissage.findByPk(id);
    
    if (!contrat) {
      return res.status(404).json({ error: 'Contrat non trouvé' });
    }
    
    await contrat.update({ etat_contrat });
    
    res.json({
      message: 'État mis à jour avec succès',
      etat: etat_contrat
    });
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ error: error.message });
  }
};

// Supprimer un contrat
exports.deleteContrat = async (req, res) => {
  try {
    const { id } = req.params;
    
    const contrat = await db.ContratApprentissage.findByPk(id);
    
    if (!contrat) {
      return res.status(404).json({ error: 'Contrat non trouvé' });
    }
    
    await contrat.destroy();
    
    res.json({ message: 'Contrat supprimé avec succès' });
  } catch (error) {
    console.error('Erreur:', error);
    res.status(500).json({ error: error.message });
  }
};
