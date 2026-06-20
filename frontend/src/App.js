import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

// Components
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

// Context
import { NotificationProvider } from './contexts/NotificationContext';

// Pages
import Dashboard from './pages/Dashboard';
import BureauOrdrePage from './pages/BureauOrdrePage';
import DeveloppementPage from './pages/DeveloppementPage';
import ApprentissagePage from './pages/ApprentissagePage';
import ActionsSpecialesPage from './pages/ActionsSpecialesPage';
import StagesPage from './pages/StagesPage';
import MagasinPage from './pages/MagasinPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import UserManagementPage from './pages/UserManagementPage';

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const checkAuth = () => {
            const token = localStorage.getItem('token');
            const user = localStorage.getItem('user');
            setIsAuthenticated(!!token && !!user);
        };

        checkAuth();

        const handleStorageChange = () => {
            checkAuth();
        };

        window.addEventListener('storage', handleStorageChange);
        
        return () => {
            window.removeEventListener('storage', handleStorageChange);
        };
    }, []);

    return (
        <NotificationProvider>
            <Router>
                <div className="App">
                    {isAuthenticated ? (
                        <>
                            <div className="d-flex">
                                <Sidebar />
                                <div className="flex-grow-1">
                                    <Navbar setIsAuthenticated={setIsAuthenticated} />
                                    <div className="content p-4">
                                        <Routes>
                                            <Route path="/" element={
                                                <ProtectedRoute allowedRoles={['directeur', 'responsable', 'secretaire', 'conseiller']}>
                                                    <Dashboard />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/bureau-ordre" element={
                                                <ProtectedRoute allowedBureaux={['bureau_ordre', 'tous']}>
                                                    <BureauOrdrePage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/developpement" element={
                                                <ProtectedRoute allowedBureaux={['developpement', 'tous']}>
                                                    <DeveloppementPage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/apprentissage" element={
                                                <ProtectedRoute allowedBureaux={['apprentissage', 'tous']}>
                                                    <ApprentissagePage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/actions-speciales" element={
                                                <ProtectedRoute allowedBureaux={['actions_speciales', 'tous']}>
                                                    <ActionsSpecialesPage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/stages" element={
                                                <ProtectedRoute allowedBureaux={['stages', 'tous']}>
                                                    <StagesPage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/magasin" element={
                                                <ProtectedRoute allowedBureaux={['magasin', 'tous']}>
                                                    <MagasinPage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/utilisateurs" element={
                                                <ProtectedRoute allowedRoles={['directeur']}>
                                                    <UserManagementPage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="/profile" element={
                                                <ProtectedRoute>
                                                    <ProfilePage />
                                                </ProtectedRoute>
                                            } />
                                            <Route path="*" element={<Navigate to="/" />} />
                                        </Routes>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <Routes>
                            <Route path="/login" element={<LoginPage setIsAuthenticated={setIsAuthenticated} />} />
                            <Route path="/register" element={<RegisterPage />} />
                            <Route path="*" element={<Navigate to="/login" />} />
                        </Routes>
                    )}
                </div>
            </Router>
        </NotificationProvider>
    );
}

export default App;