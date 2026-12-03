## PROJET : PARIS TRANSIT 3D (STREET APP)

**Paris Transit 3D** est une application web interactive (sans serveur Node.js) permettant d'explorer le réseau ferré d'**Île-de-France** (**Métro**, **RER / Train**, **Tram**) en vue **3D** et sur un **plan 2D**, et de calculer des itinéraires multimodaux en temps réel.

### Fonctionnement principal
* **Recherche avec autocomplétion GPS :** L'utilisateur saisit une gare, une rue ou une commune d'Île-de-France (Paris, Versailles, Évry, Corbeil-Essonnes…) dans la barre de recherche et se recentre instantanément.
* **Exploration du réseau IDFM :** Filtrage par mode (`Métro`, `RER / Train`, `Tram`), consultation des correspondances sur chaque fiche station et bascule entre vue 3D et plan 2D.
* **Calcul d'itinéraires multimodaux :**
  * **Transports en commun :** routage multi-correspondances (algorithme **Dijkstra**) sur les données Open Data IDFM, en masquant les gares non liées au trajet actif.
  * **Marche, Vélo, Voiture :** trajets routiers réels via **OSRM**, avec tracé en pointillés pour la marche.

---

## PROBLÈME RÉSOLU
* **Manque de lisibilité des correspondances multi-modes :** Les cartes statiques (plans PDF) ne permettent ni de calculer un trajet multimodal ni d'isoler uniquement les gares utiles au parcours.
* **Navigation cloisonnée :** Passer d'une vue plan 2D claire à un aperçu 3D du quartier autour d'une gare demande habituellement plusieurs outils.
* **Solution apportée :** Réunir dans une interface web légère, gratuite (Open Data IDFM + OpenStreetMap + OSRM) et sans backend le plan 2D, la vue 3D, l'autocomplétion GPS et le calcul d'itinéraires.

---

## PUBLIC CIBLE
Usagers des transports en commun d'Île-de-France, piétons et cyclistes.

---

## STACK TECHNIQUE
* **Frontend :** React 19, Vite 8 et Tailwind CSS v4 (`@tailwindcss/vite`).
* **Cartographie 2D & 3D :** MapLibre GL (`maplibre-gl`, `@bitruvius/sdk-maplibre`).
* **Données & Itinéraires (APIs externes sans clé obligatoire) :** Open Data Île-de-France Mobilités (`emplacement-des-gares-idf`, `traces-du-reseau-ferre-idf`), OSRM (`router.project-osrm.org`), OpenStreetMap (Overpass API + Nominatim), Photon (Komoot) et API Adresse (`data.gouv.fr`).
* **Stockage local (sans backend) :** IndexedDB pour la mise en cache des secteurs OpenStreetMap.
* **Qualité de code :** ESLint (React, Hooks et Vite Fast Refresh).

## PÉRIMÈTRE (ce que je ne fais pas — périmètre 5 jours)
Pas de backend Node.js, pas d'authentification, pas de paiement, pas d'horaires temps réel de prochains passages.
