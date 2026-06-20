import React, { useState, useEffect } from 'react';
import { Form, Button, Card, Container, Alert } from 'react-bootstrap';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import './Pages.css';

const LoginPage = ({ setIsAuthenticated }) => {
    const [credentials, setCredentials] = useState({ email: '', password: '' });
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    // Effets pour les messages de succès (déconnexion, activation, inscription)
    useEffect(() => {
        if (location.state?.logoutSuccess) {
            setSuccessMessage('Vous avez été déconnecté avec succès.');
            const timer = setTimeout(() => setSuccessMessage(''), 5000);
            return () => clearTimeout(timer);
        }
    }, [location.state]);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('activated') === 'true') {
            setSuccessMessage('✅ Votre compte a été activé avec succès ! Vous pouvez maintenant vous connecter.');
            window.history.replaceState({}, document.title, window.location.pathname);
            const timer = setTimeout(() => setSuccessMessage(''), 5000);
            return () => clearTimeout(timer);
        }
    }, []);

    useEffect(() => {
        if (location.state?.registrationSuccess) {
            setSuccessMessage(`✅ Inscription réussie ! Le directeur activera votre compte sous 24-48h.`);
            window.history.replaceState({}, document.title);
            const timer = setTimeout(() => setSuccessMessage(''), 8000);
            return () => clearTimeout(timer);
        }
    }, [location.state]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        setLoading(true);

        try {
            const response = await fetch('http://localhost:5001/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credentials)
            });

            const data = await response.json();

            if (response.ok) {
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                setIsAuthenticated(true);
                navigate('/');
            } else {
                if (data.status === 'inactive') {
                    setError(
                        <Alert variant="danger" className="text-center mb-0" style={{ borderLeft: '5px solid #dc3545', backgroundColor: '#fff5f5' }}>
                            <Alert.Heading className="mb-3">❌ COMPTE INACTIF ❌</Alert.Heading>
                            <p>{data.message}</p>
                            <div className="bg-white p-3 rounded text-start mt-3 shadow-sm">
                                <strong>📞 Pour réactiver votre compte, contactez :</strong><br />
                                👨‍💼 <strong>Directeur du CFA Kairouan</strong><br />
                                📧 Email : <a href={`mailto:${data.directorEmail}`}>{data.directorEmail}</a><br />
                                📞 Téléphone : <a href={`tel:${data.directorPhone}`}>{data.directorPhone}</a><br />
                                🏢 Bureau : CFA Kairouan - Direction
                            </div>
                        </Alert>
                    );
                } else {
                    setError(<Alert variant="danger" dismissible onClose={() => setError('')}>{data.error || 'Erreur de connexion'}</Alert>);
                }
            }
        } catch (error) {
            console.error('Login error:', error);
            setError(<Alert variant="danger">❌ Erreur de connexion. Veuillez vérifier que le serveur est démarré.</Alert>);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Container className="d-flex justify-content-center align-items-center min-vh-100">
            <Card className="login-card shadow-lg" style={{ width: '100%', maxWidth: '500px' }}>
                <Card.Body className="p-5">
                    <div className="text-center mb-4">
                        <img src="/logos/atfp.png" alt="CFA Kairouan" style={{ width: '150px', height: 'auto' }} className="mb-3"
                            onError={(e) => e.target.style.display = 'none'} />
                        <h2>CFA Kairouan</h2>
                        <p className="text-muted">Centre de Formation et d'Apprentissage</p>
                    </div>

                    {successMessage && <Alert variant="success" dismissible onClose={() => setSuccessMessage('')} className="mb-4">{successMessage}</Alert>}
                    {error && <div className="mb-4">{error}</div>}

                    <Form onSubmit={handleSubmit}>
                        <Form.Group className="mb-3">
                            <Form.Label>Email</Form.Label>
                            <Form.Control type="email" placeholder="Entrez votre email" value={credentials.email}
                                onChange={(e) => setCredentials({...credentials, email: e.target.value})} required disabled={loading} size="lg" />
                        </Form.Group>
                        <Form.Group className="mb-4">
                            <Form.Label>Mot de passe</Form.Label>
                            <Form.Control type="password" placeholder="Entrez votre mot de passe" value={credentials.password}
                                onChange={(e) => setCredentials({...credentials, password: e.target.value})} required disabled={loading} size="lg" />
                        </Form.Group>
                        <Button variant="primary" type="submit" className="w-100 mb-3" size="lg" disabled={loading}>
                            {loading ? 'Connexion en cours...' : 'Se connecter'}
                        </Button>
                        <div className="text-center mt-3">
                            <Link to="/register" className="text-decoration-none">📝 Pas encore de compte ? S'inscrire</Link>
                        </div>
                        <div className="text-center mt-3">
                            <small className="text-muted">Plateforme de gestion du CFA Kairouan - ATFP</small>
                        </div>
                    </Form>
                </Card.Body>
            </Card>
        </Container>
    );
};

export default LoginPage;