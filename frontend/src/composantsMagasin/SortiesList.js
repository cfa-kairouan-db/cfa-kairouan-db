import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Badge, Row, Col, Collapse, InputGroup, FormControl } from 'react-bootstrap';
import {
    FaPlus, FaCheck, FaPrint, FaSearch, FaFilter, FaUndo, FaUserPlus,
    FaEye, FaFileExcel
} from 'react-icons/fa';
import * as XLSX from 'xlsx';
import api from '../services/api';

const SortiesList = ({ canEdit, onRefresh }) => {
    const [sorties, setSorties] = useState([]);
    const [filteredSorties, setFilteredSorties] = useState([]);
    const [personnels, setPersonnels] = useState([]);
    const [personnelsFiltres, setPersonnelsFiltres] = useState([]);
    const [produits, setProduits] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [formData, setFormData] = useState({ demandeur_id: '', lignes: [] });
    const [ligneTemp, setLigneTemp] = useState({ produit_id: '', quantite: '' });
    const [filterCategorie, setFilterCategorie] = useState('tous');
    const [loading, setLoading] = useState(false);
    const [showFilters, setShowFilters] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [filterStatut, setFilterStatut] = useState('all');

    // États pour la création d'un nouveau demandeur
    const [showNewDemandeur, setShowNewDemandeur] = useState(false);
    const [newDemandeur, setNewDemandeur] = useState({
        nom: '',
        prenom: '',
        role: 'conseiller_pedagogique',
        categorie_demandeur: 'pedagogique',
        identifiant_unique: ''
    });
    const [isCreatingDemandeur, setIsCreatingDemandeur] = useState(false);

    // États pour la consultation
    const [showConsultModal, setShowConsultModal] = useState(false);
    const [selectedSortie, setSelectedSortie] = useState(null);

    const fetchData = async () => {
        try {
            const [sortieRes, persRes, prodRes] = await Promise.all([
                api.get('/magasin/sorties'),
                api.get('/magasin/personnels'),
                api.get('/magasin/produits')
            ]);
            console.log('Sorties reçues :', sortieRes.data);
            setSorties(sortieRes.data);
            setProduits(prodRes.data);
            setPersonnels(persRes.data || []);
            filtrerPersonnelsPourSelect(persRes.data || [], filterCategorie);
            if (onRefresh) onRefresh();
        } catch (error) {
            console.error('Erreur fetchData:', error);
            alert('Erreur chargement des données.');
        }
    };

    const filtrerPersonnelsPourSelect = (tous, categorie) => {
        let filtres = [...tous];
        if (categorie === 'agent')
            filtres = filtres.filter(p => p.categorie_demandeur === 'agent_administratif');
        else if (categorie === 'pedagogique')
            filtres = filtres.filter(p => p.categorie_demandeur === 'pedagogique');
        setPersonnelsFiltres(filtres);
    };

    useEffect(() => { fetchData(); }, []);
    useEffect(() => {
        filtrerPersonnelsPourSelect(personnels, filterCategorie);
    }, [filterCategorie, personnels]);

    useEffect(() => {
        let resultats = [...sorties];
        if (filterCategorie !== 'tous') {
            resultats = resultats.filter(sortie => {
                const demandeur = personnels.find(p => p.id === sortie.demandeur_id);
                if (!demandeur) return false;
                if (filterCategorie === 'agent')
                    return demandeur.categorie_demandeur === 'agent_administratif';
                if (filterCategorie === 'pedagogique')
                    return demandeur.categorie_demandeur === 'pedagogique';
                return false;
            });
        }
        if (searchText.trim()) {
            const lower = searchText.toLowerCase();
            resultats = resultats.filter(s =>
                s.numero?.toLowerCase().includes(lower) ||
                `${s.demandeur_nom} ${s.demandeur_prenom || ''}`.toLowerCase().includes(lower)
            );
        }
        if (filterStatut !== 'all') {
            resultats = resultats.filter(s => s.statut === filterStatut);
        }
        setFilteredSorties(resultats);
    }, [sorties, filterCategorie, searchText, filterStatut, personnels]);

    const resetFilters = () => {
        setSearchText('');
        setFilterStatut('all');
        setFilterCategorie('tous');
    };

    const ajouterLigne = () => {
        if (!ligneTemp.produit_id || !ligneTemp.quantite || parseInt(ligneTemp.quantite) <= 0) {
            alert('Veuillez sélectionner un produit et une quantité valide');
            return;
        }
        const produitChoisi = produits.find(p => p.id == ligneTemp.produit_id);
        if (parseInt(ligneTemp.quantite) > produitChoisi.stock_actuel) {
            alert(`Stock insuffisant. Disponible : ${produitChoisi.stock_actuel} ${produitChoisi.unite}`);
            return;
        }
        setFormData({
            ...formData,
            lignes: [...formData.lignes, {
                produit_id: parseInt(ligneTemp.produit_id),
                quantite: parseInt(ligneTemp.quantite)
            }]
        });
        setLigneTemp({ produit_id: '', quantite: '' });
    };

    const supprimerLigne = (index) => {
        const newLignes = formData.lignes.filter((_, i) => i !== index);
        setFormData({ ...formData, lignes: newLignes });
    };

    // Création d'un nouveau demandeur (personnel)
    const handleCreateDemandeur = async (e) => {
        e.preventDefault();
        if (!newDemandeur.nom.trim() || !newDemandeur.prenom.trim()) {
            alert('Le nom et le prénom sont requis');
            return;
        }
        setIsCreatingDemandeur(true);
        try {
            const response = await api.post('/magasin/personnels', newDemandeur);
            const created = response.data;
            setPersonnels(prev => [...prev, created]);
            setFormData({ ...formData, demandeur_id: created.id.toString() });
            setShowNewDemandeur(false);
            setNewDemandeur({
                nom: '',
                prenom: '',
                role: 'conseiller_pedagogique',
                categorie_demandeur: 'pedagogique',
                identifiant_unique: ''
            });
            filtrerPersonnelsPourSelect([...personnels, created], filterCategorie);
            alert('Demandeur créé avec succès');
        } catch (error) {
            console.error('Erreur création demandeur:', error);
            alert('Erreur lors de la création du demandeur: ' + (error.response?.data?.error || error.message));
        } finally {
            setIsCreatingDemandeur(false);
        }
    };

    const handleSubmit = async () => {
        if (!formData.demandeur_id) {
            alert('Veuillez sélectionner un demandeur');
            return;
        }
        if (formData.lignes.length === 0) {
            alert('Ajoutez au moins un produit');
            return;
        }
        setLoading(true);
        try {
            await api.post('/magasin/sorties', {
                demandeur_id: formData.demandeur_id,
                lignes: formData.lignes
            });
            setShowModal(false);
            setFormData({ demandeur_id: '', lignes: [] });
            fetchData();
        } catch (error) {
            alert(error.response?.data?.error || 'Erreur création demande');
        } finally {
            setLoading(false);
        }
    };

    const validerSortie = async (id) => {
        await api.put(`/magasin/sorties/${id}/valider`);
        fetchData();
    };

    const executerSortie = async (id) => {
        await api.put(`/magasin/sorties/${id}/executer`);
        fetchData();
    };

    // ---------- Impression d'un bon individuel (existante) ----------
    const handlePrint = (sortie) => {
        const lignesValides = (sortie.lignes || []).filter(l => l.quantite > 0);
        const lignesHtml = lignesValides.map(l => `
            <tr>
                <td>${l.produit_designation || l.designation || ''}</td>
                <td class="text-center">${l.quantite}</td>
                <td class="text-center">${l.unite || ''}</td>
            </tr>
        `).join('');

        const printWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes,toolbar=yes');
        if (!printWindow) {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez les popups.');
            return;
        }
        printWindow.document.write(`<!DOCTYPE html>
        <html><head><title>Bon de sortie N° ${sortie.numero}</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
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
        </style></head>
        <body>
            <div class="print-container">
                <div class="header"><div class="title">BON DE SORTIE DE MAGASIN</div><div class="subtitle">N° ${sortie.numero}</div></div>
                <div class="info">
                    <p><strong>Demandeur :</strong> ${sortie.demandeur_nom} ${sortie.demandeur_prenom || ''}</p>
                    <p><strong>Date :</strong> ${new Date(sortie.date_demande).toLocaleDateString('fr-FR')}</p>
                    <p><strong>Statut :</strong> ${sortie.statut === 'sorti' ? 'SORTI' : (sortie.statut === 'valide' ? 'VALIDÉ' : 'EN ATTENTE')}</p>
                </div>
                <h4>Articles sortis :</h4>
                <table><thead><tr><th>Désignation</th><th class="text-center">Quantité</th><th class="text-center">Unité</th></tr></thead>
                <tbody>${lignesHtml || '<tr><td colspan="3" class="text-center">Aucun article</td></tr>'}</tbody></table>
                <div class="signatures"><div class="signature">Signature du demandeur</div><div class="signature">Visa du magasinier</div></div>
                <div class="footer">CFA Kairouan – Service Magasin – ${new Date().toLocaleString('fr-FR')}</div>
            </div>
        </body></html>`);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
    };

    // ---------- Impression de la liste (existante) ----------
    const handlePrintList = () => {
        const data = filteredSorties;
        const title = "Liste des bons de sortie - Magasin CFA Kairouan";
        const currentDate = new Date().toLocaleString('fr-FR');

        const tableRows = data.map(s => `
            <tr>
                <td>${s.numero || ''}</td>
                <td>${s.demandeur_nom} ${s.demandeur_prenom || ''}</td>
                <td>${new Date(s.date_demande).toLocaleDateString('fr-FR')}</td>
                <td class="text-center">${s.statut === 'sorti' ? 'Sorti' : s.statut === 'valide' ? 'Validée' : 'En attente'}</td>
            </tr>
        `).join('');

        const htmlContent = `<!DOCTYPE html>
        <html><head><meta charset="UTF-8"><title>${title}</title>
        <style>
            *{margin:0;padding:0;box-sizing:border-box}
            body{font-family:'Segoe UI',Arial,sans-serif;background:#fff;padding:20px;color:#333}
            .print-container{max-width:1200px;margin:0 auto;background:white}
            .header{text-align:center;margin-bottom:30px;border-bottom:2px solid #2c3e50;padding-bottom:15px}
            .header h1{color:#2c3e50;font-size:28px}
            .filters-info{background:#f8f9fa;padding:10px 15px;border-radius:6px;margin-bottom:20px;font-size:13px;border-left:4px solid #3498db}
            table{width:100%;border-collapse:collapse;font-size:13px}
            th,td{border:1px solid #ddd;padding:10px 8px;text-align:left;vertical-align:top}
            th{background:#2c3e50;color:#fff;text-align:center}
            .text-center{text-align:center}
            .footer{margin-top:30px;text-align:center;font-size:11px;color:#95a5a6;border-top:1px solid #ecf0f1;padding-top:15px}
            @media print{body{padding:0;margin:0}}
        </style></head>
        <body>
            <div class="print-container">
                <div class="header"><h1>📤 LISTE DES BONS DE SORTIE</h1><p>Magasin CFA Kairouan</p></div>
                <div class="filters-info">
                    <strong>Filtres :</strong> 
                    ${filterCategorie !== 'tous' ? `Catégorie: ${filterCategorie === 'agent' ? 'Agents administratifs' : 'Corps pédagogique'} | ` : ''}
                    ${searchText ? `Recherche: "${searchText}" | ` : ''}
                    ${filterStatut !== 'all' ? `Statut: ${filterStatut === 'sorti' ? 'Sorti' : filterStatut === 'valide' ? 'Validée' : 'En attente'} | ` : ''}
                    <strong>Total :</strong> ${data.length}
                </div>
                <table><thead><tr><th>N° bon</th><th>Demandeur</th><th>Date demande</th><th>Statut</th></tr></thead>
                <tbody>${tableRows || '<tr><td colspan="4" class="text-center">Aucune sortie trouvée</td></tr>'}</tbody></table>
                <div class="footer">Généré le ${currentDate}<br>CFA Kairouan – Service Magasin – Tél : 77 123 456</div>
            </div>
        </body></html>`;

        const printWindow = window.open('', '_blank', 'width=1100,height=800,scrollbars=yes,resizable=yes,toolbar=yes');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => {
                printWindow.print();
                printWindow.close();
            }, 300);
        } else {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez que votre navigateur autorise les popups.');
        }
    };

    // ---------- Consultation ----------
    const handleConsult = (sortie) => {
        setSelectedSortie(sortie);
        setShowConsultModal(true);
    };

    // ---------- Export Excel de la fiche sortie ----------
    const exportToExcel = (sortie) => {
        if (!sortie) return;
        const lignesValides = (sortie.lignes || []).filter(l => l.quantite > 0);
        const header = [
            { 'Désignation': `Bon de sortie N° ${sortie.numero}`, 'Quantité': '', 'Unité': '' },
            { 'Désignation': `Demandeur : ${sortie.demandeur_nom} ${sortie.demandeur_prenom || ''}`, 'Quantité': '', 'Unité': '' },
            { 'Désignation': `Date : ${new Date(sortie.date_demande).toLocaleDateString()}`, 'Quantité': '', 'Unité': '' },
            { 'Désignation': `Statut : ${sortie.statut === 'sorti' ? 'Sorti' : sortie.statut === 'valide' ? 'Validée' : 'En attente'}`, 'Quantité': '', 'Unité': '' },
            { 'Désignation': '--- ARTICLES ---', 'Quantité': '', 'Unité': '' }
        ];
        const articles = lignesValides.map(l => ({
            'Désignation': l.produit_designation || l.designation || '',
            'Quantité': l.quantite,
            'Unité': l.unite || ''
        }));
        const data = [...header, ...articles];
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Fiche Sortie');
        XLSX.writeFile(wb, `Sortie_${sortie.numero || 'sans_numero'}.xlsx`);
    };

    const getStatutBadge = (statut) => {
        if (statut === 'sorti') return <Badge bg="success">Sorti</Badge>;
        if (statut === 'valide') return <Badge bg="warning">Validée</Badge>;
        return <Badge bg="secondary">En attente</Badge>;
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
            {/* Barre d'outils */}
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div className="d-flex gap-2">
                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <FaFilter className="me-1" /> {showFilters ? 'Masquer filtres' : 'Afficher filtres'}
                    </Button>
                    <Form.Group className="d-flex gap-2 align-items-center">
                        <Form.Label className="mb-0">Catégorie demandeur :</Form.Label>
                        <Form.Select value={filterCategorie} onChange={e => setFilterCategorie(e.target.value)} style={{ width: 'auto' }}>
                            <option value="tous">Tous</option>
                            <option value="agent">Agents administratifs</option>
                            <option value="pedagogique">Corps pédagogique</option>
                        </Form.Select>
                    </Form.Group>
                    <Button variant="outline-info" onClick={handlePrintList}>
                        <FaPrint className="me-1" /> Imprimer la liste
                    </Button>
                </div>
                {canEdit && (
                    <Button variant="success" onClick={() => setShowModal(true)}>
                        <FaPlus className="me-1" /> Nouvelle demande
                    </Button>
                )}
            </div>

            {/* Filtres */}
            <Collapse in={showFilters}>
                <div id="filter-collapse">
                    <div className="p-3 mb-3 border rounded bg-light">
                        <Row className="align-items-end">
                            <Col md={5}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Recherche</Form.Label>
                                    <InputGroup>
                                        <FormControl
                                            placeholder="N° bon, demandeur..."
                                            value={searchText}
                                            onChange={e => setSearchText(e.target.value)}
                                        />
                                        <Button variant="outline-secondary"><FaSearch /></Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Statut</Form.Label>
                                    <Form.Select value={filterStatut} onChange={e => setFilterStatut(e.target.value)}>
                                        <option value="all">Tous</option>
                                        <option value="en_attente">En attente</option>
                                        <option value="valide">Validée</option>
                                        <option value="sorti">Sorti</option>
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

            {/* Tableau des sorties */}
            <div style={tableContainerStyle}>
                <Table striped bordered hover style={{ minWidth: '800px' }}>
                    <thead style={stickyHeaderStyle}>
                        <tr>
                            <th>N°</th>
                            <th>Demandeur</th>
                            <th>Date demande</th>
                            <th>Statut</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredSorties.map(s => (
                            <tr key={s.id}>
                                <td>{s.numero}</td>
                                <td>{s.demandeur_nom} {s.demandeur_prenom || ''}</td>
                                <td>{new Date(s.date_demande).toLocaleDateString()}</td>
                                <td>{getStatutBadge(s.statut)}</td>
                                <td className="text-center text-nowrap">
                                    {/* Icône consultation (toujours visible) */}
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        className="me-1"
                                        onClick={() => handleConsult(s)}
                                        title="Consulter la sortie"
                                    >
                                        <FaEye />
                                    </Button>
                                    {/* Impression (toujours visible) */}
                                    <Button
                                        size="sm"
                                        variant="outline-secondary"
                                        onClick={() => handlePrint(s)}
                                        title="Imprimer le bon"
                                        className="me-1"
                                    >
                                        <FaPrint />
                                    </Button>
                                    {/* Actions éditables (seulement si canEdit) */}
                                    {canEdit && (
                                        <>
                                            {s.statut === 'en_attente' && (
                                                <Button
                                                    size="sm"
                                                    variant="warning"
                                                    onClick={() => validerSortie(s.id)}
                                                    className="me-1"
                                                >
                                                    <FaCheck /> Valider
                                                </Button>
                                            )}
                                            {s.statut === 'valide' && (
                                                <Button
                                                    size="sm"
                                                    variant="success"
                                                    onClick={() => executerSortie(s.id)}
                                                >
                                                    <FaCheck /> Sortir
                                                </Button>
                                            )}
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {filteredSorties.length === 0 && (
                            <tr>
                                <td colSpan="5" className="text-center py-4">
                                    {filterCategorie !== 'tous'
                                        ? "Aucune sortie pour cette catégorie. Essayez 'Tous'."
                                        : "Aucune sortie trouvée"}
                                </td>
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
                className="sortie-modal"
            >
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title>📄 Fiche sortie</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedSortie && (
                        <div className="p-3">
                            <h1 className="text-center mb-3">Fiche sortie</h1>

                            <div className="text-center mb-4">
                                <h2 className="mb-0">N° {selectedSortie.numero}</h2>
                                <small className="text-muted">
                                    Demandeur : {selectedSortie.demandeur_nom} {selectedSortie.demandeur_prenom || ''}
                                </small>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">📋 Informations générales</h6>
                                        <p><strong>Numéro :</strong> {selectedSortie.numero}</p>
                                        <p><strong>Demandeur :</strong> {selectedSortie.demandeur_nom} {selectedSortie.demandeur_prenom || ''}</p>
                                        <p><strong>Date demande :</strong> {new Date(selectedSortie.date_demande).toLocaleDateString()}</p>
                                        <p><strong>Statut :</strong> {getStatutBadge(selectedSortie.statut)}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">📊 Résumé</h6>
                                        <p><strong>Nombre d'articles :</strong> {(selectedSortie.lignes || []).filter(l => l.quantite > 0).length}</p>
                                    </div>
                                </Col>
                            </Row>

                            {/* Lignes de la sortie */}
                            <div className="border rounded p-3">
                                <h6 className="border-bottom pb-2">🛒 Articles sortis</h6>
                                <Table size="sm" bordered responsive>
                                    <thead>
                                        <tr>
                                            <th>Désignation</th>
                                            <th className="text-center">Quantité</th>
                                            <th className="text-center">Unité</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(selectedSortie.lignes || [])
                                            .filter(l => l.quantite > 0)
                                            .map((l, idx) => (
                                                <tr key={idx}>
                                                    <td>{l.produit_designation || l.designation || ''}</td>
                                                    <td className="text-center">{l.quantite}</td>
                                                    <td className="text-center">{l.unite || ''}</td>
                                                </tr>
                                            ))}
                                        {(selectedSortie.lignes || []).filter(l => l.quantite > 0).length === 0 && (
                                            <tr><td colSpan="3" className="text-center">Aucun article</td></tr>
                                        )}
                                    </tbody>
                                </Table>
                            </div>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="primary" onClick={() => handlePrint(selectedSortie)}>
                        <FaPrint className="me-2" /> Imprimer
                    </Button>
                    <Button variant="success" onClick={() => exportToExcel(selectedSortie)}>
                        <FaFileExcel className="me-2" /> Exporter Excel
                    </Button>
                    <Button variant="outline-secondary" onClick={() => setShowConsultModal(false)}>
                        Fermer
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* ========== MODALE DE CRÉATION (existante) ========== */}
            <Modal show={showModal} onHide={() => { setShowModal(false); setShowNewDemandeur(false); }} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>Nouvelle demande de sortie</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Demandeur *</Form.Label>
                            <div className="d-flex gap-2">
                                <Form.Select
                                    value={formData.demandeur_id}
                                    onChange={e => setFormData({ ...formData, demandeur_id: e.target.value })}
                                    required
                                    style={{ flex: 1 }}
                                >
                                    <option value="">-- Choisir un demandeur --</option>
                                    {personnelsFiltres.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.prenom} {p.nom} ({p.categorie_demandeur === 'agent_administratif' ? 'Agent' : 'Pédagogique'})
                                        </option>
                                    ))}
                                </Form.Select>
                                <Button
                                    variant="outline-primary"
                                    onClick={() => setShowNewDemandeur(!showNewDemandeur)}
                                    type="button"
                                >
                                    <FaUserPlus className="me-1" /> Nouveau
                                </Button>
                            </div>
                        </Form.Group>

                        {/* Formulaire de création d'un nouveau demandeur */}
                        {showNewDemandeur && (
                            <div className="border p-3 mb-3 rounded bg-light">
                                <h6>➕ Nouveau demandeur</h6>
                                <Row>
                                    <Col md={6}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Nom *</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={newDemandeur.nom}
                                                onChange={e => setNewDemandeur({ ...newDemandeur, nom: e.target.value })}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Prénom *</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={newDemandeur.prenom}
                                                onChange={e => setNewDemandeur({ ...newDemandeur, prenom: e.target.value })}
                                                required
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Rôle</Form.Label>
                                            <Form.Select
                                                value={newDemandeur.role}
                                                onChange={e => setNewDemandeur({ ...newDemandeur, role: e.target.value })}
                                            >
                                                <option value="conseiller_pedagogique">Conseiller pédagogique</option>
                                                <option value="agent_administratif">Agent administratif</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={6}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Catégorie demandeur</Form.Label>
                                            <Form.Select
                                                value={newDemandeur.categorie_demandeur}
                                                onChange={e => setNewDemandeur({ ...newDemandeur, categorie_demandeur: e.target.value })}
                                            >
                                                <option value="pedagogique">Corps pédagogique</option>
                                                <option value="agent_administratif">Agent administratif</option>
                                            </Form.Select>
                                        </Form.Group>
                                    </Col>
                                    <Col md={12}>
                                        <Form.Group className="mb-2">
                                            <Form.Label>Identifiant unique (optionnel)</Form.Label>
                                            <Form.Control
                                                type="text"
                                                value={newDemandeur.identifiant_unique}
                                                onChange={e => setNewDemandeur({ ...newDemandeur, identifiant_unique: e.target.value })}
                                            />
                                        </Form.Group>
                                    </Col>
                                </Row>
                                <div className="d-flex justify-content-end gap-2 mt-2">
                                    <Button variant="secondary" size="sm" onClick={() => setShowNewDemandeur(false)}>
                                        Annuler
                                    </Button>
                                    <Button variant="success" size="sm" onClick={handleCreateDemandeur} disabled={isCreatingDemandeur}>
                                        {isCreatingDemandeur ? 'Création...' : 'Créer demandeur'}
                                    </Button>
                                </div>
                            </div>
                        )}

                        <hr />
                        <h6>Produits demandés</h6>
                        {formData.lignes.map((l, idx) => {
                            const produit = produits.find(p => p.id == l.produit_id);
                            return (
                                <div key={idx} className="mb-2 d-flex justify-content-between align-items-center">
                                    <span>{produit?.designation || 'Produit'} - Qté: {l.quantite} {produit?.unite || ''}</span>
                                    <Button size="sm" variant="danger" onClick={() => supprimerLigne(idx)}>X</Button>
                                </div>
                            );
                        })}
                        <div className="row mt-3 align-items-end">
                            <div className="col-md-5">
                                <Form.Label>Produit</Form.Label>
                                <Form.Select
                                    value={ligneTemp.produit_id}
                                    onChange={e => setLigneTemp({ ...ligneTemp, produit_id: e.target.value })}
                                >
                                    <option value="">-- Choisir un produit --</option>
                                    {produits.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.designation} (stock: {p.stock_actuel} {p.unite})
                                        </option>
                                    ))}
                                </Form.Select>
                            </div>
                            <div className="col-md-3">
                                <Form.Label>Quantité</Form.Label>
                                <Form.Control
                                    type="number"
                                    value={ligneTemp.quantite}
                                    onChange={e => setLigneTemp({ ...ligneTemp, quantite: e.target.value })}
                                    min="1"
                                />
                            </div>
                            <div className="col-md-4">
                                <Button variant="primary" onClick={ajouterLigne} className="mt-2">
                                    Ajouter produit
                                </Button>
                            </div>
                        </div>
                        <Form.Text className="text-muted">Cliquez sur "Ajouter produit" pour chaque ligne.</Form.Text>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => { setShowModal(false); setShowNewDemandeur(false); }}>Annuler</Button>
                    <Button variant="success" onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Création...' : 'Créer demande'}
                    </Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default SortiesList;