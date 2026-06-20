import React, { useState, useEffect } from 'react';
import { Tabs, Tab, Button, Row, Col, Card, Dropdown, Modal } from 'react-bootstrap';
import { FaBox, FaTruck, FaClipboardList, FaChartLine, FaRobot, FaExclamationTriangle, FaBell, FaCheckDouble, FaFileAlt, FaDownload } from 'react-icons/fa';
import api from '../services/api';
import { bureauOrdreService } from '../services/api';
import ProduitsList from '../composantsMagasin/ProduitsList';
import FournisseursList from '../composantsMagasin/FournisseursList';
import CommandesList from '../composantsMagasin/CommandesList';
import ReceptionsList from '../composantsMagasin/ReceptionsList';
import SortiesList from '../composantsMagasin/SortiesList';
import ReapprovisionnementIA from '../composantsMagasin/ReapprovisionnementIA';
import './Magasin.css';

const MagasinPage = () => {
    const [activeTab, setActiveTab] = useState('produits');
    const [stats, setStats] = useState({ totalProduits: 0, alertesCount: 0, commandesEnCours: 0 });
    
    // États pour les notifications
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [showCourrierModal, setShowCourrierModal] = useState(false);
    const [selectedCourrier, setSelectedCourrier] = useState(null);
    
    // État pour la modale IA
    const [showIAModal, setShowIAModal] = useState(false);
    const [iaKey, setIaKey] = useState(0);          // Force rechargement du composant IA
    const [commandesKey, setCommandesKey] = useState(0); // Force rechargement de CommandesList

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const role = (user.role || '').toLowerCase();
    const bureau = (user.bureau || '').toLowerCase();
    
    console.log('📋 Utilisateur connecté (Magasin) :', user.role, user.bureau);
    
    const isResponsableMagasin = (role === 'responsable' && bureau === 'magasin');
    const isAdmin = (role === 'admin');
    const isDirecteur = (role === 'directeur' && bureau === 'tous les bureaux');
    
    const canViewIA = isResponsableMagasin || isAdmin || isDirecteur;
    const canCreateCommandes = isResponsableMagasin;
    const canEdit = isResponsableMagasin || isAdmin;
    const isAgent = user.role === 'agent' || canEdit;

    console.log('🔐 Droits : canViewIA =', canViewIA, '| canCreateCommandes =', canCreateCommandes);

    const fetchStats = async () => {
        try {
            const [produits, commandes] = await Promise.all([
                api.get('/magasin/produits'),
                api.get('/magasin/commandes')
            ]);
            const alertesCount = produits.data.filter(p => p.stock_actuel <= p.seuil_alerte).length;
            setStats({
                totalProduits: produits.data.length,
                alertesCount,
                commandesEnCours: commandes.data.filter(c => c.statut !== 'recu' && c.statut !== 'annule').length
            });
        } catch (error) {
            console.error(error);
        }
    };

    // Fonction globale pour rafraîchir toutes les données dépendantes
    const refreshAll = () => {
        fetchStats();                           // met à jour les cartes statistiques
        setIaKey(prev => prev + 1);             // force rechargement du composant IA
        setCommandesKey(prev => prev + 1);      // force rechargement de CommandesList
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

    // Ouvrir la modale IA et forcer un rechargement (si on le souhaite)
    const openIAModal = () => {
        setIaKey(prev => prev + 1);
        setShowIAModal(true);
    };

    useEffect(() => {
        fetchStats();
        fetchNotifications();
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="page-container">
            <div className="page-header d-flex justify-content-between align-items-center flex-wrap">
                <div>
                    <h2>🏬 Gestion de Magasin</h2>
                    <p className="text-muted mb-0">Stocks, commandes, réceptions, sorties et réapprovisionnement intelligent</p>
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
                    {canViewIA && (
                        <Button variant="info" onClick={openIAModal} className="ms-2">
                            <FaRobot className="me-1" /> Analyse IA
                        </Button>
                    )}
                </div>
            </div>

            <Row className="mb-4 g-3">
                <Col md={3}>
                    <Card className="stat-card-bureau">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-primary bg-opacity-10 p-3 me-3"><FaBox className="text-primary fs-4" /></div>
                            <div><div className="stat-number-bureau">{stats.totalProduits}</div><div className="stat-label-bureau">Produits</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-warning bg-opacity-10 p-3 me-3"><FaExclamationTriangle className="text-warning fs-4" /></div>
                            <div><div className="stat-number-bureau">{stats.alertesCount}</div><div className="stat-label-bureau">Alertes stock</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-success bg-opacity-10 p-3 me-3"><FaTruck className="text-success fs-4" /></div>
                            <div><div className="stat-number-bureau">{stats.commandesEnCours}</div><div className="stat-label-bureau">Commandes en cours</div></div>
                        </Card.Body>
                    </Card>
                </Col>
                <Col md={3}>
                    <Card className="stat-card-bureau">
                        <Card.Body className="d-flex align-items-center">
                            <div className="rounded-circle bg-info bg-opacity-10 p-3 me-3"><FaRobot className="text-info fs-4" /></div>
                            <div><div className="stat-number-bureau">IA</div><div className="stat-label-bureau">Réapprovisionnement</div></div>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>

            {/* Modal IA */}
            <Modal show={showIAModal} onHide={() => setShowIAModal(false)} size="xl" centered>
                <Modal.Body className="p-0">
                    <div className="p-3">
                        <ReapprovisionnementIA 
                            key={iaKey}
                            onRefresh={refreshAll}    // ← rafraîchit tout après création IA
                            canCreate={canCreateCommandes}
                        />
                    </div>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowIAModal(false)}>Fermer</Button>
                </Modal.Footer>
            </Modal>

            <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
                <Tab eventKey="produits" title="📦 Produits" />
                <Tab eventKey="fournisseurs" title="🏭 Fournisseurs" />
                <Tab eventKey="commandes" title="📋 Commandes" />
                <Tab eventKey="receptions" title="📥 Réceptions" />
                <Tab eventKey="sorties" title="📤 Bons de sortie" />
            </Tabs>

            {activeTab === 'produits' && <ProduitsList canEdit={canEdit} onRefresh={refreshAll} />}
            {activeTab === 'fournisseurs' && <FournisseursList canEdit={canEdit} />}
            {activeTab === 'commandes' && (
                <CommandesList 
                    key={commandesKey}          // ← force le rechargement du composant après création IA
                    canEdit={canEdit} 
                    onRefresh={refreshAll}
                />
            )}
            {activeTab === 'receptions' && <ReceptionsList canEdit={canEdit} onRefresh={refreshAll} />}
            {activeTab === 'sorties' && <SortiesList canEdit={canEdit || isAgent} onRefresh={refreshAll} />}

            {/* Modal Détail Courrier (depuis notification) */}
            <Modal show={showCourrierModal} onHide={() => setShowCourrierModal(false)} size="lg" centered>
                <Modal.Header closeButton className="bg-info text-white">
                    <Modal.Title><FaFileAlt className="me-2" />Détail du courrier</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedCourrier && (
                        <div>
                            <div className="mb-2"><strong>N° courrier :</strong> {selectedCourrier.numero_courrier}</div>
                            <div className="mb-2"><strong>Genre :</strong> {selectedCourrier.genre === 'arrivée' ? '📥 Arrivée' : '📤 Départ'}</div>
                            <div className="mb-2"><strong>Date :</strong> {new Date(selectedCourrier.date_courrier).toLocaleDateString()}</div>
                            <div className="mb-2"><strong>Adresse :</strong> {selectedCourrier.adresse_courrier || '-'}</div>
                            <div className="mb-2"><strong>Nature :</strong> {selectedCourrier.nature || '-'}</div>
                            <div className="mb-2"><strong>Description :</strong> {selectedCourrier.description || '-'}</div>
                            <div className="mb-2"><strong>Bureau affecté :</strong> {selectedCourrier.bureau_affecte || 'Non affecté'}</div>
                            {selectedCourrier.pieces_jointes && selectedCourrier.pieces_jointes.length > 0 && (
                                <>
                                    <div className="mb-2"><strong>Pièces jointes :</strong></div>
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
                                </>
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

export default MagasinPage;