import React, { useState, useEffect, useMemo } from 'react';
import { Table, Button, Modal, Form, Badge, Row, Col, Collapse } from 'react-bootstrap';
import {
    FaPlus, FaTrash, FaPrint, FaEdit, FaFilter, FaUndo,
    FaEye, FaFileExcel
} from 'react-icons/fa';
import * as XLSX from 'xlsx';
import api from '../services/api';

const CommandesList = ({ canEdit, onRefresh }) => {
    const [commandes, setCommandes] = useState([]);
    const [fournisseurs, setFournisseurs] = useState([]);
    const [produits, setProduits] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [currentCommande, setCurrentCommande] = useState(null);
    const [formData, setFormData] = useState({
        fournisseur_id: '',
        numero_commande: '',
        date_commande: '',
        commentaire: '',
        lignes: []
    });
    const [ligneTemp, setLigneTemp] = useState({
        produit_id: '',
        quantite: '',
        prix_unitaire_ht: ''
    });
    const [showNewFournisseur, setShowNewFournisseur] = useState(false);
    const [newFournisseur, setNewFournisseur] = useState({
        raison_sociale: '',
        matricule_fiscale: '',
        rib: '',
        personne_contact: '',
        telephone: '',
        email: '',
        adresse: ''
    });
    const [showNewProduit, setShowNewProduit] = useState(false);
    const [newProduit, setNewProduit] = useState({
        code: '',
        designation: '',
        categorie: 'consommable',
        unite: '',
        prix_unitaire_ht: 0,
        tva: 19,
        seuil_alerte: 5,
        stock_actuel: 0
    });

    // Filtres
    const [showFilters, setShowFilters] = useState(false);
    const [searchFournisseur, setSearchFournisseur] = useState('');
    const [searchNumero, setSearchNumero] = useState('');
    const [searchStatut, setSearchStatut] = useState('all');
    const [searchDateDebut, setSearchDateDebut] = useState('');
    const [searchDateFin, setSearchDateFin] = useState('');

    // États pour la consultation
    const [showConsultModal, setShowConsultModal] = useState(false);
    const [selectedCommande, setSelectedCommande] = useState(null);

    const filteredCommandes = useMemo(() => {
        let filtered = [...commandes];
        if (searchFournisseur) {
            filtered = filtered.filter(c =>
                c.fournisseur_nom?.toLowerCase().includes(searchFournisseur.toLowerCase())
            );
        }
        if (searchNumero) {
            filtered = filtered.filter(c =>
                c.numero?.toLowerCase().includes(searchNumero.toLowerCase())
            );
        }
        if (searchStatut !== 'all') {
            filtered = filtered.filter(c => c.statut === searchStatut);
        }
        if (searchDateDebut) {
            filtered = filtered.filter(c => new Date(c.date_commande) >= new Date(searchDateDebut));
        }
        if (searchDateFin) {
            filtered = filtered.filter(c => new Date(c.date_commande) <= new Date(searchDateFin));
        }
        return filtered;
    }, [commandes, searchFournisseur, searchNumero, searchStatut, searchDateDebut, searchDateFin]);

    const fetchData = async () => {
        try {
            const [cmdRes, fourRes, prodRes] = await Promise.all([
                api.get('/magasin/commandes'),
                api.get('/magasin/fournisseurs'),
                api.get('/magasin/produits')
            ]);
            setCommandes(cmdRes.data);
            setFournisseurs(fourRes.data);
            setProduits(prodRes.data);
        } catch (error) {
            console.error(error);
            alert('Erreur chargement des commandes');
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const resetFilters = () => {
        setSearchFournisseur('');
        setSearchNumero('');
        setSearchStatut('all');
        setSearchDateDebut('');
        setSearchDateFin('');
    };

    // ----- Gestion de la consultation -----
    const handleConsult = (commande) => {
        setSelectedCommande(commande);
        setShowConsultModal(true);
    };

    // ----- Export Excel de la commande -----
    const exportToExcel = (commande) => {
        if (!commande) return;
        const lignesValides = (commande.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0);
        const data = lignesValides.map(l => {
            const designation = l.designation || l.produit_designation || 'Produit inconnu';
            const quantite = l.quantite_commandee || l.quantite || 0;
            const prix = parseFloat(l.prix_unitaire_ht) || 0;
            const total = quantite * prix;
            return {
                'Désignation': designation,
                'Quantité': quantite,
                'Prix unitaire HT (DT)': prix.toFixed(3),
                'Total HT (DT)': total.toFixed(3)
            };
        });
        // Ajouter une ligne de total
        const totalGeneral = lignesValides.reduce((sum, l) => {
            const quantite = l.quantite_commandee || l.quantite || 0;
            const prix = parseFloat(l.prix_unitaire_ht) || 0;
            return sum + (quantite * prix);
        }, 0);
        data.push({
            'Désignation': 'TOTAL GÉNÉRAL HT',
            'Quantité': '',
            'Prix unitaire HT (DT)': '',
            'Total HT (DT)': totalGeneral.toFixed(3)
        });
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Commande');
        XLSX.writeFile(wb, `Commande_${commande.numero || 'sans_numero'}.xlsx`);
    };

    // ----- Impression bon individuel (existante, réutilisée) -----
    const handlePrint = (commande) => {
        const lignesValides = (commande.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0);
        const lignesHtml = lignesValides.map(l => {
            const designation = l.designation || l.produit_designation || 'Produit inconnu';
            const quantite = l.quantite_commandee || l.quantite || 0;
            const prix = parseFloat(l.prix_unitaire_ht) || 0;
            const total = (quantite * prix).toFixed(3);
            return `
                <tr>
                    <td>${designation}</td>
                    <td class="text-center">${quantite}</td>
                    <td class="text-end">${prix.toFixed(3)} DT</td>
                    <td class="text-end">${total} DT</td>
                </tr>
            `;
        }).join('');
        const totalGeneral = lignesValides.reduce((sum, l) => {
            const quantite = l.quantite_commandee || l.quantite || 0;
            const prix = parseFloat(l.prix_unitaire_ht) || 0;
            return sum + (quantite * prix);
        }, 0).toFixed(3);

        const printWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes,toolbar=yes');
        if (!printWindow) { alert('Popup bloqué'); return; }
        printWindow.document.write(`<!DOCTYPE html>
        <html><head><title>Bon de commande N° ${commande.numero}</title>
        <style>
            *{margin:0;padding:0;box-sizing:border-box}
            body{font-family:'Segoe UI',Arial,sans-serif;margin:2cm}
            .print-container{max-width:1100px;margin:0 auto}
            h2{text-align:center;color:#2c3e50}
            .info{margin:20px 0;border:1px solid #ddd;padding:10px;border-radius:5px;background:#f9f9f9}
            table{width:100%;border-collapse:collapse;margin-top:20px}
            th,td{border:1px solid #333;padding:8px}
            th{background:#2c3e50;color:#fff;text-align:center}
            .text-center{text-align:center}
            .text-end{text-align:right}
            .total{margin-top:20px;text-align:right;font-weight:bold}
            .signatures{display:flex;justify-content:space-between;margin-top:50px}
            .signature{width:200px;border-top:1px solid #000;padding-top:5px;text-align:center}
            .footer{margin-top:40px;text-align:center;font-size:11px;color:#777}
        </style></head>
        <body>
            <div class="print-container">
                <h2>Bon de commande N° ${commande.numero}</h2>
                <div class="info">
                    <p><strong>Fournisseur :</strong> ${commande.fournisseur_nom || ''}</p>
                    <p><strong>Date :</strong> ${new Date(commande.date_commande).toLocaleDateString('fr-FR')}</p>
                    <p><strong>Statut :</strong> ${commande.statut === 'envoye' ? 'Envoyé' : commande.statut === 'partiellement_recu' ? 'Partiel' : commande.statut === 'recu' ? 'Reçu' : commande.statut}</p>
                    ${commande.commentaire ? `<p><strong>Commentaire :</strong> ${commande.commentaire}</p>` : ''}
                </div>
                <table>
                    <thead><tr><th>Désignation</th><th class="text-center">Qté</th><th class="text-end">Prix unitaire HT</th><th class="text-end">Total HT</th></tr></thead>
                    <tbody>${lignesHtml || '<tr><td colspan="4" class="text-center">Aucune ligne</td></tr>'}</tbody>
                </table>
                ${lignesValides.length ? `<div class="total">Total général HT : ${totalGeneral} DT</div>` : ''}
                <div class="signatures"><div class="signature">Signature fournisseur</div><div class="signature">Visa magasinier</div></div>
                <div class="footer">CFA Kairouan – Service Magasin – ${new Date().toLocaleString('fr-FR')}</div>
            </div>
        </body></html>`);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
    };

    // ----- Impression liste filtrée (existante) -----
    const handlePrintList = () => {
        const data = filteredCommandes;
        const currentDate = new Date().toLocaleString('fr-FR');
        const tableRows = data.map(c => `
            <tr>
                <td>${c.numero || ''}</td>
                <td>${c.fournisseur_nom || ''}</td>
                <td>${new Date(c.date_commande).toLocaleDateString('fr-FR')}</td>
                <td class="text-center">${c.statut === 'envoye' ? 'Envoyé' : c.statut === 'partiellement_recu' ? 'Partiel' : c.statut === 'recu' ? 'Reçu' : c.statut}</td>
            </tr>
        `).join('');
        const html = `<!DOCTYPE html>
        <html><head><meta charset="UTF-8"><title>Liste des commandes</title>
        <style>
            *{margin:0;padding:0;box-sizing:border-box}
            body{font-family:'Segoe UI',sans-serif;padding:20px}
            .print-container{max-width:1200px;margin:0 auto}
            .header{text-align:center;margin-bottom:30px;border-bottom:2px solid #2c3e50}
            h1{color:#2c3e50}
            .filters-info{background:#f8f9fa;padding:10px;margin-bottom:20px;border-left:4px solid #3498db}
            table{width:100%;border-collapse:collapse;margin-top:10px}
            th,td{border:1px solid #ddd;padding:10px;text-align:left}
            th{background:#2c3e50;color:#fff;text-align:center}
            .text-center{text-align:center}
            .footer{margin-top:30px;text-align:center;font-size:11px;color:#95a5a6;border-top:1px solid #ecf0f1;padding-top:15px}
        </style></head>
        <body>
            <div class="print-container">
                <div class="header"><h1>📋 LISTE DES COMMANDES</h1><p>Magasin CFA Kairouan</p></div>
                <div class="filters-info">
                    <strong>Filtres :</strong> 
                    ${searchFournisseur ? `Fournisseur: ${searchFournisseur} | ` : ''}
                    ${searchNumero ? `N°: ${searchNumero} | ` : ''}
                    ${searchStatut !== 'all' ? `Statut: ${searchStatut === 'envoye' ? 'Envoyé' : searchStatut === 'partiellement_recu' ? 'Partiel' : 'Reçu'} | ` : ''}
                    ${searchDateDebut ? `Du ${new Date(searchDateDebut).toLocaleDateString('fr-FR')} | ` : ''}
                    ${searchDateFin ? `Au ${new Date(searchDateFin).toLocaleDateString('fr-FR')} | ` : ''}
                    <strong>Total :</strong> ${data.length}
                </div>
                <table>
                    <thead><tr><th>N° commande</th><th>Fournisseur</th><th>Date commande</th><th>Statut</th></tr></thead>
                    <tbody>${tableRows || '<tr><td colspan="4" class="text-center">Aucune commande</td></tr>'}</tbody>
                </table>
                <div class="footer">Généré le ${currentDate}<br>CFA Kairouan – Service Magasin – Tél : 77 123 456</div>
            </div>
        </body></html>`;
        const win = window.open('', '_blank', 'width=1100,height=800,scrollbars=yes,resizable=yes,toolbar=yes');
        if (win) { win.document.write(html); win.document.close(); win.focus(); setTimeout(() => { win.print(); win.close(); }, 300); }
        else alert('Popup bloqué');
    };

    // ----- Fonctions de création/édition (inchangées) -----
    const creerFournisseur = async () => {
        try {
            const res = await api.post('/magasin/fournisseurs', newFournisseur);
            setFournisseurs([...fournisseurs, res.data]);
            setFormData({ ...formData, fournisseur_id: res.data.id });
            setShowNewFournisseur(false);
            setNewFournisseur({ raison_sociale: '', matricule_fiscale: '', rib: '', personne_contact: '', telephone: '', email: '', adresse: '' });
            alert('Fournisseur créé');
        } catch (error) { alert(error.response?.data?.error || 'Erreur'); }
    };

    const creerProduit = async () => {
        try {
            const res = await api.post('/magasin/produits', newProduit);
            setProduits([...produits, res.data]);
            setLigneTemp({ ...ligneTemp, produit_id: res.data.id });
            setShowNewProduit(false);
            setNewProduit({ code: '', designation: '', categorie: 'consommable', unite: '', prix_unitaire_ht: 0, tva: 19, seuil_alerte: 5, stock_actuel: 0 });
            alert('Produit créé');
        } catch (error) { alert(error.response?.data?.error || 'Erreur'); }
    };

    const ajouterLigne = () => {
        const quantite = parseInt(ligneTemp.quantite);
        const prix = parseFloat(ligneTemp.prix_unitaire_ht);
        if (!ligneTemp.produit_id || isNaN(quantite) || quantite <= 0 || isNaN(prix) || prix < 0) {
            alert('Produit, quantité >0 et prix valide requis');
            return;
        }
        setFormData({
            ...formData,
            lignes: [...formData.lignes, { produit_id: parseInt(ligneTemp.produit_id), quantite, prix_unitaire_ht: prix }]
        });
        setLigneTemp({ produit_id: '', quantite: '', prix_unitaire_ht: '' });
    };

    const supprimerLigne = (index) => {
        const newLignes = [...formData.lignes];
        newLignes.splice(index, 1);
        setFormData({ ...formData, lignes: newLignes });
    };

    const handleSubmit = async () => {
        if (!formData.fournisseur_id) { alert('Fournisseur requis'); return; }
        if (!formData.date_commande) { alert('Date commande requise'); return; }
        const lignesValides = formData.lignes.filter(l => l.quantite > 0);
        if (lignesValides.length === 0) { alert('Ajoutez au moins une ligne'); return; }
        try {
            if (editMode && currentCommande) {
                await api.put(`/magasin/commandes/${currentCommande.id}`, { ...formData, lignes: lignesValides });
                alert('Commande mise à jour');
            } else {
                await api.post('/magasin/commandes', { ...formData, lignes: lignesValides });
                alert('Commande créée (statut Envoyé)');
            }
            setShowModal(false);
            fetchData();
            setFormData({ fournisseur_id: '', numero_commande: '', date_commande: '', commentaire: '', lignes: [] });
            setEditMode(false);
            setCurrentCommande(null);
        } catch (error) { alert(error.response?.data?.error || 'Erreur'); }
    };

    const openModal = (commande = null) => {
        if (commande) {
            setEditMode(true);
            setCurrentCommande(commande);
            const lignesValides = (commande.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0).map(l => ({
                produit_id: l.produit_id,
                quantite: l.quantite_commandee || l.quantite,
                prix_unitaire_ht: Number(l.prix_unitaire_ht) || 0
            }));
            setFormData({
                fournisseur_id: commande.fournisseur_id,
                numero_commande: commande.numero,
                date_commande: commande.date_commande,
                commentaire: commande.commentaire || '',
                lignes: lignesValides
            });
        } else {
            setEditMode(false);
            setCurrentCommande(null);
            setFormData({ fournisseur_id: '', numero_commande: '', date_commande: '', commentaire: '', lignes: [] });
        }
        setShowModal(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Supprimer définitivement cette commande ?')) {
            try {
                await api.delete(`/magasin/commandes/${id}`);
                alert('Commande supprimée');
                fetchData();
                if (onRefresh) onRefresh();
            } catch (error) {
                console.error(error);
                alert('Erreur suppression');
            }
        }
    };

    const getStatutBadge = (statut) => {
        switch (statut) {
            case 'recu': return <Badge bg="success">Reçu</Badge>;
            case 'partiellement_recu': return <Badge bg="warning">Partiel</Badge>;
            case 'envoye': return <Badge bg="info">Envoyé</Badge>;
            default: return <Badge bg="secondary">{statut}</Badge>;
        }
    };

    const tableContainerStyle = { maxHeight: '500px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #dee2e6', borderRadius: '8px' };
    const stickyHeaderStyle = { position: 'sticky', top: 0, backgroundColor: '#f1f3f5', zIndex: 10, boxShadow: '0 2px 2px -1px rgba(0,0,0,0.1)' };

    return (
        <>
            {/* Barre d'outils */}
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div className="d-flex gap-2">
                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <FaFilter className="me-1" /> {showFilters ? 'MASQUER FILTRES' : 'AFFICHER FILTRES'}
                    </Button>
                    <Button variant="outline-info" onClick={handlePrintList}>
                        <FaPrint className="me-1" /> Imprimer la liste
                    </Button>
                </div>
                {canEdit && (
                    <Button variant="success" onClick={() => openModal()}>
                        <FaPlus className="me-1" /> Nouvelle commande
                    </Button>
                )}
            </div>

            {/* Filtres */}
            <Collapse in={showFilters}>
                <div id="filter-collapse">
                    <div className="p-3 mb-3 border rounded bg-light">
                        <Row>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Fournisseur</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Nom..."
                                        value={searchFournisseur}
                                        onChange={e => setSearchFournisseur(e.target.value)}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>N° commande</Form.Label>
                                    <Form.Control
                                        type="text"
                                        placeholder="Numéro..."
                                        value={searchNumero}
                                        onChange={e => setSearchNumero(e.target.value)}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Statut</Form.Label>
                                    <Form.Select
                                        value={searchStatut}
                                        onChange={e => setSearchStatut(e.target.value)}
                                    >
                                        <option value="all">Tous</option>
                                        <option value="envoye">Envoyé</option>
                                        <option value="partiellement_recu">Partiel</option>
                                        <option value="recu">Reçu</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Date début</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={searchDateDebut}
                                        onChange={e => setSearchDateDebut(e.target.value)}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group>
                                    <Form.Label>Date fin</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={searchDateFin}
                                        onChange={e => setSearchDateFin(e.target.value)}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4} className="d-flex align-items-end">
                                <Button variant="outline-warning" onClick={resetFilters} className="w-100">
                                    <FaUndo className="me-1" /> Réinitialiser
                                </Button>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Collapse>

            {/* Tableau des commandes */}
            <div style={tableContainerStyle}>
                <Table striped bordered hover style={{ minWidth: '900px' }}>
                    <thead style={stickyHeaderStyle}>
                        <tr>
                            <th>N°</th>
                            <th>Fournisseur</th>
                            <th>Date commande</th>
                            <th>Statut</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredCommandes.map(c => {
                            const isReceived = c.statut === 'recu';
                            return (
                                <tr key={c.id}>
                                    <td>{c.numero}</td>
                                    <td>{c.fournisseur_nom}</td>
                                    <td>{new Date(c.date_commande).toLocaleDateString()}</td>
                                    <td>{getStatutBadge(c.statut)}</td>
                                    <td className="text-center text-nowrap">
                                        {/* Icône consultation (toujours visible) */}
                                        <Button
                                            variant="outline-info"
                                            size="sm"
                                            className="me-1"
                                            onClick={() => handleConsult(c)}
                                            title="Consulter la commande"
                                        >
                                            <FaEye />
                                        </Button>
                                        {/* Impression (toujours visible) */}
                                        <Button
                                            size="sm"
                                            variant="outline-secondary"
                                            onClick={() => handlePrint(c)}
                                            title="Imprimer le bon"
                                            className="me-1"
                                        >
                                            <FaPrint />
                                        </Button>
                                        {/* Modifier / Supprimer seulement si canEdit ET non reçue */}
                                        {canEdit && !isReceived && (
                                            <>
                                                <Button
                                                    size="sm"
                                                    variant="outline-primary"
                                                    onClick={() => openModal(c)}
                                                    className="me-1"
                                                    title="Modifier"
                                                >
                                                    <FaEdit />
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline-danger"
                                                    onClick={() => handleDelete(c.id)}
                                                    title="Supprimer"
                                                >
                                                    <FaTrash />
                                                </Button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {filteredCommandes.length === 0 && (
                            <tr>
                                <td colSpan="5" className="text-center py-4">Aucune commande trouvée</td>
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
                className="commande-modal"
            >
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title>📄 Fiche commande</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedCommande && (
                        <div className="p-3">
                            <h1 className="text-center mb-3">Bon de commande</h1>

                            <div className="text-center mb-4">
                                <h2 className="mb-0">N° {selectedCommande.numero}</h2>
                                <small className="text-muted">
                                    Fournisseur : {selectedCommande.fournisseur_nom || ''}
                                </small>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">📋 Informations générales</h6>
                                        <p><strong>Numéro :</strong> {selectedCommande.numero}</p>
                                        <p><strong>Fournisseur :</strong> {selectedCommande.fournisseur_nom || ''}</p>
                                        <p><strong>Date commande :</strong> {new Date(selectedCommande.date_commande).toLocaleDateString()}</p>
                                        <p><strong>Statut :</strong> {getStatutBadge(selectedCommande.statut)}</p>
                                        {selectedCommande.commentaire && (
                                            <p><strong>Commentaire :</strong> {selectedCommande.commentaire}</p>
                                        )}
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">📊 Détails de la commande</h6>
                                        <p><strong>Nombre de lignes :</strong> {(selectedCommande.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0).length}</p>
                                        {(() => {
                                            const lignesValides = (selectedCommande.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0);
                                            const total = lignesValides.reduce((sum, l) => {
                                                const q = l.quantite_commandee || l.quantite || 0;
                                                const p = parseFloat(l.prix_unitaire_ht) || 0;
                                                return sum + (q * p);
                                            }, 0);
                                            return <p><strong>Total général HT :</strong> {total.toFixed(3)} DT</p>;
                                        })()}
                                    </div>
                                </Col>
                            </Row>

                            <div className="border rounded p-3">
                                <h6 className="border-bottom pb-2">🛒 Lignes de commande</h6>
                                <Table size="sm" bordered responsive>
                                    <thead>
                                        <tr>
                                            <th>Produit</th>
                                            <th className="text-center">Quantité</th>
                                            <th className="text-end">Prix unitaire HT (DT)</th>
                                            <th className="text-end">Total HT (DT)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(selectedCommande.lignes || [])
                                            .filter(l => (l.quantite_commandee || l.quantite) > 0)
                                            .map((l, idx) => {
                                                const designation = l.designation || l.produit_designation || 'Produit inconnu';
                                                const quantite = l.quantite_commandee || l.quantite || 0;
                                                const prix = parseFloat(l.prix_unitaire_ht) || 0;
                                                const total = quantite * prix;
                                                return (
                                                    <tr key={idx}>
                                                        <td>{designation}</td>
                                                        <td className="text-center">{quantite}</td>
                                                        <td className="text-end">{prix.toFixed(3)}</td>
                                                        <td className="text-end">{total.toFixed(3)}</td>
                                                    </tr>
                                                );
                                            })}
                                        {(() => {
                                            const lignesValides = (selectedCommande.lignes || []).filter(l => (l.quantite_commandee || l.quantite) > 0);
                                            if (lignesValides.length === 0) {
                                                return <tr><td colSpan="4" className="text-center">Aucune ligne</td></tr>;
                                            }
                                            const total = lignesValides.reduce((sum, l) => {
                                                const q = l.quantite_commandee || l.quantite || 0;
                                                const p = parseFloat(l.prix_unitaire_ht) || 0;
                                                return sum + (q * p);
                                            }, 0);
                                            return (
                                                <tr className="fw-bold">
                                                    <td colSpan="3" className="text-end">Total général HT :</td>
                                                    <td className="text-end">{total.toFixed(3)} DT</td>
                                                </tr>
                                            );
                                        })()}
                                    </tbody>
                                </Table>
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="primary" onClick={() => handlePrint(selectedCommande)}>
                        <FaPrint className="me-2" /> Imprimer
                    </Button>
                    <Button variant="success" onClick={() => exportToExcel(selectedCommande)}>
                        <FaFileExcel className="me-2" /> Exporter Excel
                    </Button>
                    <Button variant="outline-secondary" onClick={() => setShowConsultModal(false)}>
                        Fermer
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* ========== MODALE DE CRÉATION / ÉDITION (existante) ========== */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{editMode ? 'Modifier la commande' : 'Nouvelle commande'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Fournisseur *</Form.Label>
                                    <div className="d-flex gap-2">
                                        <Form.Select
                                            value={formData.fournisseur_id}
                                            onChange={e => setFormData({ ...formData, fournisseur_id: e.target.value })}
                                        >
                                            <option value="">-- Choisir --</option>
                                            {fournisseurs.map(f => (
                                                <option key={f.id} value={f.id}>{f.raison_sociale}</option>
                                            ))}
                                        </Form.Select>
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={() => setShowNewFournisseur(true)}
                                        >
                                            +
                                        </Button>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>N° commande</Form.Label>
                                    <Form.Control
                                        type="text"
                                        value={formData.numero_commande}
                                        onChange={e => setFormData({ ...formData, numero_commande: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Date commande *</Form.Label>
                                    <Form.Control
                                        type="date"
                                        value={formData.date_commande}
                                        onChange={e => setFormData({ ...formData, date_commande: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Commentaire</Form.Label>
                                    <Form.Control
                                        as="textarea"
                                        rows={2}
                                        value={formData.commentaire}
                                        onChange={e => setFormData({ ...formData, commentaire: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>

                        <hr />
                        <h6>Lignes de commande</h6>
                        <Row className="align-items-end">
                            <Col md={5}>
                                <Form.Group>
                                    <Form.Label>Produit</Form.Label>
                                    <div className="d-flex gap-2">
                                        <Form.Select
                                            value={ligneTemp.produit_id}
                                            onChange={e => setLigneTemp({ ...ligneTemp, produit_id: e.target.value })}
                                        >
                                            <option value="">-- Choisir --</option>
                                            {produits.map(p => (
                                                <option key={p.id} value={p.id}>{p.designation} ({p.code})</option>
                                            ))}
                                        </Form.Select>
                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            onClick={() => setShowNewProduit(true)}
                                        >
                                            +
                                        </Button>
                                    </div>
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group>
                                    <Form.Label>Quantité</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="1"
                                        min="1"
                                        value={ligneTemp.quantite}
                                        onChange={e => setLigneTemp({ ...ligneTemp, quantite: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={3}>
                                <Form.Group>
                                    <Form.Label>Prix unitaire HT (DT)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="0.001"
                                        min="0"
                                        value={ligneTemp.prix_unitaire_ht}
                                        onChange={e => setLigneTemp({ ...ligneTemp, prix_unitaire_ht: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={1}>
                                <Button variant="primary" onClick={ajouterLigne}>
                                    <FaPlus />
                                </Button>
                            </Col>
                        </Row>

                        <Table size="sm" bordered className="mt-3">
                            <thead>
                                <tr>
                                    <th>Produit</th>
                                    <th>Qté</th>
                                    <th>Prix unitaire</th>
                                    <th>Total HT</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {formData.lignes.map((l, idx) => {
                                    const prod = produits.find(p => p.id === l.produit_id);
                                    const total = (l.quantite * l.prix_unitaire_ht).toFixed(3);
                                    return (
                                        <tr key={idx}>
                                            <td>{prod?.designation || l.produit_id}</td>
                                            <td>{l.quantite}</td>
                                            <td>{l.prix_unitaire_ht.toFixed(3)} DT</td>
                                            <td>{total} DT</td>
                                            <td>
                                                <Button variant="danger" size="sm" onClick={() => supprimerLigne(idx)}>
                                                    <FaTrash />
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {formData.lignes.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="text-center">Aucune ligne</td>
                                    </tr>
                                )}
                            </tbody>
                        </Table>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={handleSubmit}>
                        {editMode ? 'Mettre à jour' : 'Créer'}
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* Modal Nouveau fournisseur (inchangée) */}
            <Modal show={showNewFournisseur} onHide={() => setShowNewFournisseur(false)}>
                <Modal.Header closeButton><Modal.Title>Ajouter un fournisseur</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-2">
                            <Form.Label>Raison sociale *</Form.Label>
                            <Form.Control
                                value={newFournisseur.raison_sociale}
                                onChange={e => setNewFournisseur({ ...newFournisseur, raison_sociale: e.target.value })}
                            />
                        </Form.Group>
                        <Form.Group className="mb-2">
                            <Form.Label>Matricule fiscale</Form.Label>
                            <Form.Control
                                value={newFournisseur.matricule_fiscale}
                                onChange={e => setNewFournisseur({ ...newFournisseur, matricule_fiscale: e.target.value })}
                            />
                        </Form.Group>
                        <Form.Group className="mb-2">
                            <Form.Label>RIB</Form.Label>
                            <Form.Control
                                value={newFournisseur.rib}
                                onChange={e => setNewFournisseur({ ...newFournisseur, rib: e.target.value })}
                            />
                        </Form.Group>
                        <Form.Group className="mb-2">
                            <Form.Label>Personne contact</Form.Label>
                            <Form.Control
                                value={newFournisseur.personne_contact}
                                onChange={e => setNewFournisseur({ ...newFournisseur, personne_contact: e.target.value })}
                            />
                        </Form.Group>
                        <Form.Group className="mb-2">
                            <Form.Label>Téléphone</Form.Label>
                            <Form.Control
                                value={newFournisseur.telephone}
                                onChange={e => setNewFournisseur({ ...newFournisseur, telephone: e.target.value })}
                            />
                        </Form.Group>
                        <Form.Group className="mb-2">
                            <Form.Label>Email</Form.Label>
                            <Form.Control
                                type="email"
                                value={newFournisseur.email}
                                onChange={e => setNewFournisseur({ ...newFournisseur, email: e.target.value })}
                            />
                        </Form.Group>
                        <Form.Group className="mb-2">
                            <Form.Label>Adresse</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                value={newFournisseur.adresse}
                                onChange={e => setNewFournisseur({ ...newFournisseur, adresse: e.target.value })}
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowNewFournisseur(false)}>Annuler</Button>
                    <Button variant="primary" onClick={creerFournisseur}>Créer</Button>
                </Modal.Footer>
            </Modal>

            {/* Modal Nouveau produit (inchangée) */}
            <Modal show={showNewProduit} onHide={() => setShowNewProduit(false)} size="lg">
                <Modal.Header closeButton><Modal.Title>Ajouter un produit</Modal.Title></Modal.Header>
                <Modal.Body>
                    <Form>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Code *</Form.Label>
                                    <Form.Control
                                        value={newProduit.code}
                                        onChange={e => setNewProduit({ ...newProduit, code: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Désignation *</Form.Label>
                                    <Form.Control
                                        value={newProduit.designation}
                                        onChange={e => setNewProduit({ ...newProduit, designation: e.target.value })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Catégorie</Form.Label>
                                    <Form.Select
                                        value={newProduit.categorie}
                                        onChange={e => setNewProduit({ ...newProduit, categorie: e.target.value })}
                                    >
                                        <option value="consommable">Consommable</option>
                                        <option value="equipement">Équipement</option>
                                        <option value="autre">Autre</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Unité</Form.Label>
                                    <Form.Control
                                        value={newProduit.unite}
                                        onChange={e => setNewProduit({ ...newProduit, unite: e.target.value })}
                                        placeholder="ex: pièce, kg, m"
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Prix unitaire HT (DT)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="0.001"
                                        value={newProduit.prix_unitaire_ht}
                                        onChange={e => setNewProduit({ ...newProduit, prix_unitaire_ht: parseFloat(e.target.value) })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>TVA (%)</Form.Label>
                                    <Form.Control
                                        type="number"
                                        step="1"
                                        value={newProduit.tva}
                                        onChange={e => setNewProduit({ ...newProduit, tva: parseInt(e.target.value) })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Seuil alerte</Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={newProduit.seuil_alerte}
                                        onChange={e => setNewProduit({ ...newProduit, seuil_alerte: parseInt(e.target.value) })}
                                    />
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Stock actuel</Form.Label>
                                    <Form.Control
                                        type="number"
                                        value={newProduit.stock_actuel}
                                        onChange={e => setNewProduit({ ...newProduit, stock_actuel: parseInt(e.target.value) })}
                                    />
                                </Form.Group>
                            </Col>
                        </Row>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowNewProduit(false)}>Annuler</Button>
                    <Button variant="primary" onClick={creerProduit}>Créer</Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default CommandesList;