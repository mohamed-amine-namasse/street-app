# PARIS TRANSIT 3D — Street App

Application web interactive (sans serveur Node.js) permettant d'explorer le réseau ferré d'**Île-de-France** (**Métro**, **RER / Train**, **Tram**) en vue **3D satellite/bâtiments** et sur un **plan 2D interactif**, avec recherche par autocomplétion GPS et calcul d'itinéraires multimodaux.

---

## Guide d'installation

### Prérequis
- **Node.js** (version 18 ou supérieure recommandée)
- **npm** (inclus avec Node.js)

### 1. Installer les dépendances
```bash
npm install
```

### 2. Lancer l'application en développement
```bash
npm run dev
```
Ouvrez ensuite l'URL affichée dans le terminal (par défaut `http://localhost:5173`).

### 3. Autres commandes utiles
```bash
# Vérifier le code avec ESLint
npm run lint

# Générer le build de production dans dist/
npm run build

# Prévisualiser le build de production
npm run preview
```

---

## Fonctionnalités principales

- **Vue 3D & Plan 2D MapLibre GL** : navigation fluide sur toute l'**Île-de-France** (Paris, Versailles, Évry, Corbeil-Essonnes, etc.) avec bascule entre plan réseau/rues en 2D ([`src/components/PlanCadastral2D.jsx`](src/components/PlanCadastral2D.jsx)) et vue 3D ([`src/components/VueSatelliteMapLibre.jsx`](src/components/VueSatelliteMapLibre.jsx)).
- **Réseau ferré Open Data IDFM** : filtrage par mode (`Tous`, `Métro`, `RER / Train`, `Tram`), pastilles officielles (rondes pour le métro, rectangulaires pour RER/Train et `T1`–`T13` pour le tramway) et fiche détail de station ([`src/components/FicheDetailStation.jsx`](src/components/FicheDetailStation.jsx)) pour lancer un trajet depuis/vers une gare.
- **Barre de recherche avec autocomplétion GPS** : recherche directe de stations, rues et communes franciliennes ([`src/components/BarreRecherche.jsx`](src/components/BarreRecherche.jsx)).
- **Itinéraires multimodaux** ([`src/components/PanneauItineraire.jsx`](src/components/PanneauItineraire.jsx)) :
  - **Transports en commun** : routage multi-correspondances (**Dijkstra**) sur les lignes IDFM avec affichage des seules gares liées au trajet.
  - **Marche, Vélo, Voiture** : tracés routiers réels (dont tracé en **pointillés** pour les portions à pied).

---

## Explication des APIs utilisées

Toutes les requêtes externes sont exécutées côté navigateur dans [`src/services/`](src/services/), sans backend intermédiaire.

### 1. Réseau de transports — Open Data Île-de-France Mobilités (IDFM)
Dans [`src/services/transportsParis.js`](src/services/transportsParis.js), l'application charge gratuitement sans clé API :
- `emplacement-des-gares-idf` : positions GPS, noms et lignes des gares/stations d'Île-de-France.
- `traces-du-reseau-ferre-idf` : tracés GeoJSON et couleurs officielles des lignes.

### 2. Itinéraires routiers & autocomplétion
Dans [`src/services/itineraireApi.js`](src/services/itineraireApi.js) :
- **OSRM (`router.project-osrm.org`)** : calcul gratuit sans clé des trajets **Marche** (`foot`), **Vélo** (`bike`) et **Voiture** (`driving`) sur le réseau OpenStreetMap, avec ajustement réaliste des durées piéton/vélo.
- **Photon (`photon.komoot.io`) & Nominatim (`nominatim.openstreetmap.org`)** : autocomplétion des adresses en complément des stations locales.
- **Geoapify** *(optionnel)* : utilisé uniquement si une clé est configurée côté navigateur pour l'autocomplétion ou le routage.

### 3. Géocodage et données urbaines OpenStreetMap
Dans [`src/services/apiUrbaine.js`](src/services/apiUrbaine.js) :
- **Géocodage / géocodage inverse** (`geocoderAdresse`, `geocoderInverseCoords`) : chaîne de secours **Nominatim → Photon → API Adresse (`data.gouv.fr`)**.
- **Overpass API** : récupération des bâtiments, voiries et éléments urbains autour du secteur actif via 3 miroirs interrogés en parallèle (`Promise.any`).

---

## Cache local IndexedDB

Pour éviter de re-télécharger les mêmes secteurs via Overpass, les données de secteur sont mises en cache localement dans le navigateur via **IndexedDB** (`src/services/cacheSecteurs.js`).

## Lien vers le kanban
`https://github.com/users/mohamed-amine-namasse/projects/18`