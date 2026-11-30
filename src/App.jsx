import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BarreRecherche } from './components/BarreRecherche.jsx';
import { BarreSuperieure } from './components/BarreSuperieure.jsx';
import { EcranChargementVille } from './components/EcranChargementVille.jsx';
import { FicheUrbaine } from './components/FicheUrbaine.jsx';
import { HudConduite } from './components/HudConduite.jsx';
import { NotificationToast } from './components/NotificationToast.jsx';
import { PlanCadastral2D } from './components/PlanCadastral2D.jsx';
import { normaliserTexteRecherche } from './constants/typologies.js';
import {
  analyserQuartierAvecGemini,
  cacheBlocsOsm,
  calculerBboxSecteur,
  construireSecteursVilleDepuisBbox,
  creerQuartierVideNeutre,
  geocoderAdresse,
  geocoderInverseCoords,
  recupererLimitesVille,
  recupererQuartierOSM
} from './services/apiUrbaine.js';
import { useCacheVilles } from './hooks/useCacheVilles.js';
import {
  chargerVilleIndexedDB,
  construireCleStockageVille,
  obtenirCacheMetasVilles,
  obtenirMetadonneesVillesSauvegardees,
  obtenirNomAfficheVille,
  persisterEtatVilleCourante,
  reprojeterVilleSauvegardee,
  trouverVilleSauvegardeeCorrespondante
} from './services/cacheVille.js';
import {
  assurerMaillageVoiture,
  avancerPhysiqueConduite,
  trouverRouteLaPlusProche
} from './three/conduite3D.js';
import {
  ajouterBlocQuartierAScene,
  appliquerCullingDistance,
  initialiserScene3D,
  mettreAJourMarqueurPosition,
  viderVille3D
} from './three/moteur3D.js';
import {
  deprojeterLocalVersGeo,
  distanceGeoMetres,
  etiqueterElementsParCommune,
  projeterGeoVersLocal,
  reclasserElementsParCommune,
  trouverCommuneDansPolygones
} from './utils/geometrieGeo.js';

export default function App() {
  const conteneurCanvasRef = useRef(null);
  const moteurRef = useRef(null);
  const routesEtiqueteesRef = useRef(new Set());
  const minuteurToastRef = useRef(null);

  // État mutable de la scène 3D et de la caméra (évite de recréer le moteur à chaque frame)
  const cibleRef = useRef(new THREE.Vector3(0, 1.5, 0));
  const spheriqueRef = useRef({ radius: 46, theta: 0.45, phi: 0.92 });
  const modeNavRef = useRef('pan');
  const etatConduiteRef = useRef({
    active: false,
    carGroup: null,
    frontLeftWheel: null,
    frontRightWheel: null,
    brakeLightMat: null,
    x: 0,
    z: 0,
    heading: 0,
    speed: 0,
    steerAngle: 0,
    keys: { up: false, down: false, left: false, right: false, brake: false }
  });

  const etatUrbainRef = useRef({
    buildingMeshes: [],
    labelSprites: [],
    animatedTrams: [],
    waterMeshes: [],
    labelsVisible: true,
    originGeo: { lat: 48.873, lon: 2.332 },
    currentCenterGeo: { lat: 48.873, lon: 2.332 },
    userGeo: null,
    userMarkerGroup: null,
    userPulseRing: null,
    lastDistrict: null,
    loadedCenters: [],
    loadedOsmIds: new Set(),
    mergedSavedCityKeys: new Set(),
    isStreamingChunk: false,
    cityGenToken: 0,
    isGeneratingWholeCity: false,
    isCurrentCityComplete: false,
    currentStorageKey: null,
    lastStyleData: {},
    activeStreetName: '',
    activeCommuneName: '',
    communeLookupCache: new Map(),
    lastCommuneLookupAt: 0,
    lastCommuneLookupPos: null,
    plan2dZoom: 1.0,
    isPanning2D: false
  });

  // États React pour l'interface utilisateur
  const [requeteSaisie, setRequeteSaisie] = useState('');
  const [libelleProjet, setLibelleProjet] = useState('BOULEVARD HAUSSMANN, PARIS');
  const [titreFiche, setTitreFiche] = useState('Boulevard Haussmann');
  const [sousTitreFiche, setSousTitreFiche] = useState('Paris 9e');
  const [rueActive, setRueActive] = useState('Boulevard Haussmann');
  const [communeActive, setCommuneActive] = useState('');
  const [styleQuartier, setStyleQuartier] = useState(null);
  const [quartierCourant, setQuartierCourant] = useState(null);
  const [origineGeo, setOrigineGeo] = useState({ lat: 48.873, lon: 2.332 });
  const [positionUtilisateurGeo, setPositionUtilisateurGeo] = useState(null);
  const [cleBadgeSelectionnee, setCleBadgeSelectionnee] = useState(null);
  const [planVisible, setPlanVisible] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640);
  const [ficheVisible, setFicheVisible] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640);
  const [modeNavigation, setModeNavigation] = useState('pan');
  const [conduiteActive, setConduiteActive] = useState(false);
  const [vitesseKmh, setVitesseKmh] = useState(0);
  const [chargementScan, setChargementScan] = useState(false);
  const [chargementVille, setChargementVille] = useState(false);
  const [vue2D, setVue2D] = useState({ x: 0, z: 0, rayon: 46, theta: 0.45, zoom: 1.0 });
  const [toast, setToast] = useState({ message: 'Prêt', visible: false });
  const [chargementModal, setChargementModal] = useState({
    visible: false,
    statut: 'Génération intégrale de la ville...',
    pourcentage: 0,
    detail: 'Quartier 0 / 0',
    nbBatiments: 0
  });

  // Affiche une notification temporaire
  const afficherToast = useCallback(message => {
    setToast({ message, visible: true });
    clearTimeout(minuteurToastRef.current);
    minuteurToastRef.current = setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 3000);
  }, []);

  // Hook de gestion des villes enregistrées dans IndexedDB
  const {
    villesEnCache,
    rafraichirVillesCache,
    chargerVilleCache,
    exporterVilles,
    importerVilles
  } = useCacheVilles(afficherToast);

  // Synchronise les props du Plan 2D et la voie survolée
  const synchroniserVue2D = useCallback(() => {
    const cible = cibleRef.current;
    const sph = spheriqueRef.current;
    const etat = etatUrbainRef.current;
    setVue2D({ x: cible.x, z: cible.z, rayon: sph.radius, theta: sph.theta, zoom: etat.plan2dZoom });

    const quartier = etat.lastDistrict;
    if (!quartier || !quartier.roads || quartier.roads.length === 0) return;

    let nomPlusProche = '';
    let villeRoute = '';
    let meilleureDist = Infinity;

    quartier.roads.forEach(r => {
      if (!r.name) return;
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [x1, z1] = r.pts[i];
        const [x2, z2] = r.pts[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const lenSq = dx * dx + dz * dz;
        if (lenSq < 0.04) continue;
        const t = Math.max(0, Math.min(1, ((cible.x - x1) * dx + (cible.z - z1) * dz) / lenSq));
        const dist = Math.hypot(cible.x - (x1 + t * dx), cible.z - (z1 + t * dz));
        const distPonderee = r.isMain ? dist * 0.72 : dist;
        if (distPonderee < meilleureDist) {
          meilleureDist = distPonderee;
          nomPlusProche = r.name;
          villeRoute = r.addrCity || '';
        }
      }
    });

    const polyCommune = trouverCommuneDansPolygones(cible.x, cible.z, quartier.communePolygons) || villeRoute;
    let communeChangee = false;
    if (polyCommune && normaliserTexteRecherche(polyCommune) !== normaliserTexteRecherche(etat.activeCommuneName)) {
      etat.activeCommuneName = polyCommune;
      setCommuneActive(polyCommune);
      setSousTitreFiche(polyCommune);
      communeChangee = true;
    } else if (!polyCommune) {
      const geo = deprojeterLocalVersGeo(cible.x, cible.z, etat.originGeo);
      const cle = `${geo.lat.toFixed(4)}_${geo.lon.toFixed(4)}`;
      const enCache = etat.communeLookupCache.get(cle);
      if (enCache && normaliserTexteRecherche(enCache) !== normaliserTexteRecherche(etat.activeCommuneName)) {
        etat.activeCommuneName = enCache;
        setCommuneActive(enCache);
        setSousTitreFiche(enCache);
        communeChangee = true;
      } else if (!enCache && Date.now() - etat.lastCommuneLookupAt >= 1800) {
        if (!etat.lastCommuneLookupPos || Math.hypot(cible.x - etat.lastCommuneLookupPos.x, cible.z - etat.lastCommuneLookupPos.z) >= 25) {
          etat.lastCommuneLookupAt = Date.now();
          etat.lastCommuneLookupPos = { x: cible.x, z: cible.z };
          geocoderInverseCoords(geo.lat, geo.lon).then(rev => {
            const ville = rev?.city?.trim();
            if (!ville) return;
            etat.communeLookupCache.set(cle, ville);
            if (Math.hypot(cibleRef.current.x - cible.x, cibleRef.current.z - cible.z) > 85) return;
            if (normaliserTexteRecherche(ville) !== normaliserTexteRecherche(etat.activeCommuneName)) {
              etat.activeCommuneName = ville;
              setCommuneActive(ville);
              setSousTitreFiche(ville);
            }
          });
        }
      }
    }

    if ((nomPlusProche && nomPlusProche !== etat.activeStreetName) || communeChangee) {
      if (nomPlusProche) etat.activeStreetName = nomPlusProche;
      const libRue = etat.activeStreetName || nomPlusProche || '';
      const suffixeVille = etat.activeCommuneName || etat.lastStyleData?.locationStyle || '';
      if (libRue) {
        setRueActive(libRue);
        setTitreFiche(libRue);
      }
      setLibelleProjet((suffixeVille && libRue ? `${libRue}, ${suffixeVille}` : libRue || suffixeVille).toUpperCase());
    }
  }, []);

  // Fusionne un nouveau bloc dans le quartier courant et l'ajoute à la scène 3D
  const fusionnerBlocDansQuartier = useCallback(
    nouveauBloc => {
      const etat = etatUrbainRef.current;
      if (!nouveauBloc || !etat.lastDistrict || !moteurRef.current) return;
      const fusionne = etat.lastDistrict;
      fusionne.buildings.push(...nouveauBloc.buildings);
      fusionne.roads.push(...nouveauBloc.roads);
      fusionne.tramTracks.push(...nouveauBloc.tramTracks);
      fusionne.tramStops.push(...nouveauBloc.tramStops);
      fusionne.busStops.push(...nouveauBloc.busStops);
      if (nouveauBloc.trainStations) fusionne.trainStations = (fusionne.trainStations || []).concat(nouveauBloc.trainStations);
      if (nouveauBloc.airports) fusionne.airports = (fusionne.airports || []).concat(nouveauBloc.airports);
      if (nouveauBloc.runways) fusionne.runways = (fusionne.runways || []).concat(nouveauBloc.runways);
      fusionne.trees.push(...nouveauBloc.trees);
      if (nouveauBloc.mountains) fusionne.mountains = (fusionne.mountains || []).concat(nouveauBloc.mountains);
      if (nouveauBloc.ridges) fusionne.ridges = (fusionne.ridges || []).concat(nouveauBloc.ridges);
      if (nouveauBloc.tunnels) fusionne.tunnels = (fusionne.tunnels || []).concat(nouveauBloc.tunnels);
      if (nouveauBloc.waterPolygons) fusionne.waterPolygons = (fusionne.waterPolygons || []).concat(nouveauBloc.waterPolygons);
      if (nouveauBloc.coastlines) fusionne.coastlines = (fusionne.coastlines || []).concat(nouveauBloc.coastlines);
      if (nouveauBloc.communePolygons?.length > 0) {
        fusionne.communePolygons = (fusionne.communePolygons || []).concat(nouveauBloc.communePolygons);
        reclasserElementsParCommune(fusionne, etat.activeCommuneName || etat.lastStyleData?.locationStyle || '');
      }

      ajouterBlocQuartierAScene(nouveauBloc, moteurRef.current, etat, routesEtiqueteesRef.current);
      appliquerCullingDistance(etat, cibleRef.current.x, cibleRef.current.z);
      setQuartierCourant({ ...fusionne });
      synchroniserVue2D();
    },
    [synchroniserVue2D]
  );

  // Charge automatiquement les secteurs adjacents lors du déplacement libre
  const streamerBlocAdjacent = useCallback(async () => {
    const etat = etatUrbainRef.current;
    if (etat.isPanning2D || etat.isStreamingChunk || etat.isGeneratingWholeCity || !etat.lastDistrict || etat.loadedCenters.length === 0) {
      return;
    }

    const cible = cibleRef.current;
    const geoVue = deprojeterLocalVersGeo(cible.x, cible.z, etat.originGeo);
    const metas = obtenirCacheMetasVilles().length > 0 ? obtenirCacheMetasVilles() : await obtenirMetadonneesVillesSauvegardees();

    for (const m of metas || []) {
      const cle = m.key;
      if (!cle || etat.mergedSavedCityKeys.has(cle) || !m.originGeo) continue;
      const centres = Array.isArray(m.loadedCenters) && m.loadedCenters.length > 0 ? m.loadedCenters : [{ x: 0, z: 0 }];
      let minMetres = distanceGeoMetres(geoVue, m.originGeo);
      for (const c of centres) {
        const d = distanceGeoMetres(geoVue, deprojeterLocalVersGeo(c.x, c.z, m.originGeo));
        if (d < minMetres) minMetres = d;
      }
      if (minMetres <= 950) {
        etat.mergedSavedCityKeys.add(cle);
        const villeSauvee = await chargerVilleIndexedDB(cle);
        if (!villeSauvee || !villeSauvee.originGeo) continue;
        const libelle = obtenirNomAfficheVille(villeSauvee, cle);
        const { chunk, reprojectedCenters } = reprojeterVilleSauvegardee(villeSauvee, etat.originGeo, etat.loadedOsmIds);
        etiqueterElementsParCommune(chunk, libelle, chunk.communePolygons, etat.lastDistrict?.communePolygons);
        etat.loadedCenters.push(...reprojectedCenters);
        fusionnerBlocDansQuartier(chunk);
        afficherToast(`⚡ ${libelle} chargée depuis IndexedDB (+${chunk.buildings.length} bâtiments)`);
        return;
      }
    }

    let distMin = Infinity;
    for (const c of etat.loadedCenters) {
      const d = Math.hypot(cible.x - c.x, cible.z - c.z);
      if (d < distMin) distMin = d;
    }
    if (distMin < 42) return;

    const jetonStream = etat.cityGenToken;
    const origineStream = { ...etat.originGeo };
    etat.isStreamingChunk = true;
    const centreX = cible.x;
    const centreZ = cible.z;
    const geoBloc = deprojeterLocalVersGeo(centreX, centreZ, origineStream);

    try {
      const nouveauBloc = await recupererQuartierOSM(geoBloc.lat, geoBloc.lon, etat.activeStreetName, origineStream, 155, null, etat);
      if (jetonStream !== etat.cityGenToken) return;
      if (nouveauBloc && etat.lastDistrict) {
        const polyCommune = trouverCommuneDansPolygones(centreX, centreZ, [
          ...(etat.lastDistrict.communePolygons || []),
          ...(nouveauBloc.communePolygons || [])
        ]);
        const communeBloc =
          polyCommune ||
          (await geocoderInverseCoords(geoBloc.lat, geoBloc.lon))?.city ||
          etat.activeCommuneName ||
          etat.lastStyleData?.locationStyle ||
          '';
        etiqueterElementsParCommune(nouveauBloc, communeBloc, nouveauBloc.communePolygons, etat.lastDistrict.communePolygons);
        etat.loadedCenters.push({ x: centreX, z: centreZ });
        fusionnerBlocDansQuartier(nouveauBloc);
        await persisterEtatVilleCourante(etat, false);
        rafraichirVillesCache();
        if (nouveauBloc.buildings.length > 0) {
          afficherToast(`+${nouveauBloc.buildings.length} bâtiments ajoutés (${communeBloc || 'secteur'})`);
        }
      }
    } catch {
      /* erreur réseau ignorée lors du streaming */
    } finally {
      setTimeout(() => {
        if (jetonStream === etat.cityGenToken) etat.isStreamingChunk = false;
      }, 900);
    }
  }, [afficherToast, fusionnerBlocDansQuartier, rafraichirVillesCache]);

  // Met à jour la position de la caméra Three.js à partir des coordonnées sphériques
  const majCameraDepuisSpherique = useCallback(
    (ignorerStream = false) => {
      const sph = spheriqueRef.current;
      const cible = cibleRef.current;
      sph.phi = Math.max(0.22, Math.min(1.42, sph.phi));
      sph.radius = Math.max(14, Math.min(240, sph.radius));

      if (moteurRef.current) {
        const { camera, sol, grille } = moteurRef.current;
        sol.position.set(cible.x, 0, cible.z);
        grille.position.set(Math.round(cible.x / 5) * 5, 0.01, Math.round(cible.z / 5) * 5);
        const sinPhi = Math.sin(sph.phi);
        camera.position.set(
          cible.x + sph.radius * sinPhi * Math.sin(sph.theta),
          cible.y + sph.radius * Math.cos(sph.phi),
          cible.z + sph.radius * sinPhi * Math.cos(sph.theta)
        );
        camera.lookAt(cible);
        appliquerCullingDistance(etatUrbainRef.current, cible.x, cible.z);
      }

      synchroniserVue2D();
      if (!ignorerStream && !etatUrbainRef.current.isPanning2D) {
        streamerBlocAdjacent();
      }
    },
    [streamerBlocAdjacent, synchroniserVue2D]
  );

  // Génère tous les secteurs d'une ville avec écran de progression
  const genererVilleAvecProgression = useCallback(
    async (jeton, anneauMax = 3, villeBbox = null) => {
      const etat = etatUrbainRef.current;
      if (!etat.lastDistrict) return;
      etat.isGeneratingWholeCity = true;
      etat.isStreamingChunk = true;

      const pas = 195;
      const secteurs = construireSecteursVilleDepuisBbox(villeBbox, etat.originGeo, anneauMax);
      const enAttente = secteurs.filter(pt => !etat.loadedCenters.some(c => Math.hypot(c.x - pt.x, c.z - pt.z) < pas * 0.6));

      const total = enAttente.length;
      if (total === 0) {
        etat.isGeneratingWholeCity = false;
        etat.isStreamingChunk = false;
        setChargementModal(prev => ({ ...prev, visible: false }));
        afficherToast('Toute la ville est déjà générée');
        return;
      }

      setChargementModal({
        visible: true,
        statut: `Génération intégrale (${etat.lastStyleData?.locationStyle || 'ville'})...`,
        pourcentage: 0,
        detail: `Quartier 0 / ${total}`,
        nbBatiments: etat.lastDistrict?.buildings.length || 0
      });

      let termines = 0;
      try {
        for (const secteur of enAttente) {
          if (jeton !== etat.cityGenToken || !etat.isGeneratingWholeCity) break;
          const geoSecteur = deprojeterLocalVersGeo(secteur.x, secteur.z, etat.originGeo);
          const bbox = calculerBboxSecteur(secteur.x, secteur.z, secteur.halfSpan || 102, etat.originGeo);

          let nouveauBloc = null;
          for (let essai = 0; essai < 2; essai++) {
            if (jeton !== etat.cityGenToken || !etat.isGeneratingWholeCity) break;
            nouveauBloc = await recupererQuartierOSM(geoSecteur.lat, geoSecteur.lon, etat.activeStreetName, etat.originGeo, 240, bbox, etat);
            if (nouveauBloc) break;
            await new Promise(r => setTimeout(r, 1000));
          }

          if (jeton !== etat.cityGenToken || !etat.isGeneratingWholeCity) break;

          if (nouveauBloc) {
            const communeSecteur = etat.lastStyleData?.locationStyle || etat.activeCommuneName || '';
            etiqueterElementsParCommune(nouveauBloc, communeSecteur, nouveauBloc.communePolygons, etat.lastDistrict?.communePolygons);
            etat.loadedCenters.push({ x: secteur.x, z: secteur.z });
            fusionnerBlocDansQuartier(nouveauBloc);
            if (nouveauBloc.buildings.length > 0) {
              afficherToast(`+${nouveauBloc.buildings.length} bâtiments ajoutés • Total : ${etat.lastDistrict?.buildings.length || 0}`);
            }
          }

          termines += 1;
          setChargementModal(prev => ({
            ...prev,
            pourcentage: Math.min(100, Math.round((termines / total) * 100)),
            detail: `Quartier ${termines} / ${total}`,
            nbBatiments: etat.lastDistrict?.buildings.length || 0
          }));
          await new Promise(r => setTimeout(r, 550));
        }

        if (jeton === etat.cityGenToken && etat.isGeneratingWholeCity) {
          etat.isCurrentCityComplete = true;
          await persisterEtatVilleCourante(etat, true);
          rafraichirVillesCache();
          spheriqueRef.current.radius = Math.max(spheriqueRef.current.radius, 120);
          etat.plan2dZoom = Math.min(etat.plan2dZoom || 1.0, 0.35);
          majCameraDepuisSpherique();
          afficherToast(`✅ Ville entière prête et sauvegardée : ${etat.lastDistrict?.buildings.length || 0} bâtiments`);
        } else if (jeton === etat.cityGenToken) {
          await persisterEtatVilleCourante(etat, false);
          rafraichirVillesCache();
        }
      } finally {
        if (jeton === etat.cityGenToken) {
          etat.isGeneratingWholeCity = false;
          etat.isStreamingChunk = false;
          setChargementModal(prev => ({ ...prev, visible: false }));
        }
      }
    },
    [afficherToast, fusionnerBlocDansQuartier, majCameraDepuisSpherique, rafraichirVillesCache]
  );

  // Lance le scan d'une adresse ou d'une ville (depuis cache IndexedDB ou API OSM)
  const lancerScanUrbain = useCallback(
    async (requete, coordsDirectes = null, etendreVille = false, cleForcee = null) => {
      const etat = etatUrbainRef.current;
      etat.cityGenToken += 1;
      const jetonCourant = etat.cityGenToken;

      if (etendreVille) setChargementVille(true);
      else setChargementScan(true);

      try {
        const clePre = cleForcee || construireCleStockageVille(requete);
        let cacheTrouve = await trouverVilleSauvegardeeCorrespondante(clePre, requete, coordsDirectes?.lat, coordsDirectes?.lon);
        let geo = coordsDirectes;

        if (!cacheTrouve) {
          geo = coordsDirectes || (await geocoderAdresse(requete));
          if (jetonCourant !== etat.cityGenToken) return;
          if (!geo && !coordsDirectes) {
            afficherToast(`⚠️ Ville ou adresse introuvable : "${requete}"`);
            return;
          }
          const clePost = construireCleStockageVille(geo?.city || requete, geo?.lat, geo?.lon);
          cacheTrouve = await trouverVilleSauvegardeeCorrespondante(clePost, requete, geo?.lat, geo?.lon);
        }

        const latCible = cacheTrouve?.data?.originGeo?.lat ?? (geo ? geo.lat : 48.873);
        const lonCible = cacheTrouve?.data?.originGeo?.lon ?? (geo ? geo.lon : 2.332);
        const cleStockage = cacheTrouve ? cacheTrouve.key : construireCleStockageVille(geo?.city || requete, latCible, lonCible);
        const villeCache = cacheTrouve ? cacheTrouve.data : null;

        if (moteurRef.current) viderVille3D(moteurRef.current.groupeVille, etat, routesEtiqueteesRef.current);
        cacheBlocsOsm.clear();
        etat.currentStorageKey = cleStockage;
        etat.isCurrentCityComplete = false;
        etat.isStreamingChunk = false;
        setCleBadgeSelectionnee(null);

        if (villeCache && villeCache.originGeo) {
          etat.originGeo = villeCache.originGeo;
          etat.currentCenterGeo = villeCache.originGeo;
          etat.mergedSavedCityKeys.add(cleStockage);
          etat.loadedCenters = Array.isArray(villeCache.loadedCenters) && villeCache.loadedCenters.length > 0 ? villeCache.loadedCenters : [{ x: 0, z: 0 }];
          etat.loadedOsmIds = new Set(Array.isArray(villeCache.loadedOsmIds) ? villeCache.loadedOsmIds : []);
          etat.isCurrentCityComplete = Boolean(villeCache.isWholeCity || villeCache.isComplete);
          etat.lastDistrict = villeCache.district;
          setOrigineGeo(villeCache.originGeo);

          const titreAffiche = villeCache.cityName || obtenirNomAfficheVille(villeCache, cleStockage);
          const geoVueInit = geo && typeof geo.lat === 'number' && typeof geo.lon === 'number' ? { lat: geo.lat, lon: geo.lon } : etat.originGeo;
          const [initVx, initVz] = projeterGeoVersLocal(geoVueInit.lat, geoVueInit.lon, etat.originGeo);
          const communeDepart =
            trouverCommuneDansPolygones(initVx, initVz, villeCache.district.communePolygons) ||
            geo?.city ||
            villeCache.cityName ||
            villeCache.styleData?.locationStyle ||
            titreAffiche ||
            requete;

          etat.activeCommuneName = communeDepart;
          setCommuneActive(communeDepart);
          etiqueterElementsParCommune(villeCache.district, communeDepart, villeCache.district.communePolygons);

          const styleCache = {
            projectTitle: titreAffiche || geo?.label || requete,
            locationStyle: communeDepart,
            floorsLabel: villeCache.styleData?.avgFloors || `R+${villeCache.district.avgLevels || 4}`,
            dpeScore: villeCache.styleData?.dpeClass || 'Classe D',
            summary: `Carte restaurée depuis IndexedDB (${villeCache.district.buildings.length} bâtiments).`,
            materials: ['Pierre calcaire', 'Toiture Zinc', 'Vitrines RDC'],
            ...(villeCache.styleData || {})
          };
          etat.lastStyleData = styleCache;

          setLibelleProjet((styleCache.projectTitle || requete).toUpperCase());
          setTitreFiche(geo?.street || styleCache.projectTitle || requete);
          setRueActive(geo?.street || villeCache.activeStreetName || styleCache.projectTitle || requete);
          setSousTitreFiche(communeDepart);
          setStyleQuartier(styleCache);
          setQuartierCourant({ ...villeCache.district });

          if (moteurRef.current) {
            ajouterBlocQuartierAScene(villeCache.district, moteurRef.current, etat, routesEtiqueteesRef.current);
          }

          if (etendreVille && !etat.isCurrentCityComplete) {
            const bboxVille = await recupererLimitesVille(geo?.city || titreAffiche || requete, etat.originGeo.lat, etat.originGeo.lon);
            await genererVilleAvecProgression(jetonCourant, 3, bboxVille);
          } else {
            if (etendreVille || etat.isCurrentCityComplete) {
              spheriqueRef.current.radius = Math.max(spheriqueRef.current.radius, 120);
              etat.plan2dZoom = Math.min(etat.plan2dZoom || 1.0, 0.35);
            } else if (geo && typeof geo.lat === 'number' && typeof geo.lon === 'number') {
              const [gx, gz] = projeterGeoVersLocal(geo.lat, geo.lon, etat.originGeo);
              cibleRef.current.set(gx, 1.5, gz);
            } else {
              cibleRef.current.set(0, 1.5, 0);
            }
            majCameraDepuisSpherique();
            afficherToast(`⚡ Carte chargée depuis IndexedDB (${villeCache.district.buildings.length} bâtiments)`);
          }
          return;
        }

        etat.originGeo = { lat: latCible, lon: lonCible };
        etat.currentCenterGeo = { lat: latCible, lon: lonCible };
        etat.mergedSavedCityKeys.add(cleStockage);
        etat.loadedCenters = [{ x: 0, z: 0 }];
        setOrigineGeo({ lat: latCible, lon: lonCible });

        if (etendreVille) {
          setChargementModal({
            visible: true,
            statut: `Génération intégrale de ${geo?.city || requete}...`,
            pourcentage: 0,
            detail: 'Quartier 0 / 0',
            nbBatiments: 0
          });
        }

        let quartier = await recupererQuartierOSM(latCible, lonCible, geo?.street || requete, etat.originGeo, 165, null, etat);
        if (!quartier && jetonCourant === etat.cityGenToken) {
          await new Promise(r => setTimeout(r, 650));
          quartier = await recupererQuartierOSM(latCible, lonCible, geo?.street || requete, etat.originGeo, 185, null, etat);
        }
        if (!quartier) {
          quartier = creerQuartierVideNeutre(geo?.street || requete);
          afficherToast('⚠️ Serveur OSM occupé : glissez ou relancez pour charger ce secteur');
        }
        if (jetonCourant !== etat.cityGenToken) return;

        etat.lastDistrict = quartier;
        const communeInitiale = trouverCommuneDansPolygones(0, 0, quartier.communePolygons) || geo?.city || requete;
        etat.activeCommuneName = communeInitiale;
        setCommuneActive(communeInitiale);
        etiqueterElementsParCommune(quartier, communeInitiale, quartier.communePolygons);

        const donneesDefaut = {
          projectTitle: geo?.label || requete,
          locationStyle: communeInitiale,
          floorsLabel: `R+${quartier.avgLevels}`,
          dpeScore: 'Classe D',
          summary: `Tronçon urbain comprenant ${quartier.buildings.length} bâtiments détectés, des commerces en rez-de-chaussée et la voirie associée.`,
          materials: ['Pierre calcaire', 'Toiture Zinc', 'Vitrines RDC']
        };
        etat.lastStyleData = donneesDefaut;

        setLibelleProjet((donneesDefaut.projectTitle || requete).toUpperCase());
        setTitreFiche(donneesDefaut.projectTitle || requete);
        setRueActive(geo?.street || donneesDefaut.projectTitle || requete);
        setSousTitreFiche(donneesDefaut.locationStyle);
        setStyleQuartier(donneesDefaut);
        setQuartierCourant({ ...quartier });

        if (moteurRef.current) {
          ajouterBlocQuartierAScene(quartier, moteurRef.current, etat, routesEtiqueteesRef.current);
        }
        await persisterEtatVilleCourante(etat, false);
        rafraichirVillesCache();

        if (!etendreVille) {
          afficherToast(`🏢 ${quartier.buildings.length} bâtiments générés (${donneesDefaut.locationStyle})`);
        }

        if (etat.userGeo && geo && !etendreVille) {
          const [ux, uz] = projeterGeoVersLocal(etat.userGeo.lat, etat.userGeo.lon, etat.originGeo);
          cibleRef.current.set(ux, 1.5, uz);
        } else {
          cibleRef.current.set(0, 1.5, 0);
        }
        majCameraDepuisSpherique();

        analyserQuartierAvecGemini(requete, geo, quartier).then(data => {
          if (!data || jetonCourant !== etat.cityGenToken) return;
          etat.lastStyleData = data;
          const villePropre = etat.activeCommuneName || data.locationStyle || geo?.city || 'Tronçon continu';
          setSousTitreFiche(villePropre);
          setStyleQuartier(data);
        });

        if (etendreVille) {
          const bboxVille = await recupererLimitesVille(geo?.city || requete, latCible, lonCible);
          await genererVilleAvecProgression(jetonCourant, 3, bboxVille);
        }
      } finally {
        if (jetonCourant === etat.cityGenToken) {
          setChargementScan(false);
          setChargementVille(false);
        }
      }
    },
    [afficherToast, genererVilleAvecProgression, majCameraDepuisSpherique, rafraichirVillesCache]
  );

  // Centre la caméra 3D (ou la voiture) sur un point précis
  const centrerCameraSurPoint = useCallback(
    (x, z, titre) => {
      const cond = etatConduiteRef.current;
      if (cond.active && cond.carGroup) {
        const posRoute = trouverRouteLaPlusProche(x, z, etatUrbainRef.current.lastDistrict?.roads || []);
        cond.x = posRoute.x;
        cond.z = posRoute.z;
        cond.heading = posRoute.heading;
        cond.speed = 0;
        cond.steerAngle = 0;
        cond.carGroup.position.set(cond.x, 0.04, cond.z);
        cond.carGroup.rotation.y = cond.heading;
        spheriqueRef.current.theta = cond.heading + Math.PI;
        spheriqueRef.current.radius = Math.min(spheriqueRef.current.radius, 20);
        cibleRef.current.set(cond.x, 1.3, cond.z);
        majCameraDepuisSpherique();
        if (titre) afficherToast(`🚗 Téléporté près de : ${titre}`);
        return;
      }

      cibleRef.current.set(x, 1.5, z);
      spheriqueRef.current.radius = Math.min(spheriqueRef.current.radius, 34);
      majCameraDepuisSpherique();
      if (titre) afficherToast(`📍 ${titre}`);
    },
    [afficherToast, majCameraDepuisSpherique]
  );

  // Active ou désactive le mode conduite 3D
  const basculerModeConduite = useCallback(
    (etatForce = null) => {
      const etat = etatUrbainRef.current;
      if (etat.isGeneratingWholeCity) {
        afficherToast('Attendez la fin de la génération de la ville');
        return;
      }
      const cond = etatConduiteRef.current;
      const prochain = etatForce !== null ? Boolean(etatForce) : !cond.active;
      cond.active = prochain;
      setConduiteActive(prochain);

      if (prochain && moteurRef.current) {
        assurerMaillageVoiture(cond, moteurRef.current.scene);
        const depart = trouverRouteLaPlusProche(cibleRef.current.x, cibleRef.current.z, etat.lastDistrict?.roads || []);
        cond.x = depart.x;
        cond.z = depart.z;
        cond.heading = depart.heading;
        cond.speed = 0;
        cond.steerAngle = 0;
        cond.carGroup.visible = true;
        cond.carGroup.position.set(cond.x, 0.04, cond.z);
        cond.carGroup.rotation.y = cond.heading;

        spheriqueRef.current.radius = 18;
        spheriqueRef.current.phi = 1.15;
        spheriqueRef.current.theta = cond.heading + Math.PI;
        cibleRef.current.set(cond.x, 1.3, cond.z);
        majCameraDepuisSpherique();
        afficherToast('🚗 Mode conduite activé : utilisez ZQSD ou les flèches');
      } else {
        if (cond.carGroup) cond.carGroup.visible = false;
        cond.speed = 0;
        cond.keys = { up: false, down: false, left: false, right: false, brake: false };
        setVitesseKmh(0);
        spheriqueRef.current.radius = 46;
        spheriqueRef.current.phi = 0.92;
        majCameraDepuisSpherique();
        afficherToast('Mode vue aérienne rétabli');
      }
    },
    [afficherToast, majCameraDepuisSpherique]
  );

  // Initialisation de Three.js, contrôles souris/tactile, clavier et boucle d'animation
  useEffect(() => {
    const conteneur = conteneurCanvasRef.current;
    if (!conteneur) return;

    const moteur = initialiserScene3D(conteneur);
    moteurRef.current = moteur;
    majCameraDepuisSpherique(true);

    let glisse = false;
    let actionActive = 'pan';
    let precX = 0;
    let precY = 0;
    let distPince = 0;

    const deplacerSol = (dx, dy) => {
      const sph = spheriqueRef.current;
      const echellePan = sph.radius * 0.0018;
      const droiteX = Math.cos(sph.theta);
      const droiteZ = -Math.sin(sph.theta);
      const avantX = -Math.sin(sph.theta);
      const avantZ = -Math.cos(sph.theta);
      cibleRef.current.x += (-dx * droiteX + dy * avantX) * echellePan;
      cibleRef.current.z += (-dx * droiteZ + dy * avantZ) * echellePan;
      majCameraDepuisSpherique();
    };

    const surContextMenu = e => e.preventDefault();
    const surMouseDown = e => {
      if (etatUrbainRef.current.isGeneratingWholeCity) return;
      glisse = true;
      precX = e.clientX;
      precY = e.clientY;
      actionActive = e.button === 2 || e.shiftKey ? 'orbit' : modeNavRef.current;
    };
    const surMouseMove = e => {
      if (!glisse || etatUrbainRef.current.isGeneratingWholeCity) return;
      const dx = e.clientX - precX;
      const dy = e.clientY - precY;
      precX = e.clientX;
      precY = e.clientY;
      if (actionActive === 'pan') deplacerSol(dx, dy);
      else {
        spheriqueRef.current.theta -= dx * 0.007;
        spheriqueRef.current.phi -= dy * 0.007;
        majCameraDepuisSpherique();
      }
    };
    const surMouseUp = () => { glisse = false; };
    const surWheel = e => {
      e.preventDefault();
      if (etatUrbainRef.current.isGeneratingWholeCity) return;
      spheriqueRef.current.radius += e.deltaY * 0.03;
      majCameraDepuisSpherique();
    };
    const surTouchStart = e => {
      if (etatUrbainRef.current.isGeneratingWholeCity) return;
      if (e.touches.length === 1) {
        glisse = true;
        actionActive = modeNavRef.current;
        precX = e.touches[0].clientX;
        precY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        glisse = false;
        distPince = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      }
    };
    const surTouchMove = e => {
      e.preventDefault();
      if (etatUrbainRef.current.isGeneratingWholeCity) return;
      if (e.touches.length === 1 && glisse) {
        const dx = e.touches[0].clientX - precX;
        const dy = e.touches[0].clientY - precY;
        precX = e.touches[0].clientX;
        precY = e.touches[0].clientY;
        if (actionActive === 'pan') deplacerSol(dx, dy);
        else {
          spheriqueRef.current.theta -= dx * 0.007;
          spheriqueRef.current.phi -= dy * 0.007;
          majCameraDepuisSpherique();
        }
      } else if (e.touches.length === 2) {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (distPince > 0) {
          spheriqueRef.current.radius -= (dist - distPince) * 0.14;
          majCameraDepuisSpherique();
        }
        distPince = dist;
      }
    };
    const surTouchEnd = () => {
      glisse = false;
      distPince = 0;
    };

    const surResize = () => {
      const w = conteneur.clientWidth || window.innerWidth;
      const h = conteneur.clientHeight || window.innerHeight;
      moteur.camera.aspect = w / h;
      moteur.camera.updateProjectionMatrix();
      moteur.renderer.setSize(w, h);
    };

    const surKeyDown = e => {
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      const cond = etatConduiteRef.current;
      if (!cond.active) return;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') { cond.keys.up = true; e.preventDefault(); }
      else if (e.code === 'KeyS' || e.code === 'ArrowDown') { cond.keys.down = true; e.preventDefault(); }
      else if (e.code === 'KeyA' || e.code === 'ArrowLeft') { cond.keys.left = true; e.preventDefault(); }
      else if (e.code === 'KeyD' || e.code === 'ArrowRight') { cond.keys.right = true; e.preventDefault(); }
      else if (e.code === 'Space') { cond.keys.brake = true; e.preventDefault(); }
      else if (e.code === 'Escape') basculerModeConduite(false);
    };

    const surKeyUp = e => {
      const cond = etatConduiteRef.current;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') cond.keys.up = false;
      else if (e.code === 'KeyS' || e.code === 'ArrowDown') cond.keys.down = false;
      else if (e.code === 'KeyA' || e.code === 'ArrowLeft') cond.keys.left = false;
      else if (e.code === 'KeyD' || e.code === 'ArrowRight') cond.keys.right = false;
      else if (e.code === 'Space') cond.keys.brake = false;
    };

    conteneur.addEventListener('contextmenu', surContextMenu);
    conteneur.addEventListener('mousedown', surMouseDown);
    window.addEventListener('mousemove', surMouseMove);
    window.addEventListener('mouseup', surMouseUp);
    conteneur.addEventListener('wheel', surWheel, { passive: false });
    conteneur.addEventListener('touchstart', surTouchStart, { passive: false });
    conteneur.addEventListener('touchmove', surTouchMove, { passive: false });
    conteneur.addEventListener('touchend', surTouchEnd);
    window.addEventListener('resize', surResize);
    window.addEventListener('keydown', surKeyDown);
    window.addEventListener('keyup', surKeyUp);

    let idAnim = 0;
    let dernierTemps = performance.now();
    const animer = maintenant => {
      idAnim = requestAnimationFrame(animer);
      const dt = Math.min(0.05, (maintenant - dernierTemps) / 1000);
      dernierTemps = maintenant;

      avancerPhysiqueConduite(dt, etatConduiteRef.current, cibleRef.current, spheriqueRef.current, majCameraDepuisSpherique, setVitesseKmh);

      const etat = etatUrbainRef.current;
      etat.animatedTrams.forEach(tram => {
        tram.progress += tram.dir * tram.speed * dt;
        if (tram.progress > 1) { tram.progress = 1; tram.dir = -1; }
        else if (tram.progress < 0) { tram.progress = 0; tram.dir = 1; }
        const pt = tram.curve.getPointAt(tram.progress);
        const tang = tram.curve.getTangentAt(tram.progress);
        tram.mesh.position.copy(pt);
        tram.mesh.lookAt(pt.x + tang.x * tram.dir, pt.y, pt.z + tang.z * tram.dir);
      });

      if (etat.userPulseRing) {
        const s = 1 + 0.35 * Math.sin(maintenant * 0.004);
        etat.userPulseRing.scale.set(s, s, 1);
      }

      if (etat.waterMeshes.length > 0) {
        const vagueY = 0.022 + Math.sin(maintenant * 0.002) * 0.006;
        for (let i = 0; i < etat.waterMeshes.length; i++) etat.waterMeshes[i].position.y = vagueY;
      }

      moteur.renderer.render(moteur.scene, moteur.camera);
    };
    idAnim = requestAnimationFrame(animer);

    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    lancerScanUrbain('Boulevard Haussmann, Paris', null, false);

    return () => {
      cancelAnimationFrame(idAnim);
      conteneur.removeEventListener('contextmenu', surContextMenu);
      conteneur.removeEventListener('mousedown', surMouseDown);
      window.removeEventListener('mousemove', surMouseMove);
      window.removeEventListener('mouseup', surMouseUp);
      conteneur.removeEventListener('wheel', surWheel);
      conteneur.removeEventListener('touchstart', surTouchStart);
      conteneur.removeEventListener('touchmove', surTouchMove);
      conteneur.removeEventListener('touchend', surTouchEnd);
      window.removeEventListener('resize', surResize);
      window.removeEventListener('keydown', surKeyDown);
      window.removeEventListener('keyup', surKeyUp);
      moteur.renderer.dispose();
      if (moteur.renderer.domElement.parentNode === conteneur) {
        conteneur.removeChild(moteur.renderer.domElement);
      }
    };
  }, [basculerModeConduite, lancerScanUrbain, majCameraDepuisSpherique, rafraichirVillesCache]);

  // Géolocalisation GPS de l'utilisateur
  const localiserUtilisateur = () => {
    if (!navigator.geolocation) {
      afficherToast('Géolocalisation non supportée par ce navigateur');
      return;
    }
    afficherToast('Recherche de votre position GPS...');
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const etat = etatUrbainRef.current;
        etat.userGeo = { lat, lon, accuracy: pos.coords.accuracy };
        setPositionUtilisateurGeo({ lat, lon });

        const [ux, uz] = projeterGeoVersLocal(lat, lon, etat.originGeo);
        if (Math.hypot(ux, uz) <= 45 && etat.lastDistrict && moteurRef.current) {
          mettreAJourMarqueurPosition(moteurRef.current.groupeVille, etat);
          cibleRef.current.set(ux, 1.5, uz);
          spheriqueRef.current.radius = 34;
          majCameraDepuisSpherique();
          afficherToast('📍 Vous êtes localisé sur la maquette 3D');
        } else {
          const revGeo = await geocoderInverseCoords(lat, lon);
          setRequeteSaisie(revGeo.label);
          await lancerScanUrbain(revGeo.label, revGeo, false);
        }
      },
      () => afficherToast('Autorisez la localisation GPS dans votre navigateur'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <>
      {/* Scène 3D Plein Écran */}
      <div ref={conteneurCanvasRef} className="conteneur-canevas" />

      <BarreSuperieure
        libelleProjet={libelleProjet}
        modeNavigation={modeNavigation}
        conduiteActive={conduiteActive}
        planVisible={planVisible}
        ficheVisible={ficheVisible}
        onLocaliser={localiserUtilisateur}
        onBasculerNavigation={() => {
          const prochain = modeNavRef.current === 'pan' ? 'orbit' : 'pan';
          modeNavRef.current = prochain;
          setModeNavigation(prochain);
          afficherToast(
            prochain === 'pan'
              ? 'Mode Glisser libre (clic droit pour pivoter)'
              : 'Mode Pivoter 3D (clic droit pour glisser)'
          );
        }}
        onBasculerReperes={() => {
          const etat = etatUrbainRef.current;
          etat.labelsVisible = !etat.labelsVisible;
          appliquerCullingDistance(etat, cibleRef.current.x, cibleRef.current.z);
          afficherToast(etat.labelsVisible ? 'Repères cartographiques affichés' : 'Repères masqués');
        }}
        onRecentrer={() => {
          cibleRef.current.set(0, 1.5, 0);
          spheriqueRef.current.radius = 46;
          spheriqueRef.current.theta = 0.45;
          spheriqueRef.current.phi = 0.92;
          majCameraDepuisSpherique();
          afficherToast('Caméra recentrée');
        }}
        onEtendreVille={async () => {
          const etat = etatUrbainRef.current;
          if (etat.isGeneratingWholeCity) {
            afficherToast('Génération déjà en cours...');
            return;
          }
          etat.cityGenToken += 1;
          const nomVille = etat.activeCommuneName || etat.lastStyleData?.locationStyle || etat.activeStreetName || 'Paris';
          const bbox = await recupererLimitesVille(nomVille, etat.originGeo.lat, etat.originGeo.lon);
          genererVilleAvecProgression(etat.cityGenToken, 4, bbox);
        }}
        onBasculerConduite={() => basculerModeConduite()}
        onBasculerPlan={() => {
          setPlanVisible(v => {
            const prochain = !v;
            if (prochain && window.innerWidth < 640) setFicheVisible(false);
            return prochain;
          });
        }}
        onBasculerFiche={() => {
          setFicheVisible(v => {
            const prochain = !v;
            if (prochain && window.innerWidth < 640) setPlanVisible(false);
            return prochain;
          });
        }}
      />

      <HudConduite
        visible={conduiteActive}
        vitesseKmh={vitesseKmh}
        onQuitter={() => basculerModeConduite(false)}
        onToucheConduite={(touche, actif) => {
          etatConduiteRef.current.keys[touche] = actif;
        }}
      />

      <PlanCadastral2D
        visible={planVisible}
        onFermer={() => setPlanVisible(false)}
        quartier={quartierCourant}
        origineGeo={origineGeo}
        positionUtilisateurGeo={positionUtilisateurGeo}
        cibleVue={{ x: vue2D.x, z: vue2D.z }}
        rayonSpherique={vue2D.rayon}
        thetaCamera={vue2D.theta}
        zoomPlan2D={vue2D.zoom}
        onAjusterZoom2D={facteur => {
          etatUrbainRef.current.plan2dZoom = Math.max(0.02, Math.min(4.0, (etatUrbainRef.current.plan2dZoom || 1.0) * facteur));
          synchroniserVue2D();
        }}
        onReinitialiserZoom2D={() => {
          etatUrbainRef.current.plan2dZoom = 1.0;
          synchroniserVue2D();
        }}
        onAjusterToutAfficher={() => {
          const d = etatUrbainRef.current.lastDistrict;
          if (!d) return;
          let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
          const etendre = ([px, pz]) => {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (pz < minZ) minZ = pz;
            if (pz > maxZ) maxZ = pz;
          };
          (d.buildings || []).forEach(b => (b.footprint || []).forEach(etendre));
          (d.roads || []).forEach(r => (r.pts || []).forEach(etendre));
          if (!isFinite(minX) || !isFinite(maxX)) return;
          const span = Math.max(maxX - minX, maxZ - minZ, 40);
          const camZoom = Math.max(0.85, Math.min(2.2, 46 / spheriqueRef.current.radius));
          etatUrbainRef.current.plan2dZoom = Math.max(0.02, Math.min(1.5, 176 / span / (1.85 * camZoom)));
          cibleRef.current.x = (minX + maxX) * 0.5;
          cibleRef.current.z = (minZ + maxZ) * 0.5;
          majCameraDepuisSpherique(true);
        }}
        onDeplacerVue2D={(dx, dz, avecStream = false) => {
          etatUrbainRef.current.isPanning2D = !avecStream;
          cibleRef.current.x += dx;
          cibleRef.current.z += dz;
          majCameraDepuisSpherique(!avecStream);
        }}
        onFinDeplacement2D={() => {
          etatUrbainRef.current.isPanning2D = false;
        }}
        onSelectionnerRue={rue => {
          const etat = etatUrbainRef.current;
          etat.activeStreetName = rue.name;
          const suffixe = etat.activeCommuneName || etat.lastStyleData?.locationStyle || '';
          setRueActive(rue.name);
          setTitreFiche(rue.name);
          setLibelleProjet((suffixe ? `${rue.name}, ${suffixe}` : rue.name).toUpperCase());
          centrerCameraSurPoint(rue.x, rue.z, rue.name);
        }}
      />

      <FicheUrbaine
        visible={ficheVisible}
        onFermer={() => setFicheVisible(false)}
        titreFiche={titreFiche}
        sousTitreFiche={sousTitreFiche}
        rueActive={rueActive}
        communeActive={communeActive}
        styleQuartier={styleQuartier}
        quartier={quartierCourant}
        villesEnCache={villesEnCache}
        onChargerVilleCache={async cle => {
          const { sauvee, libelle } = await chargerVilleCache(cle);
          setRequeteSaisie(libelle);
          lancerScanUrbain(libelle, sauvee?.originGeo || null, false, cle);
        }}
        onExporterVilles={exporterVilles}
        onImporterVilles={importerVilles}
        cleBadgeSelectionnee={cleBadgeSelectionnee}
        onSelectionnerBadge={setCleBadgeSelectionnee}
        onCentrerCamera={centrerCameraSurPoint}
      />

      <BarreRecherche
        requeteSaisie={requeteSaisie}
        onChangerRequete={setRequeteSaisie}
        chargementScan={chargementScan}
        chargementVille={chargementVille}
        onLancerScan={() => {
          const q = requeteSaisie.trim();
          if (!q) {
            afficherToast("Veuillez saisir le nom d'une ville ou d'un boulevard");
            return;
          }
          lancerScanUrbain(q, null, false);
        }}
        onLancerVilleEntiere={() => {
          const q =
            requeteSaisie.trim() ||
            etatUrbainRef.current.activeCommuneName ||
            etatUrbainRef.current.lastStyleData?.locationStyle ||
            'Boulevard Haussmann, Paris';
          if (!requeteSaisie.trim()) setRequeteSaisie(q);
          lancerScanUrbain(q, null, true);
        }}
      />

      <NotificationToast message={toast.message} visible={toast.visible} />

      <EcranChargementVille
        visible={chargementModal.visible}
        statut={chargementModal.statut}
        pourcentage={chargementModal.pourcentage}
        detail={chargementModal.detail}
        nbBatiments={chargementModal.nbBatiments}
        onArreter={() => {
          etatUrbainRef.current.isGeneratingWholeCity = false;
          etatUrbainRef.current.isStreamingChunk = false;
          setChargementModal(prev => ({ ...prev, visible: false }));
          afficherToast('Génération arrêtée');
        }}
      />
    </>
  );
}
