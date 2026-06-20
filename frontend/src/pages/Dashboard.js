import React, { useState, useEffect, useRef } from 'react';
import { Card, Row, Col, ProgressBar, Alert, Spinner, Button, OverlayTrigger, Popover, ListGroup, Badge, Container, Dropdown } from 'react-bootstrap';
import { Bar, Pie, Line, Doughnut } from 'react-chartjs-2';
import {
    FaSyncAlt, FaBuilding, FaFileContract, FaCheckCircle,
    FaTimesCircle, FaClock, FaExclamationTriangle, FaChartLine,
    FaUsers, FaGraduationCap, FaBoxes, FaArrowUp, FaArrowDown,
    FaCalendarAlt, FaFilter
} from 'react-icons/fa';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
    ArcElement, PointElement, LineElement, Filler
} from 'chart.js';
import api from '../services/api';
import './Dashboard.css';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement, Filler);

// Composant de carte KPI
const KPICard = ({ title, value, icon, color, subtitle, trend, trendValue, bgColor }) => (
    <Card className="shadow-sm h-100 border-0 kpi-card" style={{ background: bgColor || 'white' }}>
        <Card.Body>
            <Row className="align-items-center">
                <Col xs={8}>
                    <small className="text-muted text-uppercase fw-bold">{title}</small>
                    <h2 className="fw-bold mb-1 mt-1">{value}</h2>
                    {subtitle && <small className="text-muted">{subtitle}</small>}
                    {trend && (
                        <div className="mt-1">
                            <Badge bg={trend === 'up' ? 'success' : 'danger'}>
                                {trend === 'up' ? <FaArrowUp /> : <FaArrowDown />}
                                {' '}{trendValue || ''}
                            </Badge>
                        </div>
                    )}
                </Col>
                <Col xs={4} className="text-end">
                    <div className="kpi-icon" style={{ color: color || '#6c63ff', fontSize: '2.5rem' }}>
                        {icon}
                    </div>
                </Col>
            </Row>
        </Card.Body>
    </Card>
);

// Composant de carte de graphique
const ChartCard = ({ title, children, height = 320, action }) => (
    <Card className="shadow-sm h-100 border-0 chart-card">
        <Card.Header className="bg-transparent border-0 d-flex justify-content-between align-items-center pt-3">
            <h6 className="mb-0 fw-bold">{title}</h6>
            {action && <div>{action}</div>}
        </Card.Header>
        <Card.Body style={{ height: height, position: 'relative' }}>
            {children}
        </Card.Body>
    </Card>
);

// Styles CSS (intégrés)
const styles = `
    .kpi-card {
        transition: transform 0.2s, box-shadow 0.2s;
        border-radius: 15px !important;
        overflow: hidden;
    }
    .kpi-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 10px 30px rgba(0,0,0,0.12) !important;
    }
    .kpi-icon {
        opacity: 0.8;
        transition: opacity 0.2s;
    }
    .kpi-card:hover .kpi-icon {
        opacity: 1;
    }
    .chart-card {
        border-radius: 15px !important;
        overflow: hidden;
    }
    .chart-card .card-header {
        padding-bottom: 0;
    }
    .dashboard-header {
        background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
        border-radius: 0 0 20px 20px;
        padding: 20px 30px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    }
    .alert-card {
        border-radius: 15px !important;
        border-left: 5px solid #ffc107;
        cursor: pointer;
        transition: all 0.2s;
    }
    .alert-card:hover {
        transform: scale(1.01);
        box-shadow: 0 4px 15px rgba(255,193,7,0.3);
    }
    .stat-progress {
        height: 6px !important;
        border-radius: 10px !important;
        background-color: #e9ecef !important;
    }
    .stat-progress .progress-bar {
        border-radius: 10px !important;
    }
    .fade-in {
        animation: fadeIn 0.5s ease-in;
    }
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
    }
    .sticky-header {
        position: sticky;
        top: 0;
        z-index: 1030;
    }
    .dashboard-body {
        padding-top: 20px;
        padding-bottom: 30px;
    }
    html, body {
        height: 100%;
        overflow-y: auto;
    }
    #root {
        height: 100%;
    }
`;

const Dashboard = () => {
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [stats, setStats] = useState(null);
    const [testsRate, setTestsRate] = useState(0);
    // Supprimer l'état stagesStats pour utiliser un état local calculé
    const [stages, setStages] = useState([]);
    const [convEvo, setConvEvo] = useState([]);
    const [contratsEvo, setContratsEvo] = useState([]);
    const [activities, setActivities] = useState([]);
    const [modulesTotal, setModulesTotal] = useState({});
    const [pieData, setPieData] = useState({ labels: ['En cours', 'Terminés', 'Résiliés'], data: [0, 0, 0] });
    const [alertesDetails, setAlertesDetails] = useState([]);
    const [error, setError] = useState(null);
    const [timeFilter, setTimeFilter] = useState('6');
    const [lastUpdate, setLastUpdate] = useState(null);
    const intervalRef = useRef(null);

    const currentUser = JSON.parse(localStorage.getItem('user'));
    const isMagasinResponsable = (currentUser?.role === 'responsable' && currentUser?.bureau === 'magasin');
    const isDirecteur = currentUser?.role === 'directeur';
    const showStockAlert = isMagasinResponsable || isDirecteur;

    const fetchWithCatch = async (promise, defaultValue = null) => {
        try {
            const res = await promise;
            return res.data;
        } catch (err) {
            console.error('API error:', err);
            return defaultValue;
        }
    };

    // Calcul de la moyenne d'assiduité à partir des stages
    const calculateAssiduiteMoyenne = (stagesList) => {
        if (!stagesList || stagesList.length === 0) return 0;
        const total = stagesList.reduce((acc, s) => acc + (parseFloat(s.assiduite) || 0), 0);
        return Math.round(total / stagesList.length);
    };

    const fetchAllData = async (showRefreshingFlag = false) => {
        if (showRefreshingFlag) setRefreshing(true);
        try {
            const statsData = await fetchWithCatch(api.get('/dashboard/stats'), {
                totalConventions: 0, totalContrats: 0, totalStages: 0,
                alertesStock: 0, tauxReussiteContrats: 0, tauxReussiteTests: 0
            });
            const testsData = await fetchWithCatch(api.get('/dashboard/tests/success-rate'), { tauxReussite: 0 });

            // Récupérer les stages réels pour calculer la moyenne d'assiduité
            const stagesData = await fetchWithCatch(api.get('/stages'), []);
            setStages(stagesData);

            const convData = await fetchWithCatch(api.get('/dashboard/conventions/evolution'), []);
            const contratsData = await fetchWithCatch(api.get('/dashboard/contrats/evolution'), []);
            const actsData = await fetchWithCatch(api.get('/dashboard/activities-by-month'), []);
            const modulesData = await fetchWithCatch(api.get('/dashboard/modules-total'), {});
            const pieStats = await fetchWithCatch(api.get('/dashboard/contrats-pie'), { en_cours: 0, termine: 0, resilie: 0 });

            let alertesDetailsData = [];
            if (showStockAlert) {
                alertesDetailsData = await fetchWithCatch(api.get('/dashboard/alertes-stock-details'), []);
            }
            setAlertesDetails(alertesDetailsData);

            setStats(statsData);
            setTestsRate(testsData.tauxReussite || 0);
            setConvEvo(convData);
            setContratsEvo(contratsData);
            setActivities(actsData);
            setModulesTotal(modulesData);
            setPieData({
                labels: ['En cours', 'Terminés', 'Résiliés'],
                data: [pieStats.en_cours || 0, pieStats.termine || 0, pieStats.resilie || 0]
            });
            setLastUpdate(new Date());
            setError(null);
        } catch (err) {
            console.error(err);
            setError("Erreur lors du chargement des données.");
        } finally {
            setLoading(false);
            if (showRefreshingFlag) setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchAllData();
        intervalRef.current = setInterval(() => fetchAllData(true), 30000);
        return () => clearInterval(intervalRef.current);
    }, []);

    const handleManualRefresh = () => fetchAllData(true);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    boxWidth: 12,
                    padding: 15,
                    usePointStyle: true,
                    pointStyle: 'circle',
                    font: { size: 11 }
                }
            },
            tooltip: {
                backgroundColor: 'rgba(0,0,0,0.8)',
                titleFont: { weight: 'bold' },
                bodyFont: { size: 12 },
                cornerRadius: 8,
                padding: 12
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(0,0,0,0.05)' }
            },
            x: {
                grid: { display: false }
            }
        }
    };

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ height: '100vh' }}>
                <div className="text-center">
                    <Spinner animation="border" variant="primary" style={{ width: '3rem', height: '3rem' }} />
                    <p className="mt-3 text-muted">Chargement du tableau de bord...</p>
                </div>
            </div>
        );
    }

    if (error) return <Alert variant="danger" className="m-4">{error}</Alert>;

    // Calcul de la moyenne d'assiduité
    const assiduiteMoyenne = calculateAssiduiteMoyenne(stages);
    const assiduiteDisplay = `${assiduiteMoyenne}%`;
    const assiduiteSubtitle = stages.length > 0 ? `sur ${stages.length} stage(s)` : 'Aucun stage';

    // Données des graphiques (inchangées)
    const convChartData = {
        labels: convEvo.map(i => i.mois),
        datasets: [
            {
                label: 'Total conventions',
                data: convEvo.map(i => i.total),
                borderColor: '#4A6CF7',
                backgroundColor: 'rgba(74,108,247,0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#4A6CF7'
            },
            {
                label: 'En vigueur',
                data: convEvo.map(i => i.en_vigueur),
                borderColor: '#00D2D3',
                backgroundColor: 'rgba(0,210,211,0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#00D2D3'
            }
        ]
    };

    const contratsChartData = {
        labels: contratsEvo.map(i => i.mois),
        datasets: [
            {
                label: 'Total contrats',
                data: contratsEvo.map(i => i.total),
                borderColor: '#FF6B6B',
                backgroundColor: 'rgba(255,107,107,0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#FF6B6B'
            },
            {
                label: 'En cours',
                data: contratsEvo.map(i => i.en_cours),
                borderColor: '#845EC2',
                backgroundColor: 'rgba(132,94,194,0.1)',
                fill: true,
                tension: 0.4,
                pointBackgroundColor: '#845EC2'
            }
        ]
    };

    const activitiesChartData = {
        labels: activities.map(i => i.mois),
        datasets: [
            { label: 'Bureau Ordre', data: activities.map(i => i.bureau_ordre), borderColor: '#FF6B6B', backgroundColor: 'rgba(255,107,107,0.1)', tension: 0.4 },
            { label: 'Développement', data: activities.map(i => i.developpement), borderColor: '#4A6CF7', backgroundColor: 'rgba(74,108,247,0.1)', tension: 0.4 },
            { label: 'Apprentissage', data: activities.map(i => i.apprentissage), borderColor: '#00D2D3', backgroundColor: 'rgba(0,210,211,0.1)', tension: 0.4 },
            { label: 'Actions Spéciales', data: activities.map(i => i.actions_speciales), borderColor: '#FFC048', backgroundColor: 'rgba(255,192,72,0.1)', tension: 0.4 }
        ]
    };

    const barChartData = {
        labels: Object.keys(modulesTotal),
        datasets: [
            {
                label: 'Total activités',
                data: Object.values(modulesTotal),
                backgroundColor: ['#4A6CF7', '#FF6B6B', '#00D2D3', '#845EC2', '#FFC048'],
                borderRadius: 8,
                borderSkipped: false
            }
        ]
    };

    const pieChartData = {
        labels: ['En cours', 'Terminés', 'Résiliés'],
        datasets: [
            {
                data: pieData.data,
                backgroundColor: ['#4A6CF7', '#00D2D3', '#FF6B6B'],
                borderWidth: 3,
                borderColor: '#ffffff'
            }
        ]
    };

    const stockPopover = (
        <Popover id="popover-stock-alertes" className="shadow-lg" style={{ minWidth: '280px' }}>
            <Popover.Header as="h3" className="bg-warning bg-opacity-10">
                <FaExclamationTriangle className="text-warning me-2" />
                Produits en alerte
            </Popover.Header>
            <Popover.Body style={{ maxHeight: '300px', overflowY: 'auto' }}>
                {alertesDetails.length === 0 ? (
                    <div className="text-center py-3 text-muted">
                        <FaCheckCircle className="text-success mb-2" size={24} />
                        <p className="mb-0">Aucun produit en alerte</p>
                    </div>
                ) : (
                    <ListGroup variant="flush">
                        {alertesDetails.map(p => (
                            <ListGroup.Item key={p.id} className="px-0 py-2 border-bottom">
                                <div className="d-flex justify-content-between align-items-center">
                                    <div>
                                        <strong>{p.code}</strong>
                                        <div className="text-muted small">{p.designation}</div>
                                    </div>
                                    <Badge bg="danger" pill>
                                        Stock: {p.stock_actuel}
                                    </Badge>
                                </div>
                                <ProgressBar
                                    now={(p.stock_actuel / p.seuil_alerte) * 100}
                                    variant="danger"
                                    className="mt-1"
                                    style={{ height: '4px' }}
                                />
                            </ListGroup.Item>
                        ))}
                    </ListGroup>
                )}
            </Popover.Body>
        </Popover>
    );

    return (
        <>
            <style>{styles}</style>

            {/* En-tête STICKY */}
            <div className="dashboard-header sticky-header">
                <Container fluid>
                    <Row className="align-items-center">
                        <Col md={6}>
                            <h1 className="text-white mb-0 fs-2 fw-bold">
                                <FaChartLine className="me-3" />
                                Tableau de Bord
                            </h1>
                            <small className="text-white-50">
                                CFA Kairouan - Vue d'ensemble
                                {lastUpdate && (
                                    <span className="ms-3">
                                        <FaClock className="me-1" />
                                        Mis à jour: {lastUpdate.toLocaleTimeString()}
                                    </span>
                                )}
                            </small>
                        </Col>
                        <Col md={6} className="text-end">
                            <div className="d-inline-flex gap-2">
                                <Dropdown>
                                    <Dropdown.Toggle variant="light" size="sm" className="rounded-pill">
                                        <FaCalendarAlt className="me-1" />
                                        Période: 6 mois
                                    </Dropdown.Toggle>
                                    <Dropdown.Menu>
                                        <Dropdown.Item onClick={() => setTimeFilter('3')}>3 mois</Dropdown.Item>
                                        <Dropdown.Item onClick={() => setTimeFilter('6')}>6 mois</Dropdown.Item>
                                        <Dropdown.Item onClick={() => setTimeFilter('12')}>1 an</Dropdown.Item>
                                        <Dropdown.Item onClick={() => setTimeFilter('all')}>Tout</Dropdown.Item>
                                    </Dropdown.Menu>
                                </Dropdown>
                                <Button
                                    variant="light"
                                    size="sm"
                                    onClick={handleManualRefresh}
                                    disabled={refreshing}
                                    className="rounded-pill"
                                >
                                    <FaSyncAlt className={refreshing ? 'fa-spin' : ''} />
                                    {' '}{refreshing ? 'Actualisation...' : 'Actualiser'}
                                </Button>
                            </div>
                        </Col>
                    </Row>
                </Container>
            </div>

            {/* Corps du dashboard */}
            <Container fluid className="dashboard-body">
                {/* Alerte stock */}
                {stats?.alertesStock > 0 && showStockAlert && (
                    <OverlayTrigger trigger={['hover', 'focus']} placement="bottom" overlay={stockPopover}>
                        <Alert variant="warning" className="alert-card mb-4 fade-in">
                            <div className="d-flex align-items-center">
                                <FaExclamationTriangle className="fs-4 me-3 text-warning" />
                                <div>
                                    <strong>{stats.alertesStock} alerte(s) stock</strong>
                                    <div className="text-muted small">Passez la souris pour voir les détails des produits sous seuil</div>
                                </div>
                                <Badge bg="warning" className="ms-auto text-dark" pill>
                                    {alertesDetails.length} produits
                                </Badge>
                            </div>
                        </Alert>
                    </OverlayTrigger>
                )}
                {stats?.alertesStock > 0 && !showStockAlert && (
                    <Alert variant="warning" className="mb-4 fade-in">
                        <FaExclamationTriangle className="me-2" />
                        {stats.alertesStock} alerte(s) stock (produits sous seuil).
                    </Alert>
                )}

                {/* KPI Cards */}
                <Row className="mb-4 g-3 fade-in">
                    <Col lg={3} md={6}>
                        <KPICard
                            title="Conventions"
                            value={stats?.totalConventions || 0}
                            icon={<FaBuilding />}
                            color="#4A6CF7"
                            bgColor="white"
                            trend="up"
                            trendValue="+12%"
                        />
                    </Col>
                    <Col lg={3} md={6}>
                        <KPICard
                            title="Contrats Apprentissage"
                            value={stats?.totalContrats || 0}
                            icon={<FaFileContract />}
                            color="#00D2D3"
                            bgColor="white"
                            trend="up"
                            trendValue="+8%"
                        />
                    </Col>
                    <Col lg={3} md={6}>
                        <KPICard
                            title="Taux Réussite Tests"
                            value={`${testsRate}%`}
                            icon={<FaGraduationCap />}
                            color="#FFC048"
                            bgColor="white"
                            trend={testsRate > 60 ? 'up' : 'down'}
                            trendValue={testsRate > 60 ? '+5%' : '-3%'}
                        />
                    </Col>
                    <Col lg={3} md={6}>
                        <KPICard
                            title="Taux Assiduité"
                            value={assiduiteDisplay}
                            icon={<FaUsers />}
                            color="#845EC2"
                            bgColor="white"
                            subtitle={assiduiteSubtitle}
                        />
                    </Col>
                </Row>

                {/* Graphiques (inchangés) */}
                <Row className="mb-4 g-3 fade-in">
                    <Col lg={4}>
                        <ChartCard title="📈 Évolution des conventions">
                            {convEvo.length ? (
                                <Line data={convChartData} options={chartOptions} />
                            ) : (
                                <div className="d-flex justify-content-center align-items-center h-100 text-muted">
                                    <p>Aucune donnée disponible</p>
                                </div>
                            )}
                        </ChartCard>
                    </Col>
                    <Col lg={4}>
                        <ChartCard title="📊 Évolution des contrats">
                            {contratsEvo.length ? (
                                <Line data={contratsChartData} options={chartOptions} />
                            ) : (
                                <div className="d-flex justify-content-center align-items-center h-100 text-muted">
                                    <p>Aucune donnée disponible</p>
                                </div>
                            )}
                        </ChartCard>
                    </Col>
                    <Col lg={4}>
                        <ChartCard title="🥧 Statut des contrats">
                            <Doughnut data={pieChartData} options={chartOptions} />
                        </ChartCard>
                    </Col>
                </Row>

                <Row className="mb-4 g-3 fade-in">
                    <Col lg={8}>
                        <ChartCard title="📊 Activités par module (mensuel)" height={380}>
                            {activities.length ? (
                                <Line data={activitiesChartData} options={chartOptions} />
                            ) : (
                                <div className="d-flex justify-content-center align-items-center h-100 text-muted">
                                    <p>Aucune donnée disponible</p>
                                </div>
                            )}
                        </ChartCard>
                    </Col>
                    <Col lg={4}>
                        <ChartCard title="📊 Total activités par module" height={380}>
                            {Object.keys(modulesTotal).length ? (
                                <Bar data={barChartData} options={chartOptions} />
                            ) : (
                                <div className="d-flex justify-content-center align-items-center h-100 text-muted">
                                    <p>Aucune donnée disponible</p>
                                </div>
                            )}
                        </ChartCard>
                    </Col>
                </Row>

                <footer className="text-center text-muted py-4 border-top">
                    <small>
                        © 2025 CFA Kairouan - Tous droits réservés
                        <span className="mx-3">•</span>
                        Version 2.0
                        <span className="mx-3">•</span>
                        <span className="text-success">●</span> Système opérationnel
                    </small>
                </footer>
            </Container>
        </>
    );
};

export default Dashboard;