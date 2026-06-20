import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Container, Alert, Row, Col, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import './Pages.css';

const ProfilePage = () => {
    const [profile, setProfile] = useState({
        id: '',
        nom: '',
        prenom: '',
        email: '',
        role: '',
        bureau: '',
        status: '',
        created_at: '',
        last_login: '',
        date_creation_formatee: '',
        dernier_connexion_formatee: ''
    });
    
    const [editMode, setEditMode] = useState(false);
    const [editedProfile, setEditedProfile] = useState({
        nom: '',
        prenom: '',
        email: ''
    });
    
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    
    const [loading, setLoading] = useState(false);
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    
    const navigate = useNavigate();

    // Mapping des rôles pour affichage
    const roleLabels = {
        'directeur': { label: 'Directeur', color: 'danger', icon: '👨‍💼' },
        'responsable': { label: 'Responsable', color: 'primary', icon: '👔' },
        'secretaire': { label: 'Secrétaire', color: 'info', icon: '📝' },
        'conseiller': { label: 'Conseiller', color: 'success', icon: '💡' }
    };

    // Mapping des bureaux pour affichage
    const bureauLabels = {
        'bureau_ordre': { label: 'Bureau d\'Ordre', icon: '📋' },
        'reception': { label: 'Réception', icon: '🏢' },
        'developpement': { label: 'Développement', icon: '💻' },
        'apprentissage': { label: 'Apprentissage', icon: '📚' },
        'actions_speciales': { label: 'Actions Spéciales', icon: '⭐' },
        'stages': { label: 'Stages', icon: '🎓' },
        'magasin': { label: 'Magasin', icon: '📦' },
        'tous': { label: 'Tous les bureaux', icon: '🌐' }
    };

    // Récupérer les informations de l'utilisateur connecté
    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const response = await fetch('http://localhost:5001/api/auth/profile', {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            const data = await response.json();
            if (response.ok) {
                setProfile(data);
                setEditedProfile({
                    nom: data.nom || '',
                    prenom: data.prenom || '',
                    email: data.email || ''
                });
            } else {
                setError(data.error || 'Erreur lors du chargement du profil');
            }
        } catch (error) {
            setError('Erreur de connexion au serveur');
        }
    };

    // Mettre à jour le profil
    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');

        try {
            const response = await fetch('http://localhost:5001/api/auth/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify(editedProfile)
            });

            const data = await response.json();

            if (response.ok) {
                setSuccess('Profil mis à jour avec succès');
                setProfile({
                    ...profile,
                    nom: editedProfile.nom,
                    prenom: editedProfile.prenom,
                    email: editedProfile.email
                });
                setEditMode(false);
                
                // Mettre à jour les infos dans localStorage
                const user = JSON.parse(localStorage.getItem('user'));
                user.nom = editedProfile.nom;
                user.prenom = editedProfile.prenom;
                user.email = editedProfile.email;
                localStorage.setItem('user', JSON.stringify(user));
                
                setTimeout(() => setSuccess(''), 3000);
            } else {
                setError(data.error || 'Erreur lors de la mise à jour');
            }
        } catch (error) {
            setError('Erreur de connexion au serveur');
        } finally {
            setLoading(false);
        }
    };

    // Changer le mot de passe
    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        setPasswordError('');
        setPasswordSuccess('');
        
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setPasswordError('Les nouveaux mots de passe ne correspondent pas');
            return;
        }
        
        if (passwordData.newPassword.length < 6) {
            setPasswordError('Le mot de passe doit contenir au moins 6 caractères');
            return;
        }
        
        setPasswordLoading(true);

        try {
            const response = await fetch('http://localhost:5001/api/auth/change-password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify({
                    currentPassword: passwordData.currentPassword,
                    newPassword: passwordData.newPassword
                })
            });

            const data = await response.json();

            if (response.ok) {
                setPasswordSuccess('Mot de passe changé avec succès');
                setPasswordData({
                    currentPassword: '',
                    newPassword: '',
                    confirmPassword: ''
                });
                setTimeout(() => setPasswordSuccess(''), 3000);
            } else {
                setPasswordError(data.error || 'Erreur lors du changement de mot de passe');
            }
        } catch (error) {
            console.error('Erreur changement mot de passe:', error);
            setPasswordError('Erreur de connexion au serveur');
        } finally {
            setPasswordLoading(false);
        }
    };

    const cancelEdit = () => {
        setEditMode(false);
        setEditedProfile({
            nom: profile.nom,
            prenom: profile.prenom,
            email: profile.email
        });
        setError('');
    };

    // Obtenir les infos de rôle et bureau
    const roleInfo = roleLabels[profile.role] || { label: profile.role, color: 'secondary', icon: '👤' };
    const bureauInfo = bureauLabels[profile.bureau] || { label: profile.bureau, icon: '🏢' };

    return (
        <Container className="mt-4 mb-4">
            <Row>
                <Col lg={8} className="mx-auto">
                    {/* Carte d'en-tête avec photo de profil */}
                    <Card className="shadow mb-4 border-0 rounded-3">
                        <div className="bg-primary text-white p-4 rounded-top-3">
                            <div className="d-flex align-items-center">
                                <div className="me-3">
                                    <div style={{
                                        width: '80px',
                                        height: '80px',
                                        backgroundColor: 'rgba(255,255,255,0.2)',
                                        borderRadius: '50%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '40px'
                                    }}>
                                        {profile.prenom ? profile.prenom[0] + profile.nom[0] : '👤'}
                                    </div>
                                </div>
                                <div>
                                    <h2 className="mb-0">{profile.prenom} {profile.nom}</h2>
                                    <p className="mb-0 opacity-75">{profile.email}</p>
                                    <Badge bg={roleInfo.color} className="mt-2">
                                        {roleInfo.icon} {roleInfo.label}
                                    </Badge>
                                    <Badge bg="secondary" className="mt-2 ms-2">
                                        {bureauInfo.icon} {bureauInfo.label}
                                    </Badge>
                                    {profile.status === 'actif' ? (
                                        <Badge bg="success" className="mt-2 ms-2">✅ Actif</Badge>
                                    ) : (
                                        <Badge bg="danger" className="mt-2 ms-2">❌ Inactif</Badge>
                                    )}
                                </div>
                            </div>
                        </div>
                    </Card>

                    {/* Informations détaillées */}
                    <Card className="shadow border-0 rounded-3">
                        <Card.Header className="bg-white border-0 pt-4 pb-0">
                            <Row>
                                <Col>
                                    <h4 className="mb-0">
                                        <span className="me-2">📋</span> Informations personnelles
                                    </h4>
                                </Col>
                                <Col className="text-end">
                                    {!editMode && (
                                        <Button 
                                            variant="outline-primary" 
                                            size="sm"
                                            onClick={() => setEditMode(true)}
                                        >
                                            ✏️ Modifier
                                        </Button>
                                    )}
                                </Col>
                            </Row>
                        </Card.Header>
                        <Card.Body>
                            {error && (
                                <Alert variant="danger" dismissible onClose={() => setError('')}>
                                    {error}
                                </Alert>
                            )}
                            {success && (
                                <Alert variant="success" dismissible onClose={() => setSuccess('')}>
                                    {success}
                                </Alert>
                            )}

                            {!editMode ? (
                                // Vue consultation
                                <Row>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">👤 NOM</label>
                                            <p className="fs-5 fw-bold mb-0">{profile.nom || '-'}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">📛 PRÉNOM</label>
                                            <p className="fs-5 fw-bold mb-0">{profile.prenom || '-'}</p>
                                        </div>
                                    </Col>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="text-muted small">📧 EMAIL</label>
                                            <p className="fs-5 fw-bold mb-0">{profile.email || '-'}</p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">🎭 RÔLE</label>
                                            <p className="fs-5 mb-0">
                                                <Badge bg={roleInfo.color}>{roleInfo.icon} {roleInfo.label}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">🏢 BUREAU</label>
                                            <p className="fs-5 mb-0">
                                                <Badge bg="secondary">{bureauInfo.icon} {bureauInfo.label}</Badge>
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">📅 DATE DE CRÉATION</label>
                                            <p className="fs-5 mb-0">
                                                {profile.date_creation_formatee || (profile.created_at ? new Date(profile.created_at).toLocaleString() : '-')}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={6}>
                                        <div className="mb-3">
                                            <label className="text-muted small">🕐 DERNIÈRE CONNEXION</label>
                                            <p className="fs-5 mb-0">
                                                {profile.dernier_connexion_formatee || (profile.last_login ? new Date(profile.last_login).toLocaleString() : 'Jamais connecté')}
                                            </p>
                                        </div>
                                    </Col>
                                    <Col md={12}>
                                        <div className="mb-3">
                                            <label className="text-muted small">🔒 STATUT DU COMPTE</label>
                                            <p className="fs-5 mb-0">
                                                {profile.status === 'actif' ? (
                                                    <Badge bg="success" className="fs-6">✅ Compte actif - Vous pouvez utiliser toutes les fonctionnalités</Badge>
                                                ) : (
                                                    <Badge bg="danger" className="fs-6">⚠️ Compte inactif - Contactez le directeur pour activation</Badge>
                                                )}
                                            </p>
                                        </div>
                                    </Col>
                                </Row>
                            ) : (
                                // Vue édition
                                <Form onSubmit={handleProfileSubmit}>
                                    <Row>
                                        <Col md={6}>
                                            <Form.Group className="mb-3">
                                                <Form.Label>Nom *</Form.Label>
                                                <Form.Control
                                                    type="text"
                                                    value={editedProfile.nom}
                                                    onChange={(e) => setEditedProfile({...editedProfile, nom: e.target.value})}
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
                                                    value={editedProfile.prenom}
                                                    onChange={(e) => setEditedProfile({...editedProfile, prenom: e.target.value})}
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
                                            value={editedProfile.email}
                                            onChange={(e) => setEditedProfile({...editedProfile, email: e.target.value})}
                                            required
                                            disabled={loading}
                                        />
                                        <Form.Text className="text-muted">
                                            ⚠️ Seuls les emails @cfa-kairouan.tn sont autorisés
                                        </Form.Text>
                                    </Form.Group>
                                    
                                    <div className="d-flex gap-2">
                                        <Button variant="primary" type="submit" disabled={loading}>
                                            {loading ? 'Enregistrement...' : '💾 Enregistrer'}
                                        </Button>
                                        <Button variant="secondary" onClick={cancelEdit} disabled={loading}>
                                            ❌ Annuler
                                        </Button>
                                    </div>
                                </Form>
                            )}

                            <hr className="my-4" />

                            {/* Formulaire de changement de mot de passe */}
                            <h5 className="mb-3">
                                <span className="me-2">🔐</span> Changer mon mot de passe
                            </h5>
                            {passwordError && (
                                <Alert variant="danger" dismissible onClose={() => setPasswordError('')}>
                                    {passwordError}
                                </Alert>
                            )}
                            {passwordSuccess && (
                                <Alert variant="success" dismissible onClose={() => setPasswordSuccess('')}>
                                    {passwordSuccess}
                                </Alert>
                            )}
                            
                            <Form onSubmit={handlePasswordSubmit}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Mot de passe actuel</Form.Label>
                                    <Form.Control
                                        type="password"
                                        placeholder="Entrez votre mot de passe actuel"
                                        value={passwordData.currentPassword}
                                        onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                                        required
                                        disabled={passwordLoading}
                                    />
                                </Form.Group>
                                
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Nouveau mot de passe</Form.Label>
                                            <Form.Control
                                                type="password"
                                                placeholder="Minimum 6 caractères"
                                                value={passwordData.newPassword}
                                                onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                                                required
                                                disabled={passwordLoading}
                                            />
                                            <Form.Text className="text-muted">
                                                🔒 Minimum 6 caractères, 1 majuscule, 1 minuscule et 1 chiffre
                                            </Form.Text>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-3">
                                            <Form.Label>Confirmer le nouveau mot de passe</Form.Label>
                                            <Form.Control
                                                type="password"
                                                placeholder="Confirmez votre nouveau mot de passe"
                                                value={passwordData.confirmPassword}
                                                onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                                                required
                                                disabled={passwordLoading}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                                
                                <Button variant="warning" type="submit" disabled={passwordLoading}>
                                    {passwordLoading ? 'Changement en cours...' : '🔄 Changer le mot de passe'}
                                </Button>
                            </Form>
                        </Card.Body>
                    </Card>
                </Col>
            </Row>
        </Container>
    );
};

export default ProfilePage;