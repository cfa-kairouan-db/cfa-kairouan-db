import React, { useState, useEffect } from 'react';
import {
    Table, Button, Modal, Form, InputGroup, FormControl,
    Row, Col, Collapse, Badge
} from 'react-bootstrap';
import {
    FaEdit, FaTrash, FaPlus, FaPrint, FaSearch, FaFilter,
    FaUndo, FaEye, FaFileExcel
} from 'react-icons/fa';
import * as XLSX from 'xlsx';
import api from '../services/api';

const FournisseursList = ({ canEdit }) => {
    // ---------- États existants ----------
    const [fournisseurs, setFournisseurs] = useState([]);
    const [filteredFournisseurs, setFilteredFournisseurs] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [current, setCurrent] = useState(null);
    const [formData, setFormData] = useState({
        raison_sociale: '',
        personne_contact: '',
        telephone: '',
        email: '',
        adresse: '',
        matricule_fiscale: '',
        rib: ''
    });
    const [showFilters, setShowFilters] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // ---------- Nouveaux états pour la consultation ----------
    const [showConsultModal, setShowConsultModal] = useState(false);
    const [selectedFournisseur, setSelectedFournisseur] = useState(null);

    // ---------- Fonctions existantes (inchangées) ----------
    const fetchData = async () => {
        try {
            const res = await api.get('/magasin/fournisseurs');
            setFournisseurs(res.data);
            applyFilters(res.data, searchTerm);
        } catch (error) {
            console.error('Erreur chargement fournisseurs:', error);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        applyFilters(fournisseurs, searchTerm);
    }, [searchTerm, fournisseurs]);

    const applyFilters = (data, search) => {
        if (!search.trim()) {
            setFilteredFournisseurs(data);
            return;
        }
        const lowerSearch = search.toLowerCase();
        const filtered = data.filter(f =>
            (f.raison_sociale?.toLowerCase().includes(lowerSearch)) ||
            (f.personne_contact?.toLowerCase().includes(lowerSearch)) ||
            (f.telephone?.toLowerCase().includes(lowerSearch)) ||
            (f.email?.toLowerCase().includes(lowerSearch)) ||
            (f.adresse?.toLowerCase().includes(lowerSearch)) ||
            (f.matricule_fiscale?.toLowerCase().includes(lowerSearch)) ||
            (f.rib?.toLowerCase().includes(lowerSearch))
        );
        setFilteredFournisseurs(filtered);
    };

    const resetFilters = () => {
        setSearchTerm('');
    };

    const handleSubmit = async () => {
        try {
            if (editMode) {
                await api.put(`/magasin/fournisseurs/${current.id}`, formData);
            } else {
                await api.post('/magasin/fournisseurs', formData);
            }
            setShowModal(false);
            fetchData();
        } catch (error) {
            console.error('Erreur sauvegarde:', error);
            alert('Erreur lors de l\'enregistrement');
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Supprimer ce fournisseur ?')) {
            try {
                await api.delete(`/magasin/fournisseurs/${id}`);
                fetchData();
            } catch (error) {
                console.error('Erreur suppression:', error);
                alert('Erreur lors de la suppression');
            }
        }
    };

    const openModal = (item = null) => {
        if (item) {
            setEditMode(true);
            setCurrent(item);
            setFormData({ ...item });
        } else {
            setEditMode(false);
            setFormData({
                raison_sociale: '',
                personne_contact: '',
                telephone: '',
                email: '',
                adresse: '',
                matricule_fiscale: '',
                rib: ''
            });
        }
        setShowModal(true);
    };

    // ---------- Impression de la liste (existante) ----------
    const handlePrint = () => {
        const printData = filteredFournisseurs.map(f => ({
            raison_sociale: f.raison_sociale,
            personne_contact: f.personne_contact || '-',
            telephone: f.telephone || '-',
            email: f.email || '-',
            adresse: f.adresse || '-',
            matricule_fiscale: f.matricule_fiscale || '-',
            rib: f.rib || '-'
        }));

        const tableRows = printData.map(f => `
            <tr>
                <td>${f.raison_sociale || ''}</td>
                <td>${f.personne_contact}</td>
                <td>${f.telephone}</td>
                <td>${f.email}</td>
                <td>${f.adresse}</td>
                <td>${f.matricule_fiscale}</td>
                <td>${f.rib}</td>
            </tr>
        `).join('');

        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Liste des fournisseurs - Magasin CFA Kairouan</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Segoe UI', 'Roboto', Arial, sans-serif;
                        background: #fff;
                        padding: 20px;
                        color: #333;
                    }
                    .print-container {
                        max-width: 1200px;
                        margin: 0 auto;
                        background: white;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        border-bottom: 2px solid #2c3e50;
                        padding-bottom: 15px;
                    }
                    .header h1 {
                        color: #2c3e50;
                        font-size: 28px;
                        margin-bottom: 5px;
                    }
                    .header p {
                        color: #7f8c8d;
                        font-size: 14px;
                    }
                    .filters-info {
                        background: #f8f9fa;
                        padding: 10px 15px;
                        border-radius: 6px;
                        margin-bottom: 20px;
                        font-size: 13px;
                        border-left: 4px solid #3498db;
                    }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        font-size: 13px;
                    }
                    th, td {
                        border: 1px solid #ddd;
                        padding: 10px 8px;
                        text-align: left;
                        vertical-align: top;
                    }
                    th {
                        background-color: #2c3e50;
                        color: white;
                        font-weight: 600;
                        text-align: center;
                    }
                    td {
                        background-color: #fff;
                    }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        font-size: 11px;
                        color: #95a5a6;
                        border-top: 1px solid #ecf0f1;
                        padding-top: 15px;
                    }
                    @media print {
                        body { padding: 0; margin: 0; }
                        .print-container { max-width: 100%; }
                        th, td { border-color: #000; }
                    }
                </style>
            </head>
            <body>
                <div class="print-container">
                    <div class="header">
                        <h1>🏭 LISTE DES FOURNISSEURS</h1>
                        <p>Magasin CFA Kairouan – Répertoire des fournisseurs</p>
                    </div>
                    <div class="filters-info">
                        <strong>Filtre appliqué :</strong> 
                        ${searchTerm ? `Recherche : "${searchTerm}" | ` : ''}
                        <strong>Total fournisseurs :</strong> ${printData.length}
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th>Raison sociale</th>
                                <th>Personne contact</th>
                                <th>Téléphone</th>
                                <th>Email</th>
                                <th>Adresse</th>
                                <th>Matricule fiscale</th>
                                <th>RIB</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${tableRows || '<tr><td colspan="7" class="text-center">Aucun fournisseur trouvé</td></tr>'}
                        </tbody>
                    </table>
                    <div class="footer">
                        Document généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}<br>
                        CFA Kairouan – Service Magasin
                    </div>
                </div>
            </body>
            </html>
        `;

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

    // ---------- Consultation : ouverture de la modale ----------
    const handleConsult = (fournisseur) => {
        setSelectedFournisseur(fournisseur);
        setShowConsultModal(true);
    };

    // ---------- Impression de la fiche fournisseur (nouvelle fenêtre) ----------
    const handlePrintFiche = () => {
        if (!selectedFournisseur) return;

        const f = selectedFournisseur;
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Fiche fournisseur - ${f.raison_sociale}</title>
                <style>
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Segoe UI', 'Roboto', Arial, sans-serif;
                        background: #fff;
                        padding: 30px;
                        color: #333;
                    }
                    .container {
                        max-width: 900px;
                        margin: 0 auto;
                        background: white;
                        padding: 20px;
                        border: 1px solid #ddd;
                        border-radius: 8px;
                    }
                    .header {
                        text-align: center;
                        border-bottom: 2px solid #2c3e50;
                        padding-bottom: 15px;
                        margin-bottom: 25px;
                    }
                    .header h1 {
                        color: #2c3e50;
                        font-size: 28px;
                    }
                    .header .sub {
                        color: #7f8c8d;
                        font-size: 14px;
                    }
                    .section {
                        margin-bottom: 20px;
                    }
                    .section h3 {
                        border-bottom: 1px solid #ecf0f1;
                        padding-bottom: 8px;
                        margin-bottom: 12px;
                        color: #2c3e50;
                        font-size: 18px;
                    }
                    .info-item {
                        margin-bottom: 8px;
                    }
                    .info-item strong {
                        display: inline-block;
                        width: 160px;
                        color: #555;
                    }
                    .footer {
                        margin-top: 30px;
                        text-align: center;
                        font-size: 11px;
                        color: #95a5a6;
                        border-top: 1px solid #ecf0f1;
                        padding-top: 15px;
                    }
                    @media print {
                        body { padding: 0; }
                        .container { border: none; border-radius: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>📄 Fiche fournisseur</h1>
                        <div class="sub">${f.raison_sociale || ''}</div>
                    </div>

                    <div class="section">
                        <h3>🏢 Informations générales</h3>
                        <div class="info-item"><strong>Raison sociale :</strong> ${f.raison_sociale || ''}</div>
                        <div class="info-item"><strong>Personne contact :</strong> ${f.personne_contact || '-'}</div>
                        <div class="info-item"><strong>Téléphone :</strong> ${f.telephone || '-'}</div>
                        <div class="info-item"><strong>Email :</strong> ${f.email || '-'}</div>
                        <div class="info-item"><strong>Adresse :</strong> ${f.adresse || '-'}</div>
                    </div>

                    <div class="section">
                        <h3>📋 Informations fiscales et bancaires</h3>
                        <div class="info-item"><strong>Matricule fiscale :</strong> ${f.matricule_fiscale || '-'}</div>
                        <div class="info-item"><strong>RIB :</strong> ${f.rib || '-'}</div>
                    </div>

                    <div class="section">
                        <h3>📌 Autres informations</h3>
                        <div class="info-item"><strong>ID interne :</strong> ${f.id}</div>
                        <div class="info-item"><strong>Date de création :</strong> ${f.created_at ? new Date(f.created_at).toLocaleDateString() : 'N/A'}</div>
                        ${f.updated_at ? `<div class="info-item"><strong>Dernière mise à jour :</strong> ${new Date(f.updated_at).toLocaleDateString()}</div>` : ''}
                    </div>

                    <div class="footer">
                        Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}<br>
                        CFA Kairouan – Service Magasin
                    </div>
                </div>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes,toolbar=yes');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => {
                printWindow.print();
            }, 500);
        } else {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez les popups.');
        }
    };

    // ---------- Export Excel de la fiche fournisseur ----------
    const exportToExcel = (fournisseur) => {
        if (!fournisseur) return;
        const data = [{
            'Raison sociale': fournisseur.raison_sociale || '',
            'Personne contact': fournisseur.personne_contact || '',
            'Téléphone': fournisseur.telephone || '',
            'Email': fournisseur.email || '',
            'Adresse': fournisseur.adresse || '',
            'Matricule fiscale': fournisseur.matricule_fiscale || '',
            'RIB': fournisseur.rib || '',
            'Date création': fournisseur.created_at ? new Date(fournisseur.created_at).toLocaleDateString() : '',
        }];
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Fiche Fournisseur');
        XLSX.writeFile(wb, `Fiche_Fournisseur_${fournisseur.raison_sociale || 'sans_nom'}.xlsx`);
    };

    // ---------- Styles pour le tableau ----------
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

    // ---------- Rendu JSX ----------
    return (
        <>
            {/* Barre d'outils */}
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div className="d-flex gap-2">
                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <FaFilter className="me-1" /> {showFilters ? 'Masquer filtres' : 'Afficher filtres'}
                    </Button>
                    <Button variant="outline-primary" onClick={handlePrint}>
                        <FaPrint className="me-1" /> Imprimer la liste
                    </Button>
                </div>
                {canEdit && (
                    <Button variant="success" onClick={() => openModal()}>
                        <FaPlus className="me-1" /> Nouveau fournisseur
                    </Button>
                )}
            </div>

            {/* Filtres */}
            <Collapse in={showFilters}>
                <div id="filter-collapse">
                    <div className="p-3 mb-3 border rounded bg-light">
                        <Row className="align-items-end">
                            <Col md={8}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Recherche textuelle</Form.Label>
                                    <InputGroup>
                                        <FormControl
                                            placeholder="Raison sociale, contact, téléphone, email, adresse, matricule, RIB..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                        <Button variant="outline-secondary"><FaSearch /></Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Button variant="outline-warning" onClick={resetFilters} className="w-100">
                                    <FaUndo className="me-1" /> Réinitialiser
                                </Button>
                            </Col>
                        </Row>
                    </div>
                </div>
            </Collapse>

            {/* Tableau des fournisseurs */}
            <div style={tableContainerStyle}>
                <Table striped bordered hover style={{ minWidth: '1000px' }}>
                    <thead style={stickyHeaderStyle}>
                        <tr>
                            <th>Raison sociale</th>
                            <th>Personne contact</th>
                            <th>Téléphone</th>
                            <th>Email</th>
                            <th>Adresse</th>
                            <th>Matricule fiscale</th>
                            <th>RIB</th>
                            {/* Colonne Actions toujours affichée */}
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredFournisseurs.map(f => (
                            <tr key={f.id}>
                                <td>{f.raison_sociale}</td>
                                <td>{f.personne_contact || '-'}</td>
                                <td>{f.telephone || '-'}</td>
                                <td>{f.email || '-'}</td>
                                <td>{f.adresse || '-'}</td>
                                <td>{f.matricule_fiscale || '-'}</td>
                                <td>{f.rib || '-'}</td>
                                <td className="text-center text-nowrap">
                                    {/* Icône consultation (toujours visible) */}
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        className="me-1"
                                        onClick={() => handleConsult(f)}
                                        title="Consulter la fiche fournisseur"
                                    >
                                        <FaEye />
                                    </Button>
                                    {/* Modifier / Supprimer seulement si canEdit */}
                                    {canEdit && (
                                        <>
                                            <Button variant="outline-primary" size="sm" onClick={() => openModal(f)} className="me-1">
                                                <FaEdit />
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(f.id)}>
                                                <FaTrash />
                                            </Button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {filteredFournisseurs.length === 0 && (
                            <tr>
                                <td colSpan="8" className="text-center py-4">
                                    Aucun fournisseur trouvé
                                </td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            </div>

            {/* ====== MODALE DE CONSULTATION : FICHE FOURNISSEUR ====== */}
            <Modal
                show={showConsultModal}
                onHide={() => setShowConsultModal(false)}
                size="lg"
                centered
                backdrop="static"
                className="fournisseur-modal"
            >
                <Modal.Header closeButton className="bg-primary text-white">
                    <Modal.Title>📄 Fiche fournisseur</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    {selectedFournisseur && (
                        <div className="p-3">
                            <h1 className="text-center mb-3">Fiche fournisseur</h1>

                            <div className="text-center mb-4">
                                <h2 className="mb-0">{selectedFournisseur.raison_sociale || 'Sans nom'}</h2>
                                <small className="text-muted">ID : {selectedFournisseur.id}</small>
                            </div>

                            <Row>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">🏢 Informations générales</h6>
                                        <p><strong>Raison sociale :</strong> {selectedFournisseur.raison_sociale || ''}</p>
                                        <p><strong>Personne contact :</strong> {selectedFournisseur.personne_contact || '-'}</p>
                                        <p><strong>Téléphone :</strong> {selectedFournisseur.telephone || '-'}</p>
                                        <p><strong>Email :</strong> {selectedFournisseur.email || '-'}</p>
                                        <p><strong>Adresse :</strong> {selectedFournisseur.adresse || '-'}</p>
                                    </div>
                                </Col>
                                <Col md={6}>
                                    <div className="border rounded p-3 mb-3">
                                        <h6 className="border-bottom pb-2">📋 Informations fiscales et bancaires</h6>
                                        <p><strong>Matricule fiscale :</strong> {selectedFournisseur.matricule_fiscale || '-'}</p>
                                        <p><strong>RIB :</strong> {selectedFournisseur.rib || '-'}</p>
                                    </div>

                                    <div className="border rounded p-3">
                                        <h6 className="border-bottom pb-2">📌 Autres informations</h6>
                                        <p><strong>ID interne :</strong> {selectedFournisseur.id}</p>
                                        <p><strong>Date de création :</strong> {selectedFournisseur.created_at ? new Date(selectedFournisseur.created_at).toLocaleDateString() : 'N/A'}</p>
                                        {selectedFournisseur.updated_at && (
                                            <p><strong>Dernière mise à jour :</strong> {new Date(selectedFournisseur.updated_at).toLocaleDateString()}</p>
                                        )}
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    )}
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="primary" onClick={handlePrintFiche}>
                        <FaPrint className="me-2" /> Imprimer
                    </Button>
                    <Button variant="success" onClick={() => exportToExcel(selectedFournisseur)}>
                        <FaFileExcel className="me-2" /> Exporter Excel
                    </Button>
                    <Button variant="outline-secondary" onClick={() => setShowConsultModal(false)}>
                        Fermer
                    </Button>
                </Modal.Footer>
            </Modal>

            {/* ====== MODALE DE CRÉATION / ÉDITION (existante) ====== */}
            <Modal show={showModal} onHide={() => setShowModal(false)} size="lg">
                <Modal.Header closeButton>
                    <Modal.Title>{editMode ? 'Modifier fournisseur' : 'Nouveau fournisseur'}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <Form>
                        <Form.Group className="mb-3">
                            <Form.Label>Raison sociale *</Form.Label>
                            <Form.Control
                                value={formData.raison_sociale}
                                onChange={e => setFormData({...formData, raison_sociale: e.target.value})}
                                required
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Personne à contacter</Form.Label>
                            <Form.Control
                                value={formData.personne_contact}
                                onChange={e => setFormData({...formData, personne_contact: e.target.value})}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Téléphone</Form.Label>
                            <Form.Control
                                value={formData.telephone}
                                onChange={e => setFormData({...formData, telephone: e.target.value})}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Email</Form.Label>
                            <Form.Control
                                type="email"
                                value={formData.email}
                                onChange={e => setFormData({...formData, email: e.target.value})}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Adresse</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                value={formData.adresse}
                                onChange={e => setFormData({...formData, adresse: e.target.value})}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>Matricule fiscale</Form.Label>
                            <Form.Control
                                value={formData.matricule_fiscale}
                                onChange={e => setFormData({...formData, matricule_fiscale: e.target.value})}
                            />
                        </Form.Group>
                        <Form.Group className="mb-3">
                            <Form.Label>RIB</Form.Label>
                            <Form.Control
                                value={formData.rib}
                                onChange={e => setFormData({...formData, rib: e.target.value})}
                            />
                        </Form.Group>
                    </Form>
                </Modal.Body>
                <Modal.Footer>
                    <Button variant="secondary" onClick={() => setShowModal(false)}>Annuler</Button>
                    <Button variant="primary" onClick={handleSubmit}>Enregistrer</Button>
                </Modal.Footer>
            </Modal>
        </>
    );
};

export default FournisseursList;