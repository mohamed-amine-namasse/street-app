# Idée : Paris Transit 3D

## 1. Besoin et public
Permettre aux usagers des transports en commun d'Île-de-France (Métro, RER / Train, Tram) ainsi qu'aux piétons, cyclistes et automobilistes d'explorer la carte en 2D/3D, de localiser des stations et adresses en Île-de-France par autocomplétion GPS et de calculer des itinéraires multimodaux.

## 2. Les 3 écrans / zones prévues
1. Barre de recherche inférieure avec autocomplétion en Île-de-France (stations IDFM + adresses via Photon / Nominatim / API Adresse bornés à l'Île-de-France).
2. Panneau réseau IDFM (filtres par mode Métro / RER / Train / Tram, liste des stations par commune et fiche détail).
3. Carte 3D / Plan 2D interactif et panneau d'itinéraire multimodal (Transports IDFM avec arrêts dépliables style Google Maps, Marche en pointillés, Vélo, Voiture).

## 3. APIs choisies
- **Open Data Île-de-France Mobilités (`data.iledefrance-mobilites.fr`)** : `emplacement-des-gares-idf` et `traces-du-reseau-ferre-idf` (stations, lignes et tracés ferrés d'Île-de-France)
- **Photon (`photon.komoot.io`)** : autocomplétion GPS principale bornée à l'Île-de-France (`bbox` + `estDansParis`), avec **Nominatim (`nominatim.openstreetmap.org`)** (`viewbox` + `bounded=1`) et **API Adresse (`api-adresse.data.gouv.fr`)** en *fallback*
- **OSRM (`router.project-osrm.org/route/v1`)** : itinéraires réels Marche, Vélo et Voiture partout dans le monde
- **API Géo (`geo.api.gouv.fr/communes`)** : contour officiel de la commune active pour filtrer les gares disponibles
- **OpenFreeMap (`tiles.openfreemap.org`)** : fonds cartographiques vectoriels 3D (`liberty`) et 2D (`positron`) et noms de rues vectoriels (`transportation_name`) mis en cache dans **IndexedDB**
- **Cesium ion (`VITE_CESIUM_ION_TOKEN`)** : tuiles 3D photoréalistes Google 3D Tiles (activables/masquables via le bouton `3D / 2D`)

## 4. Ce que je ne fais pas (périmètre 5 jours)
Pas de serveur backend Node.js, pas de création de compte utilisateur, pas de paiement ni d'horaires temps réel de prochains passages : les secteurs et noms de rues extraits restent en cache local dans le navigateur (**IndexedDB**).
