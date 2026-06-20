import React from 'react';

// Get user info from localStorage
const getUserInfo = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    return {
        role: user.role || 'directeur',
        bureau: user.bureau || 'tous',
        name: user.name || 'Utilisateur',
        email: user.email || ''
    };
};

// Role-based header configurations
const getHeaderConfig = (role, bureau) => {
    const configs = {
        directeur: {
            title: 'Tableau de Bord Administrateur',
            subtitle: 'Vue d\'ensemble complète du CFA Kairouan',
            roleDisplay: 'Directeur',
            icon: 'fa-user-tie',
            color: 'primary'
        },
        responsable: {
            title: 'Tableau de Bord Responsable',
            subtitle: `Gestion du module ${bureau}`,
            roleDisplay: 'Responsable',
            icon: 'fa-user-shield',
            color: 'success'
        },
        secretaire: {
            title: 'Tableau de Bord Secrétaire',
            subtitle: 'Administration et suivi',
            roleDisplay: 'Secrétaire',
            icon: 'fa-user-secret',
            color: 'info'
        },
        conseiller: {
            title: 'Tableau de Bord Conseiller',
            subtitle: 'Accompagnement et orientation',
            roleDisplay: 'Conseiller',
            icon: 'fa-user-graduate',
            color: 'warning'
        }
    };
    
    return configs[role] || configs.directeur;
};

// Bureau-specific statistics titles
const getBureauStatsTitle = (bureau) => {
    const titles = {
        developpement: 'Statistiques de Développement',
        apprentissage: 'Statistiques d\'Apprentissage',
        actions_speciales: 'Statistiques des Actions Spéciales',
        stages: 'Statistiques des Stages',
        magasin: 'Statistiques du Magasin',
        bureau_ordre: 'Statistiques du Bureau d\'Ordre',
        tous: 'Statistiques Globales'
    };
    
    return titles[bureau] || 'Statistiques Globales';
};

export const RoleBasedHeader = () => {
    const userInfo = getUserInfo();
    const config = getHeaderConfig(userInfo.role, userInfo.bureau);
    
    return (
        <div className={`dashboard-header bg-${config.color} text-white p-4 rounded shadow`}>
            <div className="d-flex justify-content-between align-items-center">
                <div>
                    <h1 className="mb-2 fw-bold">{config.title}</h1>
                    <p className="mb-0 opacity-90">{config.subtitle}</p>
                </div>
                <div className="text-end">
                    <div className="d-flex align-items-center mb-2">
                        <div className="bg-white text-primary rounded-circle p-2 me-2">
                            <i className={`fas ${config.icon}`}></i>
                        </div>
                        <div>
                            <h5 className="mb-0 fw-bold">{config.roleDisplay}</h5>
                            <small className="opacity-90">CFA Kairouan</small>
                        </div>
                    </div>
                    <div className="bg-white bg-opacity-20 rounded px-3 py-1">
                        <small className="fw-semibold">
                            <i className="fas fa-clock me-1"></i>
                            {new Date().toLocaleDateString('fr-FR', { 
                                weekday: 'long', 
                                year: 'numeric', 
                                month: 'long', 
                                day: 'numeric' 
                            })}
                        </small>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const BureauStatsHeader = () => {
    const userInfo = getUserInfo();
    const statsTitle = getBureauStatsTitle(userInfo.bureau);
    
    return (
        <div className="mb-3">
            <div className="bg-light p-3 rounded">
                <h5 className="mb-3 text-primary fw-bold">
                    <i className="fas fa-chart-line me-2"></i>
                    {statsTitle}
                </h5>
            </div>
        </div>
    );
};

export default RoleBasedHeader;
