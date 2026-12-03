# Paris Transit 3D — Street App

Application web interactive sans serveur Node.js permettant d'explorer le réseau ferré d'Île-de-France (Métro, RER / Train, Tram) en vue 3D et sur un plan 2D. Elle s'adresse aux usagers des transports franciliens, piétons et cyclistes pour localiser les stations par autocomplétion GPS et calculer des itinéraires multimodaux.

## Stack technique
- Piste choisie : React + Vite + Tailwind CSS (sans serveur Node.js)
- Modules Node utilisés : `react`, `react-dom`, `vite`, `@tailwindcss/vite`, `maplibre-gl`, `@bitruvius/sdk-maplibre`

## Livrables présents dans ce dépôt
1. Idée du projet (rédigée à la main, sans IA) : `docs/presentation-idee.md`
2. Wireframes papier / maquette : `docs/wireframes/`
3. Design System : `docs/design-system/`
4. Skills IA : `.agent/skills/`
5. Code source : `src/`

## Installation et lancement en local

### Prérequis
- **Node.js** (version 18 ou supérieure recommandée)
- **npm** (inclus avec Node.js)

```bash
npm install
npm run dev
```

Autres commandes utiles :
```bash
npm run lint
npm run build
npm run preview
```

## API externe utilisée et fonctionnement
- Endpoints interrogés :
  - `https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf/exports/geojson` et `traces-du-reseau-ferre-idf/exports/geojson`
  - `https://router.project-osrm.org/route/v1/{profil}/{lon1},{lat1};{lon2},{lat2}`
  - `https://photon.komoot.io/api/`, `https://nominatim.openstreetmap.org/search` et `https://api-adresse.data.gouv.fr/search/`
- Méthode et paramètres : requêtes `GET` avec emprise Île-de-France (`where=in_bbox(geo_point_2d,48.12,1.44,49.25,3.56)`), profils OSRM (`foot`, `bike`, `driving`, `overview=full&geometries=geojson&steps=true`) et paramètres de recherche (`q`, `limit`, `lang=fr`)
- Données exploitées : `nom_zdc`, `nom_gares`, `mode`, `indice_lig`, `colourweb_hexa`, `geo_point_2d`, géométries GeoJSON, distances, durées et manœuvres d'itinéraire
- Gestion des erreurs : blocs `try / catch / finally` avec repli sur le socle local de stations (`STATIONS_SOCLE_PARIS`), chaîne de secours géocodage (`Nominatim → Photon → API Adresse`) et notifications toast dans [`src/services/transportsParis.js`](src/services/transportsParis.js), [`src/services/itineraireApi.js`](src/services/itineraireApi.js), [`src/services/apiUrbaine.js`](src/services/apiUrbaine.js) et [`src/App.jsx`](src/App.jsx)


## Lien vers le kanban: 
https://github.com/users/mohamed-amine-namasse/projects/18