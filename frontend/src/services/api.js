import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5001/api',
});

// Intercepteur pour ajouter le token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Intercepteur pour gérer les erreurs 401 (optionnel)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Déconnexion si token invalide
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// ========== SERVICE DASHBOARD ==========
export const dashboardService = {
    getStats: () => api.get('/dashboard/stats'),
    getContratsEvolution: () => api.get('/dashboard/contrats/evolution'),
    getConventionsEvolution: () => api.get('/dashboard/conventions/evolution'),
    getActivitiesByMonth: () => api.get('/dashboard/activities-by-month'),
};

// ========== SERVICE BUREAU D'ORDRE ==========
export const bureauOrdreService = {
    // Courriers
    getAll: () => api.get('/bureau-ordre'),
    create: (data) => api.post('/bureau-ordre', data),
    createWithFiles: (formData) => api.post('/bureau-ordre', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    update: (id, data) => api.put(`/bureau-ordre/${id}`, data),
    updateWithFiles: (id, formData) => api.put(`/bureau-ordre/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    delete: (id) => api.delete(`/bureau-ordre/${id}`),
    affecter: (id, bureau_affecte) => api.put(`/bureau-ordre/${id}/affecter`, { bureau_affecte }),
    
    // Pièces jointes
    download: (filePath) => api.get(`/bureau-ordre/download/${encodeURIComponent(filePath)}`, {
        responseType: 'blob'
    }),
    
    // Notifications
    getNotifications: () => api.get('/bureau-ordre/notifications'),
    markAsRead: (notificationId) => api.put(`/bureau-ordre/notifications/${notificationId}/lire`),
    markAllAsRead: () => api.put('/bureau-ordre/notifications/lire-tout'),
    getUnreadCount: () => api.get('/bureau-ordre/notifications/non-lues/count'),
    
    // Courrier par ID
    getCourrierById: (id) => api.get(`/bureau-ordre/courrier/${id}`),
};

// ========== SERVICE DÉVELOPPEMENT ==========
export const developpementService = {
    getAllCompanies: () => api.get('/developpement/companies'),
    getCompanyById: (id) => api.get(`/developpement/companies/${id}`),
    createCompany: (data) => api.post('/developpement/companies', data),
    updateCompany: (id, data) => api.put(`/developpement/companies/${id}`, data),
    deleteCompany: (id) => api.delete(`/developpement/companies/${id}`),
    getAllConventions: () => api.get('/developpement/conventions'),
    getConventionById: (id) => api.get(`/developpement/conventions/${id}`),
    createConvention: (data) => api.post('/developpement/conventions', data),
    updateConvention: (id, data) => api.put(`/developpement/conventions/${id}`, data),
    deleteConvention: (id) => api.delete(`/developpement/conventions/${id}`),
    getStats: () => api.get('/developpement/conventions/stats'),
};

// ========== SERVICE APPRENTISSAGE ==========
export const apprentissageService = {
    getAll: () => api.get('/apprentissage'),
    create: (data) => api.post('/apprentissage', data),
    update: (id, data) => api.put(`/apprentissage/${id}`, data),
    delete: (id) => api.delete(`/apprentissage/${id}`),
    patch: (url, data) => api.patch(`/apprentissage${url}`, data),
    get: (url) => api.get(`/apprentissage${url}`),
    post: (url, data) => api.post(`/apprentissage${url}`, data),
    getConseillers: () => api.get('/apprentissage/conseillers'),
    createConseiller: (data) => api.post('/apprentissage/conseillers', data),
    getStats: () => api.get('/apprentissage/stats'),
};

// ========== SERVICE ACTIONS SPÉCIALES ==========
export const actionsSpecialesService = {
    getAll: () => api.get('/actions-speciales'),
    create: (data) => api.post('/actions-speciales', data),
    update: (id, data) => api.put(`/actions-speciales/${id}`, data),
    delete: (id) => api.delete(`/actions-speciales/${id}`),
    patch: (url, data) => api.patch(`/actions-speciales${url}`, data),
    get: (url) => api.get(`/actions-speciales${url}`),
};

// ========== SERVICE STAGES ==========
export const stagesService = {
    getAll: () => api.get('/stages'),
    getById: (id) => api.get(`/stages/${id}`),
    create: (data) => api.post('/stages', data),
    update: (id, data) => api.put(`/stages/${id}`, data),
    delete: (id) => api.delete(`/stages/${id}`),
    patch: (url, data) => api.patch(`/stages${url}`, data),
    getStats: () => api.get('/stages/stats'),
};

// ========== SERVICE AUTHENTIFICATION & UTILISATEURS ==========
export const authService = {
    login: (credentials) => api.post('/auth/login', credentials),
    register: (userData) => api.post('/auth/register', userData),
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Pas d'appel API nécessaire si le backend n'a pas de session
        return Promise.resolve();
    },
    getProfile: () => api.get('/auth/profile'),
    updateProfile: (data) => api.put('/auth/profile', data),
    getAllUsers: () => api.get('/auth/users'),
    createUser: (userData) => api.post('/auth/users', userData),
    updateUser: (id, userData) => api.put(`/auth/users/${id}`, userData),
    deleteUser: (id) => api.delete(`/auth/users/${id}`),
    changePassword: (data) => api.put('/auth/change-password', data),
    resetPassword: (id, data) => api.put(`/auth/reset-password/${id}`, data),
};

export default api;