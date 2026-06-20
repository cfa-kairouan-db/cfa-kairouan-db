import React, { useState, useEffect } from 'react';
import { bureauOrdreService } from '../services/api';
import { Table, Button, Modal, Form, Card, Row, Col, Badge, ListGroup, Dropdown } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import { FaPrint, FaFilter, FaPlus, FaEdit, FaTrash, FaFileAlt, FaEnvelope, FaCalendarAlt, FaEye, FaPaperclip, FaDownload, FaBell, FaCheckDouble, FaShareSquare } from 'react-icons/fa';
import './Pages.css';

const BureauOrdrePage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [courriers, setCourriers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showAffectationModal, setShowAffectationModal] = useState(false);
    const [selectedCourrier, setSelectedCourrier] = useState(null);
    const [editingCourrier, setEditingCourrier] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [existingFiles, setExistingFiles] = useState([]);
    const [formData, setFormData] = useState({
        numero_courrier: '',
        genre: 'arrivée',
        date_courrier: '',
        adresse_courrier: '',
        nature: '',
        description: '',
        bureau_affecte: ''
    });
    
    const [filterType, setFilterType] = useState('all');
    const [filterDate, setFilterDate] = useState('');
    const [filterBureau, setFilterBureau] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showCourrierModal, setShowCourrierModal] = useState(false);
    const [selectedNotifCourrier, setSelectedNotifCourrier] = useState(null);
    
    const currentUser = JSON.parse(localStorage.getItem('user'));
    const isSecretaireBureauOrdre = currentUser?.role === 'secretaire' && currentUser?.bureau === 'bureau_ordre';
    const isResponsable = currentUser?.role === 'responsable' && (currentUser?.bureau === 'bureau_ordre' || currentUser?.bureau === 'tous');
    const canEdit = isSecretaireBureauOrdre || isResponsable;
    
    const bureauxList = [
        { value: '', label: 'Non affecté' },
        { value: 'developpement', label: 'Développement' },
        { value: 'apprentissage', label: 'Apprentissage' },
        { value: 'stages', label: 'Stages' },
        { value: 'actions_speciales', label: 'Actions Spéciales' },
        { value: 'magasin', label: 'Magasin' }
    ];

    useEffect(() => {
        fetchCourriers();
        fetchNotifications();
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, []);

    // 🔥 Ouvre automatiquement le modal de détail si l'URL contient ?courrier=ID
    useEffect(() => {
        const courrierId = searchParams.get('courrier');
        if (courrierId) {
            const openCourrierDetail = async () => {
                try {
                    const response = await bureauOrdreService.getCourrierById(courrierId);
                    setSelectedCourrier(response.data);
                    setShowDetailModal(true);
                    // Nettoyer l'URL pour éviter une réouverture au re-render
                    setSearchParams({});
                } catch (error) {
                    console.error('Erreur chargement courrier depuis URL:', error);
                }
            };
            openCourrierDetail();
        }
    }, [searchParams, setSearchParams]);

    const fetchCourriers = async () => {
        try {
            const response = await bureauOrdreService.getAll();
            setCourriers(response.data);
        } catch (error) {
            console.error('Erreur lors du chargement des courriers:', error);
        }
    };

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
            setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, lu: true } : n));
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
        if (!notification.lu) await handleMarkAsRead(notification.id);
        if (notification.lien) {
            const match = notification.lien.match(/courrier=(\d+)/);
            if (match && match[1]) {
                const courrierId = match[1];
                try {
                    const response = await bureauOrdreService.getCourrierById(courrierId);
                    setSelectedNotifCourrier(response.data);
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

    const handleAffecter = async () => {
        if (!selectedCourrier || !formData.bureau_affecte) return;
        try {
            await bureauOrdreService.affecter(selectedCourrier.id, formData.bureau_affecte);
            alert(`Courrier affecté au bureau "${formData.bureau_affecte}" avec succès !`);
            setShowAffectationModal(false);
            fetchCourriers();
            fetchNotifications();
            fetchUnreadCount();
        } catch (error) {
            console.error('Erreur affectation:', error);
            alert('Erreur lors de l\'affectation: ' + (error.response?.data?.error || error.message));
        }
    };

    const openAffectationModal = (courrier) => {
        setSelectedCourrier(courrier);
        setFormData(prev => ({ ...prev, bureau_affecte: courrier.bureau_affecte || '' }));
        setShowAffectationModal(true);
    };

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        setSelectedFiles(prev => [...prev, ...files]);
    };

    const removeSelectedFile = (index) => {
        setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    };

    const removeExistingFile = (filePath) => {
        setExistingFiles(prev => prev.filter(f => f !== filePath));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        const formDataToSend = new FormData();
        formDataToSend.append('numero_courrier', formData.numero_courrier);
        formDataToSend.append('genre', formData.genre);
        formDataToSend.append('date_courrier', formData.date_courrier);
        formDataToSend.append('adresse_courrier', formData.adresse_courrier);
        formDataToSend.append('nature', formData.nature);
        formDataToSend.append('description', formData.description);
        formDataToSend.append('bureau_affecte', formData.bureau_affecte || '');
        selectedFiles.forEach(file => formDataToSend.append('pieces_jointes', file));
        if (editingCourrier) formDataToSend.append('existing_files', JSON.stringify(existingFiles));
        try {
            if (editingCourrier) {
                await bureauOrdreService.updateWithFiles(editingCourrier.id, formDataToSend);
                alert('Courrier modifié avec succès!');
            } else {
                await bureauOrdreService.createWithFiles(formDataToSend);
                alert('Courrier enregistré avec succès!');
            }
            setShowModal(false);
            resetForm();
            fetchCourriers();
            fetchNotifications();
            fetchUnreadCount();
        } catch (error) {
            console.error('Erreur lors de l\'enregistrement:', error);
            alert('Erreur: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleEdit = (courrier) => {
        setEditingCourrier(courrier);
        setFormData({
            numero_courrier: courrier.numero_courrier || '',
            genre: courrier.genre || 'arrivée',
            date_courrier: courrier.date_courrier ? new Date(courrier.date_courrier).toISOString().split('T')[0] : '',
            adresse_courrier: courrier.adresse_courrier || '',
            nature: courrier.nature || '',
            description: courrier.description || '',
            bureau_affecte: courrier.bureau_affecte || ''
        });
        setExistingFiles(courrier.pieces_jointes || []);
        setSelectedFiles([]);
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer ce courrier ?')) {
            try {
                await bureauOrdreService.delete(id);
                alert('Courrier supprimé!');
                fetchCourriers();
            } catch (error) {
                console.error('Erreur suppression:', error);
                alert('Erreur: ' + (error.response?.data?.error || error.message));
            }
        }
    };

    const handleViewDetails = (courrier) => {
        setSelectedCourrier(courrier);
        setShowDetailModal(true);
    };

    const resetForm = () => {
        setFormData({
            numero_courrier: '',
            genre: 'arrivée',
            date_courrier: '',
            adresse_courrier: '',
            nature: '',
            description: '',
            bureau_affecte: ''
        });
        setEditingCourrier(null);
        setSelectedFiles([]);
        setExistingFiles([]);
    };

    const getFilteredCourriers = () => {
        let filtered = courriers;
        if (filterType !== 'all') filtered = filtered.filter(c => c.genre === filterType);
        if (filterDate) {
            filtered = filtered.filter(c => {
                if (!c.date_courrier) return false;
                return new Date(c.date_courrier).toDateString() === new Date(filterDate).toDateString();
            });
        }
        if (filterBureau !== 'all') filtered = filtered.filter(c => c.bureau_affecte === filterBureau);
        return filtered;
    };

    const handlePrintDetail = () => {
    if (!selectedCourrier) return;

    // Récupérer le libellé du bureau (ou "Non affecté")
    const bureauLabel = bureauxList.find(b => b.value === selectedCourrier.bureau_affecte)?.label || 'Non affecté';

    // Gestion des pièces jointes : afficher uniquement le nom du fichier
    const pieces = selectedCourrier.pieces_jointes && selectedCourrier.pieces_jointes.length > 0
        ? selectedCourrier.pieces_jointes.map(file => {
            const fileName = file.split(/[\\/]/).pop(); // extrait le nom du fichier
            return `<li>📎 ${fileName}</li>`;
        }).join('')
        : '<li>Aucune pièce jointe</li>';

    const htmlContent = `<!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Fiche Courrier - ${selectedCourrier.numero_courrier}</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            body {
                font-family: 'Segoe UI', 'Roboto', Arial, sans-serif;
                margin: 2cm;
                background: white;
                color: #1e2a3a;
            }
            .print-container {
                max-width: 1000px;
                margin: 0 auto;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 2rem;
                box-shadow: 0 10px 25px -5px rgba(0,0,0,0.05);
            }
            .header {
                text-align: center;
                margin-bottom: 2rem;
                padding-bottom: 1rem;
                border-bottom: 2px solid #2c3e50;
            }
            .header h1 {
                color: #2c3e50;
                font-size: 28px;
                margin-bottom: 0.25rem;
            }
            .header p {
                color: #5a6e7c;
                font-size: 14px;
            }
            .badge {
                display: inline-block;
                background: #e2e8f0;
                padding: 6px 16px;
                border-radius: 30px;
                font-size: 14px;
                font-weight: 600;
                margin-top: 10px;
            }
            .badge-arrivee { background: #dcfce7; color: #166534; }
            .badge-depart { background: #fff3e3; color: #9b4a0e; }

            .card {
                margin-bottom: 24px;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                overflow: hidden;
            }
            .card-header {
                background: #f8fafc;
                padding: 12px 20px;
                border-bottom: 1px solid #e2e8f0;
                font-weight: 700;
                font-size: 18px;
                color: #0f3b5c;
            }
            .card-body {
                padding: 20px;
            }
            .info-row {
                display: flex;
                margin-bottom: 12px;
                flex-wrap: wrap;
            }
            .info-label {
                width: 180px;
                font-weight: 600;
                color: #334155;
            }
            .info-value {
                flex: 1;
                color: #1e293b;
            }
            .pieces-list {
                list-style: none;
                padding: 0;
            }
            .pieces-list li {
                padding: 8px 0;
                border-bottom: 1px solid #f1f5f9;
                font-family: monospace;
            }
            .footer {
                margin-top: 32px;
                text-align: center;
                font-size: 11px;
                color: #94a3b8;
                border-top: 1px solid #e2e8f0;
                padding-top: 16px;
            }
            @media print {
                body {
                    margin: 0;
                    padding: 0;
                }
                .print-container {
                    box-shadow: none;
                    border: none;
                    padding: 0;
                }
                .card {
                    break-inside: avoid;
                    page-break-inside: avoid;
                }
            }
        </style>
    </head>
    <body>
        <div class="print-container">
            <div class="header">
                <h1>📋 Fiche de Courrier</h1>
                <p>Bureau d'Ordre – CFA Kairouan</p>
                <div class="badge ${selectedCourrier.genre === 'arrivée' ? 'badge-arrivee' : 'badge-depart'}">
                    ${selectedCourrier.genre === 'arrivée' ? '📥 COURRIER D\'ARRIVÉE' : '📤 COURRIER DE DÉPART'}
                </div>
            </div>

            <div class="card">
                <div class="card-header">📌 Informations générales</div>
                <div class="card-body">
                    <div class="info-row">
                        <div class="info-label">N° Courrier :</div>
                        <div class="info-value">${selectedCourrier.numero_courrier || '—'}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">Date :</div>
                        <div class="info-value">${selectedCourrier.date_courrier ? new Date(selectedCourrier.date_courrier).toLocaleDateString('fr-FR') : '—'}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">Bureau affecté :</div>
                        <div class="info-value">${bureauLabel}</div>
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="card-header">📍 Détails</div>
                <div class="card-body">
                    <div class="info-row">
                        <div class="info-label">Adresse :</div>
                        <div class="info-value">${selectedCourrier.adresse_courrier || '—'}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">Nature :</div>
                        <div class="info-value">${selectedCourrier.nature || '—'}</div>
                    </div>
                    <div class="info-row">
                        <div class="info-label">Description :</div>
                        <div class="info-value">${selectedCourrier.description || '—'}</div>
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="card-header">📎 Pièces jointes</div>
                <div class="card-body">
                    <ul class="pieces-list">
                        ${pieces}
                    </ul>
                </div>
            </div>

            <div class="footer">
                Document généré le ${new Date().toLocaleString('fr-FR')}<br>
                CFA Kairouan – Service Bureau d'Ordre
            </div>
        </div>
    </body>
    </html>`;

    const printWindow = window.open('', '_blank', 'width=1000,height=800,toolbar=yes,scrollbars=yes');
    if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 300);
    } else {
        alert("Veuillez autoriser les popups pour l'impression.");
    }
};

    const handlePrint = () => {
    const filteredCourriers = getFilteredCourriers();
    const title = "Liste des Courriers - Bureau d'Ordre";

    const tableRows = filteredCourriers.map(c => {
        const bureauLabel = bureauxList.find(b => b.value === c.bureau_affecte)?.label || c.bureau_affecte || 'Non affecté';
        return `<tr>
            <td>${c.numero_courrier || ''}</td>
            <td>${c.genre === 'arrivée' ? 'Arrivée' : 'Départ'}</td>
            <td>${c.date_courrier ? new Date(c.date_courrier).toLocaleDateString() : ''}</td>
            <td>${c.adresse_courrier || ''}</td>
            <td>${c.nature || ''}</td>
            <td>${c.description || ''}</td>
            <td>${bureauLabel}</td>
        </tr>`;
    }).join('');

    const htmlContent = `<!DOCTYPE html>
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
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
        </style>
    </head>
    <body>
        <h1>${title}</h1>
        ${filteredCourriers.length ? `
        <table>
            <thead>
                <tr>
                    <th>N° Courrier</th>
                    <th>Genre</th>
                    <th>Date</th>
                    <th>Adresse</th>
                    <th>Nature</th>
                    <th>Description</th>
                    <th>Bureau affecté</th>
                </tr>
            </thead>
            <tbody>
                ${tableRows}
            </tbody>
        </table>
        ` : '<p>Aucun courrier trouvé</p>'}
        <div class="footer">Généré le ${new Date().toLocaleString()}<br>CFA Kairouan – Bureau d'Ordre</div>
    </body>
    </html>`;

    const printWindow = window.open('', '_blank', 'width=1000,height=800');
    if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
    } else {
        alert("Veuillez autoriser les popups pour l'impression");
    }
};

    const filteredCourriers = getFilteredCourriers();
    const totalCourriers = courriers.length;
    const courriersArrivee = courriers.filter(c => c.genre === 'arrivée').length;
    const courriersDepart = courriers.filter(c => c.genre === 'départ').length;
    const courriersMois = courriers.filter(c => {
        if (!c.date_courrier) return false;
        const date = new Date(c.date_courrier), now = new Date();
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;

    return (
        <div className="page-container bureau-ordre-container">
            {/* En-tête */}
            <div className="page-header">
                <div>
                    <h2>📋 Bureau d'Ordre</h2>
                    <p className="text-muted mb-0">Gestion des courriers entrants et sortants</p>
                </div>
                <div className="page-actions position-relative d-flex align-items-center">
                    <Dropdown align="end" show={showNotifications} onToggle={setShowNotifications} className="me-2">
                        <Dropdown.Toggle variant="light" id="dropdown-notifications">
                            <FaBell size={20} />
                            {unreadCount > 0 && <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">{unreadCount}</span>}
                        </Dropdown.Toggle>
                        <Dropdown.Menu style={{ width: '350px', maxHeight: '400px', overflowY: 'auto' }}>
                            <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
                                <strong>Notifications</strong>
                                {unreadCount > 0 && <Button variant="link" size="sm" onClick={handleMarkAllAsRead}><FaCheckDouble className="me-1" /> Tout marquer lu</Button>}
                            </div>
                            {notifications.length === 0 ? <div className="text-center py-3 text-muted">Aucune notification</div> : notifications.map(notif => (
                                <Dropdown.Item key={notif.id} onClick={() => handleNotificationClick(notif)} className={notif.lu ? 'text-muted' : 'bg-light'}>
                                    <div className="d-flex align-items-start">
                                        <div className="me-2">📬</div>
                                        <div className="flex-grow-1">
                                            <div className={!notif.lu ? 'fw-bold' : ''}>{notif.message}</div>
                                            <small className="text-muted">{new Date(notif.created_at).toLocaleString()}</small>
                                        </div>
                                        {!notif.lu && <div className="ms-2 text-primary">●</div>}
                                    </div>
                                </Dropdown.Item>
                            ))}
                        </Dropdown.Menu>
                    </Dropdown>
                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)} className="me-2"><FaFilter className="me-2" /> Filtres</Button>
                    <Button variant="primary" onClick={handlePrint} className="me-2"><FaPrint className="me-2" /> Imprimer</Button>
                    {canEdit && <Button variant="success" onClick={() => { setShowModal(true); resetForm(); }}><FaPlus className="me-2" /> Nouveau Courrier</Button>}
                </div>
            </div>

            {/* Cartes statistiques */}
            <Row className="mb-4 g-3">
                <Col md={3}><Card className="stat-card-bureau border-0 shadow-sm"><Card.Body className="d-flex align-items-center"><div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3"><FaFileAlt className="text-primary fs-4" /></div><div><div className="stat-number-bureau">{totalCourriers}</div><div className="stat-label-bureau">Total Courriers</div></div></Card.Body></Card></Col>
                <Col md={3}><Card className="stat-card-bureau border-0 shadow-sm"><Card.Body className="d-flex align-items-center"><div className="rounded-circle bg-success bg-opacity-10 p-3 me-3"><FaEnvelope className="text-success fs-4" /></div><div><div className="stat-number-bureau">{courriersArrivee}</div><div className="stat-label-bureau">Courriers Arrivée</div></div></Card.Body></Card></Col>
                <Col md={3}><Card className="stat-card-bureau border-0 shadow-sm"><Card.Body className="d-flex align-items-center"><div className="rounded-circle bg-info bg-opacity-10 p-3 me-3"><FaEnvelope className="text-info fs-4" /></div><div><div className="stat-number-bureau">{courriersDepart}</div><div className="stat-label-bureau">Courriers Départ</div></div></Card.Body></Card></Col>
                <Col md={3}><Card className="stat-card-bureau border-0 shadow-sm"><Card.Body className="d-flex align-items-center"><div className="rounded-circle bg-warning bg-opacity-10 p-3 me-3"><FaCalendarAlt className="text-warning fs-4" /></div><div><div className="stat-number-bureau">{courriersMois}</div><div className="stat-label-bureau">Ce mois</div></div></Card.Body></Card></Col>
            </Row>

            {/* Filtres */}
            {showFilters && (
                <div className="filters-section mb-3">
                    <h5><FaFilter className="me-2" />Filtres de recherche</h5>
                    <Row>
                        <Col md={4}><Form.Group><Form.Label>Type</Form.Label><Form.Select value={filterType} onChange={e => setFilterType(e.target.value)}><option value="all">Tous</option><option value="arrivée">Arrivée</option><option value="départ">Départ</option></Form.Select></Form.Group></Col>
                        <Col md={4}><Form.Group><Form.Label>Date</Form.Label><Form.Control type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} /></Form.Group></Col>
                        <Col md={4}><Form.Group><Form.Label>Bureau affecté</Form.Label><Form.Select value={filterBureau} onChange={e => setFilterBureau(e.target.value)}><option value="all">Tous</option>{bureauxList.filter(b => b.value).map(b => <option key={b.value} value={b.value}>{b.label}</option>)}</Form.Select></Form.Group></Col>
                        <Col md={12} className="d-flex justify-content-end"><Button variant="outline-secondary" onClick={() => { setFilterType('all'); setFilterDate(''); setFilterBureau('all'); }}>Réinitialiser</Button></Col>
                    </Row>
                </div>
            )}

            {/* Tableau des courriers */}
            <Card className="bureau-ordre-card">
                <Card.Header><strong>📋 Liste des courriers</strong> <span className="text-muted ms-2">({filteredCourriers.length} courrier(s))</span></Card.Header>
                <Card.Body className="p-0">
                    <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
                        <Table hover>
                            <thead><tr><th>N°</th><th>Genre</th><th>Date</th><th>Adresse</th><th>Nature</th><th>Description</th><th>Bureau</th><th>Pièces</th><th>Actions</th></tr></thead>
                            <tbody>
                                {filteredCourriers.map(c => (
                                    <tr key={c.id}>
                                        <td><strong>{c.numero_courrier}</strong></td>
                                        <td><Badge className={c.genre === 'arrivée' ? 'badge-arrivee' : 'badge-depart'}>{c.genre === 'arrivée' ? '📥 Arrivée' : '📤 Départ'}</Badge></td>
                                        <td>{c.date_courrier ? new Date(c.date_courrier).toLocaleDateString() : '-'}</td>
                                        <td>{c.adresse_courrier || '-'}</td>
                                        <td><Badge bg="secondary">{c.nature || '-'}</Badge></td>
                                        <td>{c.description?.substring(0, 50)}</td>
                                        <td>{c.bureau_affecte ? <Badge bg="info">{bureauxList.find(b => b.value === c.bureau_affecte)?.label || c.bureau_affecte}</Badge> : <span className="text-muted">Non affecté</span>}</td>
                                        <td className="text-center">{c.pieces_jointes?.length ? <><FaPaperclip /> {c.pieces_jointes.length}</> : '-'}</td>
                                        <td className="text-nowrap">
                                            <Button variant="outline-primary" size="sm" onClick={() => handleViewDetails(c)}><FaEye /></Button>
                                            <Button variant="outline-success" size="sm" onClick={() => openAffectationModal(c)}><FaShareSquare /></Button>
                                            {canEdit && <><Button variant="outline-info" size="sm" onClick={() => handleEdit(c)}><FaEdit /></Button><Button variant="outline-danger" size="sm" onClick={() => handleDelete(c.id)}><FaTrash /></Button></>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </Table>
                    </div>
                </Card.Body>
            </Card>

            {/* Modal Affectation */}
            <Modal show={showAffectationModal} onHide={() => setShowAffectationModal(false)} centered>
                <Modal.Header closeButton className="bg-success text-white"><Modal.Title><FaShareSquare /> Affecter à un bureau</Modal.Title></Modal.Header>
                <Modal.Body>
                    {selectedCourrier && (
                        <>
                            <p><strong>Courrier N° :</strong> {selectedCourrier.numero_courrier}</p>
                            <Form.Select value={formData.bureau_affecte} onChange={e => setFormData({...formData, bureau_affecte: e.target.value})}>
                                {bureauxList.map(b => <option key={b.value} value={b.value}>{b.label || 'Aucun'}</option>)}
                            </Form.Select>
                        </>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowAffectationModal(false)}>Annuler</Button>
                    <Button variant="success" onClick={handleAffecter}>Affecter</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal Détail */}
            <Modal show={showDetailModal} onHide={() => setShowDetailModal(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-primary text-white"><Modal.Title><FaFileAlt /> Fiche Détaillée du Courrier</Modal.Title></Modal.Header>
                <Modal.Body className="p-0">
                    {selectedCourrier && (
                        <div className="p-4">
                            <div className="text-center mb-4 pb-3 border-bottom">
                                <h3 className="text-primary">📋 Fiche de Courrier</h3>
                                <p className="text-muted">Bureau d'Ordre - CFA Kairouan</p>
                                <Badge className={selectedCourrier.genre === 'arrivée' ? 'badge-arrivee fs-6' : 'badge-depart fs-6'} style={{ padding: '8px 20px' }}>
                                    {selectedCourrier.genre === 'arrivée' ? '📥 Courrier d\'Arrivée' : '📤 Courrier de Départ'}
                                </Badge>
                            </div>
                            <Card className="mb-3 border-0 shadow-sm">
                                <Card.Header className="bg-light border-0"><h5 className="mb-0 text-primary">📌 Informations Générales</h5></Card.Header>
                                <Card.Body>
                                    <Row><Col md={4} className="fw-bold">N° Courrier :</Col><Col md={8}>{selectedCourrier.numero_courrier || '-'}</Col></Row>
                                    <Row><Col md={4} className="fw-bold">Date :</Col><Col md={8}>{selectedCourrier.date_courrier ? new Date(selectedCourrier.date_courrier).toLocaleDateString() : '-'}</Col></Row>
                                    <Row><Col md={4} className="fw-bold">Bureau affecté :</Col><Col md={8}>{bureauxList.find(b => b.value === selectedCourrier.bureau_affecte)?.label || 'Non affecté'}</Col></Row>
                                </Card.Body>
                            </Card>
                            <Card className="mb-3 border-0 shadow-sm">
                                <Card.Header className="bg-light border-0"><h5 className="mb-0 text-primary">📍 Détails</h5></Card.Header>
                                <Card.Body>
                                    <Row><Col md={4} className="fw-bold">Adresse :</Col><Col md={8}>{selectedCourrier.adresse_courrier || '-'}</Col></Row>
                                    <Row><Col md={4} className="fw-bold">Nature :</Col><Col md={8}>{selectedCourrier.nature || '-'}</Col></Row>
                                    <Row><Col md={4} className="fw-bold">Description :</Col><Col md={8}>{selectedCourrier.description || '-'}</Col></Row>
                                </Card.Body>
                            </Card>
                            {selectedCourrier.pieces_jointes?.length > 0 && (
                                <Card className="mb-3 border-0 shadow-sm">
                                    <Card.Header className="bg-light border-0"><h5 className="mb-0 text-primary">📎 Pièces jointes</h5></Card.Header>
                                    <Card.Body>
                                        <ListGroup variant="flush">
                                            {selectedCourrier.pieces_jointes.map((file, idx) => (
                                                <ListGroup.Item key={idx} className="d-flex justify-content-between align-items-center">
                                                    <span><FaPaperclip className="me-2" />{file.split('/').pop()}</span>
                                                    <Button variant="outline-primary" size="sm" onClick={() => handleDownloadFile(file)}><FaDownload /> Télécharger</Button>
                                                </ListGroup.Item>
                                            ))}
                                        </ListGroup>
                                    </Card.Body>
                                </Card>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowDetailModal(false)}>Fermer</Button>
                    <Button variant="primary" onClick={handlePrintDetail}>Imprimer la fiche</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal création/édition */}
            {canEdit && (
                <Modal show={showModal} onHide={() => { setShowModal(false); resetForm(); }} size="lg" centered>
                    <Modal.Header closeButton className="bg-primary text-white"><Modal.Title>{editingCourrier ? '✏️ Modifier' : '📝 Nouveau courrier'}</Modal.Title></Modal.Header>
                    <Modal.Body>
                        <Form onSubmit={handleSubmit}>
                            <Row>
                                <Col md={6}><Form.Group><Form.Label>N° Courrier *</Form.Label><Form.Control value={formData.numero_courrier} onChange={e => setFormData({...formData, numero_courrier: e.target.value})} required /></Form.Group></Col>
                                <Col md={6}><Form.Group><Form.Label>Genre *</Form.Label><Form.Select value={formData.genre} onChange={e => setFormData({...formData, genre: e.target.value})}><option value="arrivée">Arrivée</option><option value="départ">Départ</option></Form.Select></Form.Group></Col>
                            </Row>
                            <Row>
                                <Col md={6}><Form.Group><Form.Label>Date *</Form.Label><Form.Control type="date" value={formData.date_courrier} onChange={e => setFormData({...formData, date_courrier: e.target.value})} required /></Form.Group></Col>
                                <Col md={6}><Form.Group><Form.Label>Nature *</Form.Label><Form.Control value={formData.nature} onChange={e => setFormData({...formData, nature: e.target.value})} required /></Form.Group></Col>
                            </Row>
                            <Form.Group><Form.Label>Adresse *</Form.Label><Form.Control value={formData.adresse_courrier} onChange={e => setFormData({...formData, adresse_courrier: e.target.value})} required /></Form.Group>
                            <Form.Group><Form.Label>Description</Form.Label><Form.Control as="textarea" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /></Form.Group>
                            <Form.Group><Form.Label>Bureau affecté (optionnel)</Form.Label><Form.Select value={formData.bureau_affecte} onChange={e => setFormData({...formData, bureau_affecte: e.target.value})}><option value="">Non affecté</option>{bureauxList.filter(b => b.value).map(b => <option key={b.value} value={b.value}>{b.label}</option>)}</Form.Select></Form.Group>
                            <Form.Group><Form.Label><FaPaperclip /> Pièces jointes</Form.Label><Form.Control type="file" multiple onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" /></Form.Group>
                            {editingCourrier && existingFiles.length > 0 && (
                                <div className="mt-2"><div className="small fw-bold">Fichiers actuels :</div><ul>{existingFiles.map((f, i) => (<li key={i}><FaPaperclip /> {f.split('/').pop()} <Button variant="outline-danger" size="sm" onClick={() => removeExistingFile(f)}>Retirer</Button></li>))}</ul></div>
                            )}
                            {selectedFiles.length > 0 && (
                                <div className="mt-2"><div className="small fw-bold">Nouveaux fichiers :</div><ul>{selectedFiles.map((f, i) => (<li key={i}>{f.name} <Button variant="outline-danger" size="sm" onClick={() => removeSelectedFile(i)}>Retirer</Button></li>))}</ul></div>
                            )}
                            <div className="d-flex justify-content-end gap-2 mt-3">
                                <Button variant="secondary" onClick={() => { setShowModal(false); resetForm(); }} disabled={isSubmitting}>Annuler</Button>
                                <Button variant="primary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Enregistrement...' : (editingCourrier ? 'Mettre à jour' : 'Enregistrer')}</Button>
                            </div>
                        </Form>
                    </Modal.Body>
                </Modal>
            )}

            {/* Modal Détail depuis notification */}
            <Modal show={showCourrierModal} onHide={() => setShowCourrierModal(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-info text-white"><Modal.Title><FaFileAlt /> Détail du courrier</Modal.Title></Modal.Header>
                <Modal.Body>
                    {selectedNotifCourrier && (
                        <div>
                            <Row><Col md={4} className="fw-bold">N° courrier :</Col><Col>{selectedNotifCourrier.numero_courrier}</Col></Row>
                            <Row><Col md={4} className="fw-bold">Genre :</Col><Col>{selectedNotifCourrier.genre === 'arrivée' ? '📥 Arrivée' : '📤 Départ'}</Col></Row>
                            <Row><Col md={4} className="fw-bold">Date :</Col><Col>{new Date(selectedNotifCourrier.date_courrier).toLocaleDateString()}</Col></Row>
                            <Row><Col md={4} className="fw-bold">Adresse :</Col><Col>{selectedNotifCourrier.adresse_courrier || '-'}</Col></Row>
                            <Row><Col md={4} className="fw-bold">Nature :</Col><Col>{selectedNotifCourrier.nature || '-'}</Col></Row>
                            <Row><Col md={4} className="fw-bold">Description :</Col><Col>{selectedNotifCourrier.description || '-'}</Col></Row>
                            <Row><Col md={4} className="fw-bold">Bureau affecté :</Col><Col>{selectedNotifCourrier.bureau_affecte || 'Non affecté'}</Col></Row>
                            {selectedNotifCourrier.pieces_jointes?.length > 0 && (
                                <Row><Col md={4} className="fw-bold">Pièces jointes :</Col><Col>{selectedNotifCourrier.pieces_jointes.map((f, i) => <div key={i}><Button variant="link" className="p-0 text-primary" onClick={() => handleDownloadFile(f)}>{f.split('/').pop()}</Button></div>)}</Col></Row>
                            )}
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer><Button variant="secondary" onClick={() => setShowCourrierModal(false)}>Fermer</Button></Modal.Footer>
            </Modal>
        </div>
    );
};

export default BureauOrdrePage;