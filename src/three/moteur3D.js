import * as THREE from 'three';
import { THEMES_TYPOLOGIE } from '../constants/typologies.js';
import { projeterGeoVersLocal } from '../utils/geometrieGeo.js';

// Génère une texture procédurale de façade selon la typologie
export function creerTextureFacade(cleTheme) {
  const theme = THEMES_TYPOLOGIE[cleTheme] || THEMES_TYPOLOGIE.res_0;
  const estCommercial = !cleTheme.startsWith('res_');
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = theme.facade;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let y = 0; y < 256; y += 42) ctx.fillRect(0, y, 256, 3);

  const cols = 4;
  const lignes = 5;
  const padX = 14;
  const padY = 10;
  const w = (256 - padX * (cols + 1)) / cols;
  const h = (210 - padY * lignes) / lignes;

  for (let r = 0; r < lignes; r++) {
    for (let col = 0; col < cols; col++) {
      const x = padX + col * (w + padX);
      const y = 8 + r * (h + padY);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x, y, w, h);

      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, 'rgba(125, 211, 252, 0.45)');
      grad.addColorStop(1, 'rgba(30, 58, 138, 0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

      ctx.fillStyle = theme.accent;
      ctx.fillRect(x - 1, y + h - 5, w + 2, 4);
    }
  }

  ctx.fillStyle = theme.shopfront;
  ctx.fillRect(10, 218, 236, 32);
  ctx.fillStyle = estCommercial ? 'rgba(255, 255, 255, 0.35)' : 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(14, 222, 228, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.18, 0.14);
  return tex;
}

// Crée un sprite d'étiquette 3D flottant au-dessus d'un élément
export function creerEtiquetteSprite(titre, sousTitre, variante = 'building', cleTheme = null, clesThemesSupp = null, repereVisibles = true) {
  const lignes = (titre || '').split('\n').filter(Boolean);
  const estMultiLigne = lignes.length > 1;
  const pasLigne = 34;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = estMultiLigne ? Math.max(164, 72 + lignes.length * pasLigne) : 128;
  const ctx = canvas.getContext('2d');

  const theme = cleTheme ? THEMES_TYPOLOGIE[cleTheme] : null;
  const palette = {
    poi: { bg: 'rgba(15, 23, 42, 0.94)', border: (theme && theme.planStroke) || '#f59e0b', text: '#ffffff', sub: (theme && theme.planStroke) || '#fbbf24' },
    building: { bg: 'rgba(15, 23, 42, 0.85)', border: (theme && theme.planStroke) || 'rgba(148, 163, 184, 0.65)', text: '#e2e8f0', sub: '#94a3b8' },
    terminus: { bg: 'rgba(88, 28, 135, 0.95)', border: '#e879f9', text: '#ffffff', sub: '#f5d0fe' },
    tram: { bg: 'rgba(12, 74, 110, 0.92)', border: '#38bdf8', text: '#e0f2fe', sub: '#7dd3fc' },
    bus: { bg: 'rgba(6, 78, 59, 0.92)', border: '#34d399', text: '#ecfdf5', sub: '#6ee7b7' },
    road: { bg: 'rgba(30, 41, 59, 0.88)', border: '#64748b', text: '#f8fafc', sub: '#cbd5e1' },
    user: { bg: 'rgba(29, 78, 216, 0.96)', border: '#93c5fd', text: '#ffffff', sub: '#dbeafe' }
  };
  const style = palette[variante] || palette.building;

  ctx.fillStyle = style.bg;
  ctx.strokeStyle = style.border;
  ctx.lineWidth = 4;

  const pad = 12;
  const w = canvas.width - pad * 2;
  const h = canvas.height - pad * 2;
  const r = 24;
  ctx.beginPath();
  ctx.moveTo(pad + r, pad);
  ctx.lineTo(pad + w - r, pad);
  ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
  ctx.lineTo(pad + w, pad + h - r);
  ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
  ctx.lineTo(pad + r, pad + h);
  ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
  ctx.lineTo(pad, pad + r);
  ctx.quadraticCurveTo(pad, pad, pad + r, pad);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (estMultiLigne) {
    const startY = sousTitre ? 38 : canvas.height / 2 - ((lignes.length - 1) * pasLigne) / 2;
    ctx.font = 'bold 24px Inter, sans-serif';
    lignes.forEach((ligne, idx) => {
      const cleLigne = Array.isArray(clesThemesSupp) ? clesThemesSupp[idx] : null;
      const themeLigne = cleLigne ? THEMES_TYPOLOGIE[cleLigne] : null;
      ctx.fillStyle = (themeLigne && themeLigne.planStroke) || style.text;
      ctx.fillText(ligne.slice(0, 30), 256, startY + idx * pasLigne);
    });
    if (sousTitre) {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText(sousTitre.slice(0, 38), 256, canvas.height - 24);
    }
  } else {
    ctx.fillStyle = style.text;
    ctx.font = 'bold 28px Inter, sans-serif';
    const titrePropre = (lignes[0] || '').slice(0, 26);
    if (sousTitre) {
      ctx.fillText(titrePropre, 256, 48);
      ctx.fillStyle = style.sub;
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(sousTitre.slice(0, 32), 256, 86);
    } else {
      ctx.fillText(titrePropre, 256, 66);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  const hauteurSprite = estMultiLigne ? 1.25 + lignes.length * 0.42 : 1.6;
  sprite.scale.set(6.4, hauteurSprite, 1);
  sprite.visible = repereVisibles || variante === 'user';
  return sprite;
}

// Initialise la scène, la caméra, le rendu WebGL, les lumières et le sol
export function initialiserScene3D(conteneur) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1424');
  scene.fog = new THREE.FogExp2('#0c1424', 0.0024);

  const largInit = conteneur.clientWidth || window.innerWidth || 800;
  const hautInit = conteneur.clientHeight || window.innerHeight || 600;
  const camera = new THREE.PerspectiveCamera(45, largInit / hautInit, 0.5, 850);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(largInit, hautInit);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  conteneur.appendChild(renderer.domElement);

  const lumiereCiel = new THREE.HemisphereLight('#e0f2fe', '#1e293b', 1.15);
  scene.add(lumiereCiel);

  const soleil = new THREE.DirectionalLight('#fff7ed', 1.55);
  soleil.position.set(-24, 38, 22);
  soleil.castShadow = true;
  soleil.shadow.mapSize.width = 1024;
  soleil.shadow.mapSize.height = 1024;
  soleil.shadow.camera.near = 2;
  soleil.shadow.camera.far = 160;
  const dOmbre = 56;
  soleil.shadow.camera.left = -dOmbre;
  soleil.shadow.camera.right = dOmbre;
  soleil.shadow.camera.top = dOmbre;
  soleil.shadow.camera.bottom = -dOmbre;
  scene.add(soleil);

  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 360),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92, metalness: 0.05 })
  );
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  scene.add(sol);

  const grille = new THREE.GridHelper(320, 64, '#334155', '#1e293b');
  grille.position.y = 0.01;
  scene.add(grille);

  const groupeVille = new THREE.Group();
  scene.add(groupeVille);

  const texturesFacades = {};
  Object.keys(THEMES_TYPOLOGIE).forEach(k => {
    texturesFacades[k] = creerTextureFacade(k);
  });

  return { scene, camera, renderer, sol, grille, groupeVille, texturesFacades };
}

// Vide tous les maillages de la ville 3D courante
export function viderVille3D(groupeVille, etatUrbain, routesEtiquetees) {
  while (groupeVille.children.length > 0) groupeVille.remove(groupeVille.children[0]);
  routesEtiquetees.clear();
  etatUrbain.buildingMeshes = [];
  etatUrbain.labelSprites = [];
  etatUrbain.animatedTrams = [];
  etatUrbain.waterMeshes = [];
  etatUrbain.userMarkerGroup = null;
  etatUrbain.userPulseRing = null;
  etatUrbain.loadedCenters = [];
  etatUrbain.loadedOsmIds = new Set();
  etatUrbain.mergedSavedCityKeys = new Set();
  etatUrbain.activeStreetName = '';
  etatUrbain.activeCommuneName = '';
  etatUrbain.lastCommuneLookupPos = null;
  etatUrbain.lastDistrict = null;
}

// Met à jour ou crée le marqueur GPS de l'utilisateur dans la scène 3D
export function mettreAJourMarqueurPosition(groupeVille, etatUrbain) {
  if (!etatUrbain.userGeo || !etatUrbain.originGeo) return;
  const [ux, uz] = projeterGeoVersLocal(etatUrbain.userGeo.lat, etatUrbain.userGeo.lon, etatUrbain.originGeo);

  if (!etatUrbain.userMarkerGroup) {
    const groupe = new THREE.Group();
    const point = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.25, 24),
      new THREE.MeshBasicMaterial({ color: '#3b82f6' })
    );
    point.position.y = 0.2;
    groupe.add(point);

    const bord = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 24),
      new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
    );
    bord.rotation.x = -Math.PI / 2;
    bord.position.y = 0.34;
    groupe.add(bord);

    const onde = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 2.2, 32),
      new THREE.MeshBasicMaterial({ color: '#60a5fa', transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    onde.rotation.x = -Math.PI / 2;
    onde.position.y = 0.16;
    groupe.add(onde);

    const lbl = creerEtiquetteSprite('📍 Vous êtes ici', 'POSITION GPS LIVE', 'user', null, null, etatUrbain.labelsVisible);
    lbl.position.set(0, 4.2, 0);
    groupe.add(lbl);

    groupeVille.add(groupe);
    etatUrbain.userMarkerGroup = groupe;
    etatUrbain.userPulseRing = onde;
  }

  etatUrbain.userMarkerGroup.position.set(ux, 0, uz);
}

function calculerTangenteVoie(ptsVoie, segIdx, t) {
  const portee = 4.0;
  const [ax, az] = ptsVoie[segIdx];
  const [bx, bz] = ptsVoie[segIdx + 1];
  const projX = ax + t * (bx - ax);
  const projZ = az + t * (bz - az);

  let arrX = ax, arrZ = az;
  let accArr = Math.hypot(projX - ax, projZ - az);
  for (let j = segIdx; j > 0 && accArr < portee; j--) {
    const [p1x, p1z] = ptsVoie[j - 1];
    const [p2x, p2z] = ptsVoie[j];
    const segLen = Math.hypot(p2x - p1x, p2z - p1z);
    if (accArr + segLen >= portee && segLen > 1e-4) {
      const r = (portee - accArr) / segLen;
      arrX = p2x + (p1x - p2x) * r;
      arrZ = p2z + (p1z - p2z) * r;
      break;
    }
    arrX = p1x;
    arrZ = p1z;
    accArr += segLen;
  }

  let avX = bx, avZ = bz;
  let accAv = Math.hypot(bx - projX, bz - projZ);
  for (let j = segIdx + 1; j < ptsVoie.length - 1 && accAv < portee; j++) {
    const [p1x, p1z] = ptsVoie[j];
    const [p2x, p2z] = ptsVoie[j + 1];
    const segLen = Math.hypot(p2x - p1x, p2z - p1z);
    if (accAv + segLen >= portee && segLen > 1e-4) {
      const r = (portee - accAv) / segLen;
      avX = p1x + (p2x - p1x) * r;
      avZ = p1z + (p2z - p1z) * r;
      break;
    }
    avX = p2x;
    avZ = p2z;
    accAv += segLen;
  }

  const tdx = avX - arrX;
  const tdz = avZ - arrZ;
  return Math.hypot(tdx, tdz) > 0.1 ? Math.atan2(tdx, tdz) : Math.atan2(bx - ax, bz - az);
}

function positionEloigneeDesVoies(px, pz, voies, margeMin = 1.18) {
  for (let t = 0; t < (voies || []).length; t++) {
    const pts = voies[t];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.01) continue;
      const u = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
      if (Math.hypot(px - (x1 + u * dx), pz - (z1 + u * dz)) < margeMin) return false;
    }
  }
  return true;
}

function trouverPlacementStationTram(x, z, voies, routesSecours = null, estTerminus = false) {
  let meilleureDist = Infinity;
  let meilleurAngle = 0;
  let meilleurX = x;
  let meilleurZ = z;
  const demiLargQuai = estTerminus ? 0.725 : 0.575;
  const decalageLateral = 0.74 + demiLargQuai;

  (voies || []).forEach(ptsVoie => {
    for (let i = 0; i < ptsVoie.length - 1; i++) {
      const [x1, z1] = ptsVoie[i];
      const [x2, z2] = ptsVoie[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.01) continue;

      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / lenSq));
      const projX = x1 + t * dx;
      const projZ = z1 + t * dz;
      const dist = Math.hypot(x - projX, z - projZ);

      if (dist < meilleureDist) {
        meilleureDist = dist;
        const angleParallele = calculerTangenteVoie(ptsVoie, i, t);
        const nx = Math.cos(angleParallele);
        const nz = -Math.sin(angleParallele);
        const cotePref = (x - projX) * nx + (z - projZ) * nz >= 0 ? 1 : -1;

        let coteChoisi = cotePref;
        let candX = projX + nx * decalageLateral * cotePref;
        let candZ = projZ + nz * decalageLateral * cotePref;
        const margeMin = 0.62 + demiLargQuai;

        if (!positionEloigneeDesVoies(candX, candZ, voies, margeMin)) {
          const coteOpp = -cotePref;
          const altX = projX + nx * decalageLateral * coteOpp;
          const altZ = projZ + nz * decalageLateral * coteOpp;
          if (positionEloigneeDesVoies(altX, altZ, voies, margeMin)) {
            coteChoisi = coteOpp;
            candX = altX;
            candZ = altZ;
          } else {
            candX = projX + nx * (decalageLateral + 0.55) * cotePref;
            candZ = projZ + nz * (decalageLateral + 0.55) * cotePref;
          }
        }

        meilleurX = candX;
        meilleurZ = candZ;
        meilleurAngle = coteChoisi === 1 ? angleParallele + Math.PI : angleParallele;
      }
    }
  });

  if (meilleureDist < 28) return { x: meilleurX, z: meilleurZ, angle: meilleurAngle };

  let distRoute = Infinity;
  let angleRoute = 0;
  (routesSecours || []).forEach(r => {
    const pts = r.pts || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.04) continue;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / lenSq));
      const dist = Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
      if (dist < distRoute) {
        distRoute = dist;
        angleRoute = Math.atan2(dx, dz);
      }
    }
  });

  return { x, z, angle: distRoute < 25 ? angleRoute : 0 };
}

// Ajoute les objets 3D d'un quartier/secteur dans la scène Three.js
export function ajouterBlocQuartierAScene(quartier, moteur, etatUrbain, routesEtiquetees) {
  const { groupeVille, texturesFacades, grille } = moteur;
  const visibles = etatUrbain.labelsVisible;

  const contientMer = (quartier.coastlines?.length || 0) > 0 || (quartier.waterPolygons?.length || 0) > 0;
  if (grille) {
    if (contientMer) {
      grille.visible = false;
    } else if (etatUrbain.waterMeshes.length === 0) {
      grille.visible = true;
    }
  }

  const matRoutePrinc = new THREE.MeshStandardMaterial({ color: '#243044', roughness: 0.85 });
  const matRouteSec = new THREE.MeshStandardMaterial({ color: '#182234', roughness: 0.9 });
  const matLigneJaune = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  const matTiretBlanc = new THREE.MeshBasicMaterial({ color: '#94a3b8' });

  // 1. Mer & plans d'eau (shader animé + ruban littoral continu)
  const matEau = new THREE.ShaderMaterial({
    uniforms: {
      uTemps: { value: 0 },
      uDirSoleil: { value: new THREE.Vector3(0.55, 0.72, 0.42).normalize() }
    },
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vPosMonde;
      void main() {
        vec4 posMonde = modelMatrix * vec4(position, 1.0);
        vPosMonde = posMonde.xyz;
        gl_Position = projectionMatrix * viewMatrix * posMonde;
      }
    `,
    fragmentShader: `
      uniform float uTemps;
      uniform vec3 uDirSoleil;
      varying vec3 vPosMonde;

      void main() {
        vec2 p = vPosMonde.xz;
        float t = uTemps;

        // Onde multi-directionnelle pour normales et reflets
        float h1 = sin(p.x * 0.24 + t * 1.35) * cos(p.y * 0.21 - t * 1.05);
        float h2 = sin((p.x + p.y) * 0.43 - t * 1.85) * 0.5;
        float h3 = cos((p.x * 0.65 - p.y * 0.52) + t * 2.2) * 0.25;
        float crete = h1 + h2 + h3;

        float dx = cos(p.x * 0.24 + t * 1.35) * 0.24 * cos(p.y * 0.21 - t * 1.05)
                 + cos((p.x + p.y) * 0.43 - t * 1.85) * 0.215;
        float dz = -sin(p.x * 0.24 + t * 1.35) * sin(p.y * 0.21 - t * 1.05) * 0.21
                 + cos((p.x + p.y) * 0.43 - t * 1.85) * 0.215;

        vec3 normale = normalize(vec3(-dx * 0.65, 1.0, -dz * 0.65));
        vec3 vueDir = normalize(cameraPosition - vPosMonde);

        float fresnel = pow(1.0 - max(dot(normale, vueDir), 0.0), 2.8);
        float diffSoleil = max(dot(normale, uDirSoleil), 0.0);
        vec3 demiVect = normalize(uDirSoleil + vueDir);
        float speculaire = pow(max(dot(normale, demiVect), 0.0), 48.0);

        vec3 couleurProfonde = vec3(0.03, 0.19, 0.36);
        vec3 couleurLagon = vec3(0.05, 0.41, 0.63);
        vec3 couleurCiel = vec3(0.32, 0.74, 0.96);

        vec3 base = mix(couleurProfonde, couleurLagon, 0.45 + 0.35 * crete);
        vec3 couleur = mix(base, couleurCiel, clamp(fresnel * 0.65, 0.0, 0.7));
        couleur += vec3(0.08, 0.16, 0.22) * diffSoleil;
        couleur += vec3(0.95, 0.98, 1.0) * speculaire * 0.65;
        couleur += vec3(0.38, 0.82, 0.98) * smoothstep(0.95, 1.55, crete) * 0.16;

        gl_FragColor = vec4(couleur, 1.0);
      }
    `
  });

  (quartier.waterPolygons || []).forEach(poly => {
    if (!Array.isArray(poly.pts) || poly.pts.length < 3) return;
    const shape = new THREE.Shape();
    poly.pts.forEach(([px, pz], i) => (i === 0 ? shape.moveTo(px, -pz) : shape.lineTo(px, -pz)));
    shape.closePath();
    const geoEau = new THREE.ShapeGeometry(shape);
    geoEau.rotateX(-Math.PI / 2);
    const meshEau = new THREE.Mesh(geoEau, matEau);
    meshEau.position.y = 0.022;
    groupeVille.add(meshEau);
    etatUrbain.waterMeshes.push(meshEau);
  });

  const matRubanLittoral = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  (quartier.coastlines || []).forEach((ptsCote, cIdx) => {
    if (!Array.isArray(ptsCote) || ptsCote.length < 2) return;
    const propres = [ptsCote[0]];
    for (let i = 1; i < ptsCote.length; i++) {
      const prev = propres[propres.length - 1];
      if (Math.hypot(ptsCote[i][0] - prev[0], ptsCote[i][1] - prev[1]) >= 0.35) {
        propres.push(ptsCote[i]);
      }
    }
    if (propres.length >= 2) {
      // Ruban continu à 3 bandes : sable (-0.7m), écume (0.25m), haut-fond turquoise (3.2m)
      const sommets = [];
      const couleurs = [];
      const indices = [];
      const n = propres.length;

      for (let i = 0; i < n; i++) {
        let nx = 0;
        let nz = 0;
        if (i > 0) {
          const dx = propres[i][0] - propres[i - 1][0];
          const dz = propres[i][1] - propres[i - 1][1];
          const len = Math.hypot(dx, dz) || 1;
          nx += -dz / len;
          nz += dx / len;
        }
        if (i < n - 1) {
          const dx = propres[i + 1][0] - propres[i][0];
          const dz = propres[i + 1][1] - propres[i][1];
          const len = Math.hypot(dx, dz) || 1;
          nx += -dz / len;
          nz += dx / len;
        }
        const nLen = Math.hypot(nx, nz) || 1;
        const ux = nx / nLen;
        const uz = nz / nLen;
        const [px, pz] = propres[i];

        // 0: bord terre/sable, 1: liseré d'écume, 2: eau peu profonde
        sommets.push(
          px - ux * 0.75, 0.036, pz - uz * 0.75,
          px + ux * 0.35, 0.034, pz + uz * 0.35,
          px + ux * 3.4, 0.028, pz + uz * 3.4
        );
        couleurs.push(
          0.83, 0.76, 0.58,
          0.88, 0.96, 1.0,
          0.08, 0.58, 0.76
        );

        if (i < n - 1) {
          const b0 = i * 3;
          const b1 = (i + 1) * 3;
          indices.push(b0, b1, b0 + 1, b0 + 1, b1, b1 + 1);
          indices.push(b0 + 1, b1 + 1, b0 + 2, b0 + 2, b1 + 1, b1 + 2);
        }
      }

      const geoRuban = new THREE.BufferGeometry();
      geoRuban.setAttribute('position', new THREE.Float32BufferAttribute(sommets, 3));
      geoRuban.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3));
      geoRuban.setIndex(indices);
      const meshRuban = new THREE.Mesh(geoRuban, matRubanLittoral);
      groupeVille.add(meshRuban);
    }

    if (cIdx === 0 && !routesEtiquetees.has('__SEA_LABEL__')) {
      routesEtiquetees.add('__SEA_LABEL__');
      const midIdx = Math.floor(ptsCote.length / 2);
      const [mx, mz] = ptsCote[midIdx];
      const pPrev = ptsCote[Math.max(0, midIdx - 1)];
      const pNext = ptsCote[Math.min(ptsCote.length - 1, midIdx + 1)];
      const sdx = pNext[0] - pPrev[0];
      const sdz = pNext[1] - pPrev[1];
      const slen = Math.hypot(sdx, sdz) || 1;
      const lblMer = creerEtiquetteSprite('🌊 Mer / Littoral', 'ESPACE MARITIME', 'tram', null, null, visibles);
      lblMer.position.set(mx + (-sdz / slen) * 14, 1.4, mz + (sdx / slen) * 14);
      groupeVille.add(lblMer);
      etatUrbain.labelSprites.push(lblMer);
    }
  });

  // 2. Chaussées
  (quartier.roads || []).forEach(route => {
    const pts = route.pts;
    const largeur = route.width || (route.isMain ? 4.1 : 2.3);
    const mat = route.isMain ? matRoutePrinc : matRouteSec;
    const yBase = route.isMain ? 0.045 : 0.035;

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.15) continue;
      const angle = Math.atan2(x2 - x1, z2 - z1);
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;

      const seg = new THREE.Mesh(new THREE.BoxGeometry(largeur, yBase, len), mat);
      seg.position.set(mx, yBase * 0.5, mz);
      seg.rotation.y = angle;
      seg.receiveShadow = true;
      groupeVille.add(seg);

      if (i > 0) {
        const joint = new THREE.Mesh(new THREE.CylinderGeometry(largeur * 0.48, largeur * 0.48, yBase, 12), mat);
        joint.position.set(x1, yBase * 0.5, z1);
        groupeVille.add(joint);
      }

      if (len > 1.8) {
        const tiret = new THREE.Mesh(
          new THREE.BoxGeometry(route.isMain ? 0.12 : 0.08, yBase + 0.015, len * 0.58),
          route.isMain ? matLigneJaune : matTiretBlanc
        );
        tiret.position.set(mx, (yBase + 0.015) * 0.5, mz);
        tiret.rotation.y = angle;
        groupeVille.add(tiret);
      }
    }

    if (route.name && !routesEtiquetees.has(route.name) && pts.length >= 2) {
      routesEtiquetees.add(route.name);
      const mil = pts[Math.floor(pts.length / 2)];
      const rLbl = creerEtiquetteSprite(route.name, '', 'road', null, null, visibles);
      rLbl.scale.set(5.4, 1.35, 1);
      rLbl.position.set(mil[0], 1.1, mil[1]);
      groupeVille.add(rLbl);
      etatUrbain.labelSprites.push(rLbl);
    }
  });

  // 3. Voies de tramway et rames animées
  const matRail = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.2 });
  const matBallast = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });

  (quartier.tramTracks || []).forEach(ptsVoie => {
    if (ptsVoie.length < 2) return;
    const ptsCourbe = [];
    for (let i = 0; i < ptsVoie.length - 1; i++) {
      const [x1, z1] = ptsVoie[i];
      const [x2, z2] = ptsVoie[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.2) continue;
      const angle = Math.atan2(x2 - x1, z2 - z1);

      const ballast = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, len + 0.3), matBallast);
      ballast.position.set((x1 + x2) / 2, 0.055, (z1 + z2) / 2);
      ballast.rotation.y = angle;
      groupeVille.add(ballast);

      [-0.36, 0.36].forEach(decal => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, len + 0.3), matRail);
        rail.position.set((x1 + x2) / 2 + Math.cos(angle) * decal, 0.08, (z1 + z2) / 2 - Math.sin(angle) * decal);
        rail.rotation.y = angle;
        groupeVille.add(rail);
      });

      if (i === 0) ptsCourbe.push(new THREE.Vector3(x1, 0.18, z1));
      ptsCourbe.push(new THREE.Vector3(x2, 0.18, z2));
    }

    if (ptsCourbe.length >= 2 && etatUrbain.animatedTrams.length < 4) {
      const courbe = new THREE.CatmullRomCurve3(ptsCourbe);
      const groupeTram = new THREE.Group();
      const matCar = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.3 });
      const matBande = new THREE.MeshBasicMaterial({ color: '#0284c7' });

      [-1.4, 0, 1.4].forEach(zPos => {
        const wagon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 1.25), matCar);
        wagon.position.set(0, 0.55, zPos);
        wagon.castShadow = true;
        groupeTram.add(wagon);

        const bande = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 1.27), matBande);
        bande.position.set(0, 0.5, zPos);
        groupeTram.add(bande);
      });

      groupeVille.add(groupeTram);
      etatUrbain.animatedTrams.push({
        mesh: groupeTram,
        curve: courbe,
        progress: (etatUrbain.animatedTrams.length * 0.33) % 1,
        dir: etatUrbain.animatedTrams.length % 2 === 0 ? 1 : -1,
        speed: 0.045
      });
    }
  });

  // 4. Stations tramway
  const toutesVoies = [...(etatUrbain.lastDistrict?.tramTracks || []), ...(quartier.tramTracks || [])];
  const toutesRoutes = [...(etatUrbain.lastDistrict?.roads || []), ...(quartier.roads || [])];

  (quartier.tramStops || []).forEach(arret => {
    const estTerm = Boolean(arret.isTerminus);
    const couleurAccent = estTerm ? '#c026d3' : '#0284c7';
    const placement = trouverPlacementStationTram(arret.x, arret.z, toutesVoies, toutesRoutes, estTerm);
    arret.renderX = placement.x;
    arret.renderZ = placement.z;
    arret.renderAngle = placement.angle;

    const groupeStation = new THREE.Group();
    groupeStation.position.set(placement.x, 0, placement.z);
    groupeStation.rotation.y = placement.angle;

    const quai = new THREE.Mesh(
      new THREE.BoxGeometry(estTerm ? 1.45 : 1.15, 0.16, estTerm ? 3.8 : 2.8),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 })
    );
    quai.position.y = 0.08;
    quai.receiveShadow = true;
    groupeStation.add(quai);

    const bordure = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.18, estTerm ? 3.82 : 2.82),
      new THREE.MeshBasicMaterial({ color: couleurAccent })
    );
    bordure.position.set(estTerm ? 0.66 : 0.51, 0.09, 0);
    groupeStation.add(bordure);

    const matPoteau = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 });
    [-1.0, 1.0].forEach(zOff => {
      const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.55, 8), matPoteau);
      poteau.position.set(-0.28, 0.85, zOff);
      groupeStation.add(poteau);
    });

    const verriere = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.07, estTerm ? 3.0 : 2.3),
      new THREE.MeshStandardMaterial({ color: couleurAccent, transparent: true, opacity: 0.45, roughness: 0.15, metalness: 0.3 })
    );
    verriere.position.set(0.05, 1.62, 0);
    groupeStation.add(verriere);

    const totem = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 1.85, 0.32),
      new THREE.MeshStandardMaterial({ color: couleurAccent, emissive: couleurAccent, emissiveIntensity: 0.25 })
    );
    totem.position.set(0.38, 0.98, estTerm ? 1.65 : 1.15);
    groupeStation.add(totem);

    groupeVille.add(groupeStation);

    const lbl = creerEtiquetteSprite(
      estTerm ? `🚊 TERMINUS ${arret.name}` : `🚊 ${arret.name}`,
      estTerm ? 'TERMINUS LIGNE TRAMWAY' : 'STATION TRAMWAY',
      estTerm ? 'terminus' : 'tram',
      null,
      null,
      visibles
    );
    lbl.position.set(placement.x, 3.1, placement.z);
    groupeVille.add(lbl);
    etatUrbain.labelSprites.push(lbl);
  });

  // 5. Arrêts de bus
  (quartier.busStops || []).forEach(arret => {
    const poteau = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8), new THREE.MeshStandardMaterial({ color: '#10b981' }));
    poteau.position.set(arret.x, 0.95, arret.z);
    groupeVille.add(poteau);

    const panneau = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.12), new THREE.MeshBasicMaterial({ color: '#34d399' }));
    panneau.position.set(arret.x, 1.85, arret.z);
    groupeVille.add(panneau);

    const lbl = creerEtiquetteSprite(`🚌 ${arret.name}`, 'ARRÊT DE BUS', 'bus', null, null, visibles);
    lbl.scale.set(5.4, 1.35, 1);
    lbl.position.set(arret.x, 2.9, arret.z);
    groupeVille.add(lbl);
    etatUrbain.labelSprites.push(lbl);
  });

  // 6. Bâtiments extrudés
  (quartier.buildings || []).forEach((b, idx) => {
    if (!b.footprint || b.footprint.length < 3) return;
    const rawTk = b.themeKey || '';
    const cleTheme = THEMES_TYPOLOGIE[rawTk] ? rawTk : `res_${idx % 3}`;
    const theme = THEMES_TYPOLOGIE[cleTheme] || THEMES_TYPOLOGIE.res_0;

    const shape = new THREE.Shape();
    b.footprint.forEach(([px, pz], i) => (i === 0 ? shape.moveTo(px, -pz) : shape.lineTo(px, -pz)));
    shape.closePath();

    const geoExtrude = new THREE.ExtrudeGeometry(shape, {
      depth: b.height || 12.4,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.02,
      bevelSegments: 1
    });
    geoExtrude.rotateX(-Math.PI / 2);

    const matMur = new THREE.MeshStandardMaterial({ map: texturesFacades[cleTheme] || texturesFacades.res_0, roughness: 0.65, metalness: 0.08 });
    const matToit = new THREE.MeshStandardMaterial({ color: theme.roof, roughness: 0.55, metalness: 0.25 });

    let cx = 0;
    let cz = 0;
    b.footprint.forEach(([px, pz]) => { cx += px; cz += pz; });
    cx /= b.footprint.length;
    cz /= b.footprint.length;

    const mesh = new THREE.Mesh(geoExtrude, [matToit, matMur]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { baseThemeKey: cleTheme, baseRoofColor: theme.roof, cx, cz };
    groupeVille.add(mesh);
    etatUrbain.buildingMeshes.push(mesh);

    if (b.label) {
      const nbLignes = b.label.split('\n').length;
      const lbl = creerEtiquetteSprite(b.label, b.subLabel || '', b.isPoi ? 'poi' : 'building', cleTheme, b.themeKeys, visibles);
      lbl.position.set(cx, (b.height || 12.4) + 1.85 + (nbLignes > 1 ? 0.35 : 0), cz);
      groupeVille.add(lbl);
      etatUrbain.labelSprites.push(lbl);
    }
  });

  // 7. Arbres d'alignement
  const matTronc = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.9 });
  const matFeuillage = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.8 });
  (quartier.trees || []).slice(0, 80).forEach(([tx, tz]) => {
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.3, 6), matTronc);
    tronc.position.set(tx, 0.65, tz);
    groupeVille.add(tronc);

    const couronne = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), matFeuillage);
    couronne.position.set(tx, 1.75, tz);
    couronne.castShadow = true;
    groupeVille.add(couronne);
  });

  // 8. Montagnes, sommets et crêtes rocheuses
  const matRoche = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.92, flatShading: true });
  const matNeige = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.65, flatShading: true });

  (quartier.mountains || []).forEach(m => {
    const hauteur = m.ele > 0 ? Math.max(14, Math.min(52, m.ele / 45)) : 20;
    const rayon = hauteur * 0.85;

    const pic = new THREE.Mesh(new THREE.ConeGeometry(rayon, hauteur, 7), matRoche);
    pic.position.set(m.x, hauteur / 2, m.z);
    pic.castShadow = true;
    pic.receiveShadow = true;
    groupeVille.add(pic);

    if (m.ele >= 1500 || m.kind === 'peak') {
      const calotte = new THREE.Mesh(new THREE.ConeGeometry(rayon * 0.36, hauteur * 0.36, 7), matNeige);
      calotte.position.set(m.x, hauteur * 0.82, m.z);
      groupeVille.add(calotte);
    }

    const lblMont = creerEtiquetteSprite(
      `⛰️ ${m.name}`,
      m.ele > 0 ? `ALTITUDE ${Math.round(m.ele)} M` : 'RELIEF / SOMMET',
      'poi',
      null,
      null,
      visibles
    );
    lblMont.position.set(m.x, hauteur + 2.4, m.z);
    groupeVille.add(lblMont);
    etatUrbain.labelSprites.push(lblMont);
  });

  (quartier.ridges || []).forEach(ridge => {
    const pts = ridge.pts || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.4) continue;
      const bloc = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.5, len), matRoche);
      bloc.position.set((x1 + x2) / 2, 2.25, (z1 + z2) / 2);
      bloc.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      bloc.castShadow = true;
      groupeVille.add(bloc);
    }
  });

  // 9. Tunnels routiers et ferroviaires
  const matVouteTunnel = new THREE.MeshStandardMaterial({
    color: '#1e1b4b',
    emissive: '#4c1d95',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.65,
    roughness: 0.5
  });
  const matPortailTunnel = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 });

  (quartier.tunnels || []).forEach(tunnel => {
    const pts = tunnel.pts || [];
    if (pts.length < 2) return;
    const larg = (tunnel.width || 3.2) + 0.8;

    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.3) continue;
      const angle = Math.atan2(x2 - x1, z2 - z1);

      const voute = new THREE.Mesh(new THREE.BoxGeometry(larg, 1.8, len + 0.2), matVouteTunnel);
      voute.position.set((x1 + x2) / 2, 0.95, (z1 + z2) / 2);
      voute.rotation.y = angle;
      groupeVille.add(voute);
    }

    // Portails aux deux extrémités du tunnel
    [0, pts.length - 1].forEach(idxExt => {
      const [px, pz] = pts[idxExt];
      const [nx, nz] = idxExt === 0 ? pts[1] : pts[pts.length - 2];
      const angle = Math.atan2(nx - px, nz - pz);
      const portail = new THREE.Mesh(new THREE.BoxGeometry(larg + 0.7, 2.3, 0.6), matPortailTunnel);
      portail.position.set(px, 1.15, pz);
      portail.rotation.y = angle;
      portail.castShadow = true;
      groupeVille.add(portail);
    });

    const mil = pts[Math.floor(pts.length / 2)];
    const lblTunnel = creerEtiquetteSprite(
      `🚇 ${tunnel.name || 'Tunnel'}`,
      tunnel.kind === 'rail' ? 'TUNNEL FERROVIAIRE' : 'TUNNEL ROUTIER',
      'terminus',
      null,
      null,
      visibles
    );
    lblTunnel.position.set(mil[0], 3.1, mil[1]);
    groupeVille.add(lblTunnel);
    etatUrbain.labelSprites.push(lblTunnel);
  });

  // 10. Gares ferroviaires
  const matQuaiGare = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
  const matHallGare = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.4, metalness: 0.25 });
  const matVerriereGare = new THREE.MeshStandardMaterial({ color: '#fb923c', transparent: true, opacity: 0.45, roughness: 0.2 });

  (quartier.trainStations || []).forEach(gare => {
    const groupeGare = new THREE.Group();
    groupeGare.position.set(gare.x, 0, gare.z);

    const quai = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 2.4), matQuaiGare);
    quai.position.y = 0.125;
    quai.receiveShadow = true;
    groupeGare.add(quai);

    const hall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, 1.8), matHallGare);
    hall.position.y = 1.25;
    hall.castShadow = true;
    groupeGare.add(hall);

    const verriere = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 2.2), matVerriereGare);
    verriere.position.y = 2.42;
    groupeGare.add(verriere);

    groupeVille.add(groupeGare);

    const lblGare = creerEtiquetteSprite(`🚉 ${gare.name}`, 'GARE FERROVIAIRE', 'poi', 'fuel', null, visibles);
    lblGare.position.set(gare.x, 4.2, gare.z);
    groupeVille.add(lblGare);
    etatUrbain.labelSprites.push(lblGare);
  });

  // 11. Pistes et aéroports
  const matPiste = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const matMarquagePiste = new THREE.MeshBasicMaterial({ color: '#f8fafc' });

  (quartier.runways || []).forEach(piste => {
    const pts = piste.pts || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.5) continue;
      const angle = Math.atan2(x2 - x1, z2 - z1);
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;

      const bande = new THREE.Mesh(new THREE.BoxGeometry(piste.width || 5.5, 0.06, len), matPiste);
      bande.position.set(mx, 0.03, mz);
      bande.rotation.y = angle;
      bande.receiveShadow = true;
      groupeVille.add(bande);

      const axe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.075, len * 0.72), matMarquagePiste);
      axe.position.set(mx, 0.04, mz);
      axe.rotation.y = angle;
      groupeVille.add(axe);
    }
  });

  const matAerogare = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.35, metalness: 0.2 });
  const matTour = new THREE.MeshStandardMaterial({ color: '#06b6d4', emissive: '#0891b2', emissiveIntensity: 0.35, roughness: 0.25 });

  (quartier.airports || []).forEach(aero => {
    const groupeAero = new THREE.Group();
    groupeAero.position.set(aero.x, 0, aero.z);

    const terminal = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.8, 2.8), matAerogare);
    terminal.position.y = 0.9;
    terminal.castShadow = true;
    groupeAero.add(terminal);

    const tour = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.4, 4.8, 12), matAerogare);
    tour.position.set(1.6, 2.4, 0);
    tour.castShadow = true;
    groupeAero.add(tour);

    const vigie = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.8, 12), matTour);
    vigie.position.set(1.6, 4.9, 0);
    groupeAero.add(vigie);

    groupeVille.add(groupeAero);

    const titreAero = aero.iata ? `✈️ ${aero.name} (${aero.iata})` : `✈️ ${aero.name}`;
    const lblAero = creerEtiquetteSprite(titreAero, 'AÉROPORT / AÉRODROME', 'tram', null, null, visibles);
    lblAero.position.set(aero.x, 6.8, aero.z);
    groupeVille.add(lblAero);
    etatUrbain.labelSprites.push(lblAero);
  });

  mettreAJourMarqueurPosition(groupeVille, etatUrbain);
}

// Masque les bâtiments et étiquettes très éloignés pour maintenir 60 FPS sur de grandes villes
export function appliquerCullingDistance(etatUrbain, cibleX, cibleZ) {
  const rayonBatiments = 260;
  const rayonEtiquettes = 115;
  const meshes = etatUrbain.buildingMeshes || [];
  for (let i = 0; i < meshes.length; i++) {
    const m = meshes[i];
    const { cx, cz } = m.userData || {};
    if (typeof cx === 'number' && typeof cz === 'number') {
      m.visible = Math.hypot(cx - cibleX, cz - cibleZ) <= rayonBatiments;
    }
  }

  const sprites = etatUrbain.labelSprites || [];
  for (let i = 0; i < sprites.length; i++) {
    const s = sprites[i];
    s.visible =
      Boolean(etatUrbain.labelsVisible) &&
      Math.hypot(s.position.x - cibleX, s.position.z - cibleZ) <= rayonEtiquettes;
  }
}
