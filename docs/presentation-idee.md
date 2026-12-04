# Idée : Paris Transit 3D

## 1. Besoin et public
Permettre aux usagers des transports en commun, piétons et cyclistes d'Île-de-France de rechercher une gare, une rue ou une commune, d'explorer les lignes ferrées (Métro, RER / Train, Tram) en 2D/3D et de calculer un itinéraire multimodal.

## 2. Les 3 écrans / zones prévues
1. Barre de recherche inférieure avec autocomplétion GPS (gares, rues, communes d'Île-de-France).
2. Panneau réseau IDFM (filtres par mode Métro / RER / Train / Tram, liste des stations et fiche détail).
3. Carte 3D / Plan 2D interactif et panneau d'itinéraire multimodal (Transports, Marche en pointillés, Vélo, Voiture) avec masquage des gares non liées au trajet.

## 3. APIs choisies
- **Open Data Île-de-France Mobilités (`data.iledefrance-mobilites.fr`)** : `emplacement-des-gares-idf` et `traces-du-reseau-ferre-idf` (stations, lignes et tracés ferrés d'Île-de-France)
- **OSRM (`router.project-osrm.org/route/v1`)** : itinéraires réels Marche, Vélo et Voiture
- **Photon (`photon.komoot.io`)** (autocomplétion GPS principale en Île-de-France), avec **Nominatim (`nominatim.openstreetmap.org`)** et **API Adresse (`api-adresse.data.gouv.fr`)** en *fallback* (secours en cas d'indisponibilité ou de géocodage direct)
- **API Géo (`geo.api.gouv.fr/communes`)** : contour officiel de la commune active pour filtrer les gares disponibles
- **Overpass API (`overpass.kumi.systems`, avec `overpass-api.de` en *fallback*)** : noms des rues et boulevards OpenStreetMap mis en cache dans IndexedDB
- **OpenFreeMap (`tiles.openfreemap.org`)** : fonds cartographiques vectoriels 3D (`liberty`) et 2D (`positron`)

## 4. Ce que je ne fais pas (périmètre 5 jours)
Pas de serveur backend Node.js, pas de création de compte utilisateur, pas de paiement ni d'horaires temps réel de prochains passages : les secteurs OpenStreetMap restent en cache local dans le navigateur (IndexedDB).
