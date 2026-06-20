import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Card, Row, Col, ProgressBar, Dropdown } from 'react-bootstrap';
import { stagesService } from '../services/api';
import api from '../services/api';
import { bureauOrdreService } from '../services/api';
import { FaPrint, FaPlus, FaFilter, FaEdit, FaTrash, FaCheck, FaTimesCircle, FaHourglassHalf, FaFileAlt, FaChartLine, FaBuilding, FaUserGraduate, FaClipboardList, FaBell, FaCheckDouble, FaDownload } from 'react-icons/fa';
import * as XLSX from 'xlsx';
import './Pages.css';

const StagesPage = () => {
    const [stages, setStages] = useState([]);
    const [stagiaires, setStagiaires] = useState([]);
    const [societes, setSocietes] = useState([]);
    const [personnels, setPersonnels] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingStage, setEditingStage] = useState(null);
    const [showAddStagiaire, setShowAddStagiaire] = useState(false);
    const [showAddSociete, setShowAddSociete] = useState(false);
    const [showAddPersonnel, setShowAddPersonnel] = useState(false);
    const [stats, setStats] = useState({ total: 0, moyenne_assiduite: 0, approuves: 0, en_cours: 0 });
    const [loading, setLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [importing, setImporting] = useState(false);

    // États pour les notifications
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showCourrierModal, setShowCourrierModal] = useState(false);
    const [selectedCourrier, setSelectedCourrier] = useState(null);

    // Filtres
    const [filterGroupe, setFilterGroupe] = useState('all');
    const [filterEntreprise, setFilterEntreprise] = useState('all');
    const [filterEtat, setFilterEtat] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userRole = user.role || '';
    const userBureau = user.bureau || '';

    const isStageManager = (userRole === 'responsable' && userBureau === 'stages') || userRole === 'admin';
    const isDirector = userRole === 'directeur' && userBureau === 'tous';
    const canViewStats = isDirector || isStageManager;
    const canManageStages = isStageManager;
    const canPrint = isDirector || isStageManager;

    useEffect(() => {
        if (stages.length > 0) {
            const total = stages.length;
            const approuves = stages.filter(s => s.etat_stage === 'approuve').length;
            const en_cours = stages.filter(s => s.etat_stage === 'en_cours').length;
            const non_approuves = stages.filter(s => s.etat_stage === 'non_approuve').length;
            const totalAssiduite = stages.reduce((acc, s) => acc + (parseFloat(s.assiduite) || 0), 0);
            const moyenne_assiduite = Math.round(totalAssiduite / total);
            setStats({ total, approuves, en_cours, non_approuves, moyenne_assiduite: moyenne_assiduite || 0 });
        } else {
            setStats({ total: 0, moyenne_assiduite: 0, approuves: 0, en_cours: 0, non_approuves: 0 });
        }
    }, [stages]);

    const [formData, setFormData] = useState({
        stagiaire_id: '', societe_id: '', date_debut: '', date_fin: '',
        tuteur_entreprise: '', tuteur_cfa_id: '', assiduite: 100,
        convention_signe: false, rapport_remis: false, evaluation_entreprise: ''
    });

    const [editData, setEditData] = useState({
        id: '', stagiaire_id: '', societe_id: '', date_debut: '', date_fin: '',
        tuteur_entreprise: '', tuteur_cfa_id: '', assiduite: 100,
        convention_signe: false, rapport_remis: false, evaluation_entreprise: '', etat_stage: ''
    });

    const [newStagiaire, setNewStagiaire] = useState({
        nom: '', prenom: '', telephone: '', specialite: '', groupe: ''
    });
    const [newSociete, setNewSociete] = useState({
        nom_societe: '', adresse: '', telephone: '', email: '', responsable: '', secteur_activite: ''
    });
    const [newPersonnel, setNewPersonnel] = useState({
        nom: '', prenom: '', fonction: ''
    });

    const specialitesList = [
        'Electro_mécanique',
        'Technicien En Maintenance Industrielle',
        'Installateur en electricité batiment',
        'Chef equipe installation électrique batiments',
        'Operateur sur machines outils',
        'Agent de fabrication des habillements'
    ];

    const secteurOptions = [
        'textile', 'alimentaire', 'informatique', 'construction',
        'agriculture', 'transport', 'service', 'autre'
    ];

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                await Promise.all([
                    fetchStages(),
                    fetchStagiaires(),
                    fetchSocietes(),
                    fetchPersonnels(),
                    fetchNotifications(),
                    fetchUnreadCount()
                ]);
            } catch (error) {
                console.error('Erreur chargement:', error);
            } finally {
                setLoading(false);
            }
        };
        loadData();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchStages = async () => {
        try {
            const response = await stagesService.getAll();
            setStages(response.data || []);
        } catch (error) {
            console.error(error);
            setStages([]);
        }
    };

    const fetchStagiaires = async () => {
        try {
            const response = await api.get('/stages/stagiaires');
            setStagiaires(response.data || []);
        } catch (error) {
            console.error(error);
            setStagiaires([]);
        }
    };

    const fetchPersonnels = async () => {
        try {
            const response = await api.get('/stages/personnels');
            console.log('📥 Personnels reçus :', response.data);
            setPersonnels(response.data || []);
        } catch (error) {
            console.error('Erreur chargement personnels:', error);
            setPersonnels([]);
        }
    };

    const fetchSocietes = async () => {
        try {
            const response = await api.get('/stages/societes');
            setSocietes(response.data || []);
        } catch (error) {
            console.error(error);
            setSocietes([]);
        }
    };

    // ========== IMPORT EXCEL ==========
    const handleExcelImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setImporting(true);
        const reader = new FileReader();
        reader.onload = async (evt) => {
            try {
                const data = new Uint8Array(evt.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(firstSheet);

                let success = 0;
                let errors = [];

                for (const row of rows) {
                    const nom = row['Nom_stagiaire'] || row['Nom'] || row['nom'];
                    const prenom = row['Prenom_stagiaire'] || row['Prénom'] || row['prenom'];
                    const groupe = row['Groupe'] || row['groupe'] || '';
                    const telephone = row['Telephone'] || row['Téléphone'] || row['telephone'] || '';
                    const specialite = row['Specialite'] || row['Spécialité'] || row['specialite'] || '';

                    if (!nom || !prenom) {
                        errors.push(`Ligne ignorée : nom ou prénom manquant (${JSON.stringify(row)})`);
                        continue;
                    }

                    const exists = stagiaires.some(s => s.nom === nom && s.prenom === prenom);
                    if (exists) {
                        errors.push(`${nom} ${prenom} existe déjà, ignoré.`);
                        continue;
                    }

                    try {
                        await api.post('/stages/stagiaires', { nom, prenom, groupe, telephone, specialite });
                        success++;
                    } catch (err) {
                        errors.push(`Erreur pour ${nom} ${prenom} : ${err.response?.data?.error || err.message}`);
                    }
                }

                alert(`${success} stagiaire(s) importé(s) avec succès.\n${errors.length} erreur(s).\n${errors.slice(0, 3).join('\n')}`);
                await fetchStagiaires();
            } catch (err) {
                console.error(err);
                alert("Erreur lors de la lecture du fichier Excel. Vérifiez le format.");
            } finally {
                setImporting(false);
                e.target.value = '';
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const downloadTemplate = () => {
        const template = [
            ['Nom', 'Prénom', 'Groupe', 'Téléphone', 'Spécialité'],
            ['Dupont', 'Jean', 'A1', '0612345678', 'Electro_mécanique'],
            ['Martin', 'Sophie', 'B2', '0698765432', 'Technicien En Maintenance Industrielle']
        ];
        const ws = XLSX.utils.aoa_to_sheet(template);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Stagiaires');
        XLSX.writeFile(wb, 'modele_stagiaires.xlsx');
    };

     const handleExportStagiaires = () => {
     // Transformer les données des stagiaires en tableau de tableaux
      const exportData = stagiaires.map(s => [
        s.nom || '',
        s.prenom || '',
        s.groupe || '',
        s.telephone || '',
        s.specialite || ''
    ]);
    // Ajouter l'en-tête
    const wsData = [
        ['Nom', 'Prénom', 'Groupe', 'Téléphone', 'Spécialité'],
        ...exportData
    ];
    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Stagiaires');
    XLSX.writeFile(wb, `stagiaires_${new Date().toISOString().slice(0,19)}.xlsx`);
};

    // ========== Gestion des notifications ==========
    const fetchNotifications = async () => {
        try {
            const response = await bureauOrdreService.getNotifications();
            setNotifications(response.data);
        } catch (error) {
            console.error('Erreur notifications:', error);
        }
    };
    const fetchUnreadCount = async () => {
        try {
            const response = await bureauOrdreService.getUnreadCount();
            setUnreadCount(response.data.count);
        } catch (error) {
            console.error('Erreur compteur:', error);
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
            console.error('Erreur marquage:', error);
        }
    };
    const handleMarkAllAsRead = async () => {
        try {
            await bureauOrdreService.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, lu: true })));
            setUnreadCount(0);
        } catch (error) {
            console.error('Erreur marquage tout:', error);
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

    // ========== CRUD ==========
    const handleCreateStagiaire = async (e) => {
        e.preventDefault();
        if (!newStagiaire.nom.trim() || !newStagiaire.prenom.trim()) {
            alert('Nom et prénom requis');
            return;
        }
        setIsSubmitting(true);
        try {
            const response = await api.post('/stages/stagiaires', newStagiaire);
            const created = response.data;
            setStagiaires(prev => [...prev, created]);
            setFormData(prev => ({ ...prev, stagiaire_id: created.id.toString() }));
            setShowAddStagiaire(false);
            setNewStagiaire({ nom: '', prenom: '', telephone: '', specialite: '', groupe: '' });
            alert('Stagiaire créé');
        } catch (error) {
            alert('Erreur création stagiaire');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreateSociete = async (e) => {
        e.preventDefault();
        if (!newSociete.nom_societe.trim()) {
            alert('Nom société requis');
            return;
        }
        setIsSubmitting(true);
        try {
            const response = await api.post('/stages/societes', newSociete);
            const created = response.data;
            setSocietes(prev => [...prev, created]);
            setFormData(prev => ({ ...prev, societe_id: created.id.toString() }));
            setShowAddSociete(false);
            setNewSociete({ nom_societe: '', adresse: '', telephone: '', email: '', responsable: '', secteur_activite: '' });
            alert('Société créée');
        } catch (error) {
            alert('Erreur création société');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreatePersonnel = async (e) => {
        e.preventDefault();
        if (!newPersonnel.nom.trim() || !newPersonnel.prenom.trim()) {
            alert('Nom et prénom requis');
            return;
        }
        setIsSubmitting(true);
        try {
            const response = await api.post('/stages/personnels', newPersonnel);
            const created = response.data;
            setPersonnels(prev => [...prev, created]);
            setFormData(prev => ({ ...prev, tuteur_cfa_id: created.id.toString() }));
            setShowAddPersonnel(false);
            setNewPersonnel({ nom: '', prenom: '', fonction: '' });
            alert('Tuteur CFA créé');
        } catch (error) {
            alert('Erreur création tuteur CFA');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.stagiaire_id || !formData.societe_id) {
            alert('Veuillez sélectionner un stagiaire et une entreprise');
            return;
        }
        setIsSubmitting(true);
        try {
            const stageData = {
                stagiaire_id: parseInt(formData.stagiaire_id),
                societe_id: parseInt(formData.societe_id),
                date_debut: formData.date_debut || null,
                date_fin: formData.date_fin || null,
                tuteur_entreprise: formData.tuteur_entreprise,
                tuteur_cfa_id: formData.tuteur_cfa_id ? parseInt(formData.tuteur_cfa_id) : null,
                assiduite: formData.assiduite,
                convention_signe: formData.convention_signe ? 1 : 0,
                rapport_remis: formData.rapport_remis ? 1 : 0,
                evaluation_entreprise: formData.evaluation_entreprise,
                etat_stage: 'en_cours'
            };
            await stagesService.create(stageData);
            setShowModal(false);
            resetForm();
            await fetchStages();
            alert('Stage créé !');
        } catch (error) {
            alert('Erreur création stage: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const stageData = {
                stagiaire_id: parseInt(editData.stagiaire_id),
                societe_id: parseInt(editData.societe_id),
                date_debut: editData.date_debut || null,
                date_fin: editData.date_fin || null,
                tuteur_entreprise: editData.tuteur_entreprise,
                tuteur_cfa_id: editData.tuteur_cfa_id ? parseInt(editData.tuteur_cfa_id) : null,
                assiduite: editData.assiduite,
                convention_signe: editData.convention_signe ? 1 : 0,
                rapport_remis: editData.rapport_remis ? 1 : 0,
                evaluation_entreprise: editData.evaluation_entreprise,
                etat_stage: editData.etat_stage
            };
            await api.put(`/stages/${editData.id}`, stageData);
            setShowEditModal(false);
            setEditingStage(null);
            await fetchStages();
            alert('Stage mis à jour !');
        } catch (error) {
            console.error(error);
            alert('Erreur mise à jour: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEditStage = (stage) => {
        setEditingStage(stage);
        setEditData({
            id: stage.id,
            stagiaire_id: stage.stagiaire_id?.toString() || '',
            societe_id: stage.societe_id?.toString() || '',
            date_debut: stage.date_debut || '',
            date_fin: stage.date_fin || '',
            tuteur_entreprise: stage.tuteur_entreprise || '',
            tuteur_cfa_id: stage.tuteur_cfa_id?.toString() || '',
            assiduite: stage.assiduite || 100,
            convention_signe: stage.convention_signe === 1,
            rapport_remis: stage.rapport_remis === 1,
            evaluation_entreprise: stage.evaluation_entreprise || '',
            etat_stage: stage.etat_stage || 'en_cours'
        });
        setShowEditModal(true);
    };

    const handleDeleteStage = async (id) => {
        if (window.confirm('Supprimer définitivement ce stage ?')) {
            try {
                await api.delete(`/stages/${id}`);
                await fetchStages();
                alert('Stage supprimé');
            } catch (error) {
                alert('Erreur suppression');
            }
        }
    };

    const handleEtatChange = async (id, newEtat) => {
        try {
            await api.patch(`/stages/${id}/etat`, { etat_stage: newEtat });
            await fetchStages();
            alert('État mis à jour');
        } catch (error) {
            alert('Erreur');
        }
    };

    const handleAssiduiteChange = async (id, newAssiduite) => {
        try {
            await api.patch(`/stages/${id}/assiduite`, { assiduite: newAssiduite });
            await fetchStages();
            alert('Assiduité mise à jour');
        } catch (error) {
            alert('Erreur');
        }
    };

    const handlePrintStagePreview = () => {
        const stagiaire = stagiaires.find(s => s.id === parseInt(formData.stagiaire_id));
        const societe = societes.find(s => s.id === parseInt(formData.societe_id));
        const tuteurCfa = personnels.find(p => p.id === parseInt(formData.tuteur_cfa_id));

        const html = `
            <!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"><title>Aperçu du stage</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
                h1 { color: #2c3e50; text-align: center; }
                .section { margin-bottom: 20px; border-bottom: 1px solid #ccc; padding-bottom: 10px; }
                .label { font-weight: bold; width: 200px; display: inline-block; }
            </style>
            </head>
            <body>
            <h1>Fiche de stage - CFA Kairouan</h1>
            <div class="section">
                <h3>Stagiaire</h3>
                <div><span class="label">Nom complet :</span> ${stagiaire ? stagiaire.nom + ' ' + stagiaire.prenom : formData.stagiaire_id}</div>
                <div><span class="label">Spécialité :</span> ${stagiaire ? stagiaire.specialite : ''}</div>
                <div><span class="label">Groupe :</span> ${stagiaire ? stagiaire.groupe : ''}</div>
            </div>
            <div class="section">
                <h3>Entreprise</h3>
                <div><span class="label">Raison sociale :</span> ${societe ? societe.nom_societe : ''}</div>
                <div><span class="label">Adresse :</span> ${societe ? societe.adresse : ''}</div>
                <div><span class="label">Responsable / Tuteur :</span> ${formData.tuteur_entreprise || (societe ? societe.responsable : '')}</div>
            </div>
            <div class="section">
                <h3>Stage</h3>
                <div><span class="label">Date début :</span> ${formData.date_debut || 'Non renseignée'}</div>
                <div><span class="label">Date fin :</span> ${formData.date_fin || 'Non renseignée'}</div>
                <div><span class="label">Assiduité initiale :</span> ${formData.assiduite}%</div>
                <div><span class="label">Tuteur CFA :</span> ${tuteurCfa ? tuteurCfa.nom + ' ' + tuteurCfa.prenom : 'Non sélectionné'}</div>
                <div><span class="label">Convention signée :</span> ${formData.convention_signe ? 'Oui' : 'Non'}</div>
                <div><span class="label">Rapport remis :</span> ${formData.rapport_remis ? 'Oui' : 'Non'}</div>
                ${formData.evaluation_entreprise ? `<div><span class="label">Évaluation :</span> ${formData.evaluation_entreprise}</div>` : ''}
            </div>
            </body>
            </html>
        `;
        const printWindow = window.open('', '_blank', 'width=900,height=700,scrollbars=yes,resizable=yes');
        if (printWindow) {
            printWindow.document.write(html);
            printWindow.document.close();
            printWindow.focus();
            printWindow.print();
        } else {
            alert('Impossible d\'ouvrir la fenêtre d\'impression. Veuillez autoriser les popups.');
        }
    };

    const resetForm = () => {
        setFormData({
            stagiaire_id: '', societe_id: '', date_debut: '', date_fin: '',
            tuteur_entreprise: '', tuteur_cfa_id: '', assiduite: 100,
            convention_signe: false, rapport_remis: false, evaluation_entreprise: ''
        });
        setShowAddStagiaire(false);
        setShowAddSociete(false);
        setShowAddPersonnel(false);
    };

    const getEtatBadge = (etat) => {
        switch(etat) {
            case 'approuve': return <Badge bg="success">Approuvé</Badge>;
            case 'non_approuve': return <Badge bg="danger">Non approuvé</Badge>;
            case 'en_cours': return <Badge bg="info">En cours</Badge>;
            default: return <Badge bg="secondary">{etat}</Badge>;
        }
    };

    const getAssiduiteColor = (v) => {
        const val = parseFloat(v) || 0;
        return val >= 90 ? 'success' : val >= 70 ? 'warning' : 'danger';
    };

    // ========== IMPRESSION PROFESSIONNELLE DE LA LISTE ==========
    const handlePrintStages = () => {
        const data = getFilteredStages();
        const title = "Liste des stages - CFA Kairouan";
        const currentDate = new Date().toLocaleString('fr-FR');
        
        // Génération des lignes du tableau
        const tableRows = data.map(stage => `
            <tr>
                <td><strong>${stage.nom_stagiaire || ''} ${stage.prenom_stagiaire || ''}</strong><br><small>${stage.telephone_stagiaire || ''}</small></td>
                <td>${stage.specialite || ''}<br><small>${stage.groupe || ''}</small></td>
                <td>${stage.entreprise || ''}<br><small>${stage.adresse_entreprise || ''}<br>${stage.telephone_entreprise || ''}</small></td>
                <td>${stage.tuteur_entreprise || ''}<br>${stage.tuteur_cfa_nom ? `CFA: ${stage.tuteur_cfa_nom} ${stage.tuteur_cfa_prenom}` : ''}<br><small>Conv. signée: ${stage.convention_signe ? 'Oui' : 'Non'}<br>Rapport remis: ${stage.rapport_remis ? 'Oui' : 'Non'}</small></td>
                <td class="text-center">${parseFloat(stage.assiduite) || 0}%</td>
                <td class="text-center"><span class="badge" style="background:${stage.etat_stage === 'approuve' ? '#28a745' : stage.etat_stage === 'non_approuve' ? '#dc3545' : '#17a2b8'}; color:white; padding:4px 8px; border-radius:4px;">${stage.etat_stage === 'approuve' ? 'Approuvé' : stage.etat_stage === 'non_approuve' ? 'Non approuvé' : 'En cours'}</span></td>
            </tr>
        `).join('');

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${title}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Segoe UI', 'Roboto', Arial, sans-serif;
                        background: #fff;
                        padding: 20px;
                        color: #333;
                    }
                    .print-container {
                        max-width: 1280px;
                        margin: 0 auto;
                        background: white;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        border-bottom: 2px solid #2c3e50;
                        padding-bottom: 15px;
                    }
                    .header h1 {
                        color: #2c3e50;
                        font-size: 28px;
                        margin-bottom: 5px;
                    }
                    .header p {
                        color: #7f8c8d;
                        font-size: 14px;
                    }
                    .filters-info {
                        background: #f8f9fa;
                        padding: 10px 15px;
                        border-radius: 6px;
                        margin-bottom: 20px;
                        font-size: 13px;
                        border-left: 4px solid #3498db;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        font-size: 13px;
                    }
                    th, td {
                        border: 1px solid #ddd;
                        padding: 10px 8px;
                        text-align: left;
                        vertical-align: top;
                    }
                    th {
                        background-color: #2c3e50;
                        color: white;
                        font-weight: 600;
                        text-align: center;
                    }
                    td {
                        background-color: #fff;
                    }
                    .text-center { text-align: center; }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        font-size: 11px;
                        color: #95a5a6;
                        border-top: 1px solid #ecf0f1;
                        padding-top: 15px;
                    }
                    @media print {
                        body { padding: 0; margin: 0; }
                        .print-container { max-width: 100%; }
                        th, td { border-color: #000; }
                    }
                </style>
            </head>
            <body>
                <div class="print-container">
                    <div class="header">
                        <h1>📋 GESTION DES STAGES</h1>
                        <p>CFA Kairouan – Suivi des stages en entreprise</p>
                    </div>
                    <div class="filters-info">
                        <strong>Filtres appliqués :</strong> 
                        ${filterGroupe !== 'all' ? `Groupe: ${filterGroupe} | ` : ''}
                        ${filterEntreprise !== 'all' ? `Entreprise: ${filterEntreprise} | ` : ''}
                        ${filterEtat !== 'all' ? `État: ${filterEtat === 'approuve' ? 'Approuvés' : filterEtat === 'non_approuve' ? 'Non approuvés' : 'En cours'} | ` : ''}
                        ${searchQuery ? `Recherche: "${searchQuery}" | ` : ''}
                        <strong>Total stages affichés :</strong> ${data.length}
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>Stagiaire</th>
                                <th>Spécialité / Groupe</th>
                                <th>Entreprise</th>
                                <th>Responsable & Suivi</th>
                                <th class="text-center">Assiduité</th>
                                <th class="text-center">État</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows || '<tr><td colspan="6" class="text-center">Aucun stage trouvé</td></tr>'}
                        </tbody>
                    </table>
                    <div class="footer">
                        Document généré le ${currentDate}<br>
                        CFA Kairouan – Service Stages – Tél : 77 123 456
                    </div>
                </div>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank', 'width=1200,height=800,scrollbars=yes,resizable=yes,toolbar=yes');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => {
                printWindow.print();
                printWindow.close();
            }, 500);
        } else {
            alert('Impossible d\'ouvrir la fenêtre d\'impression. Vérifiez que votre navigateur autorise les popups.');
        }
    };

    const getFilteredStages = () => stages.filter(stage => {
        const g = filterGroupe === 'all' || stage.groupe === filterGroupe;
        const e = filterEntreprise === 'all' || stage.entreprise === filterEntreprise;
        const et = filterEtat === 'all' || stage.etat_stage === filterEtat;
        const s = [stage.nom_stagiaire, stage.prenom_stagiaire, stage.entreprise, stage.specialite].join(' ').toLowerCase().includes(searchQuery.toLowerCase());
        return g && e && et && s;
    });

    const filteredStages = getFilteredStages();
    const uniqueGroupes = [...new Set(stages.map(s => s.groupe).filter(Boolean))];
    const uniqueEntreprises = [...new Set(stages.map(s => s.entreprise).filter(Boolean))];
    const etatsList = [
        { value: 'all', label: 'Tous' },
        { value: 'approuve', label: 'Approuvés' },
        { value: 'non_approuve', label: 'Non approuvés' },
        { value: 'en_cours', label: 'En cours' }
    ];

    if (loading) return <div className="text-center py-5">Chargement...</div>;

    const tauxAssiduite = stats.moyenne_assiduite || 0;

    return (
        <div className="page-container actions-speciales-container">
            {/* En-tête avec cloche */}
            <div className="page-header">
                <div>
                    <h2>📋 Gestion des Stages</h2>
                    <p className="text-muted mb-0">Suivi des stages en entreprise et relations avec les partenaires</p>
                </div>
                <div className="page-actions d-flex align-items-center">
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

                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)} className="me-2">
                        <FaFilter className="me-2" /> Filtres
                    </Button>
                    {canPrint && (
                        <Button variant="outline-secondary" onClick={handlePrintStages} className="me-2">
                            <FaPrint className="me-2" /> Imprimer la liste
                        </Button>
                    )}
                    {canManageStages && (
    <>
        <Button variant="outline-primary" onClick={() => document.getElementById('excel-input').click()} className="me-2" disabled={importing}>
            <FaDownload className="me-1" /> {importing ? 'Importation...' : '📂 Importer Excel'}
        </Button>
        <input id="excel-input" type="file" accept=".xlsx, .xls" style={{ display: 'none' }} onChange={handleExcelImport} disabled={importing} />

        <Button variant="outline-success" onClick={handleExportStagiaires} className="me-2">
            📤 Exporter les stagiaires
        </Button>
        <Button variant="success" onClick={() => setShowModal(true)}>
            <FaPlus className="me-2" /> Nouveau Stage
        </Button>
    </>
)}
                </div>
            </div>


            {/* Cartes statistiques */}
            <Row className="mb-4 g-3">
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3"><FaClipboardList className="text-primary fs-4" /></div>
                            <div><div className="stat-number-bureau">{stats.total}</div><div className="stat-label-bureau">Total Stages</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-success bg-opacity-10 p-3 me-3"><FaCheck className="text-success fs-4" /></div>
                            <div><div className="stat-number-bureau">{stats.approuves}</div><div className="stat-label-bureau">Approuvés</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-info bg-opacity-10 p-3 me-3"><FaHourglassHalf className="text-info fs-4" /></div>
                            <div><div className="stat-number-bureau">{stats.en_cours}</div><div className="stat-label-bureau">En cours</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-warning bg-opacity-10 p-3 me-3"><FaChartLine className="text-warning fs-4" /></div>
                            <div><div className="stat-number-bureau">{tauxAssiduite}%</div><div className="stat-label-bureau">Moy. assiduité</div></div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Filtres */}
            {showFilters && (
                <div className="filters-section mb-4">
                    <h5 className="mb-3"><FaFilter className="me-2" />Filtres de recherche</h5>
                    <Row>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Groupe</Form.Label>
                                <Form.Select value={filterGroupe} onChange={(e) => setFilterGroupe(e.target.value)} className="rounded-pill">
                                    <option value="all">📊 Tous les groupes</option>
                                    {uniqueGroupes.map(g => <option key={g} value={g}>{g}</option>)}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>Entreprise</Form.Label>
                                <Form.Select value={filterEntreprise} onChange={(e) => setFilterEntreprise(e.target.value)} className="rounded-pill">
                                    <option value="all">🏢 Toutes les entreprises</option>
                                    {uniqueEntreprises.map(e => <option key={e} value={e}>{e}</option>)}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label>État du stage</Form.Label>
                                <Form.Select value={filterEtat} onChange={(e) => setFilterEtat(e.target.value)} className="rounded-pill">
                                    {etatsList.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={12} className="mt-2">
                            <Form.Group>
                                <Form.Label>Recherche textuelle</Form.Label>
                                <Form.Control type="search" placeholder="Nom du stagiaire, entreprise, spécialité..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="rounded-pill" />
                            </Form.Group>
                        </Col>
                        <Col md={12} className="d-flex justify-content-end mt-3">
                            <Button variant="outline-secondary" onClick={() => {
                                setFilterGroupe('all');
                                setFilterEntreprise('all');
                                setFilterEtat('all');
                                setSearchQuery('');
                            }}>
                                🔄 Réinitialiser
                            </Button>
                        </Col>
                    </Row>
                </div>
            )}

            {/* Tableau des stages */}
            <Card className="bureau-ordre-card">
                <Card.Header className="bg-white border-bottom"><strong>📋 Liste des stages en entreprise</strong><span className="text-muted ms-2">({filteredStages.length} résultat(s))</span></Card.Header>
                <Card.Body className="p-0">
                    <div style={{ maxHeight: '500px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #dee2e6', borderRadius: '0 0 8px 8px' }}>
                        <Table className="bureau-ordre-table mb-0" hover style={{ minWidth: '1300px' }}>
                            <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f1f3f5', zIndex: 10, boxShadow: '0 2px 2px -1px rgba(0,0,0,0.1)' }}>
                                <tr>
                                    <th>Stagiaire</th>
                                    <th>Spécialité & Groupe</th>
                                    <th>Entreprise</th>
                                    <th>Responsable & Suivi</th>
                                    <th>Assiduité</th>
                                    <th>État</th>
                                    {canManageStages && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStages.length > 0 ? filteredStages.map(stage => {
                                    const assiduiteNum = parseFloat(stage.assiduite) || 0;
                                    return (
                                        <tr key={stage.id}>
                                            <td><strong>{stage.nom_stagiaire} {stage.prenom_stagiaire}</strong><br/><small className="text-muted">{stage.telephone_stagiaire}</small></td>
                                            <td>{stage.specialite}<br/><Badge bg="secondary">{stage.groupe}</Badge></td>
                                            <td><strong>{stage.entreprise}</strong><br/><small>{stage.adresse_entreprise}</small><br/><small>{stage.telephone_entreprise}</small></td>
                                            <td>{stage.tuteur_entreprise}<br/>{stage.tuteur_cfa_nom && <small className="text-muted">CFA: {stage.tuteur_cfa_nom} {stage.tuteur_cfa_prenom}</small>}<br/><small>Conv.: {stage.convention_signe ? '✅ signée' : '❌ non signée'}</small><br/><small>Rapport: {stage.rapport_remis ? '✅ remis' : '❌ non remis'}</small>{stage.evaluation_entreprise && <div className="small text-muted mt-1">📝 {stage.evaluation_entreprise.substring(0, 40)}…</div>}</td>
                                            <td><div className="d-flex align-items-center gap-2"><ProgressBar now={assiduiteNum} variant={getAssiduiteColor(assiduiteNum)} label={`${assiduiteNum}%`} style={{ width: '80px', height: '20px' }} />{canManageStages && <Button size="sm" variant="outline-secondary" onClick={() => { const v = prompt('Nouvelle assiduité (0-100):', assiduiteNum); if (v && !isNaN(v)) handleAssiduiteChange(stage.id, parseInt(v)); }}>Modifier</Button>}</div></td>
                                            <td>{getEtatBadge(stage.etat_stage)}</td>
                                            {canManageStages && (
                                                <td className="text-nowrap">
                                                    <div className="d-flex gap-1">
                                                        <Button size="sm" variant="success" onClick={() => handleEtatChange(stage.id, 'approuve')} disabled={stage.etat_stage === 'approuve'} title="Approuver"><FaCheck /></Button>
                                                        <Button size="sm" variant="danger" onClick={() => handleEtatChange(stage.id, 'non_approuve')} disabled={stage.etat_stage === 'non_approuve' || stage.etat_stage === 'approuve'} title="Rejeter"><FaTimesCircle /></Button>
                                                        <Button size="sm" variant="info" onClick={() => handleEtatChange(stage.id, 'en_cours')} disabled={stage.etat_stage === 'en_cours' || stage.etat_stage === 'approuve'} title="En cours"><FaHourglassHalf /></Button>
                                                        <Button size="sm" variant="primary" onClick={() => handleEditStage(stage)} title="Modifier"><FaEdit /></Button>
                                                        <Button size="sm" variant="danger" onClick={() => handleDeleteStage(stage.id)} title="Supprimer"><FaTrash /></Button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                }) : (
                                    <tr><td colSpan={canManageStages ? 7 : 6} className="text-center py-5"><FaFileAlt className="fs-1 mb-3 opacity-25" /><p>Aucun stage trouvé</p>{canManageStages && <Button variant="primary" size="sm" onClick={() => setShowModal(true)}><FaPlus className="me-1" /> Ajouter un stage</Button>}</td></tr>
                                )}
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>

            {/* Modal de création */}
            <Modal show={showModal} onHide={() => { setShowModal(false); resetForm(); }} size="xl">
                <Modal.Header closeButton><Modal.Title>Nouveau Stage</Modal.Title></Modal.Header>
                
                <Modal.Body>
                    <Form onSubmit={handleSubmit}>
                        {/* Section Stagiaire */}
                        <Card className="mb-4">
                            <Card.Header className="bg-primary text-white">👨‍🎓 Stagiaire</Card.Header>
                            <Card.Body>
                                <Form.Group className="mb-3">
                                    <Form.Label>Stagiaire *</Form.Label>
                                    <div className="d-flex gap-2">
                                        <Form.Select value={formData.stagiaire_id} onChange={e => setFormData({...formData, stagiaire_id: e.target.value})} required>
                                            <option value="">Sélectionner un stagiaire</option>
                                            {stagiaires.map(s => <option key={s.id} value={s.id}>{s.nom} {s.prenom} - {s.specialite} ({s.groupe})</option>)}
                                        </Form.Select>
                                        <Button variant="outline-primary" onClick={() => setShowAddStagiaire(true)}>➕ Nouveau</Button>
                                    </div>
                                </Form.Group>
                                {showAddStagiaire && (
                                    <Card className="mt-3 border-primary">
                                        <Card.Header className="bg-primary text-white">Nouveau Stagiaire</Card.Header>
                                        <Card.Body>
                                            <Row><Col md={6}><Form.Control placeholder="Nom *" value={newStagiaire.nom} onChange={e => setNewStagiaire({...newStagiaire, nom: e.target.value})} className="mb-2"/></Col><Col md={6}><Form.Control placeholder="Prénom *" value={newStagiaire.prenom} onChange={e => setNewStagiaire({...newStagiaire, prenom: e.target.value})} className="mb-2"/></Col></Row>
                                            <Form.Control placeholder="Téléphone" value={newStagiaire.telephone} onChange={e => setNewStagiaire({...newStagiaire, telephone: e.target.value})} className="mb-2"/>
                                            <Form.Select value={newStagiaire.specialite} onChange={e => setNewStagiaire({...newStagiaire, specialite: e.target.value})} className="mb-2"><option value="">Spécialité *</option>{specialitesList.map(s => <option key={s} value={s}>{s}</option>)}</Form.Select>
                                            <Form.Control placeholder="Groupe" value={newStagiaire.groupe} onChange={e => setNewStagiaire({...newStagiaire, groupe: e.target.value})} className="mb-2"/>
                                            <div className="d-flex justify-content-end gap-2"><Button variant="secondary" onClick={() => setShowAddStagiaire(false)}>Annuler</Button><Button variant="success" onClick={handleCreateStagiaire} disabled={isSubmitting}>Créer stagiaire</Button></div>
                                        </Card.Body>
                                    </Card>
                                )}
                            </Card.Body>
                        </Card>

                        {/* Section Entreprise */}
                        <Card className="mb-4">
                            <Card.Header className="bg-info text-white">🏢 Entreprise</Card.Header>
                            <Card.Body>
                                <Form.Group className="mb-3">
                                    <Form.Label>Entreprise *</Form.Label>
                                    <div className="d-flex gap-2">
                                        <Form.Select value={formData.societe_id} onChange={e => setFormData({...formData, societe_id: e.target.value})} required>
                                            <option value="">Sélectionner une entreprise</option>
                                            {societes.map(s => <option key={s.id} value={s.id}>{s.nom_societe}</option>)}
                                        </Form.Select>
                                        <Button variant="outline-info" onClick={() => setShowAddSociete(true)}>➕ Nouvelle</Button>
                                    </div>
                                </Form.Group>
                                {showAddSociete && (
                                    <Card className="mt-3 border-info">
                                        <Card.Header className="bg-info text-white">Nouvelle Entreprise</Card.Header>
                                        <Card.Body>
                                            <Form.Control placeholder="Nom *" value={newSociete.nom_societe} onChange={e => setNewSociete({...newSociete, nom_societe: e.target.value})} className="mb-2"/>
                                            <Row><Col md={6}><Form.Control placeholder="Téléphone" value={newSociete.telephone} onChange={e => setNewSociete({...newSociete, telephone: e.target.value})} className="mb-2"/></Col><Col md={6}><Form.Control placeholder="Email" value={newSociete.email} onChange={e => setNewSociete({...newSociete, email: e.target.value})} className="mb-2"/></Col></Row>
                                            <Form.Control placeholder="Adresse" value={newSociete.adresse} onChange={e => setNewSociete({...newSociete, adresse: e.target.value})} className="mb-2"/>
                                            <Row><Col md={6}><Form.Control placeholder="Responsable" value={newSociete.responsable} onChange={e => setNewSociete({...newSociete, responsable: e.target.value})} className="mb-2"/></Col><Col md={6}><Form.Select value={newSociete.secteur_activite} onChange={e => setNewSociete({...newSociete, secteur_activite: e.target.value})}><option value="">Secteur</option>{secteurOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}</Form.Select></Col></Row>
                                            <div className="d-flex justify-content-end gap-2"><Button variant="secondary" onClick={() => setShowAddSociete(false)}>Annuler</Button><Button variant="success" onClick={handleCreateSociete} disabled={isSubmitting}>Créer entreprise</Button></div>
                                        </Card.Body>
                                    </Card>
                                )}
                            </Card.Body>
                        </Card>

                        {/* Détails stage */}
                        <Card className="mb-4">
                            <Card.Header className="bg-success text-white">📄 Informations sur le Stage</Card.Header>
                            <Card.Body>
                                <Row><Col md={6}><Form.Group><Form.Label>Date début</Form.Label><Form.Control type="date" value={formData.date_debut} onChange={e => setFormData({...formData, date_debut: e.target.value})} /></Form.Group></Col><Col md={6}><Form.Group><Form.Label>Date fin</Form.Label><Form.Control type="date" value={formData.date_fin} onChange={e => setFormData({...formData, date_fin: e.target.value})} /></Form.Group></Col></Row>
                                <Form.Group className="mb-3"><Form.Label>Tuteur entreprise</Form.Label><Form.Control type="text" value={formData.tuteur_entreprise} onChange={e => setFormData({...formData, tuteur_entreprise: e.target.value})} placeholder="Nom du tuteur en entreprise" /></Form.Group>
                                <Form.Group className="mb-3"><Form.Label>Tuteur CFA</Form.Label><div className="d-flex gap-2"><Form.Select value={formData.tuteur_cfa_id} onChange={e => setFormData({...formData, tuteur_cfa_id: e.target.value})}><option value="">Sélectionner un tuteur CFA</option>{personnels.map(p => <option key={p.id} value={p.id}>{p.nom} {p.prenom} - {p.fonction}</option>)}</Form.Select><Button variant="outline-success" onClick={() => setShowAddPersonnel(true)}>➕ Nouveau</Button></div></Form.Group>
                                {showAddPersonnel && (
                                    <Card className="mt-3 border-success">
                                        <Card.Header className="bg-success text-white">Nouveau Tuteur CFA</Card.Header>
                                        <Card.Body>
                                            <Row><Col md={6}><Form.Control placeholder="Nom *" value={newPersonnel.nom} onChange={e => setNewPersonnel({...newPersonnel, nom: e.target.value})} className="mb-2"/></Col><Col md={6}><Form.Control placeholder="Prénom *" value={newPersonnel.prenom} onChange={e => setNewPersonnel({...newPersonnel, prenom: e.target.value})} className="mb-2"/></Col></Row>
                                            <Form.Control placeholder="Fonction" value={newPersonnel.fonction} onChange={e => setNewPersonnel({...newPersonnel, fonction: e.target.value})} className="mb-2"/>
                                            <div className="d-flex justify-content-end gap-2"><Button variant="secondary" onClick={() => setShowAddPersonnel(false)}>Annuler</Button><Button variant="success" onClick={handleCreatePersonnel} disabled={isSubmitting}>Créer tuteur</Button></div>
                                        </Card.Body>
                                    </Card>
                                )}
                                <Form.Group className="mb-3"><Form.Label>Assiduité initiale (%)</Form.Label><Form.Control type="range" min="0" max="100" value={formData.assiduite} onChange={e => setFormData({...formData, assiduite: parseInt(e.target.value)})} /><div className="text-center fw-bold mt-2">{formData.assiduite}%</div></Form.Group>
                                <hr />
                                <Form.Group className="mb-3"><Form.Check type="checkbox" label="Convention de stage signée" checked={formData.convention_signe} onChange={e => setFormData({...formData, convention_signe: e.target.checked})} /></Form.Group>
                                <Form.Group className="mb-3"><Form.Check type="checkbox" label="Rapport de stage remis" checked={formData.rapport_remis} onChange={e => setFormData({...formData, rapport_remis: e.target.checked})} /></Form.Group>
                                <Form.Group className="mb-3"><Form.Label>Évaluation de l'entreprise</Form.Label><Form.Control as="textarea" rows={3} value={formData.evaluation_entreprise} onChange={e => setFormData({...formData, evaluation_entreprise: e.target.value})} placeholder="Appréciation de l'entreprise..." /></Form.Group>
                            </Card.Body>
                        </Card>

                        <div className="d-flex justify-content-end gap-2">
                            <Button variant="secondary" size="lg" onClick={() => { setShowModal(false); resetForm(); }} disabled={isSubmitting}>Annuler</Button>
                            <Button variant="info" size="lg" type="button" onClick={handlePrintStagePreview} disabled={isSubmitting}>🖨️ Imprimer l’aperçu</Button>
                            <Button variant="primary" size="lg" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Création...' : '✓ Créer le Stage'}</Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Modal d'édition */}
            <Modal show={showEditModal} onHide={() => { setShowEditModal(false); setEditingStage(null); }} size="xl">
                <Modal.Header closeButton><Modal.Title>Modifier le Stage</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleEditSubmit}>
                        <Card className="mb-4">
                            <Card.Header className="bg-warning text-dark">✏️ Stage #{editData.id}</Card.Header>
                            <Card.Body>
                                <Row><Col md={6}><Form.Group><Form.Label>Date début</Form.Label><Form.Control type="date" value={editData.date_debut} onChange={e => setEditData({...editData, date_debut: e.target.value})} /></Form.Group></Col><Col md={6}><Form.Group><Form.Label>Date fin</Form.Label><Form.Control type="date" value={editData.date_fin} onChange={e => setEditData({...editData, date_fin: e.target.value})} /></Form.Group></Col></Row>
                                <Form.Group><Form.Label>Tuteur entreprise</Form.Label><Form.Control type="text" value={editData.tuteur_entreprise} onChange={e => setEditData({...editData, tuteur_entreprise: e.target.value})} /></Form.Group>
                                <Form.Group><Form.Label>Tuteur CFA</Form.Label><Form.Select value={editData.tuteur_cfa_id} onChange={e => setEditData({...editData, tuteur_cfa_id: e.target.value})}><option value="">Sélectionner</option>{personnels.map(p => <option key={p.id} value={p.id}>{p.nom} {p.prenom} - {p.fonction}</option>)}</Form.Select></Form.Group>
                                <Form.Group><Form.Label>Assiduité (%)</Form.Label><Form.Control type="range" min="0" max="100" value={editData.assiduite} onChange={e => setEditData({...editData, assiduite: parseInt(e.target.value)})} /><div className="text-center">{editData.assiduite}%</div></Form.Group>
                                <Form.Group><Form.Label>État</Form.Label><Form.Select value={editData.etat_stage} onChange={e => setEditData({...editData, etat_stage: e.target.value})}><option value="en_cours">En cours</option><option value="approuve">Approuvé</option><option value="non_approuve">Non approuvé</option></Form.Select></Form.Group>
                                <hr />
                                <Form.Group><Form.Check type="checkbox" label="Convention signée" checked={editData.convention_signe} onChange={e => setEditData({...editData, convention_signe: e.target.checked})} /></Form.Group>
                                <Form.Group><Form.Check type="checkbox" label="Rapport remis" checked={editData.rapport_remis} onChange={e => setEditData({...editData, rapport_remis: e.target.checked})} /></Form.Group>
                                <Form.Group><Form.Label>Évaluation entreprise</Form.Label><Form.Control as="textarea" rows={3} value={editData.evaluation_entreprise} onChange={e => setEditData({...editData, evaluation_entreprise: e.target.value})} /></Form.Group>
                            </Card.Body>
                        </Card>
                        <div className="d-flex justify-content-end gap-2">
                            <Button variant="secondary" onClick={() => setShowEditModal(false)}>Annuler</Button>
                            <Button variant="primary" type="submit" disabled={isSubmitting}>Mettre à jour</Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Modal Détail Courrier */}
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
                                <Row className="mb-2"><Col md={4} className="fw-bold">Pièces jointes :</Col><Col>{selectedCourrier.pieces_jointes.map((file, idx) => (<div key={idx} className="mb-1"><Button variant="link" className="p-0 text-primary" onClick={() => handleDownloadFile(file)} style={{ textDecoration: 'underline', cursor: 'pointer' }}><FaDownload className="me-1" /> {file.split('/').pop()}</Button></div>))}</Col></Row>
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

export default StagesPage;