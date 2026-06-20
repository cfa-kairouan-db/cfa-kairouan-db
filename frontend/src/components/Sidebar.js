import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
    FaHome, 
    FaEnvelope, 
    FaHandshake, 
    FaUserGraduate, 
    FaTasks, 
    FaBuilding, 
    FaWarehouse,
    FaUsers,
    FaUserCircle
} from 'react-icons/fa';
import './Sidebar.css';

const Sidebar = () => {
    const location = useLocation();
    const currentUser = JSON.parse(localStorage.getItem('user'));
    
    const getAllMenuItems = () => [
        { path: '/', name: 'Dashboard', icon: <FaHome />, allowedRoles: ['directeur', 'responsable', 'secretaire'] }, // supprimé 'conseiller'
        { path: '/profile', name: 'Mon Profil', icon: <FaUserCircle />, allowedRoles: ['directeur', 'responsable', 'secretaire'] }, // supprimé 'conseiller'
        { path: '/bureau-ordre', name: 'Bureau d\'Ordre', icon: <FaEnvelope />, allowedBureaux: ['bureau_ordre', 'tous'] },
        { path: '/developpement', name: 'Développement', icon: <FaHandshake />, allowedBureaux: ['developpement', 'tous'] },
        { path: '/apprentissage', name: 'Apprentissage', icon: <FaUserGraduate />, allowedBureaux: ['apprentissage', 'tous'] },
        { path: '/actions-speciales', name: 'Actions Spéciales', icon: <FaTasks />, allowedBureaux: ['actions_speciales', 'tous'] },
        { path: '/stages', name: 'Stages', icon: <FaBuilding />, allowedBureaux: ['stages', 'tous'] },
        { path: '/magasin', name: 'Magasin', icon: <FaWarehouse />, allowedBureaux: ['magasin', 'tous'] },
        { path: '/utilisateurs', name: 'Gestion Utilisateurs', icon: <FaUsers />, allowedRoles: ['directeur'] }
    ];

    const menuItems = getAllMenuItems().filter(item => {
        if (!currentUser) return false;
        
        // Check role-based access
        if (item.allowedRoles && !item.allowedRoles.includes(currentUser.role)) {
            return false;
        }
        
        // Check bureau-based access
        if (item.allowedBureaux && !item.allowedBureaux.includes(currentUser.bureau)) {
            return false;
        }
        
        return true;
    });

    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <img 
                    src="/logos/atfp.png" 
                    alt="CFA Kairouan" 
                    className="logo"
                />
                <h4>CFA Kairouan</h4>
                <p>Centre de Formation et d'Apprentissage</p>
            </div>
            <div className="sidebar-menu">
                {menuItems.map((item, index) => (
                    <Link 
                        key={index} 
                        to={item.path} 
                        className={`menu-item ${location.pathname === item.path ? 'active' : ''}`}
                    >
                        <span className="menu-icon">{item.icon}</span>
                        <span className="menu-text">{item.name}</span>
                    </Link>
                ))}
            </div>
            <div className="sidebar-footer">
                <div className="other-logos">
                    <img src="/logos/bts.png" alt="BTS" />
                    <img src="/logos/hikvision.png" alt="HIKVISION" />
                    <img src="/logos/legrand.png" alt="Legrand" />
                    <img src="/logos/somef.png" alt="SOMEF" />
                </div>
                <p className="mt-3">© 2025 CFA Kairouan</p>
            </div>
        </div>
    );
};

export default Sidebar;