import React, { createContext, useContext, useEffect, useState } from 'react';
import io from 'socket.io-client';
import { Toast, ToastContainer, Button } from 'react-bootstrap';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const [socket, setSocket] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [showToast, setShowToast] = useState(false);
    const [currentNotification, setCurrentNotification] = useState(null);
    const [unreadCount, setUnreadCount] = useState(0);
    
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    
    useEffect(() => {
        // Seul le directeur a besoin de la connexion socket
        if (!token || currentUser.role !== 'directeur') return;
        
        // Connexion au WebSocket
        const newSocket = io('http://localhost:5001', {
            auth: { token },
            transports: ['websocket', 'polling']
        });
        
        newSocket.on('connect', () => {
            console.log('🔌 Socket connecté - Notifications en temps réel activées');
        });
        
        newSocket.on('connect_error', (error) => {
            console.error('❌ Erreur de connexion socket:', error.message);
        });
        
        newSocket.on('new_notification', (notification) => {
            console.log('📨 Nouvelle notification reçue:', notification);
            
            // Ajouter aux notifications
            setNotifications(prev => [notification, ...prev]);
            setUnreadCount(prev => prev + 1);
            
            // Afficher le toast
            setCurrentNotification(notification);
            setShowToast(true);
            
            // Jouer un son de notification (optionnel)
            try {
                const audio = new Audio('/notification-sound.mp3');
                audio.volume = 0.5;
                audio.play().catch(e => console.log('Son non joué:', e));
            } catch (e) {
                console.log('Son non disponible');
            }
            
            // Stocker dans localStorage
            const savedNotifications = JSON.parse(localStorage.getItem('notifications') || '[]');
            localStorage.setItem('notifications', JSON.stringify([notification, ...savedNotifications]));
        });
        
        setSocket(newSocket);
        
        // Charger les notifications précédentes depuis localStorage
        const savedNotifications = JSON.parse(localStorage.getItem('notifications') || '[]');
        setNotifications(savedNotifications);
        
        return () => {
            newSocket.close();
        };
    }, [token, currentUser.role]);
    
    const markAsRead = (notificationId) => {
        setNotifications(prev => 
            prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
    };
    
    const clearNotifications = () => {
        setNotifications([]);
        setUnreadCount(0);
        localStorage.removeItem('notifications');
    };
    
    const removeNotification = (index) => {
        const newNotifications = [...notifications];
        newNotifications.splice(index, 1);
        setNotifications(newNotifications);
        localStorage.setItem('notifications', JSON.stringify(newNotifications));
    };
    
    return (
        <NotificationContext.Provider value={{
            notifications,
            unreadCount,
            markAsRead,
            clearNotifications,
            removeNotification
        }}>
            {children}
            
            {/* Toast de notification */}
            <ToastContainer position="top-end" className="p-3" style={{ zIndex: 9999 }}>
                <Toast 
                    show={showToast} 
                    onClose={() => setShowToast(false)}
                    delay={8000}
                    autohide
                    bg="info"
                    className="shadow-lg"
                >
                    <Toast.Header closeButton className="bg-info text-white">
                        <strong className="me-auto">📨 CFA Kairouan - Nouvelle inscription</strong>
                        <small>maintenant</small>
                    </Toast.Header>
                    <Toast.Body className="bg-white">
                        {currentNotification && (
                            <div>
                                <div className="fw-bold mb-2">{currentNotification.title}</div>
                                <div className="small mb-3">{currentNotification.message}</div>
                                <div className="d-flex gap-2">
                                    <Button 
                                        size="sm" 
                                        variant="primary"
                                        onClick={() => {
                                            setShowToast(false);
                                            window.location.href = '/utilisateurs';
                                        }}
                                    >
                                        👥 Voir les utilisateurs
                                    </Button>
                                    <Button 
                                        size="sm" 
                                        variant="success"
                                        onClick={() => {
                                            setShowToast(false);
                                            window.location.href = '/utilisateurs';
                                        }}
                                    >
                                        ✅ Activer le compte
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Toast.Body>
                </Toast>
            </ToastContainer>
        </NotificationContext.Provider>
    );
};