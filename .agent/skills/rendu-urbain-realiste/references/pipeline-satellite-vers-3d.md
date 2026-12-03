# Référence Mode B : Reconstruction 3D Photoréaliste depuis Satellite + DEM + OSM (Sans Clé)

Lorsque l'utilisateur n'utilise pas de clé payante Google Map Tiles API, ce pipeline transforme directement l'imagerie aérienne en scène 3D réaliste sous Three.js.

## 1. Atlas Satellite Continu (Zéro Couture, Zéro Toit Gris)

Au lieu de créer 49 petits plans indépendants (qui cassent les UVs des bâtiments à cheval sur deux tuiles), assembler les tuiles `Esri World Imagery` (zoom 17 ou 18) dans **un seul `HTMLCanvasElement` atlas** couvrant tout le secteur :

```js
// Grille 7x7 tuiles de 256px => Canvas 1792x1792 partagé entre le terrain 3D et TOUS les toits
const NB_TUILES_COTE = 7;
const TAILLE_TUILE = 256;
const canvasAtlas = document.createElement('canvas');
canvasAtlas.width = NB_TUILES_COTE * TAILLE_TUILE;
canvasAtlas.height = NB_TUILES_COTE * TAILLE_TUILE;
const ctxAtlas = canvasAtlas.getContext('2d', { willReadFrequently: true });
ctxAtlas.fillStyle = '#7c858e';
ctxAtlas.fillRect(0, 0, canvasAtlas.width, canvasAtlas.height);

const texAtlas = new THREE.CanvasTexture(canvasAtlas);
texAtlas.colorSpace = THREE.SRGBColorSpace;
texAtlas.anisotropy = 8;
```

- Dès qu'une image `img` `(dx, dy)` est chargée (`crossOrigin = 'anonymous'`), dessiner `ctxAtlas.drawImage(img, col * 256, lig * 256, 256, 256)` puis `texAtlas.needsUpdate = true`.
- Bornes mondiales exactes de l'atlas : `[xMinAtlas, zMinAtlas]` (coin Nord-Ouest de la grille) à `[xMaxAtlas, zMaxAtlas]` (coin Sud-Est).
- Pour **tout sommet `(vx, vz)`** (terrain ou toit de bâtiment, même à cheval sur plusieurs tuiles) :
  ```js
  const u = THREE.MathUtils.clamp((vx - xMinAtlas) / (xMaxAtlas - xMinAtlas), 0, 1);
  const v = THREE.MathUtils.clamp(1 - (vz - zMinAtlas) / (zMaxAtlas - zMinAtlas), 0, 1);
  ```

## 2. Relief Topographique 3D Réel (DEM AWS Terrarium — Gratuit, Sans Clé)

Pour que les villes vallonnées, côtières ou montagneuses ne soient pas posées sur une table plate :
- Charger les tuiles d'altitude `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${tx}/${ty}.png` (zoom 15, CORS ouvert).
- Formule de décodage d'altitude en mètres pour chaque pixel `(R, G, B)` :
  ```js
  const altitudeMetres = (R * 256 + G + B / 256) - 32768;
  ```
- Soustraire l'altitude de référence au centre `(0, 0)` (`altRef`) et multiplier par `ECHELLE_CARTE_GEO` (`0.42`) :
  ```js
  const yLocal = (altitudeMetres - altRef) * ECHELLE_CARTE_GEO;
  ```
- Subdiviser le `PlaneGeometry` du terrain (`segments = 96`) et appliquer `yLocal` à chaque sommet.
- Poser chaque bâtiment `mesh.position.y = obtenirAltitudeLocale(cx, cz) - 0.15` (léger enfoncement de `0.15` pour éviter qu'un bâtiment flotte sur une pente !).

## 3. Façades Photoréalistes Chromo-Adaptatives (Échantillonnées sur le Satellite)

Pour éliminer définitivement l'aspect « blocs colorés » :
1. **Ne jamais utiliser `theme.facade` coloré** (`hospital`, `hotel`, `pharmacy`, `gare`...) sur le maillage 3D.
2. **Échantillonner la couleur satellite sous le bâtiment** une fois l'atlas chargé :
   - Lire le pixel de `ctxAtlas.getImageData(px, py, 1, 1)` au centre `(cx, cz)` du bâtiment.
   - Désaturer légèrement et éclaircir vers une teinte minérale crédible (pierre calcaire `#dcd6cc`, enduit clair `#e5e0d8`, brique sourde `#b88b7a` ou béton gris `#cbd5e1`) afin que les murs soient le prolongement naturel du toit satellite.
3. **Texture architecturale réaliste haute finesse (512×512)** :
   - Générer 3 à 4 archétypes réalistes neutres uniquement : `haussmann_pierre`, `enduit_residentiel`, `verre_bureau`, `industriel_bardage`.
   - Intégrer un **dégradé d'Ambient Occlusion (AO)** directement dans la texture ou via couleurs de sommets (`vertexColors`) : assombrir de 22 % les premiers mètres au contact du sol et de 10 % juste sous la corniche du toit.

## 4. Nettoyage des Surcharges Artificielles
- **Routes & trottoirs** : ne **pas** générer de `BoxGeometry` routiers ni de tirets jaunes/blancs par-dessus l'atlas satellite (les vraies chaussées, passages piétons, terre-pleins et voitures de la vue satellite restent 100 % nets). Ne garder `quartier.roads` en mémoire que pour le guidage véhicule (`conduite3D.js`), les noms de rues (`labelSprites`) et la mini-carte 2D.
- **Mer** : si l'atlas satellite couvre déjà l'eau côtière avec ses vraies vagues, bateaux et hauts-fonds, appliquer uniquement un voile spéculaire très léger (`opacity: 0.22`) sur `waterPolygons` pour donner le reflet du soleil sans masquer la photo aérienne du port ou de la plage.
