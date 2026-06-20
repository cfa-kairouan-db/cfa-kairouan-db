import React, { useState, useEffect } from 'react';
import { Navbar, Nav, Dropdown } from 'react-bootstrap';
import { FaUser, FaSignOutAlt, FaCog, FaUserCircle } from 'react-icons/fa';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../services/api';

const CustomNavbar = ({ setIsAuthenticated }) => {
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [user, setUser] = useState(() => {
        try {
            const userData = localStorage.getItem('user');
            return userData ? JSON.parse(userData) : {};
        } catch (error) {
            console.error('Error parsing user data:', error);
            return {};
        }
    });

    useEffect(() => {
        const handleStorageChange = () => {
            try {
                const userData = localStorage.getItem('user');
                setUser(userData ? JSON.parse(userData) : {});
            } catch (error) {
                console.error('Error parsing user data:', error);
                setUser({});
            }
        };

        // Listen for storage changes
        window.addEventListener('storage', handleStorageChange);
        
        // Check user data on mount
        handleStorageChange();
        
        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    const handleLogout = () => {
        setIsLoggingOut(true);
        
        // Clear localStorage
        authService.logout();
        
        // Update authentication state
        setIsAuthenticated(false);
        
        // Navigate to login with success message
        navigate('/login', { state: { logoutSuccess: true } });
        
        setIsLoggingOut(false);
    };

    const getRoleLabel = (role) => {
        const roles = {
            'directeur': 'Directeur',
            'responsable': 'Responsable',
            'secretaire': 'Secrétaire',
            'conseiller': 'Conseiller'
        };
        return roles[role] || role;
    };

    const getBureauLabel = (bureau) => {
        const bureaux = {
            'bureau_ordre': 'Bureau d\'Ordre',
            'reception': 'Réception/Orientation',
            'developpement': 'Développement',
            'apprentissage': 'Apprentissage',
            'actions_speciales': 'Actions Spéciales',
            'stages': 'Stages',
            'magasin': 'Magasin',
            'tous': 'Tous les Bureaux'
        };
        return bureaux[bureau] || bureau;
    };

    return (
        <Navbar bg="light" expand="lg" className="shadow-sm">
            <div className="container-fluid">
                <Navbar.Brand href="/" className="fw-bold">
                    Dashboard CFA Kairouan
                </Navbar.Brand>
                
                <Nav className="ms-auto align-items-center">
                    <div className="me-3 text-end d-none d-md-block">
                        <div className="fw-bold text-primary">
                            {user.prenom} {user.nom}
                        </div>
                        <small className="text-muted">{getRoleLabel(user.role)} - {getBureauLabel(user.bureau)}</small>
                    </div>
                    <Dropdown align="end">
                        <Dropdown.Toggle variant="light" id="dropdown-user" className="d-flex align-items-center">
                            <FaUser className="me-2" />
                            <span className="d-md-none">{user.prenom} {user.nom}</span>
                        </Dropdown.Toggle>

                        <Dropdown.Menu>
                            <Dropdown.Header>
                                <div className="fw-bold">{user.prenom} {user.nom}</div>
                                <div className="text-primary small">{getRoleLabel(user.role)}</div>
                                <small className="text-muted">{getBureauLabel(user.bureau)}</small>
                            </Dropdown.Header>
                            <Dropdown.Divider />
                            <Dropdown.Item as={Link} to="/profile">
                                <FaUserCircle className="me-2" />
                                Mon Profil
                            </Dropdown.Item>
                            <Dropdown.Item as={Link} to="/parametres">
                                <FaCog className="me-2" />
                                Paramètres
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item onClick={handleLogout} className="text-danger">
                                <FaSignOutAlt className="me-2" />
                                Déconnexion
                            </Dropdown.Item>
                        </Dropdown.Menu>
                    </Dropdown>
                </Nav>
            </div>
        </Navbar>
    );
};

export default CustomNavbar;