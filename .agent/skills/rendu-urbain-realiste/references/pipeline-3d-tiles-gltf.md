# Référence Mode A : Google Photorealistic 3D Tiles vers Three.js (`google-earth-as-gltf`)

Ce guide reproduit dans URBANSCAN 3D le fonctionnement exact de `OmarShehata/google-earth-as-gltf` : streamer les maillages photogrammétriques Google Earth en format **glTF** via `3d-tiles-renderer` et les recaler dans le repère local Three.js `(x, y, z)` de l'application.

## 1. Dépendances requises (100 % Front-end Vite)

```powershell
npm install 3d-tiles-renderer
```
*(Les décodeurs Draco de Three.js sont déjà inclus dans `three/examples/jsm/libs/draco/` ou chargeables depuis le CDN officiel `https://www.gstatic.com/draco/versioned/decoders/1.5.7/`.)*

## 2. Normalisation Géocentrique ECEF → Repère Local Three.js

Les tuiles Google Photorealistic 3D Tiles sont exprimées dans le repère terrestre **ECEF (WGS84)** en mètres réels, alors qu'URBANSCAN 3D place `originGeo` en `(0, 0, 0)` avec `Y` vers le haut, `+X` vers l'Est, `+Z` vers le Sud et le facteur `ECHELLE_CARTE_GEO = 0.42`.

```js
import * as THREE from 'three';
import { ECHELLE_CARTE_GEO } from '../utils/geometrieGeo.js';

const WGS84_A = 6378137.0;
const WGS84_E2 = 0.00669437999014;

export function creerMatriceEcefVersLocal(latDeg, lonDeg, altMetres = 0) {
  const lat = (latDeg * Math.PI) / 180;
  const lon = (lonDeg * Math.PI) / 180;
  const sinLat = Math.sin(lat);
  const cosLat = Math.cos(lat);
  const sinLon = Math.sin(lon);
  const cosLon = Math.cos(lon);

  const N = WGS84_A / Math.sqrt(1 - WGS84_E2 * sinLat * sinLat);
  const ox = (N + altMetres) * cosLat * cosLon;
  const oy = (N + altMetres) * cosLat * sinLon;
  const oz = (N * (1 - WGS84_E2) + altMetres) * sinLat;

  // Base locale Three.js : +X = Est, +Y = Haut (Up), +Z = Sud (-Nord)
  const est = new THREE.Vector3(-sinLon, cosLon, 0);
  const nord = new THREE.Vector3(-sinLat * cosLon, -sinLat * sinLon, cosLat);
  const haut = new THREE.Vector3(cosLat * cosLon, cosLat * sinLon, sinLat);
  const sud = nord.clone().negate();

  // Matrice rotation ECEF -> (Est, Haut, Sud)
  const rot = new THREE.Matrix4().makeBasis(est, haut, sud).transpose();
  const trans = new THREE.Matrix4().makeTranslation(-ox, -oy, -oz);
  const echelle = new THREE.Matrix4().makeScale(ECHELLE_CARTE_GEO, ECHELLE_CARTE_GEO, ECHELLE_CARTE_GEO);

  return new THREE.Matrix4().multiplyMatrices(echelle, rot.multiply(trans));
}
```

## 3. Initialisation de `TilesRenderer` dans `moteur3D.js`

```js
import { TilesRenderer } from '3d-tiles-renderer';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export function initialiserTuiles3DGoogle(cleGoogleTiles, originGeo, camera, renderer, groupeVille) {
  const urlRacine = `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(cleGoogleTiles)}`;
  const afficheurTuiles = new TilesRenderer(urlRacine);

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  afficheurTuiles.manager.addHandler(/\.drc$/i, dracoLoader);

  // Brancher DRACOLoader sur le GLTFLoader interne de 3d-tiles-renderer
  afficheurTuiles.preprocessURL = uri => {
    const u = new URL(uri);
    if (!u.searchParams.has('key')) u.searchParams.set('key', cleGoogleTiles);
    return u.toString();
  };

  afficheurTuiles.setCamera(camera);
  afficheurTuiles.setResolutionFromRenderer(camera, renderer);
  afficheurTuiles.errorTarget = 6;

  // Appliquer la transformation ECEF -> Local Three.js
  const matriceLocale = creerMatriceEcefVersLocal(originGeo.lat, originGeo.lon, 35);
  afficheurTuiles.group.matrixAutoUpdate = false;
  afficheurTuiles.group.matrix.copy(matriceLocale);
  afficheurTuiles.group.updateMatrixWorld(true);

  groupeVille.add(afficheurTuiles.group);
  return afficheurTuiles;
}
```

## 4. Intégration dans la boucle de rendu & Conformité CGU
- Dans la boucle `requestAnimationFrame` de `App.jsx`, appeler `camera.updateMatrixWorld()` puis `afficheurTuiles.update()`.
- Quand `afficheurTuiles` est actif : ne pas ajouter les maillages `ExtrudeGeometry` ni les routes procédurales au `groupeVille` (conserver uniquement `etatUrbain.lastDistrict` en mémoire pour l'inventaire `FicheUrbaine`, les étiquettes `labelSprites` et la carte 2D `PlanCadastral2D`).
- Afficher obligatoirement les crédits dynamiques Google Maps (`Google` + fournisseurs retournés dans les métadonnées copyright des tuiles) en bas de l'écran et **ne jamais stocker les glTF Google dans IndexedDB** (contraire aux CGU Google Map Tiles API).
