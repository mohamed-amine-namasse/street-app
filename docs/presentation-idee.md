## PROJET : STREET APP

**Street App** est une application web interactive permettant de générer et de visualiser en temps réel le jumeau numérique (modèle urbain 2D/3D) de n'importe quelle ville dans le monde.

### Fonctionnement principal
* **Recherche instantanée :** L'utilisateur saisit le nom d'une ville dans la barre de recherche et valide avec la touche `Entrée`.
* **Génération dynamique :** L'application interroge les données géographiques via l'écosystème **OpenStreetMap** afin de reconstruire l'environnement urbain à l'écran.

---

## PROBLÈME RÉSOLU
* **Complexité d'accès aux modèles urbains :** Les logiciels de modélisation 3D traditionnels sont lourds, coûteux et réservés aux experts.
* **Manque d'immersion des cartes classiques :** Les cartes 2D standards ne permettent pas d'appréhender facilement les volumes, la densité urbaine ou l'organisation spatiale d'un territoire.
* **Solution apportée :** Démocratiser l'accès à la visualisation urbaine grâce à une interface web légère, gratuite (basée sur l'open data d'OpenStreetMap) et accessible en un clic.

---

## PUBLIC CIBLE
Tout le monde.

---

## STACK TECHNIQUE
* **Frontend :** React 19, Vite 8 et Tailwind CSS v4 (`@tailwindcss/vite`).
* **Rendu 3D & Plan 2D :** Three.js (scène WebGL, bâtiments extrudés, tramways animés, mode conduite) et carte cadastrale SVG interactive.
* **Données & Géocodage (APIs externes) :** OpenStreetMap (Overpass API + Nominatim), Photon (Komoot) et API Adresse (`data.gouv.fr`).
* **Stockage local (sans backend) :** IndexedDB (`urbanscan3d_cities_idb`) avec import/export JSON et préchargement statique.
* **Qualité de code :** ESLint (React, Hooks et Vite Fast Refresh).

## PERIMETRE (ce que je ne fais- pas périmètre 5 jours)
Pas de backend , Pas d'authentification, Pas de paiement ...
