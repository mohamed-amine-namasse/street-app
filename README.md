# Paris Transit 3D — Street App

Application web interactive sans serveur Node.js permettant d'explorer le réseau ferré d'Île-de-France (Métro, RER / Train, Tram) en vue 3D et sur un plan 2D. Elle s'adresse aux usagers des transports franciliens, piétons et cyclistes pour localiser les stations par autocomplétion GPS et calculer des itinéraires multimodaux.

## Stack technique
- Piste choisie : React + Vite + Tailwind CSS (sans serveur Node.js)
- Modules Node utilisés : `react`, `react-dom`, `vite`, `@tailwindcss/vite`, `maplibre-gl`, `@bitruvius/sdk-maplibre`

## Livrables présents dans ce dépôt
1. Idée du projet : `docs/presentation-idee.md`
2. Wireframes papier / maquette : `docs/wireframes/`
3. Design System : `docs/design-system/`
4. Skills IA : `.agent/skills/`
5. Code source : `src/`

## Installation et lancement en local
```bash
npm install
npm run dev
```

## API externe utilisée et fonctionnement
- APIs et endpoints interrogés :
  - **Open Data Île-de-France Mobilités (IDFM)** : `https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf/exports/geojson` et `traces-du-reseau-ferre-idf/exports/geojson` (stations, lignes et tracés ferrés)
  - **OSRM (Open Source Routing Machine)** : `https://router.project-osrm.org/route/v1/{profil}/{lon1},{lat1};{lon2},{lat2}` (itinéraires réels Marche, Vélo, Voiture avec alternatives partout dans le monde)
  - **Photon (Komoot)** : `https://photon.komoot.io/api/` (autocomplétion GPS principale bornée à l'Île-de-France via `bbox` + `estDansParis` ; *fallback* sur Nominatim)
  - **Nominatim (OpenStreetMap)** : `https://nominatim.openstreetmap.org/search` et `/reverse` (géocodage principal/inverse et *fallback* autocomplétion Île-de-France via `viewbox` + `bounded=1`)
  - **API Adresse (data.gouv.fr)** : `https://api-adresse.data.gouv.fr/search/` (*fallback* géocodage et autocomplétion filtrée sur l'Île-de-France)
  - **API Géo / Découpage administratif (`geo.api.gouv.fr`)** : `https://geo.api.gouv.fr/communes` (contour GeoJSON officiel de la commune active)
  - **OpenFreeMap** : `https://tiles.openfreemap.org/styles/liberty` et `https://tiles.openfreemap.org/styles/positron` (fonds cartographiques vectoriels 3D/2D et noms de rues `transportation_name` mis en cache dans `IndexedDB`)
  - **Cesium ion (`VITE_CESIUM_ION_TOKEN`)** : tuiles 3D photoréalistes Google 3D Tiles via `@bitruvius/sdk-maplibre`
- Méthode et paramètres : requêtes `GET` (données IDFM bornées à l'Île-de-France via `where=in_bbox(geo_point_2d,48.12,1.44,49.25,3.56)`, profils OSRM `foot`, `bike`, `driving` avec `overview=full&geometries=geojson&steps=true&alternatives=true`, `fields=nom,contour&format=geojson&geometry=contour`)
- Données exploitées : `nom_zdc`, `nom_gares`, `mode`, `indice_lig`, `colourweb_hexa`, `geo_point_2d`, contours de communes, géométries GeoJSON, distances, durées et manœuvres d'itinéraire
- Gestion des erreurs : blocs `try / catch / finally`, timeout (`AbortSignal.timeout`), repli sur le socle local de stations (`STATIONS_SOCLE_PARIS`), cache `IndexedDB` des rues 3D (`cacheSecteurs.js`), chaîne de secours (`Photon → Nominatim → API Adresse`) et notifications toast dans [`src/services/transportsParis.js`](src/services/transportsParis.js), [`src/services/itineraireApi.js`](src/services/itineraireApi.js), [`src/services/apiUrbaine.js`](src/services/apiUrbaine.js) et [`src/App.jsx`](src/App.jsx)


## Lien vers le kanban: 
https://github.com/users/mohamed-amine-namasse/projects/18