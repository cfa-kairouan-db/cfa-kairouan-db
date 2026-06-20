import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Card, Row, Col, Dropdown } from 'react-bootstrap';
import { actionsSpecialesService, apprentissageService, bureauOrdreService } from '../services/api';
import { FaPrint, FaFilter, FaPlus, FaEdit, FaTrash, FaFileAlt, FaCheck, FaTimesCircle, FaHourglassHalf, FaComment, FaChartLine, FaBell, FaCheckDouble, FaDownload } from 'react-icons/fa';
import './Pages.css';

const ActionsSpecialesPage = () => {
    const [actions, setActions] = useState([]);
    const [conseillers, setConseillers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showRemarkModal, setShowRemarkModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [stats, setStats] = useState({});
    const [selectedAction, setSelectedAction] = useState(null);
    const [remarkText, setRemarkText] = useState('');
    const [isSavingRemark, setIsSavingRemark] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterConseiller, setFilterConseiller] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [filterDate, setFilterDate] = useState('');
    const [filterBureau, setFilterBureau] = useState('all');
    const [showScrollButton, setShowScrollButton] = useState(false);
    const [showNewConseillerForm, setShowNewConseillerForm] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [newConseiller, setNewConseiller] = useState({
        identifiant_unique: '',
        nom: '',
        prenom: '',
        tache: ''
    });
    const [formData, setFormData] = useState({
        nom_demandeur: '',
        prenom_demandeur: '',
        cin: '',
        telephone: '',
        specialite_demandee: '',
        date_arrivee_demande: '',
        date_test: '',
        conseiller_responsable_id: '',
        remarque: ''
    });

    // États pour les notifications
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showCourrierModal, setShowCourrierModal] = useState(false);
    const [selectedCourrier, setSelectedCourrier] = useState(null);

    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const isDirector = currentUser?.role === 'directeur';
    const isResponsableActions = currentUser?.role === 'responsable' && currentUser?.bureau === 'actions_speciales';
    const canPrint = isDirector || isResponsableActions;
    const canEdit = isResponsableActions;

    useEffect(() => {
        fetchActions();
        fetchStats();
        fetchConseillers();
        fetchNotifications();
        fetchUnreadCount();
        window.addEventListener('scroll', handleScroll);
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => {
            window.removeEventListener('scroll', handleScroll);
            clearInterval(interval);
        };
    }, []);

    const handleScroll = () => setShowScrollButton(window.scrollY > 300);
    const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

    const fetchActions = async () => {
        try {
            const response = await actionsSpecialesService.getAll();
            setActions(response.data);
        } catch (error) {
            console.error('Erreur lors du chargement des actions:', error);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await actionsSpecialesService.get('/stats');
            setStats(response.data);
        } catch (error) {
            console.error('Erreur lors du chargement des statistiques:', error);
        }
    };

    const fetchConseillers = async () => {
        try {
            const response = await apprentissageService.getConseillers();
            setConseillers(response.data || []);
        } catch (error) {
            console.error('Erreur lors du chargement des conseillers:', error);
            setConseillers([]);
        }
    };

    // ========== Gestion des notifications ==========
    const fetchNotifications = async () => {
        try {
            const response = await bureauOrdreService.getNotifications();
            console.log('Notifications reçues (Actions Spéciales) :', response.data);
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

    // Téléchargement via Axios (avec token)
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

    // ========== Fonctions métier ==========
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        if (formData.cin && !/^\d{8}$/.test(formData.cin)) {
            alert('Le numéro CIN doit contenir exactement 8 chiffres');
            setIsSubmitting(false);
            return;
        }

        try {
            let conseillerId = formData.conseiller_responsable_id;

            if (showNewConseillerForm) {
                const { identifiant_unique, nom, prenom, tache } = newConseiller;
                if (!identifiant_unique || !nom || !prenom) {
                    alert('Veuillez renseigner l\'identifiant, le nom et le prénom du nouveau conseiller.');
                    setIsSubmitting(false);
                    return;
                }
                const response = await apprentissageService.createConseiller({
                    identifiant_unique, nom, prenom, tache
                });
                conseillerId = response.data.id;
                await fetchConseillers();
                setShowNewConseillerForm(false);
                setNewConseiller({ identifiant_unique: '', nom: '', prenom: '', tache: '' });
            }

            const payload = {
                ...formData,
                conseiller_responsable_id: conseillerId || null
            };

            if (selectedAction) {
                await actionsSpecialesService.update(selectedAction.id, payload);
                alert('Test modifié avec succès !');
                setSelectedAction(null);
            } else {
                await actionsSpecialesService.create(payload);
                alert('Test ajouté avec succès !');
            }

            setShowModal(false);
            resetForm();
            await fetchActions();
            await fetchStats();
        } catch (error) {
            console.error('Erreur:', error);
            alert('Erreur lors de l\'enregistrement.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEditAction = (action) => {
        setSelectedAction(action);
        setFormData({
            nom_demandeur: action.nom_demandeur || '',
            prenom_demandeur: action.prenom_demandeur || '',
            cin: action.cin || '',
            telephone: action.telephone || '',
            specialite_demandee: action.specialite_demandee || '',
            date_arrivee_demande: action.date_arrivee_demande ? new Date(action.date_arrivee_demande).toISOString().split('T')[0] : '',
            date_test: action.date_test ? new Date(action.date_test).toISOString().split('T')[0] : '',
            conseiller_responsable_id: action.conseiller_responsable_id || '',
            remarque: action.remarque || ''
        });
        setShowModal(true);
    };

    const handleResultatChange = async (id, newResultat) => {
        try {
            await actionsSpecialesService.patch(`/${id}/resultat`, { resultat: newResultat });
            await fetchActions();
            await fetchStats();
        } catch (error) {
            console.error('Erreur:', error);
            alert('Erreur lors de la mise à jour du résultat.');
        }
    };

    const handleDeleteAction = async () => {
        if (!selectedAction) return;
        setIsDeleting(true);
        try {
            await actionsSpecialesService.delete(selectedAction.id);
            setShowDeleteModal(false);
            setSelectedAction(null);
            await fetchActions();
            await fetchStats();
            alert('Test supprimé avec succès !');
        } catch (error) {
            console.error('Erreur:', error);
            alert('Erreur lors de la suppression.');
        } finally {
            setIsDeleting(false);
        }
    };

    const openDeleteModal = (action) => {
        setSelectedAction(action);
        setShowDeleteModal(true);
    };

    const handleRemarkChange = async () => {
        if (!selectedAction) return;
        setIsSavingRemark(true);
        try {
            await actionsSpecialesService.patch(`/${selectedAction.id}/remark`, { remarque: remarkText });
            setShowRemarkModal(false);
            setRemarkText('');
            setSelectedAction(null);
            await fetchActions();
            alert('Remarque enregistrée avec succès !');
        } catch (error) {
            const updatedActions = actions.map(action =>
                action.id === selectedAction.id ? { ...action, remarque: remarkText } : action
            );
            setActions(updatedActions);
            setShowRemarkModal(false);
            setRemarkText('');
            setSelectedAction(null);
            alert('Remarque enregistrée localement.');
        } finally {
            setIsSavingRemark(false);
        }
    };

    const openRemarkModal = (action) => {
        setSelectedAction(action);
        setRemarkText(action.remarque || '');
        setShowRemarkModal(true);
    };

    const getFilteredActions = () => {
        return actions.filter((action) => {
            const matchesStatus = filterStatus === 'all' || action.resultat === filterStatus;
            const matchesConseiller = filterConseiller === 'all' || action.conseiller_responsable_id === parseInt(filterConseiller);
            const matchesSearch = [action.nom_demandeur, action.prenom_demandeur, action.cin, action.specialite_demandee, action.telephone]
                .join(' ')
                .toLowerCase()
                .includes(searchQuery.toLowerCase());
            return matchesStatus && matchesConseiller && matchesSearch;
        });
    };

    const filteredActions = getFilteredActions();

    const getConseillerNom = (conseillerId) => {
        if (!conseillerId) return '-';
        const conseiller = conseillers.find(c => c.id === conseillerId);
        return conseiller ? `${conseiller.prenom} ${conseiller.nom}` : '-';
    };

    const handlePrint = () => {
        const printData = filteredActions;
        const title = "Liste des Actions Spéciales - Tests Professionnels - CFA Kairouan";
        const tableRows = printData.map(action => {
            const resultatText = action.resultat === 'reussi' ? 'Réussi' : action.resultat === 'echec' ? 'Échec' : 'En attente';
            return '<tr>' +
                '<td>' + new Date(action.date_arrivee_demande).toLocaleDateString() + '</td>' +
                '<td>' + (action.nom_demandeur || '') + ' ' + (action.prenom_demandeur || '') + '</td>' +
                '<td>' + (action.cin || '-') + '</td>' +
                '<td>' + (action.telephone || '') + '</td>' +
                '<td>' + (action.specialite_demandee || '') + '</td>' +
                '<td>' + (action.date_test ? new Date(action.date_test).toLocaleDateString() : 'Non planifié') + '</td>' +
                '<td>' + getConseillerNom(action.conseiller_responsable_id) + '</td>' +
                '<td>' + (action.remarque || '-') + '</td>' +
                '<td>' + resultatText + '</td>' +
                '</tr>';
        }).join('');
        let htmlContent = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title><style>body{font-family:Arial;margin:20px}h1{color:#2c3e50;text-align:center}h2{color:#3498db;text-align:center;font-size:16px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:10px;text-align:left}th{background-color:#f2f2f2}.footer{text-align:center;color:#666;font-size:12px;margin-top:30px}</style></head><body><h1>${title}</h1><h2>Tests Professionnels - CFA Kairouan</h2>`;
        if (printData.length) {
            htmlContent += `<table><thead><tr><th>DATE DEMANDE</th><th>DEMANDEUR</th><th>CIN</th><th>TÉLÉPHONE</th><th>SPÉCIALITÉ</th><th>DATE TEST</th><th>CONSEILLER</th><th>REMARQUE</th><th>RÉSULTAT</th></tr></thead><tbody>${tableRows}</tbody></table>`;
        } else {
            htmlContent += '<p>Aucune donnée trouvée</p>';
        }
        htmlContent += `<div class="footer">Document généré le ${new Date().toLocaleDateString()} à ${new Date().toLocaleTimeString()}<br>© 2025 CFA Kairouan</div></body></html>`;
        const printWindow = window.open('', '_blank', 'width=1400,height=800');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
        } else {
            alert('Impossible d\'ouvrir la fenêtre d\'impression.');
        }
    };

    const computedStats = {
        total: actions.length,
        reussis: actions.filter(a => a.resultat === 'reussi').length,
        echecs: actions.filter(a => a.resultat === 'echec').length,
        en_attente: actions.filter(a => a.resultat === 'en_attente').length
    };
    const summaryStats = {
        total: stats.total || computedStats.total,
        reussis: stats.reussis || computedStats.reussis,
        echecs: stats.echecs || computedStats.echecs,
        en_attente: stats.en_attente || computedStats.en_attente
    };

    const resetForm = () => {
        setFormData({
            nom_demandeur: '', prenom_demandeur: '', cin: '', telephone: '',
            specialite_demandee: '', date_arrivee_demande: '', date_test: '',
            conseiller_responsable_id: '', remarque: ''
        });
        setShowNewConseillerForm(false);
        setNewConseiller({ identifiant_unique: '', nom: '', prenom: '', tache: '' });
        setSelectedAction(null);
    };

    const getResultatBadge = (resultat) => {
        switch (resultat) {
            case 'reussi': return <Badge bg="success">Réussi</Badge>;
            case 'echec': return <Badge bg="danger">Échec</Badge>;
            case 'en_attente': return <Badge bg="warning">En attente</Badge>;
            default: return <Badge bg="secondary">Inconnu</Badge>;
        }
    };

    const tauxReussite = summaryStats.total > 0 ? Math.round((summaryStats.reussis / summaryStats.total) * 100) : 0;

    const tableContainerStyle = { maxHeight: '500px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #dee2e6', borderRadius: '8px' };
    const stickyHeaderStyle = { position: 'sticky', top: 0, backgroundColor: '#f1f3f5', zIndex: 10, boxShadow: '0 2px 2px -1px rgba(0,0,0,0.1)' };

    return (
        <div className="page-container actions-speciales-container">
            {/* EN-TÊTE avec cloche */}
            <div className="page-header d-flex justify-content-between align-items-center flex-wrap">
                <div>
                    <h2>🎓 Actions Spéciales</h2>
                    <p className="text-muted mb-0">Gestion des tests professionnels et évaluations</p>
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

                    {canPrint && (
                        <>
                            <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)} className="me-2">
                                <FaFilter className="me-2" /> Filtres
                            </Button>
                            <Button variant="outline-secondary" onClick={handlePrint} className="me-2">
                                <FaPrint className="me-2" /> Imprimer
                            </Button>
                        </>
                    )}
                    {isResponsableActions && (
                        <Button variant="success" onClick={() => { setShowModal(true); resetForm(); }}>
                            <FaPlus className="me-2" /> Nouveau Test
                        </Button>
                    )}
                </div>
            </div>

            {/* Cartes statistiques */}
            <Row className="mb-4 g-3">
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3"><FaFileAlt className="text-primary fs-4" /></div>
                            <div><div className="stat-number-bureau">{summaryStats.total}</div><div className="stat-label-bureau">Total Tests</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-success bg-opacity-10 p-3 me-3"><FaCheck className="text-success fs-4" /></div>
                            <div><div className="stat-number-bureau">{summaryStats.reussis}</div><div className="stat-label-bureau">Réussis</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-danger bg-opacity-10 p-3 me-3"><FaTimesCircle className="text-danger fs-4" /></div>
                            <div><div className="stat-number-bureau">{summaryStats.echecs}</div><div className="stat-label-bureau">Échecs</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau border-0 shadow-sm">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-info bg-opacity-10 p-3 me-3"><FaChartLine className="text-info fs-4" /></div>
                            <div><div className="stat-number-bureau">{tauxReussite}%</div><div className="stat-label-bureau">Taux Réussite</div></div>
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
                                <Form.Label className="filter-label">Statut du test</Form.Label>
                                <Form.Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-pill">
                                    <option value="all">📊 Tous les statuts</option>
                                    <option value="en_attente">⏳ En attente</option>
                                    <option value="reussi">✅ Réussi</option>
                                    <option value="echec">❌ Échec</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label className="filter-label">Conseiller responsable</Form.Label>
                                <Form.Select value={filterConseiller} onChange={(e) => setFilterConseiller(e.target.value)} className="rounded-pill">
                                    <option value="all">👥 Tous les conseillers</option>
                                    {conseillers.map(c => <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>)}
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={4}>
                            <Form.Group className="mb-3">
                                <Form.Label className="filter-label">Recherche textuelle</Form.Label>
                                <Form.Control type="search" placeholder="Nom, CIN, spécialité..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="rounded-pill" />
                            </Form.Group>
                        </Col>
                        <Col md={12} className="d-flex justify-content-end">
                            <Button variant="outline-secondary" onClick={() => { 
                                setFilterStatus('all'); 
                                setFilterConseiller('all'); 
                                setSearchQuery(''); 
                            }}>
                                🔄 Réinitialiser
                            </Button>
                        </Col>
                    </Row>
                </div>
            )}

            {/* Tableau des tests */}
            <Card className="bureau-ordre-card">
                <Card.Header className="bg-white border-bottom">
                    <strong>📋 Liste des tests professionnels</strong>
                    <span className="text-muted ms-2">({filteredActions.length} résultat(s))</span>
                </Card.Header>
                <Card.Body className="p-0">
                    <div style={tableContainerStyle}>
                        <Table className="bureau-ordre-table mb-0" hover style={{ minWidth: '1300px' }}>
                            <thead style={stickyHeaderStyle}>
                                <tr>
                                    <th>Date demande</th>
                                    <th>Demandeur</th>
                                    <th>CIN</th>
                                    <th>Téléphone</th>
                                    <th>Spécialité</th>
                                    <th>Date test</th>
                                    <th>Conseiller</th>
                                    <th>Remarque</th>
                                    <th>État</th>
                                    {canEdit && <th>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {filteredActions.map(action => {
                                    // 🔒 Verrouiller les actions si le résultat est "réussi" ou "échec"
                                    const isLocked = action.resultat === 'reussi' || action.resultat === 'echec';
                                    return (
                                        <tr key={action.id}>
                                            <td><small>{new Date(action.date_arrivee_demande).toLocaleDateString()}</small></td>
                                            <td><strong>{action.nom_demandeur} {action.prenom_demandeur}</strong></td>
                                            <td>{action.cin || '-'}</td>
                                            <td>{action.telephone}</td>
                                            <td>{action.specialite_demandee}</td>
                                            <td>{action.date_test ? new Date(action.date_test).toLocaleDateString() : 'Non planifié'}</td>
                                            <td>{getConseillerNom(action.conseiller_responsable_id)}</td>
                                            <td style={{ maxWidth: '200px', wordBreak: 'break-word' }}>
                                                {action.remarque || <span className="text-muted fst-italic">Aucune remarque</span>}
                                            </td>
                                            <td>{getResultatBadge(action.resultat)}</td>
                                            {canEdit && (
                                                <td className="text-nowrap">
                                                    <div className="d-flex gap-1">
                                                        <Button 
                                                            size="sm" 
                                                            variant="success" 
                                                            onClick={() => handleResultatChange(action.id, 'reussi')} 
                                                            disabled={isLocked || action.resultat === 'reussi'} 
                                                            title="Réussi"
                                                        >
                                                            <FaCheck />
                                                        </Button>
                                                        <Button 
                                                            size="sm" 
                                                            variant="danger" 
                                                            onClick={() => handleResultatChange(action.id, 'echec')} 
                                                            disabled={isLocked || action.resultat === 'echec'} 
                                                            title="Échec"
                                                        >
                                                            <FaTimesCircle />
                                                        </Button>
                                                        <Button 
                                                            size="sm" 
                                                            variant="warning" 
                                                            onClick={() => handleResultatChange(action.id, 'en_attente')} 
                                                            disabled={isLocked || action.resultat === 'en_attente'} 
                                                            title="En attente"
                                                        >
                                                            <FaHourglassHalf />
                                                        </Button>
                                                        <Button 
                                                            size="sm" 
                                                            variant="info" 
                                                            onClick={() => openRemarkModal(action)} 
                                                            disabled={isLocked} 
                                                            title="Remarque"
                                                        >
                                                            <FaComment />
                                                        </Button>
                                                        <Button 
                                                            size="sm" 
                                                            variant="primary" 
                                                            onClick={() => handleEditAction(action)} 
                                                            disabled={isLocked} 
                                                            title="Modifier"
                                                        >
                                                            <FaEdit />
                                                        </Button>
                                                        <Button 
                                                            size="sm" 
                                                            variant="danger" 
                                                            onClick={() => openDeleteModal(action)} 
                                                            disabled={isLocked} 
                                                            title="Supprimer"
                                                        >
                                                            <FaTrash />
                                                        </Button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                                {filteredActions.length === 0 && (
                                    <tr>
                                        <td colSpan={canEdit ? 10 : 9} className="text-center py-5">
                                            <FaFileAlt className="fs-1 mb-3 opacity-25" />
                                            <p>Aucun test trouvé</p>
                                            {canEdit && (
                                                <Button variant="primary" size="sm" onClick={() => { setShowModal(true); resetForm(); }}>
                                                    <FaPlus className="me-1" /> Ajouter un test
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>

            {showScrollButton && (
                <Button onClick={scrollToTop} variant="secondary" style={{ position: 'fixed', bottom: '30px', right: '30px', borderRadius: '50%', width: '50px', height: '50px', zIndex: 1000, fontSize: '24px' }}>↑</Button>
            )}

            {/* Modal Nouveau/Modifier Test */}
            {canEdit && (
                <Modal show={showModal} onHide={() => { setShowModal(false); resetForm(); }} size="xl">
                    <Modal.Header closeButton>
                        <Modal.Title>{selectedAction ? 'Modifier le Test Professionnel' : 'Nouveau Test Professionnel'}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <Form onSubmit={handleSubmit}>
                            <Card className="mb-4">
                                <Card.Header className="bg-primary text-white">👤 Informations du Demandeur</Card.Header>
                                <Card.Body>
                                    <Row>
                                        <Col md={6}><Form.Group><Form.Label>Nom *</Form.Label><Form.Control type="text" value={formData.nom_demandeur} onChange={e => setFormData({...formData, nom_demandeur: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                        <Col md={6}><Form.Group><Form.Label>Prénom *</Form.Label><Form.Control type="text" value={formData.prenom_demandeur} onChange={e => setFormData({...formData, prenom_demandeur: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                    </Row>
                                    <Row>
                                        <Col md={6}><Form.Group><Form.Label>N° CIN *</Form.Label><Form.Control type="text" value={formData.cin} onChange={e => setFormData({...formData, cin: e.target.value})} required placeholder="8 chiffres" disabled={isSubmitting} /><Form.Text className="text-muted">Numéro de Carte d'Identité Nationale (8 chiffres)</Form.Text></Form.Group></Col>
                                        <Col md={6}><Form.Group><Form.Label>Téléphone *</Form.Label><Form.Control type="tel" value={formData.telephone} onChange={e => setFormData({...formData, telephone: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                    </Row>
                                </Card.Body>
                            </Card>

                            <Card className="mb-4">
                                <Card.Header className="bg-info text-white">📋 Informations du Test</Card.Header>
                                <Card.Body>
                                    <Row>
                                        <Col md={6}><Form.Group><Form.Label>Spécialité Demandée *</Form.Label><Form.Control type="text" value={formData.specialite_demandee} onChange={e => setFormData({...formData, specialite_demandee: e.target.value})} required placeholder="Ex: Électricité, Mécanique..." disabled={isSubmitting} /></Form.Group></Col>
                                        <Col md={6}><Form.Group><Form.Label>Date d'Arrivée *</Form.Label><Form.Control type="date" value={formData.date_arrivee_demande} onChange={e => setFormData({...formData, date_arrivee_demande: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                    </Row>
                                    <Row>
                                        <Col md={6}><Form.Group><Form.Label>Date de Test Prévue</Form.Label><Form.Control type="date" value={formData.date_test} onChange={e => setFormData({...formData, date_test: e.target.value})} disabled={isSubmitting} /><Form.Text className="text-muted">Laissez vide si non programmé</Form.Text></Form.Group></Col>
                                    </Row>
                                </Card.Body>
                            </Card>

                            <Card className="mb-4">
                                <Card.Header className="bg-warning text-dark">👨‍🏫 Conseiller Responsable</Card.Header>
                                <Card.Body>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Conseiller Responsable *</Form.Label>
                                        <Form.Select value={formData.conseiller_responsable_id} onChange={e => setFormData({...formData, conseiller_responsable_id: e.target.value})} disabled={showNewConseillerForm || isSubmitting} required={!showNewConseillerForm}>
                                            <option value="">Sélectionner un conseiller</option>
                                            {conseillers.map(c => <option key={c.id} value={c.id}>{c.prenom} {c.nom}</option>)}
                                        </Form.Select>
                                    </Form.Group>
                                    <Form.Group className="mb-3">
                                        <Button variant="outline-secondary" onClick={() => setShowNewConseillerForm(!showNewConseillerForm)}>
                                            {showNewConseillerForm ? 'Annuler' : '+ Ajouter un nouveau conseiller'}
                                        </Button>
                                    </Form.Group>
                                    {showNewConseillerForm && (
                                        <div className="border rounded p-3 mt-2" style={{ background: '#f8f9fa' }}>
                                            <Row>
                                                <Col md={6}><Form.Group><Form.Label>Identifiant unique *</Form.Label><Form.Control type="text" value={newConseiller.identifiant_unique} onChange={e => setNewConseiller({...newConseiller, identifiant_unique: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                                <Col md={6}><Form.Group><Form.Label>Fonction / Tâche</Form.Label><Form.Control type="text" value={newConseiller.tache} onChange={e => setNewConseiller({...newConseiller, tache: e.target.value})} disabled={isSubmitting} /></Form.Group></Col>
                                            </Row>
                                            <Row>
                                                <Col md={6}><Form.Group><Form.Label>Nom *</Form.Label><Form.Control type="text" value={newConseiller.nom} onChange={e => setNewConseiller({...newConseiller, nom: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                                <Col md={6}><Form.Group><Form.Label>Prénom *</Form.Label><Form.Control type="text" value={newConseiller.prenom} onChange={e => setNewConseiller({...newConseiller, prenom: e.target.value})} required disabled={isSubmitting} /></Form.Group></Col>
                                            </Row>
                                        </div>
                                    )}
                                </Card.Body>
                            </Card>

                            <div className="d-flex justify-content-end gap-2">
                                <Button variant="secondary" size="lg" onClick={() => { setShowModal(false); resetForm(); }} disabled={isSubmitting}>Annuler</Button>
                                <Button variant="primary" size="lg" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement...' : (selectedAction ? '✓ Modifier le Test' : '✓ Enregistrer le Test')}</Button>
                            </div>
                        </Form>
                    </Modal.Body>
                </Modal>
            )}

            {/* Modal Remarque */}
            {canEdit && (
                <Modal show={showRemarkModal} onHide={() => { setShowRemarkModal(false); setRemarkText(''); setSelectedAction(null); }} size="md">
                    <Modal.Header closeButton><Modal.Title>Ajouter une remarque</Modal.Title></Modal.Header>
                    <Modal.Body>
                        <Form>
                            <Form.Group><Form.Label>Demandeur</Form.Label><Form.Control type="text" value={selectedAction ? `${selectedAction.nom_demandeur} ${selectedAction.prenom_demandeur} (CIN: ${selectedAction.cin || '-'})` : ''} disabled readOnly /></Form.Group>
                            <Form.Group><Form.Label>Remarque</Form.Label><Form.Control as="textarea" rows={4} value={remarkText} onChange={e => setRemarkText(e.target.value)} placeholder="Saisissez votre remarque ici..." /></Form.Group>
                        </Form>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => { setShowRemarkModal(false); setRemarkText(''); setSelectedAction(null); }}>Annuler</Button>
                        <Button variant="primary" onClick={handleRemarkChange} disabled={isSavingRemark}>{isSavingRemark ? 'Enregistrement...' : 'Enregistrer'}</Button>
                    </Modal.Footer>
                </Modal>
            )}

            {/* Modal Suppression */}
            {canEdit && (
                <Modal show={showDeleteModal} onHide={() => { setShowDeleteModal(false); setSelectedAction(null); }} size="sm">
                    <Modal.Header closeButton><Modal.Title>Confirmer la suppression</Modal.Title></Modal.Header>
                    <Modal.Body>
                        <p>Êtes-vous sûr de vouloir supprimer le test de <strong>{selectedAction ? `${selectedAction.nom_demandeur} ${selectedAction.prenom_demandeur}` : ''}</strong> ?</p>
                        <p className="text-danger">Cette action est irréversible.</p>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={() => { setShowDeleteModal(false); setSelectedAction(null); }}>Annuler</Button>
                        <Button variant="danger" onClick={handleDeleteAction} disabled={isDeleting}>{isDeleting ? 'Suppression...' : 'Supprimer'}</Button>
                    </Modal.Footer>
                </Modal>
            )}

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

export default ActionsSpecialesPage;