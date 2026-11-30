# URBANSCAN 3D — Street App

Application web interactive (sans serveur Node.js) permettant de générer et visualiser en temps réel la maquette numérique **2D/3D** de n'importe quel boulevard ou ville dans le monde à partir des données **OpenStreetMap**.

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

## Explication des APIs utilisées

Toutes les requêtes externes sont exécutées côté navigateur dans [`src/services/apiUrbaine.js`](src/services/apiUrbaine.js), sans backend intermédiaire.

### 1. Géocodage et géocodage inverse
La fonction `geocoderAdresse(requete)` convertit une adresse ou un nom de ville en coordonnées GPS `(lat, lon)` grâce à une chaîne de secours sur 3 APIs gratuites :
1. **Nominatim (OpenStreetMap)** — `https://nominatim.openstreetmap.org/search` (API principale, également utilisée pour le géocodage inverse via `/reverse` dans `geocoderInverseCoords` et pour récupérer l'emprise d'une ville dans `recupererLimitesVille`).
2. **Photon (Komoot)** — `https://photon.komoot.io/api/` (moteur de géocodage open source basé sur OpenStreetMap, utilisé si Nominatim ne répond pas ou ne trouve rien).
3. **API Adresse (data.gouv.fr)** — `https://api-adresse.data.gouv.fr/search/` (dernier recours pour les adresses situées en France).

### 2. Données urbaines 3D — Overpass API (OpenStreetMap)
La fonction `recupererQuartierOSM` récupère la géométrie réelle du secteur autour des coordonnées GPS. Pour garantir la rapidité et la disponibilité, `requeteOverpassRapide` interroge **3 miroirs Overpass en parallèle** via `Promise.any` et conserve la première réponse valide :
- `https://overpass-api.de/api/interpreter`
- `https://overpass.kumi.systems/api/interpreter`
- `https://maps.mail.ru/osm/tools/overpass/api/interpreter`

Les éléments extraits servent à construire la scène **Three.js** et le **Plan 2D SVG** :
- **Bâtiments (`way["building"]`)** : empreintes extrudées, hauteurs/niveaux, classification par typologie (commerce, pharmacie, hôpital, école, hôtel, lieu de culte, résidentiel…).
- **Voirie (`way["highway"]`)** : routes principales, secondaires, rues piétonnes et étiquettes.
- **Transports (`railway=tram`, `tram_stop`, `station`, `bus_stop`)** : voies de tramway, rames animées, stations/terminus et arrêts de bus.
- **Environnement & limites** : arbres (`natural=tree`), littoral/mer (`natural=coastline`, `water=sea|ocean`) et frontières communales (`boundary=administrative`, `admin_level=8`).

### 3. Résumé architectural (optionnel) — Gemini API
La fonction `analyserQuartierAvecGemini` peut interroger l'API Gemini (`gemini-2.5-flash`) si une clé API lui est fournie. Sans clé API, elle génère directement une synthèse locale à partir des statistiques OpenStreetMap du quartier.

---

## Cache local IndexedDB

Pour éviter de re-télécharger les mêmes secteurs via Overpass, les villes scannées sont stockées localement dans le navigateur via **IndexedDB** (`urbanscan3d_cities_idb`, géré dans [`src/services/cacheVille.js`](src/services/cacheVille.js) et [`src/hooks/useCacheVilles.js`](src/hooks/useCacheVilles.js)) :
- **Export / Import JSON** : utilisez les boutons **⬇** et **⬆** dans la fiche urbaine pour exporter vos villes ou en importer sur un autre port.
- **Préchargement statique** : placez un fichier `public/villes-locales.json` dans le projet pour qu'il soit importé automatiquement dans IndexedDB au démarrage.

## lien vers le kanban:
 `https://github.com/users/mohamed-amine-namasse/projects/18`