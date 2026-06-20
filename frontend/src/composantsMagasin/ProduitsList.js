import React, { useState, useEffect } from 'react';
import {
    Table, Button, Modal, Form, Badge, InputGroup, FormControl,
    Row, Col, Collapse
} from 'react-bootstrap';
import {
    FaEdit, FaTrash, FaPlus, FaSearch, FaPrint, FaExclamationTriangle,
    FaTimes, FaSave, FaFilter, FaUndo, FaEye, FaFileExcel
} from 'react-icons/fa';
import * as XLSX from 'xlsx';
import api from '../services/api';

const ProduitsList = ({ canEdit, onRefresh }) => {
    // ---------- États ----------
    const [produits, setProduits] = useState([]);
    const [filteredProduits, setFilteredProduits] = useState([]);
    const [fournisseurs, setFournisseurs] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingProduit, setEditingProduit] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [categorieFilter, setCategorieFilter] = useState('');
    const [categories, setCategories] = useState([]);
    const [showFilters, setShowFilters] = useState(false);
    const [formData, setFormData] = useState({
        code: '',
        designation: '',
        categorie: '',
        unite: '',
        stock_actuel: 0,
        seuil_alerte: 0,
        prix_ht: 0,
        fournisseur_id: ''
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showNewFournisseur, setShowNewFournisseur] = useState(false);
    const [newFournisseur, setNewFournisseur] = useState({
        raison_sociale: '',
        personne_contact: '',
        telephone: '',
        email: '',
        adresse: '',
        matricule_fiscale: '',
        rib: ''
    });
    const [isCreatingFournisseur, setIsCreatingFournisseur] = useState(false);

    // Consultation
    const [showConsultModal, setShowConsultModal] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);

    // ---------- Fonctions existantes (inchangées) ----------
    const fetchProduits = async () => {
        try {
            const response = await api.get('/magasin/produits');
            setProduits(response.data);
            applyFilters(response.data, searchTerm, categorieFilter);
            const cats = [...new Set(response.data.map(p => p.categorie).filter(Boolean))];
            setCategories(cats);
        } catch (error) {
            console.error('Erreur chargement produits:', error);
        }
    };

    const fetchFournisseurs = async () => {
        try {
            const response = await api.get('/magasin/fournisseurs');
            setFournisseurs(response.data);
        } catch (error) {
            console.error('Erreur chargement fournisseurs:', error);
        }
    };

    useEffect(() => {
        fetchProduits();
        fetchFournisseurs();
    }, []);

    useEffect(() => {
        applyFilters(produits, searchTerm, categorieFilter);
    }, [searchTerm, categorieFilter, produits]);

    const applyFilters = (data, search, cat) => {
        let filtered = [...data];
        if (search) {
            filtered = filtered.filter(p =>
                p.code?.toLowerCase().includes(search.toLowerCase()) ||
                p.designation?.toLowerCase().includes(search.toLowerCase())
            );
        }
        if (cat && cat !== '') {
            filtered = filtered.filter(p => p.categorie === cat);
        }
        setFilteredProduits(filtered);
    };

    const resetFilters = () => {
        setSearchTerm('');
        setCategorieFilter('');
    };

    const handleOpenModal = (produit = null) => {
        if (produit) {
            setEditingProduit(produit);
            setFormData({
                code: produit.code || '',
                designation: produit.designation || '',
                categorie: produit.categorie || '',
                unite: produit.unite || '',
                stock_actuel: produit.stock_actuel || 0,
                seuil_alerte: produit.seuil_alerte || 0,
                prix_ht: Number(produit.prix_ht) || 0,
                fournisseur_id: produit.fournisseur_id?.toString() || ''
            });
        } else {
            setEditingProduit(null);
            setFormData({
                code: '',
                designation: '',
                categorie: '',
                unite: '',
                stock_actuel: 0,
                seuil_alerte: 0,
                prix_ht: 0,
                fournisseur_id: ''
            });
        }
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingProduit(null);
        setShowNewFournisseur(false);
        setNewFournisseur({
            raison_sociale: '',
            personne_contact: '',
            telephone: '',
            email: '',
            adresse: '',
            matricule_fiscale: '',
            rib: ''
        });
    };

    const handleCreateFournisseur = async () => {
        if (!newFournisseur.raison_sociale.trim()) {
            alert('La raison sociale est requise');
            return;
        }
        setIsCreatingFournisseur(true);
        try {
            const response = await api.post('/magasin/fournisseurs', newFournisseur);
            const created = response.data;
            setFournisseurs(prev => [...prev, created]);
            setFormData(prev => ({ ...prev, fournisseur_id: created.id.toString() }));
            setShowNewFournisseur(false);
            setNewFournisseur({
                raison_sociale: '',
                personne_contact: '',
                telephone: '',
                email: '',
                adresse: '',
                matricule_fiscale: '',
                rib: ''
            });
            alert('Fournisseur créé avec succès');
        } catch (error) {
            console.error('Erreur création fournisseur:', error);
            alert('Erreur lors de la création du fournisseur');
        } finally {
            setIsCreatingFournisseur(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const dataToSend = { ...formData };
            if (editingProduit) {
                await api.put(`/magasin/produits/${editingProduit.id}`, dataToSend);
            } else {
                await api.post('/magasin/produits', dataToSend);
            }
            await fetchProduits();
            if (onRefresh) onRefresh();
            handleCloseModal();
        } catch (error) {
            console.error('Erreur sauvegarde:', error);
            alert('Erreur lors de l\'enregistrement');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Supprimer définitivement ce produit ?')) {
            try {
                await api.delete(`/magasin/produits/${id}`);
                await fetchProduits();
                if (onRefresh) onRefresh();
            } catch (error) {
                console.error('Erreur suppression:', error);
                alert('Erreur lors de la suppression');
            }
        }
    };

    // ---------- Impression de la liste (existante) ----------
    const handlePrint = () => {
        const printData = filteredProduits.map(p => ({
            code: p.code,
            designation: p.designation,
            categorie: p.categorie,
            unite: p.unite,
            stock: p.stock_actuel,
            seuil: p.seuil_alerte,
            prix: Number(p.prix_ht) || 0
        }));

        const tableRows = printData.map(p => `
            <tr>
                <td>${p.code || ''}</td>
                <td>${p.designation || ''}</td>
                <td>${p.categorie || ''}</td>
                <td>${p.unite || ''}</td>
                <td class="text-center">${p.stock}</td>
                <td class="text-center">${p.seuil}</td>
                <td class="text-right">${p.prix.toFixed(3)} DT</td>
            </tr>
        `).join('');

        const htmlContent = `<!DOCTYPE html>
        <html><head><meta charset="UTF-8"><title>Inventaire des produits - Magasin CFA Kairouan</title>
        <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Segoe UI', 'Roboto', Arial, sans-serif; background: #fff; padding: 20px; color: #333; }
            .print-container { max-width: 1200px; margin: 0 auto; background: white; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2c3e50; padding-bottom: 15px; }
            .header h1 { color: #2c3e50; font-size: 28px; margin-bottom: 5px; }
            .header p { color: #7f8c8d; font-size: 14px; }
            .filters-info { background: #f8f9fa; padding: 10px 15px; border-radius: 6px; margin-bottom: 20px; font-size: 13px; border-left: 4px solid #3498db; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; }
            th, td { border: 1px solid #ddd; padding: 10px 8px; text-align: left; vertical-align: top; }
            th { background-color: #2c3e50; color: white; font-weight: 600; text-align: center; }
            td { background-color: #fff; }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .footer { margin-top: 30px; text-align: center; font-size: 11px; color: #95a5a6; border-top: 1px solid #ecf0f1; padding-top: 15px; }
            @media print { body { padding: 0; margin: 0; } }
        </style></head>
        <body>
            <div class="print-container">
                <div class="header"><h1>📦 INVENTAIRE DES PRODUITS</h1><p>Magasin CFA Kairouan</p></div>
                <div class="filters-info">
                    <strong>Filtres :</strong> 
                    ${categorieFilter ? `Catégorie : ${categorieFilter} | ` : ''}
                    ${searchTerm ? `Recherche : "${searchTerm}" | ` : ''}
                    <strong>Total :</strong> ${printData.length}
                </div>
                <table><thead><tr><th>Code</th><th>Désignation</th><th>Catégorie</th><th>Unité</th><th class="text-center">Stock</th><th class="text-center">Seuil</th><th class="text-right">Prix HT (DT)</th></tr></thead>
                <tbody>${tableRows || '<tr><td colspan="7" class="text-center">Aucun produit</td></tr>'}</tbody></table>
                <div class="footer">Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}<br>CFA Kairouan – Service Magasin – Tél : 77 123 456</div>
            </div>
        </body></html>`;

        const printWindow = window.open('', '_blank', 'width=1100,height=800,scrollbars=yes,resizable=yes,toolbar=yes');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
        } else {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez les popups.');
        }
    };

    // ---------- Consultation et impression de la fiche (manuelle) ----------
    const handleConsult = (produit) => {
        setSelectedProduct(produit);
        setShowConsultModal(true);
    };

    // Impression de la fiche : on crée une nouvelle fenêtre avec le contenu formaté
    const handlePrintProduct = () => {
        if (!selectedProduct) return;

        const p = selectedProduct;
        const fournisseurNom = p.fournisseur_nom || (p.fournisseur?.raison_sociale) || 'Non défini';
        const stockActuel = p.stock_actuel || 0;
        const seuilAlerte = p.seuil_alerte || 0;
        const prixHT = Number(p.prix_ht) || 0;
        const valeurStock = (stockActuel * prixHT).toFixed(3);

        const htmlContent = `<!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <title>Fiche STOCK - ${p.code}</title>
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
                .row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 20px;
                }
                .col {
                    flex: 1;
                    min-width: 250px;
                }
                .info-item {
                    margin-bottom: 8px;
                }
                .info-item strong {
                    display: inline-block;
                    width: 140px;
                    color: #555;
                }
                .badge {
                    background: #2ecc71;
                    color: white;
                    padding: 3px 10px;
                    border-radius: 12px;
                    font-size: 14px;
                }
                .badge.danger {
                    background: #e74c3c;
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
                    <h1>📄 Fiche STOCK</h1>
                    <div class="sub">${p.designation || 'Sans nom'} &nbsp;|&nbsp; Code : ${p.code || 'N/A'}</div>
                </div>

                <div class="row">
                    <div class="col">
                        <div class="section">
                            <h3>🛒 Informations générales</h3>
                            <div class="info-item"><strong>Catégorie :</strong> ${p.categorie || 'Non définie'}</div>
                            <div class="info-item"><strong>Unité :</strong> ${p.unite || '-'}</div>
                            <div class="info-item"><strong>Description :</strong> ${p.description || 'Aucune description'}</div>
                            <div class="info-item"><strong>Fournisseur :</strong> ${fournisseurNom}</div>
                        </div>
                    </div>
                    <div class="col">
                        <div class="section">
                            <h3>📊 Stock & Prix</h3>
                            <div class="info-item">
                                <strong>Stock actuel :</strong>
                                <span class="badge ${stockActuel <= seuilAlerte ? 'danger' : ''}">${stockActuel}</span>
                            </div>
                            <div class="info-item"><strong>Seuil d'alerte :</strong> ${seuilAlerte}</div>
                            <div class="info-item"><strong>Prix HT :</strong> ${prixHT.toFixed(3)} DT</div>
                            <div class="info-item"><strong>Valeur du stock :</strong> ${valeurStock} DT</div>
                        </div>
                    </div>
                </div>

                <div class="section">
                    <h3>📌 Autres informations</h3>
                    <div class="info-item"><strong>ID interne :</strong> ${p.id}</div>
                    <div class="info-item"><strong>Date de création :</strong> ${p.created_at ? new Date(p.created_at).toLocaleDateString() : 'N/A'}</div>
                    ${p.updated_at ? `<div class="info-item"><strong>Dernière mise à jour :</strong> ${new Date(p.updated_at).toLocaleDateString()}</div>` : ''}
                </div>

                <div class="footer">
                    Généré le ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR')}<br>
                    CFA Kairouan – Service Magasin
                </div>
            </div>
        </body>
        </html>`;

        const printWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes,toolbar=yes');
        if (printWindow) {
            printWindow.document.write(htmlContent);
            printWindow.document.close();
            printWindow.focus();
            // Attendre que le contenu soit chargé puis imprimer
            setTimeout(() => {
                printWindow.print();
                // On ne ferme pas automatiquement pour laisser l'utilisateur voir l'aperçu
            }, 500);
        } else {
            alert('Impossible d’ouvrir la fenêtre d’impression. Vérifiez les popups.');
        }
    };

    // Export Excel
    const exportToExcel = (produit) => {
        if (!produit) return;
        const data = [{
            'Code': produit.code || '',
            'Désignation': produit.designation || '',
            'Catégorie': produit.categorie || '',
            'Unité': produit.unite || '',
            'Stock actuel': produit.stock_actuel || 0,
            'Seuil d\'alerte': produit.seuil_alerte || 0,
            'Prix HT (DT)': Number(produit.prix_ht) || 0,
            'Fournisseur': produit.fournisseur_nom || (produit.fournisseur ? produit.fournisseur.raison_sociale : '') || '',
            'Description': produit.description || '',
            'Date création': produit.created_at ? new Date(produit.created_at).toLocaleDateString() : '',
        }];
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Fiche Stock');
        XLSX.writeFile(wb, `Fiche_STOCK_${produit.code}.xlsx`);
    };

    // ---------- Rendu JSX ----------
    return (
        <div>
            {/* Barre d'outils */}
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                <div className="d-flex gap-2">
                    <Button variant="outline-secondary" onClick={() => setShowFilters(!showFilters)}>
                        <FaFilter className="me-1" /> {showFilters ? 'FILTRES' : 'FILTRES'}
                    </Button>
                    <Button variant="outline-primary" onClick={handlePrint}>
                        <FaPrint className="me-1" /> Imprimer la liste
                    </Button>
                </div>
                {canEdit && (
                    <Button variant="success" onClick={() => handleOpenModal()}>
                        <FaPlus className="me-1" /> Nouveau produit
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
                                        <FormControl placeholder="Code ou désignation..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                                        <Button variant="outline-secondary"><FaSearch /></Button>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-2">
                                    <Form.Label>Catégorie</Form.Label>
                                    <Form.Select value={categorieFilter} onChange={e => setCategorieFilter(e.target.value)}>
                                        <option value="">Toutes catégories</option>
                                        {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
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

            {/* Tableau */}
            <div style={{ maxHeight: '550px', overflowY: 'auto', overflowX: 'auto', border: '1px solid #dee2e6', borderRadius: '8px' }}>
                <Table striped bordered hover responsive style={{ minWidth: '900px', marginBottom: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, backgroundColor: '#f1f3f5', zIndex: 10, boxShadow: '0 2px 2px -1px rgba(0,0,0,0.1)' }}>
                        <tr>
                            <th>Code</th>
                            <th>Désignation</th>
                            <th>Catégorie</th>
                            <th>Unité</th>
                            <th className="text-center">Stock</th>
                            <th className="text-center">Seuil</th>
                            <th className="text-right">Prix HT (DT)</th>
                            <th className="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredProduits.map(produit => (
                            <tr key={produit.id}>
                                <td>{produit.code}</td>
                                <td>{produit.designation}</td>
                                <td>{produit.categorie}</td>
                                <td>{produit.unite}</td>
                                <td className="text-center">
                                    {produit.stock_actuel <= produit.seuil_alerte && <FaExclamationTriangle className="text-warning me-1" title="Stock bas" />}
                                    {produit.stock_actuel}
                                </td>
                                <td className="text-center">{produit.seuil_alerte}</td>
                                <td className="text-right">{produit.prix_ht ? Number(produit.prix_ht).toFixed(3) : '0.000'} DT</td>
                                <td className="text-center text-nowrap">
                                    <Button
                                        variant="outline-info"
                                        size="sm"
                                        className="me-1"
                                        onClick={() => handleConsult(produit)}
                                        title="Consulter la fiche produit"
                                    >
                                        <FaEye />
                                    </Button>
                                    {canEdit && (
                                        <>
                                            <Button variant="outline-primary" size="sm" onClick={() => handleOpenModal(produit)} className="me-1">
                                                <FaEdit />
                                            </Button>
                                            <Button variant="outline-danger" size="sm" onClick={() => handleDelete(produit.id)}>
                                                <FaTrash />
                                            </Button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                        {filteredProduits.length === 0 && (
                            <tr>
                                <td colSpan="8" className="text-center py-4">Aucun produit trouvé</td>
                            </tr>
                        )}
                    </tbody>
                </Table>
            </div>

            {/* ====== MODALE DE CONSULTATION : FICHE STOCK ====== */}
           <Modal
    show={showConsultModal}
    onHide={() => setShowConsultModal(false)}
    size="lg"
    centered
    backdrop="static"
    className="produit-modal"
>
    <Modal.Header closeButton className="bg-primary text-white">
        <Modal.Title>📄 Fiche STOCK</Modal.Title>
    </Modal.Header>
    <Modal.Body>
        {selectedProduct && (
            <div className="p-3">
                <h1 className="text-center mb-3">Fiche de stock</h1>
                <div className="text-center mb-4">
                    <h2 className="mb-0">{selectedProduct.designation || 'Sans nom'}</h2>
                    <small className="text-muted">Code : {selectedProduct.code || 'N/A'}</small>
                </div>

                <Row>
                    <Col md={6}>
                        <div className="border rounded p-3 mb-3">
                            <h6 className="border-bottom pb-2">🛒 Informations générales</h6>
                            <p><strong>Catégorie :</strong> {selectedProduct.categorie || 'Non définie'}</p>
                            <p><strong>Unité :</strong> {selectedProduct.unite || '-'}</p>
                            <p><strong>Description :</strong> {selectedProduct.description || 'Aucune description'}</p>
                            <p><strong>Fournisseur :</strong> {
                                selectedProduct.fournisseur_nom ||
                                (selectedProduct.fournisseur?.raison_sociale) ||
                                'Non défini'
                            }</p>
                        </div>
                    </Col>
                    <Col md={6}>
                        <div className="border rounded p-3 mb-3">
                            <h6 className="border-bottom pb-2">📊 Stock & Prix</h6>
                            <p><strong>Stock actuel :</strong>
                                <Badge bg={selectedProduct.stock_actuel <= selectedProduct.seuil_alerte ? 'danger' : 'success'} className="ms-2">
                                    {selectedProduct.stock_actuel}
                                </Badge>
                            </p>
                            <p><strong>Seuil d'alerte :</strong> {selectedProduct.seuil_alerte}</p>
                            <p><strong>Prix HT :</strong> {Number(selectedProduct.prix_ht).toFixed(3)} DT</p>
                            <p><strong>Valeur du stock :</strong> {(selectedProduct.stock_actuel * (Number(selectedProduct.prix_ht) || 0)).toFixed(3)} DT</p>
                        </div>
                    </Col>
                </Row>

                <div className="border rounded p-3">
                    <h6 className="border-bottom pb-2">📌 Autres informations</h6>
                    <p><strong>ID interne :</strong> {selectedProduct.id}</p>
                    <p><strong>Date de création :</strong> {selectedProduct.created_at ? new Date(selectedProduct.created_at).toLocaleDateString() : 'N/A'}</p>
                    {selectedProduct.updated_at && (
                        <p><strong>Dernière mise à jour :</strong> {new Date(selectedProduct.updated_at).toLocaleDateString()}</p>
                    )}
                </div>
            </div>
        )}
    </Modal.Body>
    <Modal.Footer>
        <Button variant="primary" onClick={handlePrintProduct}>
            <FaPrint className="me-2" /> Imprimer
        </Button>
        <Button variant="success" onClick={() => exportToExcel(selectedProduct)}>
            <FaFileExcel className="me-2" /> Exporter Excel
        </Button>
        <Button variant="outline-secondary" onClick={() => setShowConsultModal(false)}>
            Fermer
        </Button>
    </Modal.Footer>
</Modal>

            {/* ====== MODALE DE CRÉATION / ÉDITION ====== */}
            <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
                <Modal.Header closeButton>
                    <Modal.Title>{editingProduit ? 'Modifier le produit' : 'Nouveau produit'}</Modal.Title>
                </Modal.Header>
                <Form onSubmit={handleSubmit}>
                    <Modal.Body>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Code *</Form.Label>
                                    <Form.Control type="text" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} required />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Désignation *</Form.Label>
                                    <Form.Control type="text" value={formData.designation} onChange={e => setFormData({...formData, designation: e.target.value})} required />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Catégorie</Form.Label>
                                    <Form.Select value={formData.categorie} onChange={e => setFormData({...formData, categorie: e.target.value})}>
                                        <option value="">Sélectionner une catégorie</option>
                                        <option value="bureau">Bureau</option>
                                        <option value="bureau informatique">Bureau informatique</option>
                                        <option value="outillage">Outillage</option>
                                        <option value="consommable">Consommable</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Unité</Form.Label>
                                    <Form.Select value={formData.unite} onChange={e => setFormData({...formData, unite: e.target.value})}>
                                        <option value="">Sélectionner une unité</option>
                                        <option value="pièce">Pièce</option>
                                        <option value="kg">Kilogramme (kg)</option>
                                        <option value="litre">Litre (L)</option>
                                        <option value="m">Mètre (m)</option>
                                        <option value="m²">Mètre carré (m²)</option>
                                        <option value="autre">Autre</option>
                                    </Form.Select>
                                </Form.Group>
                            </Col>
                            <Col md={4}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Prix HT (DT)</Form.Label>
                                    <Form.Control type="number" step="0.001" value={formData.prix_ht} onChange={e => setFormData({...formData, prix_ht: parseFloat(e.target.value) || 0})} />
                                </Form.Group>
                            </Col>
                        </Row>
                        <Row>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Stock actuel</Form.Label>
                                    <Form.Control type="number" value={formData.stock_actuel} onChange={e => setFormData({...formData, stock_actuel: parseInt(e.target.value) || 0})} />
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group className="mb-3">
                                    <Form.Label>Seuil d’alerte</Form.Label>
                                    <Form.Control type="number" value={formData.seuil_alerte} onChange={e => setFormData({...formData, seuil_alerte: parseInt(e.target.value) || 0})} />
                                </Form.Group>
                            </Col>
                        </Row>

                        <Form.Group className="mb-3">
                            <Form.Label>Fournisseur</Form.Label>
                            <div className="d-flex gap-2">
                                <Form.Select value={formData.fournisseur_id} onChange={e => setFormData({...formData, fournisseur_id: e.target.value})} style={{ flex: 1 }}>
                                    <option value="">Sélectionner un fournisseur</option>
                                    {fournisseurs.map(f => <option key={f.id} value={f.id}>{f.raison_sociale}</option>)}
                                </Form.Select>
                                <Button variant="outline-primary" type="button" onClick={() => setShowNewFournisseur(true)}><FaPlus /> Nouveau</Button>
                            </div>
                        </Form.Group>

                        {showNewFournisseur && (
                            <div className="border p-3 mb-3 rounded bg-light">
                                <h6>➕ Nouveau fournisseur</h6>
                                <Row>
                                    <Col md={6}><Form.Group><Form.Label>Raison sociale *</Form.Label><Form.Control type="text" value={newFournisseur.raison_sociale} onChange={e => setNewFournisseur({...newFournisseur, raison_sociale: e.target.value})} /></Form.Group></Col>
                                    <Col md={6}><Form.Group><Form.Label>Personne contact</Form.Label><Form.Control type="text" value={newFournisseur.personne_contact} onChange={e => setNewFournisseur({...newFournisseur, personne_contact: e.target.value})} /></Form.Group></Col>
                                    <Col md={6}><Form.Group><Form.Label>Téléphone</Form.Label><Form.Control type="text" value={newFournisseur.telephone} onChange={e => setNewFournisseur({...newFournisseur, telephone: e.target.value})} /></Form.Group></Col>
                                    <Col md={6}><Form.Group><Form.Label>Email</Form.Label><Form.Control type="email" value={newFournisseur.email} onChange={e => setNewFournisseur({...newFournisseur, email: e.target.value})} /></Form.Group></Col>
                                    <Col md={12}><Form.Group><Form.Label>Adresse</Form.Label><Form.Control as="textarea" rows={2} value={newFournisseur.adresse} onChange={e => setNewFournisseur({...newFournisseur, adresse: e.target.value})} /></Form.Group></Col>
                                    <Col md={6}><Form.Group><Form.Label>Matricule fiscale</Form.Label><Form.Control type="text" value={newFournisseur.matricule_fiscale} onChange={e => setNewFournisseur({...newFournisseur, matricule_fiscale: e.target.value})} /></Form.Group></Col>
                                    <Col md={6}><Form.Group><Form.Label>RIB</Form.Label><Form.Control type="text" value={newFournisseur.rib} onChange={e => setNewFournisseur({...newFournisseur, rib: e.target.value})} /></Form.Group></Col>
                                </Row>
                                <div className="d-flex justify-content-end gap-2 mt-2">
                                    <Button variant="secondary" size="sm" onClick={() => setShowNewFournisseur(false)}>Annuler</Button>
                                    <Button variant="success" size="sm" onClick={handleCreateFournisseur} disabled={isCreatingFournisseur}>{isCreatingFournisseur ? 'Création...' : 'Créer fournisseur'}</Button>
                                </div>
                            </div>
                        )}
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleCloseModal}><FaTimes className="me-1" /> Annuler</Button>
                        <Button variant="primary" type="submit" disabled={isSubmitting}><FaSave className="me-1" /> {isSubmitting ? 'Enregistrement...' : (editingProduit ? 'Mettre à jour' : 'Créer')}</Button>
                    </Modal.Footer>
                </Form>
            </Modal>
        </div>
    );
};

export default ProduitsList;