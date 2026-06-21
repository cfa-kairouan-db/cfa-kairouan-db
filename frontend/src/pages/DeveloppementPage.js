import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Card, Row, Col, Tabs, Tab, Dropdown, OverlayTrigger, Tooltip } from 'react-bootstrap';
import { developpementService } from '../services/api';
import api from '../services/api';
import { bureauOrdreService } from '../services/api';
import { FaPrint, FaPlus, FaFilter, FaEdit, FaTrash, FaFileAlt, FaHandshake, FaBuilding, FaCheck, FaTimesCircle, FaEye, FaBell, FaCheckDouble, FaDownload } from 'react-icons/fa';
import './Pages.css';

const DeveloppementPage = () => {
    // États existants
    const [companies, setCompanies] = useState([]);
    const [conventions, setConventions] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showCompanyModal, setShowCompanyModal] = useState(false);
    const [activeTab, setActiveTab] = useState('conventions');
    const [stats, setStats] = useState({});
    const [editingConvention, setEditingConvention] = useState(null);
    const [editingCompany, setEditingCompany] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pendingCompanySelection, setPendingCompanySelection] = useState(false);

    // États pour les notifications
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);

    // États pour masquer/afficher les filtres
    const [showFiltersConvention, setShowFiltersConvention] = useState(false);
    const [showFiltersCompany, setShowFiltersCompany] = useState(false);

    // États pour les modales de détail
    const [showDetailModalConvention, setShowDetailModalConvention] = useState(false);
    const [showDetailModalCompany, setShowDetailModalCompany] = useState(false);
    const [selectedConvention, setSelectedConvention] = useState(null);
    const [selectedCompany, setSelectedCompany] = useState(null);

    // États pour les modales de courrier
    const [showCourrierModal, setShowCourrierModal] = useState(false);
    const [selectedCourrier, setSelectedCourrier] = useState(null);

    // Filtres
    const [filters, setFilters] = useState({
        conventionCompany: 'all',
        conventionState: 'all',
        companySector: 'all'
    });

    // Utilisateur
    const [user, setUser] = useState(() => {
        try {
            const userData = localStorage.getItem('user');
            return userData ? JSON.parse(userData) : {};
        } catch (error) {
            return {};
        }
    });

    const isDirector = user.role === 'directeur';
    const isDeveloppementManager = (user.role === 'responsable' && user.bureau === 'developpement') || user.role === 'admin';
    const canEdit = isDeveloppementManager;
    const canPrint = isDirector || isDeveloppementManager;

    const [formData, setFormData] = useState({
        societe_id: '',
        date_debut: '',
        date_fin: '',
        description_convention: '',
        etat: 'en_negociation'
    });
    const [companyFormData, setCompanyFormData] = useState({
        nom_societe: '',
        adresse: '',
        telephone: '',
        email: '',
        secteur_activite: 'textile',
        responsable: ''
    });

    useEffect(() => {
        fetchCompanies();
        fetchConventions();
        fetchStats();
        fetchNotifications();
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchCompanies = async () => {
        try {
            const response = await developpementService.getAllCompanies();
            setCompanies(response.data);
        } catch (error) {
            console.error('Erreur chargement sociétés:', error);
        }
    };

    const fetchConventions = async () => {
        try {
            const response = await developpementService.getAllConventions();
            setConventions(response.data);
            await checkAndUpdateExpiredConventions(response.data);
        } catch (error) {
            console.error('Erreur chargement conventions:', error);
        }
    };

    const checkAndUpdateExpiredConventions = async (conventionsList) => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        let updated = false;

        for (const conv of conventionsList) {
            if (!conv.date_fin) continue;
            const endDate = new Date(conv.date_fin);
            endDate.setHours(0, 0, 0, 0);
            if (endDate < today && conv.etat === 'en_vigueur') {
                try {
                    await developpementService.updateConvention(conv.id, { ...conv, etat: 'expire' });
                    updated = true;
                } catch (error) {
                    console.error(`Erreur mise à jour convention ${conv.id}:`, error);
                }
            }
        }
        if (updated) {
            const refreshed = await developpementService.getAllConventions();
            setConventions(refreshed.data);
            await fetchStats();
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/developpement/conventions/stats/public');
            setStats(response.data);
        } catch (error) {
            console.error('Erreur stats:', error);
        }
    };

    // ========== Fonctions de gestion des notifications ==========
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
            alert('Erreur lors du téléchargement');
        }
    };

    // ========== Fonctions métier ==========
    const handleCompanySubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            let newCompanyId;
            if (editingCompany) {
                await developpementService.updateCompany(editingCompany.id, companyFormData);
                newCompanyId = editingCompany.id;
            } else {
                const response = await developpementService.createCompany(companyFormData);
                newCompanyId = response.data.id;
            }
            await fetchCompanies();
            if (pendingCompanySelection) {
                setFormData(prev => ({ ...prev, societe_id: String(newCompanyId) }));
                setPendingCompanySelection(false);
            }
            setShowCompanyModal(false);
            resetCompanyForm();
            alert(editingCompany ? 'Société modifiée avec succès' : 'Société créée avec succès');
        } catch (error) {
            alert('Erreur : ' + (error.response?.data?.error || error.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleConventionSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            // Forcer l'état à "en_negociation" lors de la création
            const dataToSend = { ...formData };
            if (!editingConvention) {
                dataToSend.etat = 'en_negociation';
            }
            if (editingConvention) {
                await developpementService.updateConvention(editingConvention.id, dataToSend);
                alert('Convention modifiée avec succès!');
            } else {
                await developpementService.createConvention(dataToSend);
                alert('Convention créée avec succès!');
            }
            setShowModal(false);
            resetForm();
            await fetchConventions();
            await fetchStats();
        } catch (error) {
            alert('Erreur : ' + (error.response?.data?.error || error.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (e) => {
        if (showCompanyModal) {
            await handleCompanySubmit(e);
        } else if (showModal) {
            await handleConventionSubmit(e);
        }
    };

    // Modification avec vérification
    const handleEditConvention = (convention) => {
        if (convention.etat === 'en_vigueur' || convention.etat === 'expire') {
            alert('Impossible de modifier une convention en vigueur ou expirée.');
            return;
        }
        setEditingConvention(convention);
        setFormData({
            societe_id: convention.societe_id,
            date_debut: convention.date_debut,
            date_fin: convention.date_fin,
            description_convention: convention.description_convention,
            etat: convention.etat
        });
        setShowModal(true);
    };

    const handleEditCompany = (company) => {
        setEditingCompany(company);
        setCompanyFormData({
            nom_societe: company.nom_societe,
            adresse: company.adresse,
            telephone: company.telephone,
            email: company.email,
            secteur_activite: company.secteur_activite,
            responsable: company.responsable
        });
        setShowCompanyModal(true);
    };

    // Suppression avec vérification
    const handleDeleteConvention = async (id) => {
        const conv = conventions.find(c => c.id === id);
        if (conv && (conv.etat === 'en_vigueur' || conv.etat === 'expire')) {
            alert('Impossible de supprimer une convention en vigueur ou expirée.');
            return;
        }
        if (window.confirm('Supprimer cette convention ?')) {
            try {
                await developpementService.deleteConvention(id);
                await fetchConventions();
                await fetchStats();
                alert('Convention supprimée');
            } catch (error) {
                alert('Erreur suppression');
            }
        }
    };

    const handleDeleteCompany = async (id) => {
        if (window.confirm('Supprimer cette société ?')) {
            try {
                await developpementService.deleteCompany(id);
                await fetchCompanies();
                alert('Société supprimée');
            } catch (error) {
                alert('Erreur suppression');
            }
        }
    };

    const resetForm = () => {
        setFormData({
            societe_id: '',
            date_debut: '',
            date_fin: '',
            description_convention: '',
            etat: 'en_negociation'
        });
        setEditingConvention(null);
        setPendingCompanySelection(false);
    };

    const resetCompanyForm = () => {
        setCompanyFormData({
            nom_societe: '',
            adresse: '',
            telephone: '',
            email: '',
            secteur_activite: 'textile',
            responsable: ''
        });
        setEditingCompany(null);
    };

    const getEtatBadge = (etat) => {
        switch (etat) {
            case 'en_vigueur': return <Badge bg="success">En vigueur</Badge>;
            case 'expire': return <Badge bg="danger">Expiré</Badge>;
            case 'en_negociation': return <Badge bg="warning">En négociation</Badge>;
            default: return <Badge bg="secondary">{etat}</Badge>;
        }
    };

    const getSecteurBadge = (secteur) => {
        const colors = {
            textile: 'primary',
            alimentaire: 'success',
            informatique: 'info',
            construction: 'warning',
            agriculture: 'success',
            transport: 'danger',
            service: 'info',
            autre: 'secondary'
        };
        return <Badge bg={colors[secteur] || 'secondary'}>{secteur}</Badge>;
    };

    // ---------- Impression professionnelle d'une convention (avec articles) ----------
    const printFullConvention = (convention, societe) => {
        const html = `<!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Convention de partenariat - ${convention.nom_societe || societe?.nom_societe || ''}</title>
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
                    <h1>📜 CONVENTION DE PARTENARIAT</h1>
                    <p>CFA Kairouan – Développement et Partenariats</p>
                </div>
                <div class="content">
                    <div class="section">
                        <div class="section-title">🏢 1. IDENTIFICATION DE LA SOCIÉTÉ PARTENAIRE</div>
                        <div class="row"><div class="label">Raison sociale :</div><div class="value">${societe?.nom_societe || convention.nom_societe || ''}</div></div>
                        <div class="row"><div class="label">Représentant légal :</div><div class="value">${societe?.responsable || 'Non renseigné'}</div></div>
                        <div class="row"><div class="label">Adresse :</div><div class="value">${societe?.adresse || 'Non renseignée'}</div></div>
                        <div class="row"><div class="label">Téléphone :</div><div class="value">${societe?.telephone || 'Non renseigné'}</div></div>
                        <div class="row"><div class="label">Email :</div><div class="value">${societe?.email || 'Non renseigné'}</div></div>
                        <div class="row"><div class="label">Secteur d'activité :</div><div class="value">${societe?.secteur_activite || 'Non renseigné'}</div></div>
                    </div>

                    <div class="section">
                        <div class="section-title">📅 2. DISPOSITIONS DE LA CONVENTION</div>
                        <div class="row"><div class="label">Numéro de convention :</div><div class="value">${convention.id || 'Nouvelle'}</div></div>
                        <div class="row"><div class="label">Date de début :</div><div class="value">${new Date(convention.date_debut).toLocaleDateString('fr-FR')}</div></div>
                        <div class="row"><div class="label">Date de fin :</div><div class="value">${convention.date_fin ? new Date(convention.date_fin).toLocaleDateString('fr-FR') : 'Durée indéterminée'}</div></div>
                        <div class="row"><div class="label">Statut :</div><div class="value">${convention.etat === 'en_vigueur' ? 'En vigueur' : convention.etat === 'expire' ? 'Expiré' : 'En négociation'}</div></div>
                        <div class="row"><div class="label">Description / Objet :</div><div class="value">${convention.description_convention || 'Aucune description'}</div></div>
                    </div>

                    <div class="legal-mentions">
                        <h4>📚 Références légales – Loi de la Formation Professionnelle & Partenariats</h4>
                        <p><strong>Article 1 (Objet) :</strong> La présente convention définit les modalités de collaboration entre le CFA Kairouan et l'entreprise partenaire pour la formation en alternance, les stages, l'insertion professionnelle et le développement économique local.</p>
                        <p><strong>Article 2 (Engagements du CFA) :</strong> Le CFA s'engage à proposer des profils d'apprentis/formés correspondant aux besoins de l'entreprise, à assurer le suivi pédagogique et à organiser des rencontres partenariales.</p>
                        <p><strong>Article 3 (Engagements de l'entreprise) :</strong> L'entreprise s'engage à accueillir des apprenants dans le cadre de stages ou contrats d'apprentissage, à désigner un tuteur et à participer aux actions de promotion de l'alternance.</p>
                        <p><strong>Article 4 (Durée et résiliation) :</strong> La convention est conclue pour la durée indiquée. Elle peut être résiliée par l'une ou l'autre partie avec un préavis de 30 jours.</p>
                        <p><strong>Fait à Kairouan, le ${new Date().toLocaleDateString('fr-FR')}</strong></p>
                    </div>

                    <div class="signatures">
                        <div class="sign-box">
                            <div>Pour le CFA Kairouan</div>
                            <div><strong>Le Directeur</strong></div>
                            <div class="sign-line">Signature et cachet</div>
                        </div>
                        <div class="sign-box">
                            <div>Pour la société</div>
                            <div><strong>${societe?.responsable || 'Le représentant légal'}</strong></div>
                            <div class="sign-line">Signature et cachet</div>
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
        const win = window.open('', '_blank', 'width=1100,height=800,toolbar=yes,scrollbars=yes,resizable=yes');
        if (win) {
            win.document.write(html);
            win.document.close();
            setTimeout(() => { win.print(); win.close(); }, 500);
        } else {
            alert('Autorisez les pop-ups pour imprimer.');
        }
    };

    // Impression détaillée d'une société (fiche)
    const printCompanyDetail = (company) => {
        const html = `<!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Fiche société - ${company.nom_societe}</title>
            <style>
                body { font-family: 'Segoe UI', Arial; margin: 30px; }
                .container { max-width: 900px; margin: auto; border: 1px solid #ccc; padding: 30px; border-radius: 12px; }
                h1 { color: #2c3e50; text-align: center; }
                .row { display: flex; margin-bottom: 12px; }
                .label { width: 180px; font-weight: bold; }
                .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>🏢 Fiche société partenaire</h1>
                <div class="row"><div class="label">Raison sociale :</div><div>${company.nom_societe}</div></div>
                <div class="row"><div class="label">Secteur :</div><div>${company.secteur_activite || '-'}</div></div>
                <div class="row"><div class="label">Responsable :</div><div>${company.responsable || '-'}</div></div>
                <div class="row"><div class="label">Adresse :</div><div>${company.adresse || '-'}</div></div>
                <div class="row"><div class="label">Téléphone :</div><div>${company.telephone || '-'}</div></div>
                <div class="row"><div class="label">Email :</div><div>${company.email || '-'}</div></div>
                <div class="footer">Fiche générée le ${new Date().toLocaleString()}</div>
            </div>
        </body>
        </html>`;
        const win = window.open('', '_blank', 'width=900,height=600,toolbar=yes,scrollbars=yes,resizable=yes');
        if (win) {
            win.document.write(html);
            win.document.close();
            setTimeout(() => { win.print(); win.close(); }, 500);
        } else {
            alert('Autorisez les pop-ups.');
        }
    };

    // Impression liste améliorée (conventions ou sociétés)
    const handlePrintList = (type) => {
        const data = type === 'conventions' ? getFilteredConventions() : getFilteredCompanies();
        const title = type === 'conventions' ? 'Liste des conventions de partenariat' : 'Liste des sociétés partenaires';

        if (type === 'conventions') {
            const headers = ['Société', 'Date début', 'Date fin', 'Description', 'État'];
            const rows = data.map(item => `
                <tr>
                    <td>${item.nom_societe || ''}</td>
                    <td>${new Date(item.date_debut).toLocaleDateString()}</td>
                    <td>${item.date_fin ? new Date(item.date_fin).toLocaleDateString() : '-'}</td>
                    <td>${item.description_convention || '-'}</td>
                    <td>${item.etat === 'en_vigueur' ? 'En vigueur' : item.etat === 'expire' ? 'Expiré' : 'En négociation'}</td>
                </tr>
            `).join('');
            const html = `<!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"><title>${title}</title>
            <style>
                body { font-family: 'Segoe UI', Arial, sans-serif; margin: 20px; }
                h1 { color: #2c3e50; text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background: #2c3e50; color: white; }
                .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            </style>
            </head>
            <body>
                <h1>${title}</h1>
                ${data.length ? `<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>` : '<p>Aucune donnée</p>'}
                <div class="footer">Généré le ${new Date().toLocaleString()}</div>
            </body>
            </html>`;
            const win = window.open('', '_blank', 'width=1100,height=800,toolbar=yes,scrollbars=yes,resizable=yes');
            if (win) {
                win.document.write(html);
                win.document.close();
                setTimeout(() => { win.print(); win.close(); }, 500);
            } else {
                alert('Popup bloqué');
            }
        } else { // companies
            const headers = ['Société', 'Secteur', 'Téléphone', 'Email', 'Responsable'];
            const rows = data.map(item => `
                <tr>
                    <td>${item.nom_societe || ''}</td>
                    <td>${item.secteur_activite || '-'}</td>
                    <td>${item.telephone || '-'}</td>
                    <td>${item.email || '-'}</td>
                    <td>${item.responsable || '-'}</td>
                </tr>
            `).join('');
            const html = `<!DOCTYPE html>
            <html>
            <head><meta charset="UTF-8"><title>${title}</title>
            <style>
                body { font-family: 'Segoe UI', Arial, sans-serif; margin: 20px; }
                h1 { color: #2c3e50; text-align: center; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background: #2c3e50; color: white; }
                .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            </style>
            </head>
            <body>
                <h1>${title}</h1>
                ${data.length ? `<table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>` : '<p>Aucune donnée</p>'}
                <div class="footer">Généré le ${new Date().toLocaleString()}</div>
            </body>
            </html>`;
            const win = window.open('', '_blank', 'width=1100,height=800,toolbar=yes,scrollbars=yes,resizable=yes');
            if (win) {
                win.document.write(html);
                win.document.close();
                setTimeout(() => { win.print(); win.close(); }, 500);
            } else {
                alert('Popup bloqué');
            }
        }
    };

    // Impression depuis le formulaire de convention
    const handlePrintConventionForm = () => {
        const societe = companies.find(s => String(s.id) === String(formData.societe_id));
        if (!societe) {
            alert('Veuillez sélectionner une société');
            return;
        }
        const conventionTemp = {
            id: 'Nouvelle',
            date_debut: formData.date_debut,
            date_fin: formData.date_fin,
            description_convention: formData.description_convention,
            etat: formData.etat,
            nom_societe: societe.nom_societe
        };
        printFullConvention(conventionTemp, societe);
    };

    // Impression directe depuis la liste
    const handlePrintConventionFromList = (convention) => {
        const societe = companies.find(s => s.id === convention.societe_id);
        printFullConvention(convention, societe);
    };

    // Voir détails convention
    const handleViewConventionDetails = (convention) => {
        setSelectedConvention(convention);
        setShowDetailModalConvention(true);
    };

    // Voir détails société
    const handleViewCompanyDetails = (company) => {
        setSelectedCompany(company);
        setShowDetailModalCompany(true);
    };

    // ========== Fonctions pour l'infobulle des sociétés ==========
    const getConventionForCompany = (companyId) => {
        return conventions.find(conv => conv.societe_id === companyId);
    };

    const renderCompanyTooltip = (company) => {
        const convention = getConventionForCompany(company.id);
        if (!convention) {
            return <Tooltip id={`tooltip-${company.id}`}>Aucune convention associée</Tooltip>;
        }
        return (
            <Tooltip id={`tooltip-${company.id}`} className="custom-tooltip">
                <div style={{ maxWidth: '300px' }}>
                    <strong>Convention</strong><br />
                    📅 Début: {new Date(convention.date_debut).toLocaleDateString()}<br />
                    🏁 Fin: {convention.date_fin ? new Date(convention.date_fin).toLocaleDateString() : 'Indéterminée'}<br />
                    📌 État: {convention.etat === 'en_vigueur' ? 'En vigueur' : convention.etat === 'expire' ? 'Expirée' : 'En négociation'}<br />
                    📝 {convention.description_convention?.substring(0, 100) || 'Aucune description'}
                    {convention.description_convention?.length > 100 ? '…' : ''}
                </div>
            </Tooltip>
        );
    };

    // Filtres
    const getFilteredConventions = () => conventions.filter(c => {
        const companyMatch = filters.conventionCompany === 'all' || String(c.societe_id) === String(filters.conventionCompany);
        const stateMatch = filters.conventionState === 'all' || c.etat === filters.conventionState;
        return companyMatch && stateMatch;
    });
    const getFilteredCompanies = () => companies.filter(c => filters.companySector === 'all' || c.secteur_activite === filters.companySector);

    const filteredConventions = getFilteredConventions();
    const filteredCompanies = getFilteredCompanies();
    const uniqueSectors = [...new Set(companies.map(c => c.secteur_activite).filter(Boolean))];
    const statsTotal = {
        total: stats.total || 0,
        en_vigueur: stats.en_vigueur || 0,
        expire: stats.expire || 0,
        companiesCount: companies.length
    };

    return (
        <div className="page-container actions-speciales-container">
            {/* En-tête collant avec cloche de notifications */}
            <div className="sticky-header page-header">
                <div>
                    <h2>🤝 Gestion des Conventions</h2>
                    <p className="text-muted mb-0">Partenariats avec les entreprises et suivi des conventions</p>
                </div>
                <div className="page-actions position-relative">
                    {/* NOTIFICATIONS */}
                    <Dropdown align="end" show={showNotifications} onToggle={setShowNotifications}>
                        <Dropdown.Toggle variant="light" id="dropdown-notifications" className="me-2">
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

                    {canPrint && (
                        <>
                            {activeTab === 'conventions' && (
                                <Button variant="outline-secondary" onClick={() => setShowFiltersConvention(!showFiltersConvention)} className="me-2">
                                    <FaFilter className="me-2" /> Filtres
                                </Button>
                            )}
                            {activeTab === 'companies' && (
                                <Button variant="outline-secondary" onClick={() => setShowFiltersCompany(!showFiltersCompany)} className="me-2">
                                    <FaFilter className="me-2" /> Filtres
                                </Button>
                            )}
                            {activeTab === 'conventions' && (
                                <Button variant="outline-primary" onClick={() => handlePrintList('conventions')} className="me-2">
                                    <FaPrint className="me-2" /> Imprimer conventions
                                </Button>
                            )}
                            {activeTab === 'companies' && (
                                <Button variant="outline-primary" onClick={() => handlePrintList('companies')} className="me-2">
                                    <FaPrint className="me-2" /> Imprimer sociétés
                                </Button>
                            )}
                        </>
                    )}
                    {activeTab === 'conventions' && canEdit && (
                        <Button variant="success" onClick={() => { setShowModal(true); resetForm(); }}>
                            <FaPlus className="me-2" /> Nouvelle convention
                        </Button>
                    )}
                    {activeTab === 'companies' && canEdit && (
                        <Button variant="success" onClick={() => { setShowCompanyModal(true); resetCompanyForm(); setPendingCompanySelection(false); }}>
                            <FaPlus className="me-2" /> Nouvelle société
                        </Button>
                    )}
                </div>
            </div>

            {/* Cartes statistiques */}
            <Row className="mb-4 g-3">
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3"><FaHandshake className="text-primary fs-4" /></div>
                            <div><div className="stat-number-bureau">{statsTotal.total}</div><div className="stat-label-bureau">Total Conventions</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-success bg-opacity-10 p-3 me-3"><FaCheck className="text-success fs-4" /></div>
                            <div><div className="stat-number-bureau">{statsTotal.en_vigueur}</div><div className="stat-label-bureau">En vigueur</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-danger bg-opacity-10 p-3 me-3"><FaTimesCircle className="text-danger fs-4" /></div>
                            <div><div className="stat-number-bureau">{statsTotal.expire}</div><div className="stat-label-bureau">Expirées</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-info bg-opacity-10 p-3 me-3"><FaBuilding className="text-info fs-4" /></div>
                            <div><div className="stat-number-bureau">{statsTotal.companiesCount}</div><div className="stat-label-bureau">Sociétés partenaires</div></div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Tabs */}
            <Tabs activeKey={activeTab} onSelect={(k) => setActiveTab(k)} className="mb-4 border-0">
                <Tab eventKey="conventions" title="📄 Conventions" />
                <Tab eventKey="companies" title="🏢 Sociétés" />
            </Tabs>

            {/* Onglet Conventions */}
            {activeTab === 'conventions' && (
                <>
                    {showFiltersConvention && (
                        <div className="filters-section mb-4">
                            <h5 className="mb-3"><FaFilter className="me-2" />Filtres de recherche</h5>
                            <Row>
                                <Col md={6}>
                                    <Form.Group><Form.Label>Société partenaire</Form.Label>
                                        <Form.Select value={filters.conventionCompany} onChange={e => setFilters({...filters, conventionCompany: e.target.value})} className="rounded-pill">
                                            <option value="all">Toutes les sociétés</option>
                                            {companies.map(c => <option key={c.id} value={c.id}>{c.nom_societe}</option>)}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group><Form.Label>État</Form.Label>
                                        <Form.Select value={filters.conventionState} onChange={e => setFilters({...filters, conventionState: e.target.value})} className="rounded-pill">
                                            <option value="all">Tous</option>
                                            <option value="en_vigueur">En vigueur</option>
                                            <option value="expire">Expiré</option>
                                            <option value="en_negociation">En négociation</option>
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <div className="d-flex justify-content-end mt-2">
                                <Button variant="outline-secondary" onClick={() => setFilters({ conventionCompany: 'all', conventionState: 'all', companySector: 'all' })}>
                                    🔄 Réinitialiser
                                </Button>
                            </div>
                        </div>
                    )}
                    <Card className="bureau-ordre-card">
                        <Card.Header className="bg-white border-bottom"><strong>📋 Conventions</strong> <span className="text-muted">({filteredConventions.length})</span></Card.Header>
                        <Card.Body className="p-0">
                            <div style={{ maxHeight: '500px', overflow: 'auto' }}>
                                <Table className="bureau-ordre-table mb-0" hover style={{ minWidth: '900px' }}>
                                    <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f1f3f5' }}>
                                        <tr>
                                            <th>Société</th><th>Date début</th><th>Date fin</th><th>Description</th><th>État</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredConventions.map(conv => {
                                            const isLocked = conv.etat === 'en_vigueur' || conv.etat === 'expire';
                                            return (
                                                <tr key={conv.id}>
                                                    <td><strong>{conv.nom_societe}</strong></td>
                                                    <td>{new Date(conv.date_debut).toLocaleDateString()}</td>
                                                    <td>{conv.date_fin ? new Date(conv.date_fin).toLocaleDateString() : '-'}</td>
                                                    <td>{conv.description_convention || '-'}</td>
                                                    <td>{getEtatBadge(conv.etat)}</td>
                                                    <td className="text-nowrap">
                                                        {/* Détails - toujours actif */}
                                                        <Button
                                                            size="sm"
                                                            variant="outline-primary"
                                                            onClick={() => handleViewConventionDetails(conv)}
                                                            title="Détails"
                                                            className="me-1"
                                                        >
                                                            <FaEye />
                                                        </Button>
                                                        {/* Imprimer - toujours actif */}
                                                        <Button
                                                            size="sm"
                                                            variant="outline-secondary"
                                                            onClick={() => handlePrintConventionFromList(conv)}
                                                            title="Imprimer la convention"
                                                            className="me-1"
                                                        >
                                                            <FaPrint />
                                                        </Button>
                                                        {/* Modifier - désactivé si locké */}
                                                        {canEdit && (
                                                            <Button
                                                                size="sm"
                                                                variant="primary"
                                                                onClick={() => handleEditConvention(conv)}
                                                                disabled={isLocked}
                                                                title={isLocked ? "Modification impossible pour une convention en vigueur ou expirée" : "Modifier"}
                                                                className="me-1"
                                                            >
                                                                <FaEdit />
                                                            </Button>
                                                        )}
                                                        {/* Supprimer - désactivé si locké */}
                                                        {canEdit && (
                                                            <Button
                                                                size="sm"
                                                                variant="danger"
                                                                onClick={() => handleDeleteConvention(conv.id)}
                                                                disabled={isLocked}
                                                                title={isLocked ? "Suppression impossible pour une convention en vigueur ou expirée" : "Supprimer"}
                                                            >
                                                                <FaTrash />
                                                            </Button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {filteredConventions.length === 0 && (
                                            <tr>
                                                <td colSpan="6" className="text-center">Aucune convention</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </Table>
                            </div>
                        </Card.Body>
                    </Card>
                </>
            )}

            {/* Onglet Sociétés */}
            {activeTab === 'companies' && (
                <>
                    {showFiltersCompany && (
                        <div className="filters-section mb-4">
                            <h5 className="mb-3"><FaFilter className="me-2" />Filtres de recherche</h5>
                            <Row>
                                <Col md={6}>
                                    <Form.Group><Form.Label>Secteur d'activité</Form.Label>
                                        <Form.Select value={filters.companySector} onChange={e => setFilters({...filters, companySector: e.target.value})} className="rounded-pill">
                                            <option value="all">Tous les secteurs</option>
                                            {uniqueSectors.map(s => <option key={s} value={s}>{s}</option>)}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                            </Row>
                            <div className="d-flex justify-content-end mt-2">
                                <Button variant="outline-secondary" onClick={() => setFilters({ conventionCompany: 'all', conventionState: 'all', companySector: 'all' })}>
                                    🔄 Réinitialiser
                                </Button>
                            </div>
                        </div>
                    )}
                    <Card className="bureau-ordre-card">
                        <Card.Header className="bg-white border-bottom"><strong>📋 Sociétés partenaires</strong> <span className="text-muted">({filteredCompanies.length})</span></Card.Header>
                        <Card.Body className="p-0">
                            <div style={{ maxHeight: '500px', overflow: 'auto' }}>
                                <Table className="bureau-ordre-table mb-0" hover style={{ minWidth: '900px' }}>
                                    <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f1f3f5' }}>
                                        <tr>
                                            <th>Nom société</th><th>Secteur</th><th>Téléphone</th><th>Email</th><th>Responsable</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredCompanies.map(comp => (
                                            <tr key={comp.id}>
                                                <td>
                                                    <OverlayTrigger
                                                        placement="right"
                                                        delay={{ show: 300, hide: 200 }}
                                                        overlay={renderCompanyTooltip(comp)}
                                                    >
                                                        <strong style={{ cursor: 'pointer', textDecoration: 'underline dotted' }}>
                                                            {comp.nom_societe}
                                                        </strong>
                                                    </OverlayTrigger>
                                                </td>
                                                <td>{getSecteurBadge(comp.secteur_activite)}</td>
                                                <td>{comp.telephone || '-'}</td>
                                                <td>{comp.email || '-'}</td>
                                                <td>{comp.responsable || '-'}</td>
                                                <td className="text-nowrap">
                                                    <Button size="sm" variant="outline-primary" onClick={() => handleViewCompanyDetails(comp)} title="Détails" className="me-1"><FaEye /></Button>
                                                    {canEdit && (
                                                        <>
                                                            <Button size="sm" variant="primary" onClick={() => handleEditCompany(comp)} className="me-1"><FaEdit /></Button>
                                                            <Button size="sm" variant="danger" onClick={() => handleDeleteCompany(comp.id)}><FaTrash /></Button>
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                        {filteredCompanies.length === 0 && (
                                            <tr>
                                                <td colSpan="6" className="text-center">Aucune société</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </Table>
                            </div>
                        </Card.Body>
                    </Card>
                </>
            )}

            {/* Modal Détail Convention */}
            <Modal show={showDetailModalConvention} onHide={() => setShowDetailModalConvention(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title><FaFileAlt className="me-2" />Détail de la convention</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedConvention && (() => {
                        const societe = companies.find(s => s.id === selectedConvention.societe_id);
                        return (
                            <div>
                                <Card className="mb-3"><Card.Header className="bg-light"><h5 className="mb-0">🏢 Société</h5></Card.Header>
                                    <Card.Body>
                                        <Row><Col md={4} className="fw-bold">Raison sociale :</Col><Col>{societe?.nom_societe || '-'}</Col></Row>
                                        <Row><Col md={4} className="fw-bold">Responsable :</Col><Col>{societe?.responsable || '-'}</Col></Row>
                                        <Row><Col md={4} className="fw-bold">Adresse :</Col><Col>{societe?.adresse || '-'}</Col></Row>
                                    </Card.Body>
                                </Card>
                                <Card className="mb-3"><Card.Header className="bg-light"><h5 className="mb-0">📅 Convention</h5></Card.Header>
                                    <Card.Body>
                                        <Row><Col md={4} className="fw-bold">Date début :</Col><Col>{new Date(selectedConvention.date_debut).toLocaleDateString()}</Col></Row>
                                        <Row><Col md={4} className="fw-bold">Date fin :</Col><Col>{selectedConvention.date_fin ? new Date(selectedConvention.date_fin).toLocaleDateString() : 'Non définie'}</Col></Row>
                                        <Row><Col md={4} className="fw-bold">État :</Col><Col>{getEtatBadge(selectedConvention.etat)}</Col></Row>
                                        <Row><Col md={4} className="fw-bold">Description :</Col><Col>{selectedConvention.description_convention || 'Aucune description'}</Col></Row>
                                    </Card.Body>
                                </Card>
                            </div>
                        );
                    })()}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDetailModalConvention(false)}>Fermer</Button>
                    {selectedConvention && canPrint && (
                        <Button variant="primary" onClick={() => {
                            const societe = companies.find(s => s.id === selectedConvention.societe_id);
                            printFullConvention(selectedConvention, societe);
                        }}><FaPrint className="me-1" />Imprimer</Button>
                    )}
                </Modal.Footer>
            </Modal>

            {/* Modal Détail Société */}
            <Modal show={showDetailModalCompany} onHide={() => setShowDetailModalCompany(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title><FaBuilding className="me-2" />Détail de la société</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedCompany && (
                        <div>
                            <Row className="mb-2"><Col md={4} className="fw-bold">Nom :</Col><Col>{selectedCompany.nom_societe}</Col></Row>
                            <Row className="mb-2"><Col md={4} className="fw-bold">Secteur :</Col><Col>{getSecteurBadge(selectedCompany.secteur_activite)}</Col></Row>
                            <Row className="mb-2"><Col md={4} className="fw-bold">Responsable :</Col><Col>{selectedCompany.responsable || '-'}</Col></Row>
                            <Row className="mb-2"><Col md={4} className="fw-bold">Adresse :</Col><Col>{selectedCompany.adresse || '-'}</Col></Row>
                            <Row className="mb-2"><Col md={4} className="fw-bold">Téléphone :</Col><Col>{selectedCompany.telephone || '-'}</Col></Row>
                            <Row className="mb-2"><Col md={4} className="fw-bold">Email :</Col><Col>{selectedCompany.email || '-'}</Col></Row>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDetailModalCompany(false)}>Fermer</Button>
                    {selectedCompany && canPrint && (
                        <Button variant="primary" onClick={() => printCompanyDetail(selectedCompany)}><FaPrint className="me-1" />Imprimer fiche</Button>
                    )}
                </Modal.Footer>
            </Modal>

            {/* Modal Convention (création/modification) */}
            <Modal show={showModal} onHide={() => { setShowModal(false); resetForm(); }} size="xl">
                <Modal.Header closeButton><Modal.Title>{editingConvention ? 'Modifier Convention' : 'Nouvelle Convention'}</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleSubmit}>
                        <Card className="mb-4"><Card.Header className="bg-primary text-white">🏢 Société</Card.Header>
                            <Card.Body>
                                <Form.Group><Form.Label>Société *</Form.Label>
                                    <Form.Select value={formData.societe_id} onChange={e => {
                                        if (e.target.value === 'new') { setPendingCompanySelection(true); setShowCompanyModal(true); resetCompanyForm(); }
                                        else setFormData({...formData, societe_id: e.target.value});
                                    }} required disabled={isSubmitting}>
                                        <option value="">Sélectionner</option>
                                        {companies.map(c => <option key={c.id} value={c.id}>{c.nom_societe} - {c.secteur_activite}</option>)}
                                        <option value="new">+ Créer une société</option>
                                    </Form.Select>
                                </Form.Group>
                            </Card.Body>
                        </Card>
                        <Card className="mb-4"><Card.Header className="bg-warning text-dark">📄 Détails</Card.Header>
                            <Card.Body>
                                <Row>
                                    <Col md={6}><Form.Group><Form.Label>Date début *</Form.Label><Form.Control type="date" value={formData.date_debut} onChange={e => setFormData({...formData, date_debut: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                    <Col md={6}><Form.Group><Form.Label>Date fin</Form.Label><Form.Control type="date" value={formData.date_fin} onChange={e => setFormData({...formData, date_fin: e.target.value})} disabled={isSubmitting} /></Form.Group></Col>
                                </Row>
                                {/* Champ État : caché en création, affiché en modification */}
                                {editingConvention ? (
                                    <Form.Group className="mt-2"><Form.Label>État</Form.Label>
                                        <Form.Select value={formData.etat} onChange={e => setFormData({...formData, etat: e.target.value})} disabled={isSubmitting}>
                                            <option value="en_negociation">En négociation</option>
                                            <option value="en_vigueur">En vigueur</option>
                                            <option value="expire">Expiré</option>
                                        </Form.Select>
                                    </Form.Group>
                                ) : (
                                    <Form.Group className="mt-2">
                                        <Form.Label>État</Form.Label>
                                        <Form.Control type="text" value="En négociation" disabled className="bg-light" />
                                        <Form.Text className="text-muted">L'état est automatiquement défini à "En négociation" lors de la création.</Form.Text>
                                    </Form.Group>
                                )}
                                <Form.Group className="mt-2"><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={4} value={formData.description_convention} onChange={e => setFormData({...formData, description_convention: e.target.value})} placeholder="Objet, conditions..." disabled={isSubmitting} /></Form.Group>
                            </Card.Body>
                        </Card>
                        <div className="d-flex justify-content-end gap-2">
                            <Button variant="secondary" onClick={() => { setShowModal(false); resetForm(); }} disabled={isSubmitting}>Annuler</Button>
                            {canEdit && (
                                <Button variant="info" type="button" onClick={handlePrintConventionForm} disabled={isSubmitting || !formData.societe_id}>
                                    <FaPrint className="me-1" /> Imprimer
                                </Button>
                            )}
                            <Button variant="primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement...' : (editingConvention ? 'Modifier' : 'Créer')}</Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Modal Société (création/modification) */}
            <Modal show={showCompanyModal} onHide={() => { setShowCompanyModal(false); resetCompanyForm(); setPendingCompanySelection(false); }} size="lg">
                <Modal.Header closeButton><Modal.Title>{editingCompany ? 'Modifier Société' : 'Nouvelle Société'}</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleSubmit}>
                        <Card><Card.Header className="bg-success text-white">🏢 Informations</Card.Header>
                            <Card.Body>
                                <Form.Group><Form.Label>Nom *</Form.Label><Form.Control type="text" value={companyFormData.nom_societe} onChange={e => setCompanyFormData({...companyFormData, nom_societe: e.target.value})} required disabled={isSubmitting} /></Form.Group>
                                <Row className="mt-2"><Col md={6}><Form.Group><Form.Label>Secteur</Form.Label><Form.Select value={companyFormData.secteur_activite} onChange={e => setCompanyFormData({...companyFormData, secteur_activite: e.target.value})} disabled={isSubmitting}><option>textile</option><option>alimentaire</option><option>informatique</option><option>construction</option><option>agriculture</option><option>transport</option><option>service</option><option>autre</option></Form.Select></Form.Group></Col>
                                <Col md={6}><Form.Group><Form.Label>Responsable</Form.Label><Form.Control type="text" value={companyFormData.responsable} onChange={e => setCompanyFormData({...companyFormData, responsable: e.target.value})} disabled={isSubmitting} /></Form.Group></Col></Row>
                                <Row className="mt-2"><Col md={6}><Form.Group><Form.Label>Téléphone</Form.Label><Form.Control type="tel" value={companyFormData.telephone} onChange={e => setCompanyFormData({...companyFormData, telephone: e.target.value})} disabled={isSubmitting} /></Form.Group></Col>
                                <Col md={6}><Form.Group><Form.Label>Email</Form.Label><Form.Control type="email" value={companyFormData.email} onChange={e => setCompanyFormData({...companyFormData, email: e.target.value})} disabled={isSubmitting} /></Form.Group></Col></Row>
                                <Form.Group className="mt-2"><Form.Label>Adresse</Form.Label><Form.Control as="textarea" rows={2} value={companyFormData.adresse} onChange={e => setCompanyFormData({...companyFormData, adresse: e.target.value})} disabled={isSubmitting} /></Form.Group>
                            </Card.Body>
                        </Card>
                        <div className="d-flex justify-content-end gap-2 mt-3">
                            <Button variant="secondary" onClick={() => { setShowCompanyModal(false); resetCompanyForm(); setPendingCompanySelection(false); }} disabled={isSubmitting}>Annuler</Button>
                            <Button variant="primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement...' : (editingCompany ? 'Modifier' : 'Créer')}</Button>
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

export default DeveloppementPage;