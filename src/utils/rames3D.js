import * as maplibregl from 'maplibre-gl';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import urlModeleTrainGlb from '../../train_moderne.glb?url';

const NOMBRE_VOITURES = 5;
// Décalages longitudinaux (m) depuis la voiture de tête pour enchaîner motrice + 4 voitures
const DECALAGES_VOITURES_M = [0, 15.35, 30.4, 45.45, 60.5];

let promesseGabaritTrain = null;

// Prépare les segments cumulés (en mètres) d'une polyligne [lon, lat]
function preparerTrajet(coords = []) {
  if (!Array.isArray(coords) || coords.length < 2) return null;
  const pts = [];
  let totalM = 0;
  for (let i = 0; i < coords.length; i++) {
    const [lon, lat] = coords[i];
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
    if (pts.length > 0) {
      const prev = pts[pts.length - 1];
      const latMoy = (((prev.lat + lat) * 0.5) * Math.PI) / 180;
      const dx = ((lon - prev.lon) * Math.PI / 180) * Math.cos(latMoy) * 6371000;
      const dy = ((lat - prev.lat) * Math.PI / 180) * 6371000;
      totalM += Math.hypot(dx, dy);
    }
    pts.push({ lon, lat, s: totalM });
  }
  if (pts.length < 2 || totalM < 5) return null;
  return { pts, totalM };
}

// Interpole uniquement la position [lon, lat] à une abscisse s (m) le long du tracé
function echantillonnerPosition(trajet, sCible) {
  const { pts, totalM } = trajet;
  const s = Math.max(0, Math.min(totalM, sCible));
  let idx = 0;
  while (idx < pts.length - 2 && pts[idx + 1].s < s) {
    idx += 1;
  }
  const a = pts[idx];
  const b = pts[idx + 1];
  const segLen = Math.max(0.01, b.s - a.s);
  const f = Math.max(0, Math.min(1, (s - a.s) / segLen));
  return {
    lon: a.lon + f * (b.lon - a.lon),
    lat: a.lat + f * (b.lat - a.lat)
  };
}

// Interpole position et cap lissé (corde entre bogies avant/arrière, 0 = Nord, PI/2 = Est)
function echantillonnerTrajet(trajet, sCible) {
  const { totalM } = trajet;
  const s = Math.max(0, Math.min(totalM, sCible));
  const pos = echantillonnerPosition(trajet, s);
  const demiEmpattement = Math.min(5.0, totalM * 0.25);
  const pArriere = echantillonnerPosition(trajet, s - demiEmpattement);
  const pAvant = echantillonnerPosition(trajet, s + demiEmpattement);

  const latMoy = (((pArriere.lat + pAvant.lat) * 0.5) * Math.PI) / 180;
  const east = (pAvant.lon - pArriere.lon) * Math.cos(latMoy);
  const north = pAvant.lat - pArriere.lat;
  const angle = Math.atan2(east, north);
  return { lon: pos.lon, lat: pos.lat, angle };
}

// Construit un gabarit de voiture orienté (Z = haut, Y = avant, base des roues à z = 0)
function creerGabaritVoiture(racineSource, estVisible, centreXForce = null) {
  const racine = racineSource.clone(true);
  const aSupprimer = [];
  racine.traverse(enfant => {
    if (enfant.isMesh && !estVisible(enfant.name || '')) {
      aSupprimer.push(enfant);
    }
  });
  aSupprimer.forEach(enfant => enfant.removeFromParent());

  const boite = new THREE.Box3().setFromObject(racine);
  const centre = boite.getCenter(new THREE.Vector3());
  const centreX = centreXForce !== null ? centreXForce : centre.x;

  racine.position.set(-centreX, -boite.min.y, -centre.z);

  const pivotVertical = new THREE.Group();
  pivotVertical.rotation.x = Math.PI / 2;
  pivotVertical.add(racine);

  // Orienter l'avant (+X glTF) vers le Nord (+Y) sans que voiture.rotation.z ne l'écrase
  const pivotCap = new THREE.Group();
  pivotCap.rotation.z = Math.PI / 2;
  pivotCap.add(pivotVertical);

  const conteneur = new THREE.Group();
  conteneur.add(pivotCap);
  return conteneur;
}

// Charge une seule fois train_moderne.glb et extrait motrice de tête, voiture intermédiaire et voiture de queue
function chargerGabaritTrainGlb() {
  if (promesseGabaritTrain) return promesseGabaritTrain;
  const chargeur = new GLTFLoader();
  promesseGabaritTrain = new Promise((resolve, reject) => {
    chargeur.load(
      urlModeleTrainGlb,
      gltf => {
        const racine = gltf.scene;
        const estTete = nom => /^(Lead_|Headlight_|Panto_|Bogie_Frame_[01]|Axle_[01]_|Wheel_[LR]_[01]_)/i.test(nom);
        const estWagon = nom => /^(Coach_|Gangway_Bellows|Bogie_Frame_[23]|Axle_[23]_|Wheel_[LR]_[23]_)/i.test(nom);
        const estQueue = nom => estWagon(nom) || /^Taillight_/i.test(nom);

        resolve({
          tete: creerGabaritVoiture(racine, estTete),
          wagon: creerGabaritVoiture(racine, estWagon, -7.5),
          queue: creerGabaritVoiture(racine, estQueue, -7.5)
        });
      },
      undefined,
      err => {
        promesseGabaritTrain = null;
        reject(err);
      }
    );
  });
  return promesseGabaritTrain;
}

// Crée une couche MapLibre 3D animant une rame .glb qui suit le tracé continu de l'itinéraire choisi
export function creerCoucheRamesItineraire3D(carte, itineraire, getCouche3D) {
  if (!itineraire?.geometrie) return null;
  const fc =
    itineraire.geometrie.type === 'FeatureCollection'
      ? itineraire.geometrie
      : { type: 'FeatureCollection', features: [itineraire.geometrie] };

  const etapesTransit = (itineraire.etapes || []).filter(e => e?.badgeLigne);
  const queueMaxM = DECALAGES_VOITURES_M[DECALAGES_VOITURES_M.length - 1];
  const troncons = [];
  let dureeCycleTotaleM = 0;
  let indexTransit = 0;
  (fc.features || []).forEach(feat => {
    if (!feat?.geometry || feat.properties?.pointille) return;
    if (feat.geometry.type !== 'LineString') return;
    const trajet = preparerTrajet(feat.geometry.coordinates);
    if (!trajet) return;
    const etapeAssociee = etapesTransit[indexTransit];
    indexTransit += 1;
    const nomLigne =
      feat.properties?.ligne ||
      feat.properties?.badgeLigne ||
      etapeAssociee?.badgeLigne ||
      itineraire.titre ||
      'Train';
    const couleurLigne =
      feat.properties?.couleur || etapeAssociee?.couleurLigne || '#3b82f6';
    const dureeTronconM = trajet.totalM + queueMaxM;
    troncons.push({
      trajet,
      nomLigne: String(nomLigne),
      couleurLigne: String(couleurLigne),
      debutCycleM: dureeCycleTotaleM,
      finCycleM: dureeCycleTotaleM + dureeTronconM
    });
    dureeCycleTotaleM += dureeTronconM;
  });

  if (troncons.length === 0 || dureeCycleTotaleM < 5) return null;

  // Garde toute la rame sur le même tronçon continu (évite toute cassure aux correspondances ou boucles)
  const calculerPosesRame = sCycle => {
    const s = ((sCycle % dureeCycleTotaleM) + dureeCycleTotaleM) % dureeCycleTotaleM;
    let tronconActif = troncons[troncons.length - 1];
    for (let i = 0; i < troncons.length; i++) {
      if (s <= troncons[i].finCycleM) {
        tronconActif = troncons[i];
        break;
      }
    }
    const sTete = s - tronconActif.debutCycleM;
    const poses = DECALAGES_VOITURES_M.map(decalage => {
      const sVoiture = sTete - decalage;
      if (sVoiture < 0 || sVoiture > tronconActif.trajet.totalM) return null;
      return echantillonnerTrajet(tronconActif.trajet, sVoiture);
    });
    return { poses, tronconActif };
  };

  let scene = null;
  let camera = null;
  let renderer = null;
  let voitures = [];
  let modelePret = false;
  let demonte = false;
  let derniereSondeMs = 0;
  let altitudeRameLisse = null;
  const debutHorlogeMs = performance.now();
  const decalageDepartM = Math.min(queueMaxM, troncons[0].trajet.totalM * 0.25);

  const sonderSousRame = poses => {
    const couche3D = getCouche3D?.();
    if (!couche3D || typeof couche3D.sampleSurfaceHeights !== 'function') return;
    const valides = poses.filter(Boolean);
    if (valides.length === 0) return;
    try {
      const pts = valides.map(p => ({ lng: p.lon, lat: p.lat }));
      const hauteurs = couche3D.sampleSurfaceHeights(pts, { gridPx: 128, marginM: 14 });
      if (!Array.isArray(hauteurs)) return;
      const nombres = hauteurs.filter(h => typeof h === 'number' && Number.isFinite(h)).sort((a, b) => a - b);
      if (nombres.length === 0) return;
      // Médiane des hauteurs sous la rame pour éviter qu'un bâtiment voisin ne fasse sauter un wagon
      const mediane = nombres[Math.floor(nombres.length / 2)] + 0.35;
      altitudeRameLisse = altitudeRameLisse === null ? mediane : altitudeRameLisse * 0.7 + mediane * 0.3;
    } catch {
      /* ignore si tuiles 3D en cours de chargement */
    }
  };

  let etiquetteEl = null;
  let etiquettePiluleEl = null;
  let etiquetteTexteEl = null;
  let dernierNomEtiquette = '';
  let derniereCouleurEtiquette = '';

  const creerEtiquetteFlottante = map => {
    const conteneurCarte = map?.getContainer?.();
    if (!conteneurCarte) return;

    const wrap = document.createElement('div');
    wrap.style.cssText =
      'position:absolute;left:0;top:0;pointer-events:none;z-index:4;display:none;flex-direction:column;align-items:center;will-change:transform;';

    const pilule = document.createElement('div');
    pilule.style.cssText =
      'display:flex;align-items:center;gap:5px;padding:3px 10px;border-radius:9999px;background:#3b82f6;color:#000000;font:800 11px/1.2 system-ui,-apple-system,sans-serif;letter-spacing:0.02em;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);';

    const texte = document.createElement('span');
    pilule.appendChild(texte);

    wrap.appendChild(pilule);
    conteneurCarte.appendChild(wrap);

    etiquetteEl = wrap;
    etiquettePiluleEl = pilule;
    etiquetteTexteEl = texte;
  };

  const couche = {
    id: 'rames-itineraire-3d',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      creerEtiquetteFlottante(map);
      scene = new THREE.Scene();
      camera = new THREE.Camera();

      const lumiereCiel = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.35);
      scene.add(lumiereCiel);

      const soleil = new THREE.DirectionalLight(0xffffff, 1.65);
      soleil.position.set(60, 80, 120);
      scene.add(soleil);

      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true
      });
      renderer.autoClear = false;

      chargerGabaritTrainGlb()
        .then(gabarits => {
          if (demonte || !scene) return;
          voitures = [];
          for (let v = 0; v < NOMBRE_VOITURES; v++) {
            const modeleSource =
              v === 0 ? gabarits.tete : v === NOMBRE_VOITURES - 1 ? gabarits.queue : gabarits.wagon;
            const clone = modeleSource.clone(true);
            scene.add(clone);
            voitures.push(clone);
          }
          modelePret = true;
          carte.triggerRepaint();
        })
        .catch(() => {
          modelePret = false;
        });
    },
    render(_gl, options) {
      const mainMatrix = options?.defaultProjectionData?.mainMatrix;
      if (!mainMatrix || !renderer || !scene || !camera || !modelePret || voitures.length === 0) {
        return;
      }

      const maintenant = performance.now();
      const sCycle = decalageDepartM + ((maintenant - debutHorlogeMs) * 0.001) * 22;
      const { poses, tronconActif } = calculerPosesRame(sCycle);
      const premierePose = poses.find(Boolean);
      if (!premierePose) {
        if (etiquetteEl) etiquetteEl.style.display = 'none';
        carte.triggerRepaint();
        return;
      }

      if (maintenant - derniereSondeMs >= 200) {
        derniereSondeMs = maintenant;
        sonderSousRame(poses);
      }

      const matriceVue = new THREE.Matrix4().fromArray(mainMatrix);
      const altOrigine = altitudeRameLisse !== null ? altitudeRameLisse : 0;
      const mercOrigine = maplibregl.MercatorCoordinate.fromLngLat(
        [premierePose.lon, premierePose.lat],
        altOrigine
      );
      const scale = mercOrigine.meterInMercatorCoordinateUnits();

      poses.forEach((echant, v) => {
        const voiture = voitures[v];
        if (!echant) {
          voiture.visible = false;
          return;
        }
        const latMoy = (((premierePose.lat + echant.lat) * 0.5) * Math.PI) / 180;
        const dx = (((echant.lon - premierePose.lon) * Math.PI) / 180) * Math.cos(latMoy) * 6371000;
        const dy = (((echant.lat - premierePose.lat) * Math.PI) / 180) * 6371000;

        voiture.visible = true;
        voiture.position.set(dx, dy, 0);
        voiture.rotation.z = -echant.angle;
      });

      const matriceMonde = new THREE.Matrix4()
        .makeTranslation(mercOrigine.x, mercOrigine.y, mercOrigine.z)
        .scale(new THREE.Vector3(scale, -scale, scale));

      camera.projectionMatrix.copy(matriceVue).multiply(matriceMonde);
      renderer.resetState();
      renderer.render(scene, camera);

      if (etiquetteEl && etiquetteTexteEl && etiquettePiluleEl) {
        const poseEtiquette = poses[1] || premierePose;
        const mercEtiquette = maplibregl.MercatorCoordinate.fromLngLat(
          [poseEtiquette.lon, poseEtiquette.lat],
          altOrigine + 6.2
        );
        const clip = new THREE.Vector4(
          mercEtiquette.x,
          mercEtiquette.y,
          mercEtiquette.z,
          1
        ).applyMatrix4(matriceVue);
        if (clip.w > 0) {
          const ndcX = clip.x / clip.w;
          const ndcY = clip.y / clip.w;
          if (ndcX >= -1.15 && ndcX <= 1.15 && ndcY >= -1.15 && ndcY <= 1.15) {
            const canvas = carte.getCanvas();
            const px = (ndcX * 0.5 + 0.5) * canvas.clientWidth;
            const py = (0.5 - ndcY * 0.5) * canvas.clientHeight;
            if (dernierNomEtiquette !== tronconActif.nomLigne) {
              dernierNomEtiquette = tronconActif.nomLigne;
              etiquetteTexteEl.textContent = tronconActif.nomLigne;
            }
            if (derniereCouleurEtiquette !== tronconActif.couleurLigne) {
              derniereCouleurEtiquette = tronconActif.couleurLigne;
              etiquettePiluleEl.style.background = tronconActif.couleurLigne;
              etiquettePiluleEl.style.color = '#000000';
            }
            etiquetteEl.style.display = 'flex';
            etiquetteEl.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
          } else {
            etiquetteEl.style.display = 'none';
          }
        } else {
          etiquetteEl.style.display = 'none';
        }
      }

      carte.triggerRepaint();
    },
    onRemove() {
      demonte = true;
      etiquetteEl?.remove();
      etiquetteEl = null;
      etiquettePiluleEl = null;
      etiquetteTexteEl = null;
      voitures.forEach(v => scene?.remove(v));
      voitures = [];
      scene = null;
      camera = null;
      renderer?.dispose();
      renderer = null;
    }
  };

  return couche;
}
