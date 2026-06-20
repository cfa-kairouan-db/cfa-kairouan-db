import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Container, Alert, Row, Col } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import './Pages.css';

const RegisterPage = () => {
    const [formData, setFormData] = useState({
        nom: '',
        prenom: '',
        email: '',
        password: '',
        confirmPassword: '',
        role: 'secretaire',
        bureau: 'bureau_ordre'
    });
    
    const [errors, setErrors] = useState({});
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [emailAvailability, setEmailAvailability] = useState(null);
    const [checkingEmail, setCheckingEmail] = useState(false);
    const [availableBureaux, setAvailableBureaux] = useState([]);
    
    const navigate = useNavigate();
    
    // Liste des rôles (suppression de 'conseiller')
    const rolesList = [
        { value: 'directeur', label: '📊 Directeur' },
        { value: 'responsable', label: '👔 Responsable' },
        { value: 'secretaire', label: '📝 Secrétaire' }
    ];
    
    // Liste complète des bureaux (sans 'reception')
    const allBureaux = [
        { value: 'bureau_ordre', label: '📋 Bureau d\'Ordre' },
        { value: 'developpement', label: '💻 Développement' },
        { value: 'apprentissage', label: '📚 Apprentissage' },
        { value: 'actions_speciales', label: '⭐ Actions Spéciales' },
        { value: 'stages', label: '🎓 Stages' },
        { value: 'magasin', label: '📦 Magasin' },
        { value: 'tous', label: '🌐 Tous les bureaux' }
    ];
    
    // Fonction pour filtrer les bureaux selon le rôle sélectionné
    const getBureauxForRole = (role) => {
        switch(role) {
            case 'secretaire':
                return allBureaux.filter(b => b.value === 'bureau_ordre');
            case 'responsable':
                return allBureaux.filter(b => 
                    ['developpement', 'apprentissage', 'actions_speciales', 'stages', 'magasin'].includes(b.value)
                );
            case 'directeur':
                return allBureaux; // tous les bureaux (sauf reception)
            default:
                return [];
        }
    };
    
    // Mettre à jour la liste des bureaux disponibles quand le rôle change
    useEffect(() => {
        const bureaux = getBureauxForRole(formData.role);
        setAvailableBureaux(bureaux);
        // Si le bureau actuel n'est pas dans la nouvelle liste, on le remet par défaut
        if (!bureaux.some(b => b.value === formData.bureau)) {
            setFormData(prev => ({ ...prev, bureau: bureaux[0]?.value || '' }));
        }
    }, [formData.role]);
    
    // Debounce pour vérification email
    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (formData.email && formData.email.includes('@')) {
                checkEmailAvailability(formData.email);
            } else {
                setEmailAvailability(null);
            }
        }, 500);
        
        return () => clearTimeout(delayDebounceFn);
    }, [formData.email]);
    
    const checkEmailAvailability = async (email) => {
        setCheckingEmail(true);
        try {
            const response = await fetch(`http://localhost:5001/api/auth/check-email/${encodeURIComponent(email)}`);
            const data = await response.json();
            setEmailAvailability(data);
        } catch (error) {
            console.error('Erreur vérification email:', error);
        } finally {
            setCheckingEmail(false);
        }
    };
    
    const validateForm = () => {
        const newErrors = {};
        
        if (!formData.nom.trim()) {
            newErrors.nom = 'Le nom est requis';
        } else if (formData.nom.length < 2) {
            newErrors.nom = 'Le nom doit contenir au moins 2 caractères';
        }
        
        if (!formData.prenom.trim()) {
            newErrors.prenom = 'Le prénom est requis';
        } else if (formData.prenom.length < 2) {
            newErrors.prenom = 'Le prénom doit contenir au moins 2 caractères';
        }
        
        const emailRegex = /^[a-zA-Z0-9._-]+@cfa-kairouan\.tn$/;
        if (!formData.email) {
            newErrors.email = 'L\'email est requis';
        } else if (!emailRegex.test(formData.email)) {
            newErrors.email = '❌ Seuls les emails du domaine @cfa-kairouan.tn sont autorisés';
        } else if (emailAvailability && !emailAvailability.available) {
            newErrors.email = emailAvailability.message;
        }
        
        if (!formData.password) {
            newErrors.password = 'Le mot de passe est requis';
        } else if (formData.password.length < 6) {
            newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères';
        } else if (!/(?=.*[A-Z])/.test(formData.password)) {
            newErrors.password = 'Le mot de passe doit contenir au moins une majuscule';
        } else if (!/(?=.*[a-z])/.test(formData.password)) {
            newErrors.password = 'Le mot de passe doit contenir au moins une minuscule';
        } else if (!/(?=.*[0-9])/.test(formData.password)) {
            newErrors.password = 'Le mot de passe doit contenir au moins un chiffre';
        }
        
        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
        }
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!validateForm()) {
            return;
        }
        
        setLoading(true);
        setErrors({});
        setSuccessMessage('');
        
        try {
            const response = await fetch('http://localhost:5001/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    nom: formData.nom,
                    prenom: formData.prenom,
                    email: formData.email,
                    password: formData.password,
                    role: formData.role,
                    bureau: formData.bureau
                })
            });
            
            const data = await response.json();
            
            if (response.ok) {
                setSuccessMessage(data.message || '✅ Inscription réussie ! Le directeur activera votre compte sous 24-48h.');
                setTimeout(() => {
                    navigate('/login', { 
                        state: { 
                            registrationSuccess: true,
                            email: formData.email 
                        } 
                    });
                }, 5000);
            } else {
                setErrors({ submit: data.error || 'Erreur lors de l\'inscription' });
            }
        } catch (error) {
            console.error('Register error:', error);
            setErrors({ submit: 'Erreur de connexion. Veuillez vérifier que le serveur est démarré.' });
        } finally {
            setLoading(false);
        }
    };
    
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        
        if (errors[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: ''
            }));
        }
    };
    
    return (
        <Container className="d-flex justify-content-center align-items-center min-vh-100 py-5">
            <Card className="register-card shadow-lg" style={{ width: '100%', maxWidth: '650px' }}>
                <Card.Body className="p-5">
                    <div className="text-center mb-4">
                        <img 
                            src="/logos/atfp.png" 
                            alt="CFA Kairouan" 
                            style={{ width: '120px', height: 'auto' }}
                            className="mb-3"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                        <h2 className="mb-2">Créer un compte</h2>
                        <p className="text-muted">CFA Kairouan - Inscription sécurisée</p>
                        <div className="alert alert-info small">
                            📧 Seuls les emails du domaine <strong>@cfa-kairouan.tn</strong> sont acceptés
                        </div>
                    </div>
                    
                    {errors.submit && (
                        <Alert variant="danger" dismissible onClose={() => setErrors({})}>
                            {errors.submit}
                        </Alert>
                    )}
                    
                    {successMessage && (
                        <Alert variant="success" className="text-center">
                            <Alert.Heading>✅ Inscription envoyée !</Alert.Heading>
                            <p>{successMessage}</p>
                            <hr />
                            <small>Redirection vers la page de connexion...</small>
                        </Alert>
                    )}
                    
                    {!successMessage && (
                        <Form onSubmit={handleSubmit}>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Nom *</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="nom"
                                            placeholder="Entrez votre nom"
                                            value={formData.nom}
                                            onChange={handleChange}
                                            isInvalid={!!errors.nom}
                                            disabled={loading}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {errors.nom}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Prénom *</Form.Label>
                                        <Form.Control
                                            type="text"
                                            name="prenom"
                                            placeholder="Entrez votre prénom"
                                            value={formData.prenom}
                                            onChange={handleChange}
                                            isInvalid={!!errors.prenom}
                                            disabled={loading}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {errors.prenom}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            
                            <Form.Group className="mb-3">
                                <Form.Label>Email professionnel *</Form.Label>
                                <Form.Control
                                    type="email"
                                    name="email"
                                    placeholder="exemple@cfa-kairouan.tn"
                                    value={formData.email}
                                    onChange={handleChange}
                                    isInvalid={!!errors.email}
                                    disabled={loading}
                                />
                                <Form.Text className="text-muted">
                                    ⚠️ Utilisez votre email professionnel du CFA Kairouan
                                </Form.Text>
                                {checkingEmail && (
                                    <div className="mt-1">
                                        <small className="text-info">Vérification de l'email...</small>
                                    </div>
                                )}
                                {emailAvailability && !emailAvailability.available && !errors.email && (
                                    <div className="mt-1">
                                        <small className="text-danger">
                                            ❌ {emailAvailability.message}
                                        </small>
                                    </div>
                                )}
                                {emailAvailability && emailAvailability.available && formData.email && (
                                    <div className="mt-1">
                                        <small className="text-success">
                                            ✅ Email valide et disponible
                                        </small>
                                    </div>
                                )}
                                <Form.Control.Feedback type="invalid">
                                    {errors.email}
                                </Form.Control.Feedback>
                            </Form.Group>
                            
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Mot de passe *</Form.Label>
                                        <Form.Control
                                            type="password"
                                            name="password"
                                            placeholder="Créez un mot de passe sécurisé"
                                            value={formData.password}
                                            onChange={handleChange}
                                            isInvalid={!!errors.password}
                                            disabled={loading}
                                        />
                                        <Form.Text className="text-muted">
                                            🔒 Min 6 caractères, 1 majuscule, 1 minuscule, 1 chiffre
                                        </Form.Text>
                                        <Form.Control.Feedback type="invalid">
                                            {errors.password}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Confirmer le mot de passe *</Form.Label>
                                        <Form.Control
                                            type="password"
                                            name="confirmPassword"
                                            placeholder="Confirmez votre mot de passe"
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            isInvalid={!!errors.confirmPassword}
                                            disabled={loading}
                                        />
                                        <Form.Control.Feedback type="invalid">
                                            {errors.confirmPassword}
                                        </Form.Control.Feedback>
                                    </Form.Group>
                                </Col>
                            </Row>
                            
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Rôle *</Form.Label>
                                        <Form.Select
                                            name="role"
                                            value={formData.role}
                                            onChange={handleChange}
                                            disabled={loading}
                                            className="form-select-lg"
                                        >
                                            {rolesList.map(role => (
                                                <option key={role.value} value={role.value}>
                                                    {role.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            ℹ️ Sélectionnez votre rôle dans l'organisation
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                                
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Bureau *</Form.Label>
                                        <Form.Select
                                            name="bureau"
                                            value={formData.bureau}
                                            onChange={handleChange}
                                            disabled={loading || availableBureaux.length === 0}
                                            className="form-select-lg"
                                        >
                                            {availableBureaux.map(bureau => (
                                                <option key={bureau.value} value={bureau.value}>
                                                    {bureau.label}
                                                </option>
                                            ))}
                                        </Form.Select>
                                        <Form.Text className="text-muted">
                                            ℹ️ Sélectionnez votre bureau d'affectation
                                        </Form.Text>
                                    </Form.Group>
                                </Col>
                            </Row>
                            
                            <Button 
                                variant="primary" 
                                type="submit" 
                                className="w-100 mb-3"
                                size="lg"
                                disabled={loading || (emailAvailability && !emailAvailability.available)}
                            >
                                {loading ? 'Inscription en cours...' : "S'inscrire"}
                            </Button>
                            
                            <div className="text-center">
                                <Link to="/login" className="text-decoration-none">
                                    🔑 Déjà un compte ? Se connecter
                                </Link>
                                <br />
                                <small className="text-muted mt-2 d-block">
                                    En vous inscrivant, vous acceptez les conditions d'utilisation du CFA Kairouan
                                </small>
                            </div>
                        </Form>
                    )}
                </Card.Body>
            </Card>
        </Container>
    );
};

export default RegisterPage;