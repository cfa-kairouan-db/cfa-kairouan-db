-- Base de données CFA Kairouan
CREATE DATABASE IF NOT EXISTS cfa_kairouan;
USE cfa_kairouan;

-- Table pour le Bureau d'Ordre
CREATE TABLE bureau_ordre (
    id INT PRIMARY KEY AUTO_INCREMENT,
    numero_arrivee VARCHAR(50),
    date_arrivee DATE,
    source VARCHAR(100),
    numero_depart VARCHAR(50),
    date_depart DATE,
    institut_adresse VARCHAR(100),
    nature VARCHAR(200),
    description TEXT,
    type ENUM('arrivee', 'depart'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table pour le Développement (Conventions)
CREATE TABLE conventions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    date_convention DATE,
    nom_societe VARCHAR(100),
    description_societe TEXT,
    adresse TEXT,
    telephone VARCHAR(20),
    email VARCHAR(100),
    responsable VARCHAR(100),
    etat ENUM('en_vigueur', 'expire', 'en_negociation') DEFAULT 'en_negociation',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table pour l'Apprentissage
CREATE TABLE contrats_apprentissage (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom_societe VARCHAR(100),
    adresse TEXT,
    telephone VARCHAR(20),
    email VARCHAR(100),
    responsable_societe VARCHAR(100),
    numero_contrat VARCHAR(50),
    date_contrat DATE,
    etat_contrat ENUM('en_cours', 'resilie', 'fini') DEFAULT 'en_cours',
    nom_apprenti VARCHAR(50),
    prenom_apprenti VARCHAR(50),
    specialite VARCHAR(100),
    nom_parent VARCHAR(100),
    conseiller_apprentissage VARCHAR(100),
    adresse_apprenti TEXT,
    telephone_apprenti VARCHAR(20),
    telephone_parent VARCHAR(20),
    cin_apprenti VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table pour les Actions Spéciales
CREATE TABLE actions_speciales (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom_demandeur VARCHAR(50),
    prenom_demandeur VARCHAR(50),
    telephone VARCHAR(20),
    specialite_demandee VARCHAR(100),
    date_arrivee_demande DATE,
    date_test DATE,
    conseiller_responsable VARCHAR(100),
    resultat ENUM('reussi', 'echec', 'en_attente') DEFAULT 'en_attente',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table pour les Stages
CREATE TABLE stages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom_stagiaire VARCHAR(50),
    prenom_stagiaire VARCHAR(50),
    telephone_stagiaire VARCHAR(20),
    specialite VARCHAR(100),
    groupe VARCHAR(50),
    entreprise VARCHAR(100),
    adresse_entreprise TEXT,
    telephone_entreprise VARCHAR(20),
    responsable_stage VARCHAR(100),
    assiduite INT DEFAULT 100,
    etat_stage ENUM('approuve', 'non_approuve', 'en_cours') DEFAULT 'en_cours',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table pour le Magasin
CREATE TABLE magasin (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom_produit VARCHAR(100),
    categorie ENUM('materiel_formation', 'fourniture_bureau', 'produits_nettoyage', 'autre'),
    quantite_stock INT DEFAULT 0,
    stock_alerte INT DEFAULT 10,
    date_sortie DATE,
    demandeur VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des utilisateurs
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nom VARCHAR(50),
    prenom VARCHAR(50),
    email VARCHAR(100) UNIQUE,
    password VARCHAR(255),
    role ENUM('directeur', 'responsable', 'secretaire', 'conseiller') DEFAULT 'secretaire',
    bureau ENUM('bureau_ordre', 'reception', 'developpement', 'apprentissage', 'actions_speciales', 'stages', 'magasin', 'tous'),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertion d'un administrateur par défaut
INSERT INTO users (nom, prenom, email, password, role, bureau) 
VALUES ('Admin', 'CFA', 'admin@cfa-kairouan.tn', '$2a$10$ydw03AC3YlboaBMl6HLi8eQV2eC6c5XKUhoYI8qZ6hQOPYrdDH3Gq', 'directeur', 'tous');