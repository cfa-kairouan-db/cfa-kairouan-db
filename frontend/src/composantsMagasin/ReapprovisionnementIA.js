import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Badge, Spinner, Alert, Form, Modal } from 'react-bootstrap';
import { FaRobot, FaShoppingCart, FaPrint, FaExclamationTriangle, FaSyncAlt, FaFilter } from 'react-icons/fa';
import api from '../services/api';

const ReapprovisionnementIA = ({ onRefresh, canCreate = true }) => {
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [creating, setCreating] = useState(false);
    const [periode, setPeriode] = useState(30);
    const [showPeriodModal, setShowPeriodModal] = useState(false);
    const [tempPeriode, setTempPeriode] = useState(30);

    const fetchSuggestions = async () => {
        setLoading(true);
        setError(null);
        try {
            const timestamp = Date.now();
            const response = await api.get(`/magasin/ia/reappro?periode=${periode}&_=${timestamp}`);
            setSuggestions(response.data.predictions || []);
        } catch (err) {
            console.error(err);
            setError("Impossible de charger les suggestions IA.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSuggestions();
    }, [periode]);

    const handleRefresh = () => {
        fetchSuggestions();
        if (onRefresh) onRefresh();
    };

    const handleCreateCommandes = async () => {
        if (!canCreate) {
            alert("Vous n'avez pas les droits pour créer des commandes.");
            return;
        }
        // Ne prendre que les suggestions avec quantité > 0
        const valid = suggestions.filter(s => s.quantite_recommandee > 0 && s.fournisseur_id);
        if (valid.length === 0) {
            alert("Aucune suggestion avec quantité positive et fournisseur connu.");
            return;
        }
        const fournisseursUniques = [...new Set(valid.map(s => s.fournisseur_id))];
        const nbCommandes = fournisseursUniques.length;
        if (!window.confirm(`Créer ${nbCommandes} commande(s) (une par fournisseur) ?`)) return;
        setCreating(true);
        try {
            await api.post('/magasin/commandes/auto', { suggestions: valid });
            alert(`${nbCommandes} commande(s) créée(s) avec succès !`);
            handleRefresh();
        } catch (err) {
            alert("Erreur : " + (err.response?.data?.error || err.message));
        } finally {
            setCreating(false);
        }
    };

    const handlePrint = () => {
        const printWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes');
        if (!printWindow) { alert("Popup bloqué"); return; }
        const html = `<!DOCTYPE html>
        <html><head><title>Analyse IA - Réapprovisionnement</title>
        <style>
            body{font-family:'Segoe UI',Arial,sans-serif;margin:30px}
            h1{color:#2c3e50;text-align:center}
            .info{background:#e8f4fd;padding:10px;border-radius:8px;margin-bottom:20px}
            table{width:100%;border-collapse:collapse;margin-top:15px}
            th,td{border:1px solid #ddd;padding:8px;text-align:left}
            th{background:#2c3e50;color:#fff}
            .footer{margin-top:30px;font-size:12px;text-align:center;color:#7f8c8d}
        </style></head>
        <body>
            <h1>📊 Analyse IA – Réapprovisionnement</h1>
            <div class="info">Période analysée : ${periode} jours<br>Généré le ${new Date().toLocaleString()}</div>
            ${suggestions.length === 0 ? `<div class="info">✅ Aucun produit nécessitant un réapprovisionnement.</div>` : `
            <table><thead><tr><th>Code</th><th>Produit</th><th>Fournisseur</th><th>Stock</th><th>Seuil</th><th>Consommation</th><th>Recommandé</th><th>Urgence</th></tr></thead>
            <tbody>${suggestions.map(s => `
                <tr>
                    <td>${s.code || ''}</td>
                    <td><strong>${s.designation}</strong></td>
                    <td>${s.fournisseur_nom || '—'}</td>
                    <td>${s.stock_actuel}</td>
                    <td>${s.seuil_alerte}</td>
                    <td>${s.consommation_periode || 0}</td>
                    <td>${s.quantite_recommandee || 0}</td>
                    <td>${s.niveau_alerte === 'danger' ? '⚠️ Urgent' : 'Normal'}</td>
                </tr>`).join('')}</tbody>
            </table>`}
            <div class="footer">CFA Kairouan – Service Magasin</div>
        </body></html>`;
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
        printWindow.close();
    };

    const openPeriodModal = () => {
        setTempPeriode(periode);
        setShowPeriodModal(true);
    };
    const changePeriod = () => {
        if (tempPeriode >= 1 && tempPeriode <= 365) {
            setPeriode(tempPeriode);
            setShowPeriodModal(false);
        } else alert("Période entre 1 et 365 jours.");
    };

    return (
        <Card className="shadow-sm border-info">
            <Card.Header className="bg-info text-white d-flex justify-content-between align-items-center flex-wrap">
                <div><FaRobot className="me-2" /> Recommandations IA – Réapprovisionnement</div>
                <div className="d-flex gap-2">
                    <Button variant="light" size="sm" onClick={openPeriodModal}><FaFilter className="me-1" /> Période : {periode}j</Button>
                    <Button variant="light" size="sm" onClick={handleRefresh} disabled={loading}><FaSyncAlt className={loading ? 'fa-spin' : ''} /> Actualiser</Button>
                    <Button variant="light" size="sm" onClick={handlePrint}><FaPrint /></Button>
                    {canCreate && suggestions.some(s => s.quantite_recommandee > 0 && s.fournisseur_id) && (
                        <Button variant="success" size="sm" onClick={handleCreateCommandes} disabled={creating}>
                            <FaShoppingCart className="me-1" /> {creating ? "Création..." : "Créer commandes"}
                        </Button>
                    )}
                </div>
            </Card.Header>
            <Card.Body>
                {loading && <div className="text-center py-3"><Spinner animation="border" size="sm" /> Chargement...</div>}
                {error && <Alert variant="danger">{error}</Alert>}
                {!loading && !error && suggestions.length === 0 && <Alert variant="success">✅ Aucun produit en alerte.</Alert>}
                {!loading && !error && suggestions.length > 0 && (
                    <Table responsive hover size="sm">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Produit</th>
                                <th>Fournisseur</th>
                                <th>Stock</th>
                                <th>Seuil</th>
                                <th>Consommation ({periode}j)</th>
                                <th>Recommandé</th>
                                <th>Urgence</th>
                            </tr>
                        </thead>
                        <tbody>
                            {suggestions.map(s => (
                                <tr key={s.produit_id}>
                                    <td>{s.code}</td>
                                    <td><strong>{s.designation}</strong></td>
                                    <td>{s.fournisseur_nom || '—'}</td>
                                    <td className={s.stock_actuel <= s.seuil_alerte ? 'text-danger fw-bold' : ''}>{s.stock_actuel}</td>
                                    <td>{s.seuil_alerte}</td>
                                    <td>{s.consommation_periode}</td>
                                    <td>
                                        <Badge bg={s.quantite_recommandee > 0 ? (s.niveau_alerte === 'danger' ? 'danger' : 'warning') : 'secondary'}>
                                            {s.quantite_recommandee}
                                        </Badge>
                                    </td>
                                    <td>
                                        {s.niveau_alerte === 'danger' ? 
                                            <Badge bg="danger"><FaExclamationTriangle /> Urgent</Badge> : 
                                            <Badge bg="secondary">Normal</Badge>
                                        }
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                )}
                {!canCreate && !loading && suggestions.length > 0 && (
                    <Alert variant="info" className="mt-2">Mode consultation uniquement.</Alert>
                )}
            </Card.Body>
            <Modal show={showPeriodModal} onHide={() => setShowPeriodModal(false)}>
                <Modal.Header closeButton><Modal.Title>Période d’analyse</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form.Group>
                        <Form.Label>Nombre de jours (consommation)</Form.Label>
                        <Form.Control type="number" value={tempPeriode} onChange={e => setTempPeriode(parseInt(e.target.value) || 30)} min="1" max="365" />
                    </Form.Group>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowPeriodModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={changePeriod}>Appliquer</Button>
                </Modal.Footer>
            </Modal>
        </Card>
    );
};

export default ReapprovisionnementIA;