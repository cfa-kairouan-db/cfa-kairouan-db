import React, { useState, useEffect } from 'react';
import {
    Table, Button, Modal, Form, Badge, Row, Col, Collapse,
    InputGroup, FormControl
} from 'react-bootstrap';
import {
    FaPlus, FaEdit, FaPrint, FaSearch, FaFilter, FaUndo,
    FaEye, FaFileExcel
} from 'react-icons/fa';
import * as XLSX from 'xlsx';
import api from '../services/api';

const ReceptionsList = ({ canEdit, onRefresh }) => {
    const [receptions, setReceptions] = useState([]);
    const [filteredReceptions, setFilteredReceptions] = useState([]);
    const [commandes, setCommandes] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentReception, setCurrentReception] = useState(null);
    const [formData, setFormData] = useState({
        commande_id: '',
        numero_reception: '',
        date_reception: '',
        conforme_qualitative: false,
        conforme_quantitative: false,
        observations: ''
    });

    // États pour la consultation
    const [showConsultModal, setShowConsultModal] = useState(false);
    const [selectedReception, setSelectedReception] = useState(null);
    const [commandeDetails, setCommandeDetails] = useState(null);

    // Filtres
    const [showFilters, setShowFilters] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [searchStatut, setSearchStatut] = useState('all');

    const fetchData = async () => {
        try {
            const [recRes, cmdRes] = await Promise.all([
                api.get('/magasin/receptions'),
                api.get('/magasin/commandes?statut=envoye&statut=partiellement_recu')
            ]);
            setReceptions(recRes.data);
            setCommandes(cmdRes.data);
            applyFilters(recRes.data);
            if (onRefresh) onRefresh();
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => { fetchData(); }, []);

    useEffect(() => {
        applyFilters(receptions);
    }, [searchText, searchStatut, receptions]);

    const applyFilters = (data) => {
        let filtered = [...data];
        if (searchText.trim()) {
            const lower = searchText.toLowerCase();
            filtered = filtered.filter(r =>
                r.numero_reception?.toLowerCase().includes(lower) ||
                r.commande_numero?.toLowerCase().includes(lower) ||
                r.fournisseur_nom?.toLowerCase().includes(lower)
            );
        }
        if (searchStatut !== 'all') {
            const estDefinitive = (r) => r.conforme_qualitative && r.conforme_quantitative;
            if (searchStatut === 'definitive') filtered = filtered.filter(r => estDefinitive(r));
            else if (searchStatut === 'provisoire') filtered = filtered.filter(r => !estDefinitive(r));
        }
        setFilteredReceptions(filtered);
    };

    const resetFilters = () => {
        setSearchText('');
        setSearchStatut('all');
    };

    const handleSubmit = async () => {
        try {
            if (editMode && currentReception) {
                await api.put(`/magasin/receptions/${currentReception.id}`, {
                    conforme_qualitative: formData.conforme_qualitative,
                    conforme_quantitative: formData.conforme_quantitative,
                    observations: formData.observations
                });
                alert('Réception mise à jour avec succès');
            } else {
                await api.post('/magasin/receptions', formData);
                alert('Réception enregistrée avec succès');
            }
            setShowModal(false);
            fetchData();
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.error || 'Erreur lors de l\'enregistrement');
        }
    };

    const openModal = (reception = null) => {
        if (reception) {
            setEditMode(true);
            setCurrentReception(reception);
            setFormData({
                commande_id: reception.commande_id,
                numero_reception: reception.numero_reception,
                date_reception: reception.date_reception,
                conforme_qualitative: reception.conforme_qualitative,
                conforme_quantitative: reception.conforme_quantitative,
                observations: reception.observations || ''
            });
        } else {
            setEditMode(false);
            setCurrentReception(null);
            setFormData({
                commande_id: '',
                numero_reception: '',
                date_reception: '',
                conforme_qualitative: false,
                conforme_quantitative: false,
                observations: ''
            });
        }
        setShowModal(true);
    };

    // ---------- Consultation ----------
    const handleConsult = async (reception) => {
        setSelectedReception(reception);
        setShowConsultModal(true);
        // Récupérer les détails de la commande associée pour afficher les lignes
        try {
            const res = await api.get(`/magasin/commandes/${reception.commande_id}`);
            setCommandeDetails(res.data);
        } catch (error) {
            console.error('Erreur chargement commande', error);
            setCommandeDetails(null);
        }
    };

    // ---------- Export Excel de la fiche réception ----------
    const exportToExcel = (reception, commande) => {
        if (!reception) return;
        // Données de la réception
        const lignes = (commande?.lignes || [])
            .filter(l => (l.quantite_commandee || l.quantite) > 0)
            .map(l => ({
                'Désignation': l.designation || l.produit_designation || '',
                'Quantité commandée': l.quantite_commandee || l.quantite || 0,
                'Unité': l.unite || ''
            }));
        // Ajouter une ligne d'en-tête avec les infos de la réception
        const header = [{
            'Désignation': `Réception N° ${reception.numero_reception}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Commande : ${reception.commande_numero}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Fournisseur : ${reception.fournisseur_nom || ''}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Date : ${new Date(reception.date_reception).toLocaleDateString()}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Qualitative : ${reception.conforme_qualitative ? 'Conforme' : 'Non conforme'}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Quantitative : ${reception.conforme_quantitative ? 'Conforme' : 'Non conforme'}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Statut : ${reception.conforme_qualitative && reception.conforme_quantitative ? 'Définitive' : 'Provisoire'}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': `Observations : ${reception.observations || 'Aucune'}`,
            'Quantité commandée': '',
            'Unité': ''
        }, {
            'Désignation': '--- ARTICLES ---',
            'Quantité commandée': '',
            'Unité': ''
        }];
        const data = [...header, ...lignes];
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Fiche Réception');
        XLSX.writeFile(wb, `Reception_${reception.numero_reception || 'sans_numero'}.xlsx`);
    };

    // ---------- Impression du bon individuel (existante) ----------
    const handlePrint = async (reception) => {
        let lignesHtml = '<tr><td colspan="3" class="text-center">Aucun détail disponible</td></tr>';
        try {
            const res = await api.get(`/magasin/commandes/${reception.commande_id}`);
            const commande = res.data;
            if (commande.lignes && commande.lignes.length) {
                lignesHtml = commande.lignes
                    .filter(l => (l.quantite_commandee || l.quantite) > 0)
                    .map(l => `
                        <tr>
                            <td>${l.designation || l.produit_designation || ''}</td>
                            <td class="text-center">${l.quantite_commandee || l.quantite}</td>
                            <td class="text-center">${l.unite || ''}</td>
                        </tr>
                    `).join('');
            }
        } catch (err) {
            console.error('Erreur chargement détails commande', err);
        }

        const printWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes,toolbar=yes');
        if (!printWindow) {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez que votre navigateur autorise les popups.');
            return;
        }
        printWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head><title>Bon de réception N° ${reception.numero_reception}</title>
            <style>
                * { margin:0; padding:0; box-sizing:border-box; }
                body { font-family: 'Segoe UI', Arial, sans-serif; margin: 2cm; background: white; }
                .print-container { max-width: 1100px; margin: 0 auto; }
                .header { text-align: center; margin-bottom: 30px; }
                .title { font-size: 28px; font-weight: bold; text-transform: uppercase; color: #2c3e50; }
                .subtitle { font-size: 16px; color: #555; }
                .info { margin: 20px 0; border: 1px solid #ddd; padding: 15px; border-radius: 8px; background: #f9f9f9; }
                .info p { margin: 5px 0; }
                table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                th, td { border: 1px solid #333; padding: 8px; text-align: left; vertical-align: top; }
                th { background: #2c3e50; color: white; text-align: center; }
                .text-center { text-align: center; }
                .signatures { display: flex; justify-content: space-between; margin-top: 50px; }
                .signature { width: 200px; border-top: 1px solid #000; padding-top: 5px; text-align: center; }
                .footer { margin-top: 40px; text-align: center; font-size: 11px; color: #777; border-top: 1px solid #eee; padding-top: 15px; }
                @media print { body { margin: 0; padding: 0; } }
            </style>
            </head>
            <body>
                <div class="print-container">
                    <div class="header">
                        <div class="title">BON DE RÉCEPTION</div>
                        <div class="subtitle">N° ${reception.numero_reception}</div>
                    </div>
                    <div class="info">
                        <p><strong>Commande associée :</strong> ${reception.commande_numero}</p>
                        <p><strong>Date de réception :</strong> ${new Date(reception.date_reception).toLocaleDateString('fr-FR')}</p>
                        <p><strong>Conformité qualitative :</strong> ${reception.conforme_qualitative ? '✅ Conforme' : '❌ Non conforme'}</p>
                        <p><strong>Conformité quantitative :</strong> ${reception.conforme_quantitative ? '✅ Conforme' : '❌ Non conforme'}</p>
                        <p><strong>Statut :</strong> ${reception.conforme_qualitative && reception.conforme_quantitative ? 'DÉFINITIVE' : 'PROVISOIRE'}</p>
                        ${reception.observations ? `<p><strong>Observations :</strong> ${reception.observations}</p>` : ''}
                    </div>
                    <h4>Articles réceptionnés</h4>
                    <table><thead><tr><th>Désignation</th><th class="text-center">Quantité</th><th class="text-center">Unité</th></tr></thead>
                    <tbody>${lignesHtml}</tbody></table>
                    <div class="signatures">
                        <div class="signature">Signature du fournisseur</div>
                        <div class="signature">Visa du magasinier</div>
                    </div>
                    <div class="footer">CFA Kairouan – Service Magasin – ${new Date().toLocaleString('fr-FR')}</div>
                </div>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
    };

    // ---------- Impression de la liste filtrée (existante) ----------
    const handlePrintList = () => {
        const data = filteredReceptions;
        const title = "Liste des réceptions - Magasin CFA Kairouan";
        const currentDate = new Date().toLocaleString('fr-FR');

        const tableRows = data.map(r => `
            <tr>
                <td>${r.numero_reception || ''}</td>
                <td>${r.commande_numero || ''}</td>
                <td>${r.fournisseur_nom || '-'}</td>
                <td>${new Date(r.date_reception).toLocaleDateString('fr-FR')}</td>
                <td class="text-center">${r.conforme_qualitative ? '✅' : '❌'}</td>
                <td class="text-center">${r.conforme_quantitative ? '✅' : '❌'}</td>
                <td class="text-center">${r.conforme_qualitative && r.conforme_quantitative ? 'Définitive' : 'Provisoire'}</td>
            </tr>
        `).join('');

        const htmlContent = `<!DOCTYPE html>
        <html><head><meta charset="UTF-8"><title>${title}</title>
        <style>
            * { margin:0; padding:0; box-sizing:border-box; }
            body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; padding: 20px; color: #333; }
            .print-container { max-width: 1200px; margin: 0 auto; background: white; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2c3e50; padding-bottom: 15px; }
            .header h1 { color: #2c3e50; font-size: 28px; }
            .filters-info { background: #f8f9fa; padding: 10px 15px; border-radius: 6px; margin-bottom: 20px; font-size: 13px; border-left: 4px solid #3498db; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th, td { border: 1px solid #ddd; padding: 10px 8px; text-align: left; vertical-align: top; }
            th { background: #2c3e50; color: white; text-align: center; }
            .text-center { text-align: center; }
            .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #95a5a6; border-top: 1px solid #ecf0f1; padding-top: 15px; }
            @media print { body { padding: 0; margin: 0; } }
        </style></head>
        <body>
            <div class="print-container">
                <div class="header"><h1>📥 LISTE DES RÉCEPTIONS</h1><p>Magasin CFA Kairouan</p></div>
                <div class="filters-info">
                    <strong>Filtres :</strong> 
                    ${searchText ? `Recherche: "${searchText}" | ` : ''}
                    ${searchStatut !== 'all' ? `Statut: ${searchStatut === 'definitive' ? 'Définitive' : 'Provisoire'} | ` : ''}
                    <strong>Total réceptions :</strong> ${data.length}
                </div>
                <table><thead>
                    <tr>
                        <th>N° réception</th>
                        <th>Commande</th>
                        <th>Fournisseur</th>
                        <th>Date réception</th>
                        <th>Qualitative</th>
                        <th>Quantitative</th>
                        <th>Statut</th>
                    </tr>
                </thead>
                <tbody>${tableRows || '<tr><td colspan="7" class="text-center">Aucune réception trouvée</td></tr>'}</tbody>
            </table>
                <div class="footer">Généré le ${currentDate}<br>CFA Kairouan – Service Magasin – Tél : 77 123 456</div>
            </div>
        </body></html>`;

        const printWindow = window.open('', '_blank', 'width=1100,height=800,scrollbars=yes,resizable=yes,toolbar=yes');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
        } else {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez que votre navigateur autorise les popups.');
        }
    };

    const getStatutReception = (rec) => {
        if (rec.conforme_qualitative && rec.conforme_quantitative)
            return <Badge bg="success">Définitive</Badge>;
        return <Badge bg="warning">Provisoire</Badge>;
    };

    const tableContainerStyle = {
        maxHeight: '500px',
        overflowY: 'auto',
        overflowX: 'auto',
        border: '1px solid #dee2e6',
        borderRadius: '8px'
    };
    const stickyHeaderStyle = {
        position: 'sticky',
        top: 0,
        backgroundColor: '#f1f3f5',
        zIndex: 10,
        boxShadow: '0 2px 2px -1px rgba(0,0,0,0.1)'
    };

    return (
        <>
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div className="d-flex gap-2">
                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <FaFilter className="me-1" /> {showFilters ? 'FILTRES' : 'FILTRES'}
                    </Button>
                    <Button variant="outline-info" onClick={handlePrintList}>
                        <FaPrint className="me-1" /> Imprimer la liste
                    </Button>
                </div>
                {canEdit && (
                    <Button variant="success" onClick={() => openModal()}>
                        <FaPlus className="me-1" /> Nouvelle réception
                    </Button>
                )}
            </div>

            {/* Section filtres masquable */}
            <Collapse in={showFilters}>
                <div id="filter-collapse">
                    <div className="p-3 mb-3 border rounded bg-light">
                        <Row className="align-items-end">
                            <Col md={6}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Recherche</Form.Label>
                                    <InputGroup>
                                        <FormControl
                                            placeholder="N° réception, commande, fournisseur..."
                                            value={searchText}
                                            onChange={(e) => setSearchText(e.target.value)}
                                        />
                                        <Button variant="outline-secondary"><FaSearch /></Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Statut</Form.Label>
                                    <Form.Select value={searchStatut} onChange={(e) => setSearchStatut(e.target.value)}>
                                        <option value="all">Tous</option>
                                        <option value="definitive">Définitive</option>
                                        <option value="provisoire">Provisoire</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Button variant="outline-warning" onClick={resetFilters} className="w-100">
                                    <FaUndo className="me-1" /> Réinitialiser
                                </Button>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Collapse>

            <div style={tableContainerStyle}>
                <Table striped bordered hover style={{ minWidth: '900px' }}>
                    <thead style={stickyHeaderStyle}>
                        <tr>
                            <th>N° réception</th>
                            <th>Commande</th>
                            <th>Fournisseur</th>
                            <th>Date réception</th>
                            <th>Qualitative</th>
                            <th>Quantitative</th>
                            <th>Statut</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredReceptions.map(r => (
                            <tr key={r.id}>
                                <td>{r.numero_reception}</td>
                                <td>{r.commande_numero}</td>
                                <td>{r.fournisseur_nom || '-'}</td>
                                <td>{new Date(r.date_reception).toLocaleDateString()}</td>
                                <td>{r.conforme_qualitative ? '✅' : '❌'}</td>
                                <td>{r.conforme_quantitative ? '✅' : '❌'}</td>
                                <td>{getStatutReception(r)}</td>
                                <td className="text-center text-nowrap">
                                    {/* Icône consultation (toujours visible) */}
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        className="me-1"
                                        onClick={() => handleConsult(r)}
                                        title="Consulter la réception"
                                    >
                                        <FaEye />
                                    </Button>
                                    {/* Impression (toujours visible) */}
                                    <Button
                                        size="sm"
                                        variant="outline-secondary"
                                        onClick={() => handlePrint(r)}
                                        title="Imprimer le bon"
                                        className="me-1"
                                    >
                                        <FaPrint />
                                    </Button>
                                    {/* Modifier uniquement si canEdit ET réception provisoire */}
                                    {canEdit && (!r.conforme_qualitative || !r.conforme_quantitative) && (
                                        <Button
                                            size="sm"
                                            variant="warning"
                                            onClick={() => openModal(r)}
                                            title="Modifier"
                                        >
                                            <FaEdit />
                                        </Button>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {filteredReceptions.length === 0 && (
                            <tr>
                                <td colSpan="8" className="text-center py-4">Aucune réception trouvée</td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            </div>

            {/* ========== MODALE DE CONSULTATION ========== */}
            <Modal
                show={showConsultModal}
                onHide={() => setShowConsultModal(false)}
                size="lg"
                centered
                backdrop="static"
                className="reception-modal"
            >
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title>📄 Fiche réception</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedReception && (
                        <div className="p-3">
                            <h1 className="text-center mb-3">Bon de réception</h1>

                            <div className="text-center mb-4">
                                <h2 className="mb-0">N° {selectedReception.numero_reception}</h2>
                                <small className="text-muted">
                                    Commande : {selectedReception.commande_numero || ''}
                                </small>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">📋 Informations générales</h6>
                                        <p><strong>Numéro réception :</strong> {selectedReception.numero_reception}</p>
                                        <p><strong>Commande :</strong> {selectedReception.commande_numero || ''}</p>
                                        <p><strong>Fournisseur :</strong> {selectedReception.fournisseur_nom || '-'}</p>
                                        <p><strong>Date réception :</strong> {new Date(selectedReception.date_reception).toLocaleDateString()}</p>
                                        <p><strong>Statut :</strong> {getStatutReception(selectedReception)}</p>
                                        {selectedReception.observations && (
                                            <p><strong>Observations :</strong> {selectedReception.observations}</p>
                                        )}
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">✅ Conformité</h6>
                                        <p><strong>Qualitative :</strong> {selectedReception.conforme_qualitative ? '✅ Conforme' : '❌ Non conforme'}</p>
                                        <p><strong>Quantitative :</strong> {selectedReception.conforme_quantitative ? '✅ Conforme' : '❌ Non conforme'}</p>
                                    </div>
                                </Col>
                            </Row>

                            {/* Lignes de la commande associée */}
                            <div className="border rounded p-3">
                                <h6 className="border-bottom pb-2">🛒 Articles réceptionnés</h6>
                                {commandeDetails ? (
                                    <Table size="sm" bordered responsive>
                                        <thead>
                                            <tr>
                                                <th>Désignation</th>
                                                <th className="text-center">Quantité commandée</th>
                                                <th className="text-center">Unité</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {(commandeDetails.lignes || [])
                                                .filter(l => (l.quantite_commandee || l.quantite) > 0)
                                                .map((l, idx) => (
                                                    <tr key={idx}>
                                                        <td>{l.designation || l.produit_designation || ''}</td>
                                                        <td className="text-center">{l.quantite_commandee || l.quantite}</td>
                                                        <td className="text-center">{l.unite || ''}</td>
                                                    </tr>
                                                ))}
                                            {(commandeDetails.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0).length === 0 && (
                                                <tr><td colSpan="3" className="text-center">Aucun article</td></tr>
                                            )}
                                        </tbody>
                                    </Table>
                                ) : (
                                    <p className="text-center text-muted">Chargement des articles...</p>
                                )}
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="primary" onClick={() => handlePrint(selectedReception)}>
                        <FaPrint className="me-2" /> Imprimer
                    </Button>
                    <Button variant="success" onClick={() => exportToExcel(selectedReception, commandeDetails)}>
                        <FaFileExcel className="me-2" /> Exporter Excel
                    </Button>
                    <Button variant="outline-secondary" onClick={() => setShowConsultModal(false)}>
                        Fermer
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* ========== MODALE DE CRÉATION / MODIFICATION (existante) ========== */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{editMode ? 'Modifier la réception' : 'Bon de réception'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Commande concernée *</Form.Label>
                            <Form.Select
                                value={formData.commande_id}
                                onChange={e => setFormData({ ...formData, commande_id: e.target.value })}
                                disabled={editMode}
                                required
                            >
                                <option value="">Choisir une commande</option>
                                {commandes.map(c => (
                                    <option key={c.id} value={c.id}>{c.numero} - {c.fournisseur_nom}</option>
                                ))}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Numéro de réception</Form.Label>
                            <Form.Control
                                value={formData.numero_reception}
                                onChange={e => setFormData({ ...formData, numero_reception: e.target.value })}
                                placeholder="Auto si vide"
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Date de réception *</Form.Label>
                            <Form.Control
                                type="date"
                                value={formData.date_reception}
                                onChange={e => setFormData({ ...formData, date_reception: e.target.value })}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Réception qualitative</Form.Label>
                            <div className="d-flex gap-3">
                                <Form.Check
                                    label="Conforme"
                                    checked={formData.conforme_qualitative === true}
                                    onChange={() => setFormData({ ...formData, conforme_qualitative: true })}
                                />
                                <Form.Check
                                    label="Non conforme"
                                    checked={formData.conforme_qualitative === false}
                                    onChange={() => setFormData({ ...formData, conforme_qualitative: false })}
                                />
                            </div>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Réception quantitative</Form.Label>
                            <div className="d-flex gap-3">
                                <Form.Check
                                    label="Conforme"
                                    checked={formData.conforme_quantitative === true}
                                    onChange={() => setFormData({ ...formData, conforme_quantitative: true })}
                                />
                                <Form.Check
                                    label="Non conforme"
                                    checked={formData.conforme_quantitative === false}
                                    onChange={() => setFormData({ ...formData, conforme_quantitative: false })}
                                />
                            </div>
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Observations</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                value={formData.observations}
                                onChange={e => setFormData({ ...formData, observations: e.target.value })}
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={handleSubmit}>
                        {editMode ? 'Mettre à jour' : 'Enregistrer réception'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default ReceptionsList;