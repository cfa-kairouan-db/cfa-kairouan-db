
import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Card, Row, Col, Dropdown } from 'react-bootstrap';
import { apprentissageService, bureauOrdreService } from '../services/api';
import {
  FaPrint, FaPlus, FaEdit, FaTrash, FaEye, FaFileAlt,
  FaBuilding, FaUserGraduate, FaChalkboardTeacher,
  FaCalendarAlt, FaFilter, FaTimes, FaSave,
  FaUserPlus, FaCity, FaCheckCircle, FaTimesCircle,
  FaFlagCheckered, FaPhone, FaEnvelope, FaMapMarkerAlt,
  FaIdCard, FaGraduationCap, FaUserFriends, FaSearch, FaBell, FaCheckDouble, FaDownload
} from 'react-icons/fa';
import './Pages.css';

const ApprentissagePage = () => {
  // États existants
  const [contrats, setContrats] = useState([]);
  const [societes, setSocietes] = useState([]);
  const [apprentis, setApprentis] = useState([]);
  const [conseillers, setConseillers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('tous');
  const [filterConseiller, setFilterConseiller] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedContrat, setSelectedContrat] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const [showAddSociete, setShowAddSociete] = useState(false);
  const [showAddApprenti, setShowAddApprenti] = useState(false);
  const [showAddConseiller, setShowAddConseiller] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Nouvel état pour gérer le secteur "Autre"
  const [autreSecteur, setAutreSecteur] = useState('');

  // Liste complète des secteurs d'activité (incluant "Autre")
  const secteurOptions = [
    'textile',
    'alimentaire',
    'informatique',
    'construction',
    'agriculture',
    'transport',
    'logistique',
    'service',
    'hotellerie',
    'tourism',
    'sante',
    'education',
    'industrie',
    'energie',
    'telecommunications',
    'banque',
    'assurance',
    'commerce',
    'artisanat',
    'autre'
  ];

  const [newSociete, setNewSociete] = useState({
    nom_societe: '',
    adresse: '',
    telephone: '',
    email: '',
    responsable: '',
    secteur_activite: ''
  });
  const [newApprenti, setNewApprenti] = useState({
    nom: '', prenom: '', cin: '', telephone: '', adresse: '',
    date_naissance: '', niveau_scolaire: '', autre_niveau: '',
    nom_parent_tuteur: '', telephone_parent_tuteur: ''
  });
  const [newConseiller, setNewConseiller] = useState({
    identifiant_unique: '', nom: '', prenom: '', tache: '', role: 'conseiller_pedagogique'
  });

  // États pour les notifications
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCourrierModal, setShowCourrierModal] = useState(false);
  const [selectedCourrier, setSelectedCourrier] = useState(null);

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = user.role || '';
  const userBureau = user.bureau || '';

  const isApprenticeshipManager =
    (userRole === 'responsable' && userBureau === 'apprentissage') || userRole === 'admin';
  const canFilterAndPrint = userRole === 'directeur' ||
    (userRole === 'responsable' && userBureau === 'apprentissage') || userRole === 'admin';

  const [formData, setFormData] = useState({
    numero_contrat: '', date_debut: '', date_fin: '',
    id_societe: '', id_apprenti: '', id_conseiller: '', etat_contrat: 'en_cours'
  });
  const [editingContractId, setEditingContractId] = useState(null);

  // ========== FONCTION : Vérification automatique des contrats terminés ==========
  const checkAndUpdateTerminatedContracts = async (contratsList) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const contractsToTerminate = contratsList.filter(c => 
      c.etat_contrat === 'en_cours' && c.date_fin && new Date(c.date_fin) <= today
    );
    for (const contrat of contractsToTerminate) {
      try {
        await apprentissageService.patch(`/${contrat.id}/etat`, { etat_contrat: 'termine' });
        console.log(`Contrat ${contrat.numero_contrat} passé automatiquement à "Terminé" (date fin atteinte)`);
      } catch (error) {
        console.error(`Erreur mise à jour auto du contrat ${contrat.id}:`, error);
      }
    }
    if (contractsToTerminate.length > 0) {
      await Promise.all([fetchContrats(), fetchStats()]);
    }
  };

  // Chargement initial
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await Promise.all([
          fetchContrats(), fetchSocietes(),
          fetchApprentis(), fetchConseillers(), fetchStats(),
          fetchNotifications(), fetchUnreadCount()
        ]);
      } catch (error) {
        console.error('Erreur chargement données:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
    const interval = setInterval(() => {
      fetchContrats().then(() => {
        // La vérification sera faite après fetchContrats (voir plus bas)
      });
    }, 3600000);
    return () => clearInterval(interval);
  }, []);

  // Fonctions API existantes
  const fetchContrats = async () => {
    try {
      const response = await apprentissageService.getAll();
      const contratsData = response.data || [];
      setContrats(contratsData);
      await checkAndUpdateTerminatedContracts(contratsData);
    } catch (error) {
      console.error('Erreur fetch contrats:', error);
      setContrats([]);
    }
  };
  const fetchSocietes = async () => {
    try {
      const response = await apprentissageService.get('/societes');
      setSocietes(response.data || []);
    } catch (error) {
      console.error('Erreur fetch societes:', error);
      setSocietes([]);
    }
  };
  const fetchApprentis = async () => {
    try {
      const response = await apprentissageService.get('/apprentis');
      const apprentisNormalises = (response.data || []).map(a => ({
        ...a,
        id: a.Id ?? a.id
      }));
      setApprentis(apprentisNormalises);
    } catch (error) {
      console.error('Erreur fetch apprentis:', error);
      setApprentis([]);
    }
  };
  const fetchConseillers = async () => {
    try {
      const response = await apprentissageService.get('/conseillers');
      setConseillers(response.data || []);
    } catch (error) {
      console.error('Erreur fetch conseillers:', error);
      setConseillers([]);
    }
  };
  const fetchStats = async () => {
    try {
      const response = await apprentissageService.get('/stats');
      setStats(response.data || { total: 0, en_cours: 0, resilie: 0, termine: 0 });
    } catch (error) {
      console.error('Erreur fetch stats:', error);
      setStats({ total: 0, en_cours: 0, resilie: 0, termine: 0 });
    }
  };

  // ========== Gestion des notifications ==========
  const fetchNotifications = async () => {
    try {
      const response = await bureauOrdreService.getNotifications();
      setNotifications(response.data);
    } catch (error) {
      console.error('Erreur chargement notifications:', error);
    }
  };
  const fetchUnreadCount = async () => {
    try {
      const response = await bureauOrdreService.getUnreadCount();
      setUnreadCount(response.data.count);
    } catch (error) {
      console.error('Erreur compteur notifications:', error);
    }
  };
  const handleMarkAsRead = async (notificationId) => {
    try {
      await bureauOrdreService.markAsRead(notificationId);
      setNotifications(prev => prev.map(n =>
        n.id === notificationId ? { ...n, lu: true } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Erreur marquage lu:', error);
    }
  };
  const handleMarkAllAsRead = async () => {
    try {
      await bureauOrdreService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, lu: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Erreur marquage tout lu:', error);
    }
  };
  const handleNotificationClick = async (notification) => {
    if (!notification.lu) {
      await handleMarkAsRead(notification.id);
    }
    if (notification.lien) {
      const match = notification.lien.match(/courrier=(\d+)/);
      if (match && match[1]) {
        const courrierId = match[1];
        try {
          const response = await bureauOrdreService.getCourrierById(courrierId);
          setSelectedCourrier(response.data);
          setShowCourrierModal(true);
        } catch (error) {
          console.error('Erreur chargement courrier:', error);
          alert('Impossible de charger les détails du courrier');
        }
      } else {
        window.location.href = notification.lien;
      }
    }
  };
  const handleDownloadFile = async (filePath) => {
    try {
      const response = await bureauOrdreService.download(filePath);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filePath.split('/').pop());
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur téléchargement:', error);
      alert('Erreur lors du téléchargement du fichier');
    }
  };

  // Gestion contrat
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.numero_contrat) return alert('Le numéro de contrat est requis');
    if (!formData.date_debut) return alert('La date de début est requise');
    if (!formData.id_societe) return alert('Veuillez sélectionner une société');
    if (!formData.id_apprenti) return alert('Veuillez sélectionner un apprenti');

    setIsSubmitting(true);
    try {
      const contractData = {
        numero_contrat: formData.numero_contrat,
        date_debut: formData.date_debut,
        date_fin: formData.date_fin || null,
        societe_id: Number(formData.id_societe),
        apprenti_id: Number(formData.id_apprenti),
        conseiller_pedagogique_id: formData.id_conseiller ? Number(formData.id_conseiller) : null,
        etat_contrat: 'en_cours'
      };
      if (editingContractId) {
        contractData.etat_contrat = formData.etat_contrat;
        await apprentissageService.update(editingContractId, contractData);
        alert('Contrat modifié avec succès!');
      } else {
        await apprentissageService.create(contractData);
        alert('Contrat créé avec succès!');
      }
      setShowModal(false);
      resetForm();
      setEditingContractId(null);
      await Promise.all([fetchContrats(), fetchStats()]);
    } catch (error) {
      console.error('Erreur sauvegarde contrat:', error);
      alert('Erreur lors de l\'enregistrement: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    // Vérifier si le contrat est dans un état modifiable
    const contrat = contrats.find(c => c.id === id);
    if (contrat && (contrat.etat_contrat === 'termine' || contrat.etat_contrat === 'resilie')) {
      alert('Impossible de supprimer un contrat terminé ou résilié.');
      return;
    }
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce contrat ?')) {
      try {
        await apprentissageService.delete(id);
        await Promise.all([fetchContrats(), fetchStats()]);
        alert('Contrat supprimé avec succès!');
      } catch (error) {
        console.error('Erreur:', error);
        alert('Erreur lors de la suppression');
      }
    }
  };

  const handleEtatChange = async (id, newEtat) => {
    // Vérifier l'état actuel
    const contrat = contrats.find(c => c.id === id);
    if (contrat && (contrat.etat_contrat === 'termine' || contrat.etat_contrat === 'resilie')) {
      alert('Impossible de modifier l\'état d\'un contrat terminé ou résilié.');
      return;
    }
    try {
      await apprentissageService.patch(`/${id}/etat`, { etat_contrat: newEtat });
      await Promise.all([fetchContrats(), fetchStats()]);
    } catch (error) {
      console.error('Erreur:', error);
      alert('Erreur lors du changement d\'état');
    }
  };

  const resetForm = () => {
    setFormData({
      numero_contrat: '', date_debut: '', date_fin: '',
      id_societe: '', id_apprenti: '', id_conseiller: '', etat_contrat: 'en_cours'
    });
    setEditingContractId(null);
    setShowAddSociete(false);
    setShowAddApprenti(false);
    setShowAddConseiller(false);
    setAutreSecteur('');
  };

  const handleEditContract = (contrat) => {
    // Vérifier si modifiable
    if (contrat.etat_contrat === 'termine' || contrat.etat_contrat === 'resilie') {
      alert('Ce contrat est terminé ou résilié et ne peut pas être modifié.');
      return;
    }
    setFormData({
      numero_contrat: contrat.numero_contrat || '',
      date_debut: contrat.date_debut || '',
      date_fin: contrat.date_fin || '',
      id_societe: contrat.societe_id?.toString() || '',
      id_apprenti: contrat.apprenti_id?.toString() || '',
      id_conseiller: contrat.conseiller_pedagogique_id?.toString() || '',
      etat_contrat: contrat.etat_contrat || 'en_cours'
    });
    setEditingContractId(contrat.id);
    setShowModal(true);
  };

  // Création société (modifié pour gérer le secteur "Autre")
  const handleCreateSociete = async (e) => {
    e.preventDefault();
    if (!newSociete.nom_societe.trim()) return alert('Le nom de la société est requis');
    // Si le secteur est "autre", utiliser la valeur saisie
    let secteurFinal = newSociete.secteur_activite;
    if (secteurFinal === 'autre') {
      if (!autreSecteur.trim()) {
        alert('Veuillez préciser le secteur d\'activité');
        return;
      }
      secteurFinal = autreSecteur.trim();
    }
    const societeData = { ...newSociete, secteur_activite: secteurFinal };
    setIsSubmitting(true);
    try {
      const response = await apprentissageService.post('/societes', societeData);
      const createdSociete = { id: response.data.id, ...societeData };
      setSocietes(prev => [...prev, createdSociete]);
      setFormData(prev => ({ ...prev, id_societe: createdSociete.id.toString() }));
      setNewSociete({ nom_societe: '', adresse: '', telephone: '', email: '', responsable: '', secteur_activite: '' });
      setAutreSecteur('');
      setShowAddSociete(false);
      alert('Société créée avec succès!');
    } catch (error) {
      alert('Erreur lors de la création: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAgeValid = (dateString) => {
    const birthDate = new Date(dateString);
    if (isNaN(birthDate.getTime())) return false;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
    return age >= 15 && age <= 20;
  };

  // Création apprenti (inchangée)
  const handleCreateApprenti = async (e) => {
    e.preventDefault();
    if (!newApprenti.nom.trim()) return alert('Le nom est requis');
    if (!newApprenti.prenom.trim()) return alert('Le prénom est requis');
    if (!newApprenti.date_naissance) return alert('La date de naissance est requise');
    if (!isAgeValid(newApprenti.date_naissance)) return alert('Âge doit être entre 15 et 20 ans');
    let niveauScolaire = newApprenti.niveau_scolaire;
    if (niveauScolaire === 'autre' && newApprenti.autre_niveau) niveauScolaire = newApprenti.autre_niveau;

    setIsSubmitting(true);
    try {
      const response = await apprentissageService.post('/apprentis', { ...newApprenti, niveau_scolaire: niveauScolaire });
      const newId = response.data.Id ?? response.data.id;
      const createdApprenti = { id: Number(newId), ...newApprenti, niveau_scolaire: niveauScolaire };
      setApprentis(prev => [...prev, createdApprenti]);
      setFormData(prev => ({ ...prev, id_apprenti: createdApprenti.id.toString() }));
      setNewApprenti({ nom: '', prenom: '', cin: '', telephone: '', adresse: '', date_naissance: '', niveau_scolaire: '', autre_niveau: '', nom_parent_tuteur: '', telephone_parent_tuteur: '' });
      setShowAddApprenti(false);
      alert('Apprenti créé avec succès!');
    } catch (error) {
      console.error('Erreur création apprenti:', error);
      alert('Erreur lors de la création: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Création conseiller (inchangée)
  const handleCreateConseiller = async (e) => {
    e.preventDefault();
    if (!newConseiller.nom.trim()) return alert('Le nom est requis');
    if (!newConseiller.prenom.trim()) return alert('Le prénom est requis');
    setIsSubmitting(true);
    try {
      const response = await apprentissageService.post('/conseillers', newConseiller);
      setConseillers(prev => [...prev, response.data]);
      setFormData(prev => ({ ...prev, id_conseiller: response.data.id.toString() }));
      setNewConseiller({ identifiant_unique: '', nom: '', prenom: '', tache: '', role: 'conseiller_pedagogique' });
      setShowAddConseiller(false);
      alert('Conseiller créé avec succès!');
    } catch (error) {
      alert('Erreur lors de la création: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Utilitaires d'affichage
  const getNomSociete = (contrat) => {
    if (contrat.societe_nom) return contrat.societe_nom;
    const societe = societes.find(s => s.id === contrat.societe_id);
    return societe ? (societe.nom_societe || societe.raison_sociale) : `ID: ${contrat.societe_id}`;
  };
  const getNomApprenti = (contrat) => {
    if (contrat.apprenti_nom && contrat.apprenti_prenom) return `${contrat.apprenti_prenom} ${contrat.apprenti_nom}`;
    const apprenti = apprentis.find(a => a.id === contrat.apprenti_id);
    return apprenti ? `${apprenti.prenom || ''} ${apprenti.nom || ''}`.trim() : `ID: ${contrat.apprenti_id}`;
  };
  const getNomConseiller = (contrat) => {
    if (contrat.conseiller_nom && contrat.conseiller_prenom) return `${contrat.conseiller_prenom} ${contrat.conseiller_nom}`;
    if (!contrat.conseiller_pedagogique_id) return 'Non affecté';
    const conseiller = conseillers.find(c => c.id === contrat.conseiller_pedagogique_id);
    return conseiller ? `${conseiller.prenom || ''} ${conseiller.nom || ''}`.trim() : `ID: ${contrat.conseiller_pedagogique_id}`;
  };
  const getEtatBadge = (etat) => {
    switch (etat) {
      case 'en_cours': return <Badge bg="success" className="px-3 py-2">✅ En cours</Badge>;
      case 'resilie': return <Badge bg="danger" className="px-3 py-2">❌ Résilié</Badge>;
      case 'termine': return <Badge bg="info" className="px-3 py-2">🏁 Terminé</Badge>;
      default: return <Badge bg="secondary">{etat || 'Inconnu'}</Badge>;
    }
  };

  // Filtrage
  const getFilteredContrats = () => {
    return contrats.filter((contrat) => {
      const matchesStatus = filter === 'tous' || contrat.etat_contrat === filter;
      const conseillerName = getNomConseiller(contrat).toLowerCase();
      const matchesConseiller = filterConseiller === 'all' || conseillerName.includes(filterConseiller.toLowerCase());
      const searchText = [
        contrat.numero_contrat, getNomSociete(contrat),
        getNomApprenti(contrat), getNomConseiller(contrat),
        contrat.etat_contrat
      ].join(' ').toLowerCase();
      const matchesSearch = searchText.includes(searchQuery.toLowerCase());
      return matchesStatus && matchesConseiller && matchesSearch;
    });
  };
  const filteredContrats = getFilteredContrats();

  // Impressions (inchangées)
  const printInNewWindow = (htmlContent) => {
    const win = window.open('', 'print_window', 'width=1100,height=800,toolbar=yes,scrollbars=yes,resizable=yes');
    if (win) {
      win.document.write(htmlContent);
      win.document.close();
      setTimeout(() => {
        win.print();
        win.close();
      }, 500);
    } else {
      alert('Impossible d\'ouvrir la fenêtre d\'impression. Autorisez les pop-ups pour ce site.');
    }
  };

  const handlePrintList = () => {
    const data = filteredContrats;
    const title = 'Liste des Contrats d\'Apprentissage - CFA Kairouan';
    let htmlContent = `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; margin: 20px; }
        h1 { color: #2c3e50; text-align: center; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background: #2c3e50; color: white; }
        .filter-info { background: #e8f4fd; padding: 10px; margin-bottom: 20px; border-radius: 8px; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      <div class="filter-info">
        <strong>Filtres :</strong> État: ${filter} | Conseiller: ${filterConseiller} | Recherche: ${searchQuery || 'aucune'}
      </div>`;
    if (data.length) {
      htmlContent += `
      <table>
        <thead>
          <tr>
            <th>N° Contrat</th>
            <th>Début</th>
            <th>Fin</th>
            <th>Société</th>
            <th>Apprenti</th>
            <th>Conseiller</th>
            <th>État</th>
          </tr>
        </thead>
        <tbody>`;
      data.forEach(c => {
        htmlContent += `
          <tr>
            <td>${c.numero_contrat || ''}</td>
            <td>${new Date(c.date_debut).toLocaleDateString()}</td>
            <td>${c.date_fin ? new Date(c.date_fin).toLocaleDateString() : '-'}</td>
            <td>${getNomSociete(c)}</td>
            <td>${getNomApprenti(c)}</td>
            <td>${getNomConseiller(c)}</td>
            <td>${c.etat_contrat}</td>
          </tr>`;
      });
      htmlContent += `
        </tbody>
      </table>`;
    } else {
      htmlContent += `<p>Aucun contrat trouvé.</p>`;
    }
    htmlContent += `
      <div class="footer">
        Généré le ${new Date().toLocaleString()}
      </div>
    </body>
    </html>`;
    printInNewWindow(htmlContent);
  };

  const printFullContract = (contrat, societe, apprenti, conseiller) => {
    const html = `<!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Contrat d'apprentissage - ${contrat.numero_contrat}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Times New Roman', Arial, sans-serif; margin: 0; padding: 20px; background: #f0f2f5; }
        .contract-paper { max-width: 1100px; margin: 0 auto; background: white; box-shadow: 0 10px 30px rgba(0,0,0,0.1); border-radius: 8px; overflow: hidden; }
        .header { background: linear-gradient(135deg, #1e3c72 0%, #2b4c7c 100%); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; letter-spacing: 1px; }
        .header p { margin: 10px 0 0; opacity: 0.9; }
        .content { padding: 40px; }
        .section { margin-bottom: 30px; border-bottom: 1px solid #e0e0e0; padding-bottom: 20px; }
        .section-title { background: #f8f9fc; padding: 10px 15px; margin: -10px -15px 20px -15px; border-left: 5px solid #2b4c7c; font-weight: bold; font-size: 18px; color: #1e3c72; }
        .row { display: flex; margin-bottom: 12px; }
        .label { width: 200px; font-weight: bold; color: #2c3e50; }
        .value { flex: 1; color: #333; }
        .legal-mentions { background: #f9f9f9; padding: 20px; margin-top: 30px; border-radius: 8px; font-size: 12px; color: #555; text-align: justify; }
        .legal-mentions h4 { color: #1e3c72; margin-bottom: 10px; }
        .signatures { display: flex; justify-content: space-between; margin-top: 50px; }
        .sign-box { text-align: center; width: 45%; }
        .sign-line { border-top: 2px solid #000; margin-top: 50px; padding-top: 10px; }
        .footer { text-align: center; margin-top: 30px; padding: 20px; background: #f8f9fa; font-size: 11px; color: #777; }
        @media print {
          body { background: white; padding: 0; }
          .contract-paper { box-shadow: none; border-radius: 0; }
        }
      </style>
    </head>
    <body>
      <div class="contract-paper">
        <div class="header">
          <h1>📄 CONTRAT D'APPRENTISSAGE</h1>
          <p>Convention de formation par alternance – CFA Kairouan</p>
        </div>
        <div class="content">
          <div class="section">
            <div class="section-title">🏢 1. IDENTIFICATION DE L'ENTREPRISE</div>
            <div class="row"><div class="label">Raison sociale :</div><div class="value">${societe?.nom_societe || 'Non renseignée'}</div></div>
            <div class="row"><div class="label">Responsable légal :</div><div class="value">${societe?.responsable || 'Non renseigné'}</div></div>
            <div class="row"><div class="label">Adresse :</div><div class="value">${societe?.adresse || 'Non renseignée'}</div></div>
            <div class="row"><div class="label">Téléphone :</div><div class="value">${societe?.telephone || 'Non renseigné'}</div></div>
            <div class="row"><div class="label">Email :</div><div class="value">${societe?.email || 'Non renseigné'}</div></div>
            <div class="row"><div class="label">Secteur d'activité :</div><div class="value">${societe?.secteur_activite || 'Non renseigné'}</div></div>
          </div>
          <div class="section">
            <div class="section-title">👨‍🎓 2. IDENTIFICATION DE L'APPRENTI(E)</div>
            <div class="row"><div class="label">Nom et prénom :</div><div class="value">${apprenti?.prenom || ''} ${apprenti?.nom?.toUpperCase() || ''}</div></div>
            <div class="row"><div class="label">Date de naissance :</div><div class="value">${apprenti?.date_naissance ? new Date(apprenti.date_naissance).toLocaleDateString('fr-FR') : 'Non renseignée'}</div></div>
            <div class="row"><div class="label">CIN / Passeport :</div><div class="value">${apprenti?.cin || 'Non renseigné'}</div></div>
            <div class="row"><div class="label">Adresse personnelle :</div><div class="value">${apprenti?.adresse || 'Non renseignée'}</div></div>
            <div class="row"><div class="label">Téléphone :</div><div class="value">${apprenti?.telephone || 'Non renseigné'}</div></div>
            <div class="row"><div class="label">Niveau scolaire :</div><div class="value">${apprenti?.niveau_scolaire || 'Non renseigné'}</div></div>
            <div class="row"><div class="label">Parent / Tuteur :</div><div class="value">${apprenti?.nom_parent_tuteur || 'Non renseigné'} ${apprenti?.telephone_parent_tuteur ? `(tel: ${apprenti.telephone_parent_tuteur})` : ''}</div></div>
          </div>
          <div class="section">
            <div class="section-title">📅 3. DISPOSITIONS CONTRACTUELLES</div>
            <div class="row"><div class="label">Numéro de contrat :</div><div class="value">${contrat.numero_contrat}</div></div>
            <div class="row"><div class="label">Date de début :</div><div class="value">${new Date(contrat.date_debut).toLocaleDateString('fr-FR')}</div></div>
            <div class="row"><div class="label">Date de fin :</div><div class="value">${contrat.date_fin ? new Date(contrat.date_fin).toLocaleDateString('fr-FR') : 'Non définie'}</div></div>
            <div class="row"><div class="label">Conseiller :</div><div class="value">${conseiller ? `${conseiller.prenom} ${conseiller.nom}` : 'Non affecté'}</div></div>
            <div class="row"><div class="label">Statut actuel :</div><div class="value">${contrat.etat_contrat === 'en_cours' ? '✅ En cours' : contrat.etat_contrat === 'resilie' ? '❌ Résilié' : '🏁 Terminé'}</div></div>
          </div>
          <div class="legal-mentions">
            <h4>📜 Références légales – Loi de la Formation Professionnelle</h4>
            <p><strong>Article 12 (Âge d'accès) :</strong> L'apprenti doit être âgé de 15 à 20 ans à la date de conclusion du contrat, sauf dérogation prévue par la loi.</p>
            <p><strong>Article 14 (Durée) :</strong> Le contrat d'apprentissage est conclu pour une durée déterminée correspondant au cycle de formation (généralement 1 à 3 ans).</p>
            <p><strong>Article 18 (Obligations de l'employeur) :</strong> L'employeur s'engage à assurer une formation pratique adaptée, à désigner un maître d'apprentissage et à permettre la fréquentation du CFA.</p>
            <p><strong>Article 22 (Résiliation) :</strong> Le contrat peut être résilié pendant la période d'essai (premiers mois) ou par accord mutuel, ou en cas de faute grave.</p>
            <p><strong>Présent contrat est établi en double exemplaire, un pour chaque partie.</strong></p>
          </div>
          <div class="signatures">
            <div class="sign-box">
              <div>Pour l'entreprise</div>
              <div><strong>${societe?.responsable || 'Le responsable légal'}</strong></div>
              <div class="sign-line">Signature et cachet</div>
            </div>
            <div class="sign-box">
              <div>Pour l'apprenti(e) (ou son représentant légal)</div>
              <div><strong>${apprenti?.prenom || ''} ${apprenti?.nom?.toUpperCase() || ''}</strong></div>
              <div class="sign-line">Signature</div>
            </div>
          </div>
        </div>
        <div class="footer">
          CFA Kairouan – Centre de Formation des Apprentis<br>
          Tél: 77 123 456 – Email: cfa.kairouan@formation.tn<br>
          Document généré le ${new Date().toLocaleString()}
        </div>
      </div>
    </body>
    </html>`;
    printInNewWindow(html);
  };

  const handlePrintDetail = () => {
    if (!selectedContrat) return;
    const contrat = selectedContrat;
    const societe = societes.find(s => s.id === contrat.societe_id);
    const apprenti = apprentis.find(a => a.id === contrat.apprenti_id);
    const conseiller = conseillers.find(c => c.id === contrat.conseiller_pedagogique_id);
    printFullContract(contrat, societe, apprenti, conseiller);
  };

  const handlePrintFromList = (contrat) => {
    const societe = societes.find(s => s.id === contrat.societe_id);
    const apprenti = apprentis.find(a => a.id === contrat.apprenti_id);
    const conseiller = conseillers.find(c => c.id === contrat.conseiller_pedagogique_id);
    printFullContract(contrat, societe, apprenti, conseiller);
  };

  const handlePrintCurrentForm = () => {
    if (!formData.id_societe || !formData.id_apprenti) {
      alert('Veuillez sélectionner une société et un apprenti avant d\'imprimer');
      return;
    }
    const societeSel = societes.find(s => s.id === Number(formData.id_societe));
    const apprentiSel = apprentis.find(a => a.id === Number(formData.id_apprenti));
    if (!societeSel || !apprentiSel) {
      alert('Les informations société ou apprenti sont introuvables. Veuillez vérifier votre sélection.');
      return;
    }
    const conseillerSel = formData.id_conseiller ? conseillers.find(c => c.id === Number(formData.id_conseiller)) : null;
    const contratTemp = {
      numero_contrat: formData.numero_contrat,
      date_debut: formData.date_debut,
      date_fin: formData.date_fin,
      etat_contrat: formData.etat_contrat
    };
    printFullContract(contratTemp, societeSel, apprentiSel, conseillerSel);
  };

  const handleViewDetails = (contrat) => {
    setSelectedContrat(contrat);
    setShowDetailModal(true);
  };

  if (loading) return <div className="text-center py-5">Chargement...</div>;

  return (
    <div className="page-container apprentissage-container">
      {/* En-tête avec cloche de notifications */}
      <div className="page-header d-flex justify-content-between align-items-center flex-wrap">
        <div>
          <h2><FaFileAlt className="me-2" /> Gestion des Contrats d'Apprentissage</h2>
          <p className="text-muted mb-0">Suivi des contrats, entreprises et apprentis</p>
        </div>
        <div className="page-actions mt-2 mt-sm-0 position-relative d-flex align-items-center">
          {/* NOTIFICATIONS DROPDOWN */}
          <Dropdown align="end" show={showNotifications} onToggle={setShowNotifications} className="me-2">
            <Dropdown.Toggle variant="light" id="dropdown-notifications">
              <FaBell size={20} />
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {unreadCount}
                </span>
              )}
            </Dropdown.Toggle>
            <Dropdown.Menu style={{ width: '350px', maxHeight: '400px', overflowY: 'auto' }}>
              <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
                <strong>Notifications</strong>
                {unreadCount > 0 && (
                  <Button variant="link" size="sm" onClick={handleMarkAllAsRead} className="text-decoration-none">
                    <FaCheckDouble className="me-1" /> Tout marquer lu
                  </Button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="text-center py-3 text-muted">Aucune notification</div>
              ) : (
                notifications.map(notif => (
                  <Dropdown.Item
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={notif.lu ? 'text-muted' : 'bg-light'}
                  >
                    <div className="d-flex align-items-start">
                      <div className="me-2">📬</div>
                      <div className="flex-grow-1">
                        <div className={!notif.lu ? 'fw-bold' : ''}>{notif.message}</div>
                        <small className="text-muted">{new Date(notif.created_at).toLocaleString()}</small>
                      </div>
                      {!notif.lu && <div className="ms-2 text-primary">●</div>}
                    </div>
                  </Dropdown.Item>
                ))
              )}
            </Dropdown.Menu>
          </Dropdown>

          {canFilterAndPrint && (
            <>
              <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)} className="me-2">
                <FaFilter className="me-2" />
                Filtres
              </Button>
              <Button variant="outline-primary" onClick={handlePrintList} className="me-2">
                <FaPrint className="me-2" /> Imprimer la liste
              </Button>
            </>
          )}
          {isApprenticeshipManager && (
            <Button variant="success" onClick={() => { setShowModal(true); resetForm(); }}>
              <FaPlus className="me-2" /> Nouveau Contrat
            </Button>
          )}
        </div>
      </div>

      {/* Cartes statistiques */}
      <Row className="mb-4 g-3">
        <Col md={3}>
          <Card className="stat-card-bureau border-0 shadow-sm">
            <Card.Body className="d-flex align-items-center">
              <div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3">
                <FaFileAlt className="text-primary fs-4" />
              </div>
              <div>
                <div className="stat-number-bureau">{stats.total || 0}</div>
                <div className="stat-label-bureau">Total Contrats</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card-bureau border-0 shadow-sm">
            <Card.Body className="d-flex align-items-center">
              <div className="rounded-circle bg-success bg-opacity-10 p-3 me-3">
                <FaCheckCircle className="text-success fs-4" />
              </div>
              <div>
                <div className="stat-number-bureau">{stats.en_cours || 0}</div>
                <div className="stat-label-bureau">En cours</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card-bureau border-0 shadow-sm">
            <Card.Body className="d-flex align-items-center">
              <div className="rounded-circle bg-danger bg-opacity-10 p-3 me-3">
                <FaTimesCircle className="text-danger fs-4" />
              </div>
              <div>
                <div className="stat-number-bureau">{stats.resilie || 0}</div>
                <div className="stat-label-bureau">Résiliés</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card-bureau border-0 shadow-sm">
            <Card.Body className="d-flex align-items-center">
              <div className="rounded-circle bg-info bg-opacity-10 p-3 me-3">
                <FaFlagCheckered className="text-info fs-4" />
              </div>
              <div>
                <div className="stat-number-bureau">{stats.termine || 0}</div>
                <div className="stat-label-bureau">Terminés</div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filtres */}
      {canFilterAndPrint && showFilters && (
        <div className="filters-section mb-4">
          <h5 className="mb-3"><FaFilter className="me-2" />Filtres de recherche</h5>
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Statut du contrat</Form.Label>
                <Form.Select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-pill">
                  <option value="tous">📋 Tous</option>
                  <option value="en_cours">✅ En cours</option>
                  <option value="resilie">❌ Résiliés</option>
                  <option value="termine">🏁 Terminés</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Conseiller </Form.Label>
                <Form.Select value={filterConseiller} onChange={(e) => setFilterConseiller(e.target.value)} className="rounded-pill">
                  <option value="all">👥 Tous</option>
                  {conseillers.map(c => (
                    <option key={c.id} value={`${c.prenom} ${c.nom}`}>{c.prenom} {c.nom}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label><FaSearch className="me-1" />Recherche</Form.Label>
                <Form.Control type="text" placeholder="N° contrat, société, apprenti..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="rounded-pill" />
              </Form.Group>
            </Col>
          </Row>
          <div className="d-flex justify-content-end">
            <Button variant="outline-secondary" onClick={() => { setFilter('tous'); setFilterConseiller('all'); setSearchQuery(''); }}>
              🔄 Réinitialiser
            </Button>
          </div>
        </div>
      )}

      {/* Tableau des contrats */}
      <Card className="bureau-ordre-card">
        <Card.Header className="bg-white border-bottom">
          <strong><FaFileAlt className="me-2" />Liste des contrats</strong>
          <span className="text-muted ms-2">({filteredContrats.length} contrat(s))</span>
        </Card.Header>
        <Card.Body className="p-0">
          <div style={{ maxHeight: '500px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #dee2e6', borderRadius: '8px' }}>
            <Table className="bureau-ordre-table mb-0" hover style={{ minWidth: '1000px' }}>
              <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f1f3f5', zIndex: 10 }}>
                <tr>
                  <th>N° Contrat</th><th>Date Début</th><th>Date Fin</th>
                  <th>Société</th><th>Apprenti</th><th>Conseiller</th><th>État</th>
                  {isApprenticeshipManager && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {filteredContrats.length > 0 ? filteredContrats.map(contrat => {
                  const isTerminatedOrResilied = contrat.etat_contrat === 'termine' || contrat.etat_contrat === 'resilie';
                  return (
                    <tr key={contrat.id}>
                      <td className="fw-bold">{contrat.numero_contrat}</td>
                      <td>{new Date(contrat.date_debut).toLocaleDateString()}</td>
                      <td>{contrat.date_fin ? new Date(contrat.date_fin).toLocaleDateString() : '-'}</td>
                      <td>{getNomSociete(contrat)}</td>
                      <td>{getNomApprenti(contrat)}</td>
                      <td>{getNomConseiller(contrat)}</td>
                      <td>{getEtatBadge(contrat.etat_contrat)}</td>
                      {isApprenticeshipManager && (
                        <td className="text-nowrap">
                          <div className="d-flex gap-1">
                            <Button variant="outline-primary" size="sm" onClick={() => handleViewDetails(contrat)} title="Détails"><FaEye /></Button>
                            <Button 
                              variant="outline-success" 
                              size="sm" 
                              onClick={() => handleEtatChange(contrat.id, 'en_cours')} 
                              disabled={contrat.etat_contrat === 'en_cours' || isTerminatedOrResilied} 
                              title={isTerminatedOrResilied ? "Action non disponible pour un contrat terminé ou résilié" : "Passer En cours"}
                            >
                              <FaCheckCircle />
                            </Button>
                            <Button 
                              variant="outline-danger" 
                              size="sm" 
                              onClick={() => handleEtatChange(contrat.id, 'resilie')} 
                              disabled={contrat.etat_contrat === 'resilie' || isTerminatedOrResilied} 
                              title={isTerminatedOrResilied ? "Action non disponible pour un contrat terminé ou résilié" : "Résilier"}
                            >
                              <FaTimesCircle />
                            </Button>
                            <Button 
                              variant="outline-info" 
                              size="sm" 
                              onClick={() => handleEditContract(contrat)} 
                              disabled={isTerminatedOrResilied} 
                              title={isTerminatedOrResilied ? "Modification non disponible pour un contrat terminé ou résilié" : "Modifier"}
                            >
                              <FaEdit />
                            </Button>
                            <Button variant="outline-secondary" size="sm" onClick={() => handlePrintFromList(contrat)} title="Imprimer le contrat"><FaPrint /></Button>
                            <Button 
                              variant="outline-danger" 
                              size="sm" 
                              onClick={() => handleDelete(contrat.id)} 
                              disabled={isTerminatedOrResilied} 
                              title={isTerminatedOrResilied ? "Suppression non disponible pour un contrat terminé ou résilié" : "Supprimer"}
                            >
                              <FaTrash />
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                }) : (
                  <tr><td colSpan={isApprenticeshipManager ? 8 : 7} className="text-center py-5">
                    <FaFileAlt className="fs-1 mb-3 opacity-25" /><p>Aucun contrat trouvé</p>
                    {isApprenticeshipManager && <Button variant="primary" size="sm" onClick={() => setShowModal(true)}><FaPlus className="me-1" />Ajouter un contrat</Button>}
                  </td></tr>
                )}
              </tbody>
            </Table>
          </div>
          {filteredContrats.length > 0 && (
            <div className="p-2 text-center text-muted small border-top">
              Affichage de {filteredContrats.length} contrat(s) sur {contrats.length} au total
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Modal Détail Contrat */}
      <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title><FaFileAlt className="me-2" />Fiche détaillée du contrat</Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-0">
          {selectedContrat && (() => {
            const societe = societes.find(s => s.id === selectedContrat.societe_id);
            const apprenti = apprentis.find(a => a.id === selectedContrat.apprenti_id);
            const conseiller = conseillers.find(c => c.id === selectedContrat.conseiller_pedagogique_id);
            return (
              <div className="p-4">
                <div className="text-center mb-4 pb-2 border-bottom">
                  <h3 className="text-primary">📄 Contrat d'Apprentissage</h3>
                  <Badge bg={selectedContrat.etat_contrat === 'en_cours' ? 'success' : selectedContrat.etat_contrat === 'resilie' ? 'danger' : 'info'} className="px-3 py-2 mt-2">
                    {selectedContrat.etat_contrat === 'en_cours' ? 'En cours' : selectedContrat.etat_contrat === 'resilie' ? 'Résilié' : 'Terminé'}
                  </Badge>
                </div>
                <Card className="mb-3 border-0 shadow-sm"><Card.Header className="bg-light"><h5 className="mb-0"><FaBuilding className="me-2" />Société</h5></Card.Header>
                  <Card.Body><Row><Col md={4} className="fw-bold">Raison sociale :</Col><Col>{societe?.nom_societe || '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Responsable :</Col><Col>{societe?.responsable || '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Adresse :</Col><Col>{societe?.adresse || '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Tél / Email :</Col><Col>{societe?.telephone || ''} {societe?.email ? ` / ${societe.email}` : ''}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Secteur d'activité :</Col><Col>{societe?.secteur_activite || '-'}</Col></Row>
                  </Card.Body>
                </Card>
                <Card className="mb-3 border-0 shadow-sm"><Card.Header className="bg-light"><h5 className="mb-0"><FaUserGraduate className="me-2" />Apprenti</h5></Card.Header>
                  <Card.Body><Row><Col md={4} className="fw-bold">Nom complet :</Col><Col>{apprenti?.prenom} {apprenti?.nom}</Col></Row>
                  <Row><Col md={4} className="fw-bold">CIN :</Col><Col>{apprenti?.cin || '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Date naissance :</Col><Col>{apprenti?.date_naissance ? new Date(apprenti.date_naissance).toLocaleDateString() : '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Niveau :</Col><Col>{apprenti?.niveau_scolaire || '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Parent/Tuteur :</Col><Col>{apprenti?.nom_parent_tuteur || '-'} {apprenti?.telephone_parent_tuteur ? `(tel: ${apprenti.telephone_parent_tuteur})` : ''}</Col></Row>
                  </Card.Body>
                </Card>
                <Card className="mb-3 border-0 shadow-sm"><Card.Header className="bg-light"><h5 className="mb-0"><FaChalkboardTeacher className="me-2" />Conseiller </h5></Card.Header>
                  <Card.Body><Row><Col md={4} className="fw-bold">Nom :</Col><Col>{conseiller ? `${conseiller.prenom} ${conseiller.nom}` : 'Non affecté'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Identifiant :</Col><Col>{conseiller?.identifiant_unique || '-'}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Tâche :</Col><Col>{conseiller?.tache || '-'}</Col></Row>
                  </Card.Body>
                </Card>
                <Card className="mb-3 border-0 shadow-sm"><Card.Header className="bg-light"><h5 className="mb-0"><FaCalendarAlt className="me-2" />Période du contrat</h5></Card.Header>
                  <Card.Body><Row><Col md={4} className="fw-bold">N° contrat :</Col><Col>{selectedContrat.numero_contrat}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Date début :</Col><Col>{new Date(selectedContrat.date_debut).toLocaleDateString()}</Col></Row>
                  <Row><Col md={4} className="fw-bold">Date fin :</Col><Col>{selectedContrat.date_fin ? new Date(selectedContrat.date_fin).toLocaleDateString() : 'Non définie'}</Col></Row>
                  </Card.Body>
                </Card>
              </div>
            );
          })()}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetailModal(false)}><FaTimes className="me-1" />Fermer</Button>
          <Button variant="primary" onClick={handlePrintDetail}><FaPrint className="me-1" />Imprimer la fiche</Button>
        </Modal.Footer>
      </Modal>

      {/* Modal principal (création / modification contrat) */}
      <Modal show={showModal} onHide={() => { setShowModal(false); resetForm(); }} size="xl" centered>
        <Modal.Header closeButton className="bg-primary text-white">
          <Modal.Title>{editingContractId ? '✏️ Modifier le contrat' : '📝 Nouveau contrat d\'apprentissage'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit}>
            {/* Section Société */}
            <Card className="mb-4 border-0 shadow-sm">
              <Card.Header className="bg-white"><h5 className="mb-0"><FaBuilding className="me-2" />Société</h5></Card.Header>
              <Card.Body>
                <Row>
                  <Col md={8}>
                    <Form.Group className="mb-3">
                      <Form.Label>Société *</Form.Label>
                      <div className="d-flex gap-2">
                        <Form.Select value={formData.id_societe} onChange={(e) => setFormData({...formData, id_societe: e.target.value})} required>
                          <option value="">Sélectionner une société</option>
                          {societes.map(s => <option key={s.id} value={s.id}>{s.nom_societe || s.raison_sociale}</option>)}
                        </Form.Select>
                        <Button variant="outline-primary" type="button" onClick={() => setShowAddSociete(true)}><FaPlus /> Nouvelle</Button>
                      </div>
                    </Form.Group>
                  </Col>
                </Row>
                {showAddSociete && (
                  <div className="border p-3 mt-2 rounded bg-light">
                    <h6>Créer une société</h6>
                    <Row>
                      <Col md={6}><Form.Control placeholder="Nom société *" value={newSociete.nom_societe} onChange={e => setNewSociete({...newSociete, nom_societe: e.target.value})} className="mb-2" /></Col>
                      <Col md={6}><Form.Control placeholder="Responsable" value={newSociete.responsable} onChange={e => setNewSociete({...newSociete, responsable: e.target.value})} className="mb-2" /></Col>
                      <Col md={12}><Form.Control placeholder="Adresse" value={newSociete.adresse} onChange={e => setNewSociete({...newSociete, adresse: e.target.value})} className="mb-2" /></Col>
                      <Col md={6}><Form.Control placeholder="Téléphone" value={newSociete.telephone} onChange={e => setNewSociete({...newSociete, telephone: e.target.value})} className="mb-2" /></Col>
                      <Col md={6}><Form.Control placeholder="Email" value={newSociete.email} onChange={e => setNewSociete({...newSociete, email: e.target.value})} className="mb-2" /></Col>
                      <Col md={12}>
                        <Form.Group>
                          <Form.Label>Secteur d'activité</Form.Label>
                          <Form.Select 
                            value={newSociete.secteur_activite} 
                            onChange={e => {
                              setNewSociete({...newSociete, secteur_activite: e.target.value});
                              if (e.target.value !== 'autre') setAutreSecteur('');
                            }}
                          >
                            <option value="">Sélectionner un secteur</option>
                            {secteurOptions.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </Form.Select>
                        </Form.Group>
                        {newSociete.secteur_activite === 'autre' && (
                          <Form.Control 
                            type="text" 
                            placeholder="Précisez le secteur" 
                            value={autreSecteur} 
                            onChange={e => setAutreSecteur(e.target.value)} 
                            className="mt-2"
                          />
                        )}
                      </Col>
                    </Row>
                    <div className="d-flex justify-content-end gap-2 mt-2">
                      <Button size="sm" variant="secondary" onClick={() => { setShowAddSociete(false); setAutreSecteur(''); }}>Annuler</Button>
                      <Button size="sm" variant="success" onClick={handleCreateSociete} disabled={isSubmitting}>Créer</Button>
                    </div>
                  </div>
                )}
              </Card.Body>
            </Card>

            {/* Section Apprenti */}
            <Card className="mb-4 border-0 shadow-sm">
              <Card.Header className="bg-white"><h5 className="mb-0"><FaUserGraduate className="me-2" />Apprenti</h5></Card.Header>
              <Card.Body>
                <Row><Col md={8}><Form.Group><Form.Label>Apprenti *</Form.Label><div className="d-flex gap-2"><Form.Select value={formData.id_apprenti} onChange={e => setFormData({...formData, id_apprenti: e.target.value})} required><option value="">Sélectionner</option>{apprentis.map(a => <option key={a.id} value={a.id}>{a.prenom} {a.nom}</option>)}</Form.Select><Button variant="outline-info" onClick={() => setShowAddApprenti(true)}><FaUserPlus /> Nouveau</Button></div></Form.Group></Col></Row>
                {showAddApprenti && (
                  <div className="border p-3 mt-2 rounded bg-light">
                    <h6>Nouvel apprenti</h6>
                    <Row><Col md={6}><Form.Control placeholder="Nom *" value={newApprenti.nom} onChange={e => setNewApprenti({...newApprenti, nom: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Prénom *" value={newApprenti.prenom} onChange={e => setNewApprenti({...newApprenti, prenom: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control type="date" placeholder="Date naissance" value={newApprenti.date_naissance} onChange={e => setNewApprenti({...newApprenti, date_naissance: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="CIN" value={newApprenti.cin} onChange={e => setNewApprenti({...newApprenti, cin: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Téléphone" value={newApprenti.telephone} onChange={e => setNewApprenti({...newApprenti, telephone: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Adresse" value={newApprenti.adresse} onChange={e => setNewApprenti({...newApprenti, adresse: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Select value={newApprenti.niveau_scolaire} onChange={e => setNewApprenti({...newApprenti, niveau_scolaire: e.target.value})}><option value="">Niveau</option><option>7 ème année de base</option><option>8 ème</option><option>9 ème</option><option>autre</option></Form.Select></Col>
                    {newApprenti.niveau_scolaire === 'autre' && <Col md={6}><Form.Control placeholder="Précisez" value={newApprenti.autre_niveau} onChange={e => setNewApprenti({...newApprenti, autre_niveau: e.target.value})} className="mb-2" /></Col>}
                    <Col md={6}><Form.Control placeholder="Parent/Tuteur" value={newApprenti.nom_parent_tuteur} onChange={e => setNewApprenti({...newApprenti, nom_parent_tuteur: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Tél parent" value={newApprenti.telephone_parent_tuteur} onChange={e => setNewApprenti({...newApprenti, telephone_parent_tuteur: e.target.value})} className="mb-2" /></Col>
                    </Row>
                    <div className="d-flex justify-content-end gap-2 mt-2"><Button size="sm" variant="secondary" onClick={() => setShowAddApprenti(false)}>Annuler</Button><Button size="sm" variant="success" onClick={handleCreateApprenti} disabled={isSubmitting}>Créer</Button></div>
                  </div>
                )}
              </Card.Body>
            </Card>

            {/* Section Contrat */}
            <Card className="mb-4 border-0 shadow-sm">
              <Card.Header className="bg-white"><h5 className="mb-0"><FaFileAlt className="me-2" />Détails du contrat</h5></Card.Header>
              <Card.Body>
                <Row><Col md={4}><Form.Group><Form.Label>N° Contrat *</Form.Label><Form.Control type="text" value={formData.numero_contrat} onChange={e => setFormData({...formData, numero_contrat: e.target.value})} required /></Form.Group></Col>
                <Col md={4}><Form.Group><Form.Label>Date début *</Form.Label><Form.Control type="date" value={formData.date_debut} onChange={e => setFormData({...formData, date_debut: e.target.value})} required /></Form.Group></Col>
                <Col md={4}><Form.Group><Form.Label>Date fin</Form.Label><Form.Control type="date" value={formData.date_fin} onChange={e => setFormData({...formData, date_fin: e.target.value})} /></Form.Group></Col>
                <Col md={6}><Form.Group><Form.Label>Conseiller pédagogique</Form.Label><div className="d-flex gap-2"><Form.Select value={formData.id_conseiller} onChange={e => setFormData({...formData, id_conseiller: e.target.value})}><option value="">Non affecté</option>{conseillers.map(c => <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>)}</Form.Select><Button variant="outline-warning" onClick={() => setShowAddConseiller(true)}><FaPlus /> Nouveau</Button></div></Form.Group></Col>
                <Col md={6}><Form.Group><Form.Label>État</Form.Label>
                  <Form.Select value={formData.etat_contrat} onChange={e => setFormData({...formData, etat_contrat: e.target.value})}>
                    <option value="en_cours">En cours</option>
                    <option value="resilie">Résilié</option>
                    <option value="termine">Terminé</option>
                  </Form.Select>
                </Form.Group></Col>
                </Row>
                {showAddConseiller && (
                  <div className="border p-3 mt-2 rounded bg-light">
                    <h6>Nouveau conseiller</h6>
                    <Row><Col md={6}><Form.Control placeholder="Nom *" value={newConseiller.nom} onChange={e => setNewConseiller({...newConseiller, nom: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Prénom *" value={newConseiller.prenom} onChange={e => setNewConseiller({...newConseiller, prenom: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Identifiant unique" value={newConseiller.identifiant_unique} onChange={e => setNewConseiller({...newConseiller, identifiant_unique: e.target.value})} className="mb-2" /></Col>
                    <Col md={6}><Form.Control placeholder="Tâche" value={newConseiller.tache} onChange={e => setNewConseiller({...newConseiller, tache: e.target.value})} className="mb-2" /></Col>
                    </Row>
                    <div className="d-flex justify-content-end gap-2 mt-2"><Button size="sm" variant="secondary" onClick={() => setShowAddConseiller(false)}>Annuler</Button><Button size="sm" variant="success" onClick={handleCreateConseiller} disabled={isSubmitting}>Créer</Button></div>
                  </div>
                )}
              </Card.Body>
            </Card>

            <div className="d-flex justify-content-end gap-2">
              <Button variant="secondary" onClick={() => { setShowModal(false); resetForm(); }}>Annuler</Button>
              {isApprenticeshipManager && (
                <Button variant="info" type="button" onClick={handlePrintCurrentForm}>
                  <FaPrint className="me-1" />Imprimer le contrat
                </Button>
              )}
              <Button variant="primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement...' : (editingContractId ? 'Mettre à jour' : 'Créer le contrat')}</Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>

      {/* Modal Détail Courrier (depuis notification) */}
      <Modal show={showCourrierModal} onHide={() => setShowCourrierModal(false)} size="lg" centered>
        <Modal.Header closeButton className="bg-info text-white">
          <Modal.Title><FaFileAlt className="me-2" />Détail du courrier</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedCourrier && (
            <div>
              <Row className="mb-2"><Col md={4} className="fw-bold">N° courrier :</Col><Col>{selectedCourrier.numero_courrier}</Col></Row>
              <Row className="mb-2"><Col md={4} className="fw-bold">Genre :</Col><Col>{selectedCourrier.genre === 'arrivée' ? '📥 Arrivée' : '📤 Départ'}</Col></Row>
              <Row className="mb-2"><Col md={4} className="fw-bold">Date :</Col><Col>{new Date(selectedCourrier.date_courrier).toLocaleDateString()}</Col></Row>
              <Row className="mb-2"><Col md={4} className="fw-bold">Adresse :</Col><Col>{selectedCourrier.adresse_courrier || '-'}</Col></Row>
              <Row className="mb-2"><Col md={4} className="fw-bold">Nature :</Col><Col>{selectedCourrier.nature || '-'}</Col></Row>
              <Row className="mb-2"><Col md={4} className="fw-bold">Description :</Col><Col>{selectedCourrier.description || '-'}</Col></Row>
              <Row className="mb-2"><Col md={4} className="fw-bold">Bureau affecté :</Col><Col>{selectedCourrier.bureau_affecte || 'Non affecté'}</Col></Row>
              {selectedCourrier.pieces_jointes && selectedCourrier.pieces_jointes.length > 0 && (
                <Row className="mb-2">
                  <Col md={4} className="fw-bold">Pièces jointes :</Col>
                  <Col>
                    {selectedCourrier.pieces_jointes.map((file, idx) => (
                      <div key={idx} className="mb-1">
                        <Button
                          variant="link"
                          className="p-0 text-primary"
                          onClick={() => handleDownloadFile(file)}
                          style={{ textDecoration: 'underline', cursor: 'pointer' }}
                        >
                          <FaDownload className="me-1" /> {file.split('/').pop()}
                        </Button>
                      </div>
                    ))}
                  </Col>
                </Row>
              )}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCourrierModal(false)}>Fermer</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default ApprentissagePage;