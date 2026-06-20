import React from 'react';
import { Navigate } from 'react-router-dom';
import { authService } from '../services/api';

const ProtectedRoute = ({ children, allowedRoles = [], allowedBureaux = [] }) => {
    const currentUser = JSON.parse(localStorage.getItem('user'));

    // Check if user is authenticated
    if (!currentUser) {
        return <Navigate to="/login" replace />;
    }

    // Check role-based access
    if (allowedRoles.length > 0 && !allowedRoles.includes(currentUser.role)) {
        return (
            <div className="d-flex justify-content-center align-items-center min-vh-100">
                <div className="text-center">
                    <h3>Accès Non Autorisé</h3>
                    <p>Vous n'avez pas les droits nécessaires pour accéder à cette page.</p>
                    <button 
                        className="btn btn-primary" 
                        onClick={() => window.history.back()}
                    >
                        Retour
                    </button>
                </div>
            </div>
        );
    }

    // Check bureau-based access
    if (allowedBureaux.length > 0 && !allowedBureaux.includes(currentUser.bureau)) {
        return (
            <div className="d-flex justify-content-center align-items-center min-vh-100">
                <div className="text-center">
                    <h3>Accès Non Autorisé</h3>
                    <p>Cette section est réservée au bureau: {allowedBureaux.join(', ')}.</p>
                    <button 
                        className="btn btn-primary" 
                        onClick={() => window.history.back()}
                    >
                        Retour
                    </button>
                </div>
            </div>
        );
    }

    return children;
};

export default ProtectedRoute;
