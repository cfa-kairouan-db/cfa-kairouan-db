import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Card, Container, Alert, Badge, Row, Col, InputGroup } from 'react-bootstrap';
import { authService } from '../services/api';
import { useNotifications } from '../contexts/NotificationContext';
import './Pages.css';

const UserManagementPage = () => {
    const [users, setUsers] = useState([]);
    const [filteredUsers, setFilteredUsers] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [userToEdit, setUserToEdit] = useState(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchType, setSearchType] = useState('all');
    const [showNotificationPanel, setShowNotificationPanel] = useState(false);
    const [availableBureauxForCreation, setAvailableBureauxForCreation] = useState([]);

    const { notifications, unreadCount, removeNotification, clearNotifications } = useNotifications();

    const [formData, setFormData] = useState({
        nom: '',
        prenom: '',
        email: '',
        password: '',
        role: 'secretaire',
        bureau: 'bureau_ordre'
    });

    const [editFormData, setEditFormData] = useState({
        nom: '',
        prenom: '',
        email: '',
        role: 'secretaire',
        bureau: 'bureau_ordre'
    });

    const canChangeRoles = currentUser && currentUser.role === 'directeur';

    // Liste des rôles (sans conseiller)
    const rolesList = [
        { value: 'directeur', label: 'Directeur' },
        { value: 'responsable', label: 'Responsable' },
        { value: 'secretaire', label: 'Secrétaire' }
    ];

    // Liste complète des bureaux (sans reception)
    const allBureaux = [
        { value: 'bureau_ordre', label: 'Bureau d\'Ordre' },
        { value: 'developpement', label: 'Développement' },
        { value: 'apprentissage', label: 'Apprentissage' },
        { value: 'actions_speciales', label: 'Actions Spéciales' },
        { value: 'stages', label: 'Stages' },
        { value: 'magasin', label: 'Magasin' },
        { value: 'tous', label: 'Tous' }
    ];

    // Fonction pour obtenir les bureaux selon le rôle
    const getBureauxForRole = (role) => {
        switch(role) {
            case 'secretaire':
                return allBureaux.filter(b => b.value === 'bureau_ordre');
            case 'responsable':
                return allBureaux.filter(b => 
                    ['developpement', 'apprentissage', 'actions_speciales', 'stages', 'magasin'].includes(b.value)
                );
            case 'directeur':
                return allBureaux;
            default:
                return [];
        }
    };

    // Mise à jour des bureaux disponibles quand le rôle change dans le formulaire de création
    useEffect(() => {
        const bureaux = getBureauxForRole(formData.role);
        setAvailableBureauxForCreation(bureaux);
        if (!bureaux.some(b => b.value === formData.bureau) && bureaux.length > 0) {
            setFormData(prev => ({ ...prev, bureau: bureaux[0].value }));
        }
    }, [formData.role]);

    useEffect(() => {
        fetchUsers();
        const user = JSON.parse(localStorage.getItem('user'));
        setCurrentUser(user);
    }, []);

    useEffect(() => {
        filterUsers();
    }, [searchTerm, searchType, users]);

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const response = await fetch('http://localhost:5001/api/auth/users', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const data = await response.json();
            if (response.ok) {
                setUsers(data);
                setFilteredUsers(data);
                setError('');
            } else {
                setError(data.error || 'Erreur lors du chargement des utilisateurs');
            }
        } catch (error) {
            console.error('Fetch users error:', error);
            setError('Erreur de connexion au serveur');
        } finally {
            setLoading(false);
        }
    };

    const filterUsers = () => {
        if (!searchTerm.trim()) {
            setFilteredUsers(users);
            return;
        }

        const searchTermLower = searchTerm.toLowerCase().trim();
        
        let filtered = users.filter(user => {
            switch(searchType) {
                case 'nom':
                    return (user.nom && user.nom.toLowerCase().includes(searchTermLower)) ||
                           (user.prenom && user.prenom.toLowerCase().includes(searchTermLower));
                case 'bureau':
                    return user.bureau && getBureauLabel(user.bureau).toLowerCase().includes(searchTermLower);
                case 'status':
                    const statusLabel = user.status === 'actif' ? 'actif' : 'inactif';
                    return statusLabel.includes(searchTermLower);
                case 'all':
                default:
                    return (user.nom && user.nom.toLowerCase().includes(searchTermLower)) ||
                           (user.prenom && user.prenom.toLowerCase().includes(searchTermLower)) ||
                           (user.email && user.email.toLowerCase().includes(searchTermLower)) ||
                           (user.bureau && getBureauLabel(user.bureau).toLowerCase().includes(searchTermLower)) ||
                           (user.status === 'actif' && 'actif'.includes(searchTermLower)) ||
                           (user.status === 'inactif' && 'inactif'.includes(searchTermLower));
            }
        });
        
        setFilteredUsers(filtered);
    };

    const resetSearch = () => {
        setSearchTerm('');
        setSearchType('all');
        setFilteredUsers(users);
    };

    const toggleUserStatus = async (userId, currentStatus) => {
        const newStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
        const action = newStatus === 'actif' ? 'activer' : 'désactiver';
        
        if (window.confirm(`Êtes-vous sûr de vouloir ${action} cet utilisateur ?`)) {
            try {
                const response = await fetch(`http://localhost:5001/api/auth/users/${userId}/status`, {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({ status: newStatus })
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    setSuccess(`Compte ${action} avec succès`);
                    fetchUsers();
                    setTimeout(() => setSuccess(''), 3000);
                } else {
                    setError(data.error || `Erreur lors de la ${action} du compte`);
                    setTimeout(() => setError(''), 3000);
                }
            } catch (error) {
                console.error('Toggle status error:', error);
                setError('Erreur de connexion au serveur');
                setTimeout(() => setError(''), 3000);
            }
        }
    };

    const openEditModal = (user) => {
        setUserToEdit(user);
        setEditFormData({
            nom: user.nom || '',
            prenom: user.prenom || '',
            email: user.email || '',
            role: user.role || 'secretaire',
            bureau: user.bureau || 'bureau_ordre'
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            const response = await fetch(`http://localhost:5001/api/auth/users/${userToEdit.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(editFormData)
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess(`Utilisateur ${editFormData.nom} ${editFormData.prenom} modifié avec succès`);
                setShowEditModal(false);
                setUserToEdit(null);
                fetchUsers();
                
                if (userToEdit.id === currentUser?.id) {
                    const updatedUser = { ...currentUser, ...editFormData };
                    localStorage.setItem('user', JSON.stringify(updatedUser));
                    setCurrentUser(updatedUser);
                }
                
                setTimeout(() => setSuccess(''), 3000);
            } else {
                setError(data.error || 'Erreur lors de la modification');
                setTimeout(() => setError(''), 3000);
            }
        } catch (error) {
            console.error('Edit user error:', error);
            setError('Erreur de connexion au serveur');
            setTimeout(() => setError(''), 3000);
        } finally {
            setLoading(false);
        }
    };

    const deleteUser = async () => {
        if (!userToDelete) return;
        
        try {
            const response = await fetch(`http://localhost:5001/api/auth/users/${userToDelete.id}`, {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            
            const data = await response.json();
            
            if (response.ok) {
                setSuccess(`Utilisateur ${userToDelete.nom} ${userToDelete.prenom} supprimé avec succès`);
                setShowDeleteModal(false);
                setUserToDelete(null);
                fetchUsers();
                setTimeout(() => setSuccess(''), 3000);
            } else {
                setError(data.error || 'Erreur lors de la suppression');
                setTimeout(() => setError(''), 3000);
            }
        } catch (error) {
            console.error('Delete user error:', error);
            setError('Erreur de connexion au serveur');
            setTimeout(() => setError(''), 3000);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        if (formData.password.length < 6) {
            setError('Le mot de passe doit contenir au moins 6 caractères');
            setLoading(false);
            return;
        }

        try {
            await authService.register(formData);
            setSuccess('Utilisateur créé avec succès. Le compte est inactif par défaut.');
            setShowModal(false);
            resetForm();
            fetchUsers();
            setTimeout(() => setSuccess(''), 3000);
        } catch (error) {
            setError(error.response?.data?.error || 'Erreur lors de la création de l\'utilisateur');
            setTimeout(() => setError(''), 3000);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            nom: '',
            prenom: '',
            email: '',
            password: '',
            role: 'secretaire',
            bureau: 'bureau_ordre'
        });
    };

    const getRoleLabel = (role) => {
        const labels = {
            'directeur': 'Directeur',
            'responsable': 'Responsable',
            'secretaire': 'Secrétaire'
        };
        return labels[role] || role;
    };

    const getRoleColor = (role) => {
        const colors = {
            'directeur': 'danger',
            'responsable': 'primary',
            'secretaire': 'info'
        };
        return colors[role] || 'secondary';
    };

    const getBureauLabel = (bureau) => {
        const labels = {
            'bureau_ordre': 'Bureau d\'Ordre',
            'developpement': 'Développement',
            'apprentissage': 'Apprentissage',
            'actions_speciales': 'Actions Spéciales',
            'stages': 'Stages',
            'magasin': 'Magasin',
            'tous': 'Tous'
        };
        return labels[bureau] || bureau;
    };

    const getStatusBadge = (status) => {
        if (status === 'actif') {
            return <Badge bg="success">✅ Actif</Badge>;
        } else if (status === 'inactif') {
            return <Badge bg="warning" text="dark">⏳ Inactif</Badge>;
        }
        return <Badge bg="secondary">❓ Inconnu</Badge>;
    };

    if (!currentUser || currentUser.role !== 'directeur') {
        return (
            <Container className="d-flex justify-content-center align-items-center min-vh-100">
                <Card className="text-center p-5 shadow">
                    <Card.Body>
                        <h3 className="text-danger">⛔ Accès Non Autorisé</h3>
                        <p>Seul le directeur peut accéder à la gestion des utilisateurs.</p>
                        <Button variant="primary" onClick={() => window.location.href = '/'}>
                            Retour au Dashboard
                        </Button>
                    </Card.Body>
                </Card>
            </Container>
        );
    }

    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.status === 'actif').length;
    const inactiveUsers = users.filter(u => u.status === 'inactif').length;
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const pendingUsers = users.filter(u => {
        const createdDate = new Date(u.created_at);
        return u.status === 'inactif' && createdDate >= sevenDaysAgo;
    }).length;

    const tableContainerStyle = {
        maxHeight: '600px',
        overflowY: 'auto',
        overflowX: 'auto',
        border: '1px solid #dee2e6',
        borderRadius: '0.375rem'
    };

    const stickyHeaderStyle = {
        position: 'sticky',
        top: 0,
        backgroundColor: 'white',
        zIndex: 1,
        boxShadow: '0 2px 2px -1px rgba(0,0,0,0.1)'
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>👥 Gestion des Utilisateurs</h2>
                <div className="page-actions">
                    {unreadCount > 0 && (
                        <Button 
                            variant="warning" 
                            className="position-relative me-2"
                            onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                        >
                            🔔 Notifications
                            <Badge 
                                pill 
                                bg="danger" 
                                className="position-absolute top-0 start-100 translate-middle"
                            >
                                {unreadCount}
                            </Badge>
                        </Button>
                    )}
                    <Button variant="primary" onClick={() => setShowModal(true)}>
                        + Nouvel Utilisateur
                    </Button>
                </div>
            </div>

            {showNotificationPanel && notifications.length > 0 && (
                <Card className="mb-4 shadow-sm border-warning">
                    <Card.Header className="bg-warning text-dark d-flex justify-content-between align-items-center">
                        <span>📨 Notifications récentes ({unreadCount} non lues)</span>
                        <Button variant="link" size="sm" onClick={clearNotifications} className="text-dark">
                            Tout effacer
                        </Button>
                    </Card.Header>
                    <Card.Body style={{ maxHeight: '300px', overflowY: 'auto' }}>
                        {notifications.map((notif, index) => (
                            <div key={index} className="border-bottom pb-2 mb-2">
                                <div className="fw-bold">{notif.title}</div>
                                <div className="small text-muted">{notif.message}</div>
                                <div className="small text-muted">{new Date(notif.timestamp).toLocaleString()}</div>
                                <Button 
                                    variant="link" 
                                    size="sm" 
                                    className="p-0 mt-1"
                                    onClick={() => {
                                        setShowNotificationPanel(false);
                                        window.location.href = '/utilisateurs';
                                    }}
                                >
                                    👥 Voir et activer
                                </Button>
                                <Button 
                                    variant="link" 
                                    size="sm" 
                                    className="p-0 mt-1 ms-2 text-danger"
                                    onClick={() => removeNotification(index)}
                                >
                                    Supprimer
                                </Button>
                            </div>
                        ))}
                    </Card.Body>
                </Card>
            )}

            {error && <Alert variant="danger" dismissible onClose={() => setError('')}>{error}</Alert>}
            {success && <Alert variant="success" dismissible onClose={() => setSuccess('')}>{success}</Alert>}

            <div className="row mb-4">
                <div className="col-md-3">
                    <Card className="text-center bg-primary text-white shadow-sm h-100">
                        <Card.Body>
                            <h5>Total Utilisateurs</h5>
                            <h2 className="display-4">{totalUsers}</h2>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="text-center bg-success text-white shadow-sm h-100">
                        <Card.Body>
                            <h5>Comptes Actifs</h5>
                            <h2 className="display-4">{activeUsers}</h2>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="text-center bg-warning text-dark shadow-sm h-100">
                        <Card.Body>
                            <h5>Comptes Inactifs</h5>
                            <h2 className="display-4">{inactiveUsers}</h2>
                        </Card.Body>
                    </Card>
                </div>
                <div className="col-md-3">
                    <Card className="text-center bg-info text-white shadow-sm h-100">
                        <Card.Body>
                            <h5>🆕 Nouvelles inscriptions</h5>
                            <h2 className="display-4">{pendingUsers}</h2>
                            <small>7 derniers jours (en attente)</small>
                        </Card.Body>
                    </Card>
                </div>
            </div>

            <Card className="shadow mb-4">
                <Card.Body>
                    <h5 className="mb-3">🔍 Rechercher des utilisateurs</h5>
                    <Row>
                        <Col md={4}>
                            <Form.Group className="mb-2">
                                <Form.Label>Rechercher par :</Form.Label>
                                <Form.Select 
                                    value={searchType} 
                                    onChange={(e) => setSearchType(e.target.value)}
                                >
                                    <option value="all">Tous les champs</option>
                                    <option value="nom">Nom / Prénom</option>
                                    <option value="bureau">Bureau</option>
                                    <option value="status">Statut</option>
                                </Form.Select>
                            </Form.Group>
                        </Col>
                        <Col md={6}>
                            <Form.Group className="mb-2">
                                <Form.Label>Terme de recherche :</Form.Label>
                                <InputGroup>
                                    <Form.Control
                                        type="text"
                                        placeholder={
                                            searchType === 'nom' ? "Entrez un nom ou prénom..." :
                                            searchType === 'bureau' ? "Entrez un nom de bureau..." :
                                            searchType === 'status' ? "Entrez 'actif' ou 'inactif'..." :
                                            "Rechercher par nom, bureau ou statut..."
                                        }
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                    {searchTerm && (
                                        <Button variant="outline-secondary" onClick={resetSearch}>
                                            ✖
                                        </Button>
                                    )}
                                </InputGroup>
                            </Form.Group>
                        </Col>
                        <Col md={2} className="d-flex align-items-end">
                            <Button variant="outline-secondary" onClick={resetSearch} className="w-100">
                                Réinitialiser
                            </Button>
                        </Col>
                    </Row>
                    {searchTerm && (
                        <div className="mt-2 text-muted">
                            <small>
                                {filteredUsers.length} résultat(s) trouvé(s) sur {users.length} utilisateur(s)
                            </small>
                        </div>
                    )}
                </Card.Body>
            </Card>

            <Card className="shadow">
                <Card.Body>
                    {loading && users.length === 0 ? (
                        <div className="text-center p-5">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Chargement...</span>
                            </div>
                            <p className="mt-2">Chargement des utilisateurs...</p>
                        </div>
                    ) : (
                        <div style={tableContainerStyle}>
                            <Table striped bordered hover className="mb-0" style={{ minWidth: '1200px' }}>
                                <thead style={stickyHeaderStyle}>
                                    <tr>
                                        <th style={{ minWidth: '60px' }}>ID</th>
                                        <th style={{ minWidth: '130px' }}>Nom</th>
                                        <th style={{ minWidth: '130px' }}>Prénom</th>
                                        <th style={{ minWidth: '250px' }}>Email</th>
                                        <th style={{ minWidth: '120px' }}>Rôle</th>
                                        <th style={{ minWidth: '160px' }}>Bureau</th>
                                        <th style={{ minWidth: '110px' }}>Statut</th>
                                        <th style={{ minWidth: '130px' }}>Date de création</th>
                                        <th style={{ minWidth: '280px' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredUsers.length === 0 ? (
                                        <tr>
                                            <td colSpan="9" className="text-center py-5">
                                                {searchTerm ? (
                                                    <>
                                                        <p className="mb-2">🔍 Aucun utilisateur ne correspond à votre recherche</p>
                                                        <Button variant="link" onClick={resetSearch}>
                                                            Effacer la recherche
                                                        </Button>
                                                    </>
                                                ) : (
                                                    'Aucun utilisateur trouvé'
                                                )}
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredUsers.map(user => (
                                            <tr key={user.id}>
                                                <td>{user.id}</td>
                                                <td><strong>{user.nom || '-'}</strong></td>
                                                <td>{user.prenom || '-'}</td>
                                                <td>{user.email}</td>
                                                <td>
                                                    <Badge bg={getRoleColor(user.role)}>
                                                        {getRoleLabel(user.role)}
                                                    </Badge>
                                                </td>
                                                <td>{getBureauLabel(user.bureau)}</td>
                                                <td>{getStatusBadge(user.status)}</td>
                                                <td>{new Date(user.created_at).toLocaleDateString('fr-FR')}</td>
                                                <td style={{ whiteSpace: 'nowrap' }}>
                                                    <Button 
                                                        variant="info" 
                                                        size="sm"
                                                        onClick={() => openEditModal(user)}
                                                        title="Modifier l'utilisateur"
                                                        className="me-2"
                                                    >
                                                        ✏️ Modifier
                                                    </Button>
                                                    
                                                    {user.status === 'actif' ? (
                                                        <Button 
                                                            variant="warning" 
                                                            size="sm"
                                                            onClick={() => toggleUserStatus(user.id, user.status)}
                                                            title="Désactiver le compte"
                                                            className="me-2"
                                                        >
                                                            🔒 Désactiver
                                                        </Button>
                                                    ) : (
                                                        <Button 
                                                            variant="success" 
                                                            size="sm"
                                                            onClick={() => toggleUserStatus(user.id, user.status)}
                                                            title="Activer le compte"
                                                            className="me-2"
                                                        >
                                                            ✅ Activer
                                                        </Button>
                                                    )}
                                                    
                                                    {user.id !== currentUser?.id && (
                                                        <Button 
                                                            variant="danger" 
                                                            size="sm"
                                                            onClick={() => {
                                                                setUserToDelete(user);
                                                                setShowDeleteModal(true);
                                                            }}
                                                            title="Supprimer l'utilisateur"
                                                        >
                                                            🗑️ Supprimer
                                                        </Button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </Table>
                        </div>
                    )}
                    {filteredUsers.length > 0 && (
                        <div className="mt-3 text-muted small">
                            Affichage de {filteredUsers.length} utilisateur(s) sur {users.length} au total
                        </div>
                    )}
                </Card.Body>
            </Card>

            {/* Modal de création d'utilisateur (adapté) */}
            <Modal show={showModal} onHide={() => {setShowModal(false); resetForm(); setError('');}} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>➕ Créer un Nouvel Utilisateur</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleSubmit}>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Nom *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.nom}
                                        onChange={(e) => setFormData({...formData, nom: e.target.value})}
                                        required
                                        disabled={loading}
                                        placeholder="Dupont"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Prénom *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.prenom}
                                        onChange={(e) => setFormData({...formData, prenom: e.target.value})}
                                        required
                                        disabled={loading}
                                        placeholder="Jean"
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Email *</Form.Label>
                            <Form.Control
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                required
                                disabled={loading}
                                placeholder="jean.dupont@cfa-kairouan.tn"
                            />
                            <Form.Text className="text-muted">
                                L'email sera utilisé pour la connexion
                            </Form.Text>
                        </Form.Group>

                        <Form.Group className="mb-3">
                            <Form.Label>Mot de passe *</Form.Label>
                            <Form.Control
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({...formData, password: e.target.value})}
                                required
                                disabled={loading}
                                placeholder="Minimum 6 caractères"
                            />
                            <Form.Text className="text-muted">
                                Le mot de passe doit contenir au moins 6 caractères
                            </Form.Text>
                        </Form.Group>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Rôle *</Form.Label>
                                    <Form.Select
                                        value={formData.role}
                                        onChange={(e) => setFormData({...formData, role: e.target.value})}
                                        required
                                        disabled={loading || !canChangeRoles}
                                    >
                                        {rolesList.map(role => (
                                            <option key={role.value} value={role.value}>{role.label}</option>
                                        ))}
                                    </Form.Select>
                                    {!canChangeRoles && (
                                        <Form.Text className="text-muted">
                                            Seul le directeur peut modifier les rôles
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bureau *</Form.Label>
                                    <Form.Select
                                        value={formData.bureau}
                                        onChange={(e) => setFormData({...formData, bureau: e.target.value})}
                                        disabled={loading || !canChangeRoles || availableBureauxForCreation.length === 0}
                                    >
                                        {availableBureauxForCreation.map(bureau => (
                                            <option key={bureau.value} value={bureau.value}>{bureau.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <Alert variant="info" className="mt-3">
                            <small>
                                ℹ️ Le compte sera créé avec le statut <strong>"Inactif"</strong>. 
                                Le directeur devra l'activer manuellement depuis cette page.
                            </small>
                        </Alert>

                        <div className="d-flex justify-content-end mt-3">
                            <Button variant="secondary" className="me-2" onClick={() => {setShowModal(false); resetForm(); setError('');}} disabled={loading}>
                                Annuler
                            </Button>
                            <Button variant="primary" type="submit" disabled={loading}>
                                {loading ? 'Création en cours...' : 'Créer l\'utilisateur'}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            {/* Modal de modification d'utilisateur (adapté) */}
            <Modal show={showEditModal} onHide={() => {setShowEditModal(false); setUserToEdit(null); setError('');}} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>✏️ Modifier l'utilisateur</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form onSubmit={handleEditSubmit}>
                        <Alert variant="info" className="mb-3">
                            <small>
                                ℹ️ Modification des informations pour : <strong>{userToEdit?.nom} {userToEdit?.prenom}</strong>
                            </small>
                        </Alert>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Nom *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={editFormData.nom}
                                        onChange={(e) => setEditFormData({...editFormData, nom: e.target.value})}
                                        required
                                        disabled={loading}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Prénom *</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={editFormData.prenom}
                                        onChange={(e) => setEditFormData({...editFormData, prenom: e.target.value})}
                                        required
                                        disabled={loading}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Email *</Form.Label>
                            <Form.Control
                                type="email"
                                value={editFormData.email}
                                onChange={(e) => setEditFormData({...editFormData, email: e.target.value})}
                                required
                                disabled={loading}
                            />
                            <Form.Text className="text-muted">
                                L'email doit être au format @cfa-kairouan.tn
                            </Form.Text>
                        </Form.Group>

                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Rôle *</Form.Label>
                                    <Form.Select
                                        value={editFormData.role}
                                        onChange={(e) => setEditFormData({...editFormData, role: e.target.value})}
                                        required
                                        disabled={loading || !canChangeRoles || userToEdit?.id === currentUser?.id}
                                    >
                                        {rolesList.map(role => (
                                            <option key={role.value} value={role.value}>{role.label}</option>
                                        ))}
                                    </Form.Select>
                                    {userToEdit?.id === currentUser?.id && (
                                        <Form.Text className="text-muted text-warning">
                                            ⚠️ Vous ne pouvez pas modifier votre propre rôle
                                        </Form.Text>
                                    )}
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Bureau *</Form.Label>
                                    <Form.Select
                                        value={editFormData.bureau}
                                        onChange={(e) => setEditFormData({...editFormData, bureau: e.target.value})}
                                        disabled={loading || !canChangeRoles}
                                    >
                                        {getBureauxForRole(editFormData.role).map(bureau => (
                                            <option key={bureau.value} value={bureau.value}>{bureau.label}</option>
                                        ))}
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                        </Row>

                        <div className="d-flex justify-content-end mt-3">
                            <Button variant="secondary" className="me-2" onClick={() => {setShowEditModal(false); setUserToEdit(null); setError('');}} disabled={loading}>
                                Annuler
                            </Button>
                            <Button variant="primary" type="submit" disabled={loading}>
                                {loading ? 'Enregistrement...' : '💾 Enregistrer les modifications'}
                            </Button>
                        </div>
                    </Form>
                </Modal.Body>
            </Modal>

            <Modal show={showDeleteModal} onHide={() => {setShowDeleteModal(false); setUserToDelete(null);}}>
                <Modal.Header closeButton>
                    <Modal.Title>🗑️ Confirmer la suppression</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <p>Êtes-vous sûr de vouloir supprimer l'utilisateur :</p>
                    <div className="bg-light p-3 rounded mb-3">
                        <strong>Nom :</strong> {userToDelete?.nom} {userToDelete?.prenom}<br />
                        <strong>Email :</strong> {userToDelete?.email}<br />
                        <strong>Rôle :</strong> {getRoleLabel(userToDelete?.role)}<br />
                        <strong>Bureau :</strong> {getBureauLabel(userToDelete?.bureau)}
                    </div>
                    <Alert variant="danger">
                        ⚠️ <strong>Attention :</strong> Cette action est irréversible. Toutes les données associées à cet utilisateur seront supprimées.
                    </Alert>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => {setShowDeleteModal(false); setUserToDelete(null);}}>
                        Annuler
                    </Button>
                    <Button variant="danger" onClick={deleteUser}>
                        🗑️ Supprimer définitivement
                    </Button>
                </Modal.Footer>
            </Modal>
        </div>
    );
};

export default UserManagementPage;