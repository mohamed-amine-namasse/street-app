---
name: rendu-urbain-realiste
description: >-
  Transforme les données satellite et géospatiales en scène Three.js photoréaliste
  à la manière de OmarShehata/google-earth-as-gltf : soit via Google Photorealistic
  3D Tiles (glTF streamé et normalisé ECEF -> ENU), soit sans clé via Atlas Satellite
  continu + relief DEM 3D + extrusion chromo-adaptative OSM. À utiliser dès que
  l'utilisateur demande un rendu réaliste type Google Earth / satellite-vers-3D.
---

# Skill : Satellite vers Three.js Photoréaliste (`google-earth-as-gltf`)

Ce skill remplace tout rendu procédural « cartoon / maquette colorée » par une **transformation fidèle de la vue satellite en scène Three.js photoréaliste**, inspirée du projet open-source `OmarShehata/google-earth-as-gltf`.

## 1. Choisir le pipeline selon les clés disponibles

Avant de coder, vérifie si l'utilisateur dispose d'une clé **Google Map Tiles API** (`VITE_GOOGLE_MAP_TILES_KEY` ou saisie utilisateur) :

1. **Mode A — Maillage photogrammétrique Google Earth (`3d-tiles-renderer` / glTF)** *(si clé Google Map Tiles API présente)*
   - Charge les vraies **Photorealistic 3D Tiles** (`https://tile.googleapis.com/v1/3dtiles/root.json`) en glTF Draco, les normalise des coordonnées terrestres **ECEF** vers le repère local Three.js centré sur `originGeo` (`ECHELLE_CARTE_GEO = 0.42`), et masque les volumes procéduraux OSM tout en gardant les étiquettes, l'inventaire et la conduite.
   - Lire impérativement : [references/pipeline-3d-tiles-gltf.md](./references/pipeline-3d-tiles-gltf.md).

2. **Mode B — Reconstruction 3D depuis Imagerie Satellite + Relief DEM + OSM** *(0 clé payante, par défaut)*
   - Reconstruit une scène photoréaliste directement depuis les tuiles satellite haute résolution (`Esri World Imagery` / `IGN Ortho`), le relief topographique `Terrarium DEM` et les empreintes OSM :
     - **Atlas satellite unifié** par secteur (aucune couture entre tuiles, 100 % des toits texturés par la vraie photo aérienne),
     - **Relief 3D réel du terrain** (déformation verticale du sol satellite via DEM et calage en altitude `y` des bâtiments et arbres),
     - **Façades photoréalistes neutres calées sur la couleur satellite réelle** (zéro couleur fluo `THEMES_TYPOLOGIE` sur les murs 3D, *Ambient Occlusion* au pied des murs),
     - **Voirie 100 % satellite** (suppression des boîtes grises et pointillés géants qui masquent les vraies rues aériennes).
   - Lire impérativement : [references/pipeline-satellite-vers-3d.md](./references/pipeline-satellite-vers-3d.md).

---

## 2. Règles visuelles strictes (Anti-Cartoon)

Lors de toute modification de [src/three/moteur3D.js](../../src/three/moteur3D.js) :
- **Interdit sur les bâtiments 3D** : ne jamais appliquer les couleurs vives de `THEMES_TYPOLOGIE` (rose boulangerie, violet hôtel, vert pharmacie, bleu équipement, orange gare) sur les murs ou toits 3D. Ces couleurs restent réservées aux **badges UI**, aux **étiquettes flottantes** et au **radar 2D**.
- **Interdit sur le sol satellite** : ne pas superposer de `BoxGeometry` opaques pour les routes, trottoirs ou barres d'écume rigides — la photo satellite réelle contient déjà les passages piétons, voies, ronds-points, plages et quais avec une fidélité photographique.
- **Continuité UV toit ↔ sol** : vue du dessus, la texture du toit d'un bâtiment doit s'aligner **au pixel près** avec la tuile satellite au sol `(u, v)` calculés dans le même repère monde `(x, z)`.
- **Éclairage physique diurne** :
  - `ACESFilmicToneMapping` (exposition `1.0`–`1.08`),
  - Lumière solaire directionnelle chaude (`#fff8eb`) + `HemisphereLight` ciel/terre réaliste + ombres douces `2048×2048` (`bias: -0.0004`, `normalBias: 0.02`),
  - Brume atmosphérique horizon (`FogExp2`) assortie au ciel pour fondre les bords du terrain.

---

## 3. Procédure d'exécution

1. **Inspecter** [src/three/moteur3D.js](../../src/three/moteur3D.js), [src/utils/geometrieGeo.js](../../src/utils/geometrieGeo.js) et [src/App.jsx](../../src/App.jsx).
2. **Lire la référence adaptée** ([pipeline-3d-tiles-gltf.md](./references/pipeline-3d-tiles-gltf.md) ou [pipeline-satellite-vers-3d.md](./references/pipeline-satellite-vers-3d.md)).
3. **Proposer un plan court** à l'utilisateur si plusieurs fichiers sont modifiés (règle `AGENTS.md`).
4. **Implémenter** avec des noms de variables/fonctions en français clair (`const` / `let`) et sans serveur Node.js.
5. **Vérifier** systématiquement avec :
   ```powershell
   npm run lint; if ($?) { npm run build }
   ```
