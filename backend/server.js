require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const jwt = require('jsonwebtoken');


// ========== CONFIGURATION IA ==========
const IA_SERVICE_URL = process.env.IA_SERVICE_URL || 'http://localhost:5002/predict';
const MOCK_IA = process.env.MOCK_IA === 'true';

const app = express();
const server = http.createServer(app);

// Configuration Socket.IO avec CORS
const io = socketIo(server, {
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Stocker les sockets connectés par utilisateur
const userSockets = new Map();

// Middleware d'authentification socket
io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.id;
            socket.userRole = decoded.role;
            next();
        } catch (err) {
            next(new Error('Authentication error'));
        }
    } else {
        next(new Error('Authentication error'));
    }
});

io.on('connection', (socket) => {
    console.log('Nouvelle connexion socket:', socket.id);
    
    if (socket.userId) {
        userSockets.set(socket.userId, socket.id);
        console.log(`Utilisateur ${socket.userId} (${socket.userRole}) connecté`);
    }
    
    socket.on('disconnect', () => {
        if (socket.userId) {
            userSockets.delete(socket.userId);
            console.log(`Utilisateur ${socket.userId} déconnecté`);
        }
    });
});
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

// ==================== FONCTION DE NOTIFICATION ====================
const notifyDirector = async (notification) => {
    const db = require('./config/database');
    try {
        const [directors] = await db.query('SELECT id FROM users WHERE role = "directeur" AND status = "actif"');
        for (const director of directors) {
            const socketId = userSockets.get(director.id);
            if (socketId) {
                io.to(socketId).emit('new_notification', notification);
                console.log(`Notification envoyée au directeur ${director.id}`);
            }
        }
    } catch (error) {
        console.error('Erreur lors de l\'envoi de notification:', error);
    }
};

// Import des routes
const bureauOrdreRoutes = require('./routes/bureauOrdreRoutes');
const developpementRoutes = require('./routes/developpementRoutes');
const apprentissageRoutes = require('./routes/apprentissageRoutes');
const actionsSpecialesRoutes = require('./routes/actionsSpecialesRoutes');
const stagesRoutes = require('./routes/stagesRoutes');
const magasinRoutes = require('./routes/magasinRoutes');
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

// Routes
app.use('/api/bureau-ordre', bureauOrdreRoutes);
app.use('/api/developpement', developpementRoutes);
app.use('/api/apprentissage', apprentissageRoutes);
app.use('/api/actions-speciales', actionsSpecialesRoutes);
app.use('/api/stages', stagesRoutes);
app.use('/api/magasin', magasinRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Route pour les images/logo
app.get('/api/logos', (req, res) => {
    const logos = [
        { id: 1, name: 'ATFP', path: '/logos/atfp.png' },
        { id: 2, name: 'BTS', path: '/logos/bts.png' },
        { id: 3, name: 'HIKVISION', path: '/logos/hikvision.png' },
        { id: 4, name: 'Legrand', path: '/logos/legrand.png' },
        { id: 5, name: 'SOMEF', path: '/logos/somef.png' }
    ];
    res.json(logos);
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Socket.IO ready for real-time notifications`);
    console.log(`IA Service URL: ${IA_SERVICE_URL}, MOCK_IA: ${MOCK_IA}`);
});

// ==================== EXPORTATION ====================
module.exports = { io, notifyDirector, userSockets, IA_SERVICE_URL, MOCK_IA };