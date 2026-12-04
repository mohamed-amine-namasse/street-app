import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarreRecherche } from './components/BarreRecherche.jsx';
import { BarreSuperieure } from './components/BarreSuperieure.jsx';
import { FicheDetailStation } from './components/FicheDetailStation.jsx';
import { FicheUrbaine } from './components/FicheUrbaine.jsx';
import { NotificationToast } from './components/NotificationToast.jsx';
import { PanneauItineraire } from './components/PanneauItineraire.jsx';
import { PlanCadastral2D } from './components/PlanCadastral2D.jsx';
import { VueSatelliteMapLibre } from './components/VueSatelliteMapLibre.jsx';
import { normaliserTexteRecherche, synchroniserStatsTypologieQuartier } from './constants/typologies.js';
import {
  CENTRE_PARIS,
  chargerStationsOpenDataParis,
  chargerTracesReseauFerreParis,
  estDansParis,
  filtrerTracesReseauParMode,
  obtenirStationsInitialesParis,
  projeterStationsParis
} from './services/transportsParis.js';
import {
  chargerSecteurIndexedDB,
  CLE_DERNIER_SECTEUR,
  sauvegarderSecteurIndexedDB
} from './services/cacheSecteurs.js';
import {
  cacheBlocsOsm,
  creerQuartierVideNeutre,
  estPointDansContourGeo,
  geocoderAdresse,
  geocoderInverseCoords,
  recupererContourCommune,
  recupererQuartierOSM
} from './services/apiUrbaine.js';
import {
  deprojeterLocalVersGeo,
  distanceGeoMetres,
  etiqueterElementsParCommune,
  projeterGeoVersLocal,
  reclasserElementsParCommune,
  trouverCommuneDansPolygones
} from './utils/geometrieGeo.js';

export default function App() {
  const minuteurToastRef = useRef(null);

  // État mutable de la cible géographique et de la vue 2D/satellite
  const cibleRef = useRef({
    x: 0,
    y: 1.5,
    z: 0,
    set(nx, ny, nz) {
      this.x = nx;
      this.y = ny;
      this.z = nz;
    }
  });
  const spheriqueRef = useRef({ radius: 46, theta: 0.45, phi: 0.92 });

  const etatUrbainRef = useRef({
    labelsVisible: true,
    originGeo: { lat: 48.873, lon: 2.332 },
    currentCenterGeo: { lat: 48.873, lon: 2.332 },
    userGeo: null,
    lastDistrict: null,
    loadedCenters: [],
    loadedOsmIds: new Set(),
    isStreamingChunk: false,
    cityGenToken: 0,
    isGeneratingWholeCity: false,
    isCurrentCityComplete: false,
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
  const [libelleProjet, setLibelleProjet] = useState('MÉTRO • RER / TRAIN • TRAM — PARIS');
  const [sousTitreFiche, setSousTitreFiche] = useState('Paris');
  const [rueActive, setRueActive] = useState('Châtelet – Les Halles');
  const [quartierCourant, setQuartierCourant] = useState(null);
  const [origineGeo, setOrigineGeo] = useState(CENTRE_PARIS);
  const [positionUtilisateurGeo, setPositionUtilisateurGeo] = useState(null);
  const [planVisible, setPlanVisible] = useState(false);
  const planVisibleRef = useRef(planVisible);
  useEffect(() => {
    planVisibleRef.current = planVisible;
  }, [planVisible]);
  const [ficheVisible, setFicheVisible] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640);
  const [itineraireVisible, setItineraireVisible] = useState(() => typeof window === 'undefined' || window.innerWidth >= 640);
  const [itineraireActif, setItineraireActif] = useState(null);
  const [lieuSelectionne, setLieuSelectionne] = useState(null);
  const [stationsBrutes, setStationsBrutes] = useState(() => obtenirStationsInitialesParis());
  const [tracesReseau, setTracesReseau] = useState(null);
  const [filtreModeTransport, setFiltreModeTransport] = useState('Tous');
  const [stationSelectionneeId, setStationSelectionneeId] = useState(null);
  const [stationDetailId, setStationDetailId] = useState(null);
  const [demandePointExterne, setDemandePointExterne] = useState(null);
  const [chargementRecherche, setChargementRecherche] = useState(false);
  const [vue2D, setVue2D] = useState({ x: 0, z: 0, rayon: 46, theta: 0.45, zoom: 1.0 });
  const [contourCommuneActif, setContourCommuneActif] = useState(null);
  const [modeRotation, setModeRotation] = useState(false);
  const [reperesVisibles, setReperesVisibles] = useState(true);
  const [apercu3DVisible, setApercu3DVisible] = useState(true);
  const [toast, setToast] = useState({ message: 'Prêt', visible: false });

  // Affiche une notification temporaire
  const afficherToast = useCallback(message => {
    setToast({ message, visible: true });
    clearTimeout(minuteurToastRef.current);
    minuteurToastRef.current = setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 3000);
  }, []);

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
      setSousTitreFiche(polyCommune);
      communeChangee = true;
    } else if (!polyCommune) {
      const geo = deprojeterLocalVersGeo(cible.x, cible.z, etat.originGeo);
      const cle = `${geo.lat.toFixed(4)}_${geo.lon.toFixed(4)}`;
      const enCache = etat.communeLookupCache.get(cle);
      if (enCache && normaliserTexteRecherche(enCache) !== normaliserTexteRecherche(etat.activeCommuneName)) {
        etat.activeCommuneName = enCache;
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
      }
      setLibelleProjet((suffixeVille && libRue ? `${libRue}, ${suffixeVille}` : libRue || suffixeVille).toUpperCase());
    }
  }, []);

  // Fusionne un nouveau bloc dans le quartier courant
  const fusionnerBlocDansQuartier = useCallback(
    nouveauBloc => {
      const etat = etatUrbainRef.current;
      if (!nouveauBloc || !etat.lastDistrict) return;
      const fusionne = etat.lastDistrict;
      fusionne.buildings.push(...(nouveauBloc.buildings || []));
      fusionne.roads.push(...(nouveauBloc.roads || []));
      fusionne.tramTracks.push(...(nouveauBloc.tramTracks || []));
      fusionne.tramStops.push(...(nouveauBloc.tramStops || []));
      fusionne.busStops.push(...(nouveauBloc.busStops || []));
      if (nouveauBloc.trainStations) fusionne.trainStations = (fusionne.trainStations || []).concat(nouveauBloc.trainStations);
      if (nouveauBloc.airports) fusionne.airports = (fusionne.airports || []).concat(nouveauBloc.airports);
      if (nouveauBloc.runways) fusionne.runways = (fusionne.runways || []).concat(nouveauBloc.runways);
      fusionne.trees.push(...(nouveauBloc.trees || []));
      if (nouveauBloc.mountains) fusionne.mountains = (fusionne.mountains || []).concat(nouveauBloc.mountains);
      if (nouveauBloc.ridges) fusionne.ridges = (fusionne.ridges || []).concat(nouveauBloc.ridges);
      if (nouveauBloc.tunnels) fusionne.tunnels = (fusionne.tunnels || []).concat(nouveauBloc.tunnels);
      if (nouveauBloc.waterPolygons) fusionne.waterPolygons = (fusionne.waterPolygons || []).concat(nouveauBloc.waterPolygons);
      if (nouveauBloc.coastlines) fusionne.coastlines = (fusionne.coastlines || []).concat(nouveauBloc.coastlines);
      if (nouveauBloc.communePolygons?.length > 0) {
        fusionne.communePolygons = (fusionne.communePolygons || []).concat(nouveauBloc.communePolygons);
        reclasserElementsParCommune(fusionne, etat.activeCommuneName || etat.lastStyleData?.locationStyle || '');
      }

      synchroniserStatsTypologieQuartier(fusionne);
      setQuartierCourant({ ...fusionne });
      synchroniserVue2D();
    },
    [synchroniserVue2D]
  );

  // Ajoute les lieux collectés (dédupliqués) dans le quartier et les badges
  const ajouterLieuxGoogleDansQuartier = useCallback(
    blocGoogle => {
      const etat = etatUrbainRef.current;
      if (!blocGoogle || !etat.lastDistrict) return;
      const existantsIds = new Set((etat.lastDistrict.buildings || []).map(b => b.id));
      const garesIds = new Set((etat.lastDistrict.trainStations || []).map(g => g.id));
      const tramsIds = new Set((etat.lastDistrict.tramStops || []).map(t => t.id));
      const busIds = new Set((etat.lastDistrict.busStops || []).map(b => b.id));
      const nouveauxBats = (blocGoogle.buildings || []).filter(b => !existantsIds.has(b.id));
      const nouvellesGares = (blocGoogle.trainStations || []).filter(g => !garesIds.has(g.id));
      const nouveauxTrams = (blocGoogle.tramStops || []).filter(t => !tramsIds.has(t.id));
      const nouveauxBus = (blocGoogle.busStops || []).filter(b => !busIds.has(b.id));
      if (
        nouveauxBats.length === 0 &&
        nouvellesGares.length === 0 &&
        nouveauxTrams.length === 0 &&
        nouveauxBus.length === 0
      ) {
        return;
      }
      fusionnerBlocDansQuartier({
        ...blocGoogle,
        buildings: nouveauxBats,
        trainStations: nouvellesGares,
        tramStops: nouveauxTrams,
        busStops: nouveauxBus
      });
    },
    [fusionnerBlocDansQuartier]
  );

  // Charge automatiquement les secteurs adjacents lors du déplacement libre
  const streamerBlocAdjacent = useCallback(async () => {
    const etat = etatUrbainRef.current;
    if (etat.isPanning2D || etat.isStreamingChunk || etat.isGeneratingWholeCity || !etat.lastDistrict || etat.loadedCenters.length === 0) {
      return;
    }

    const cible = cibleRef.current;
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
      }
    } catch {
      /* erreur réseau ignorée lors du streaming */
    } finally {
      setTimeout(() => {
        if (jetonStream === etat.cityGenToken) etat.isStreamingChunk = false;
      }, 900);
    }
  }, [fusionnerBlocDansQuartier]);

  // Synchronise la vue 2D et déclenche le streaming de secteur adjacent
  const majCameraDepuisSpherique = useCallback(
    (ignorerStream = false) => {
      const sph = spheriqueRef.current;
      sph.phi = Math.max(0.22, Math.min(1.42, sph.phi));
      sph.radius = Math.max(14, Math.min(240, sph.radius));
      synchroniserVue2D();
      if (!ignorerStream && !etatUrbainRef.current.isPanning2D && planVisibleRef.current) {
        streamerBlocAdjacent();
      }
    },
    [streamerBlocAdjacent, synchroniserVue2D]
  );

  // Restaure un secteur déjà sauvegardé dans IndexedDB sans relancer les APIs
  const restaurerSecteurDepuisCache = useCallback(
    cache => {
      if (!cache || !cache.originGeo || !cache.district) return false;
      const etat = etatUrbainRef.current;
      cacheBlocsOsm.clear();
      etat.originGeo = cache.originGeo;
      etat.currentCenterGeo = cache.originGeo;
      etat.loadedCenters = Array.isArray(cache.loadedCenters) && cache.loadedCenters.length > 0 ? cache.loadedCenters : [{ x: 0, z: 0 }];
      etat.loadedOsmIds = new Set(Array.isArray(cache.loadedOsmIds) ? cache.loadedOsmIds : []);
      etat.isCurrentCityComplete = false;
      etat.isStreamingChunk = false;
      etat.activeCommuneName = cache.communeName || 'Paris';
      etat.activeStreetName = cache.streetName || cache.requete || 'Paris';
      etat.lastDistrict = cache.district;
      etat.lastStyleData = cache.styleData || {};

      synchroniserStatsTypologieQuartier(cache.district);
      setOrigineGeo(cache.originGeo);
      setQuartierCourant({ ...cache.district });
      setSousTitreFiche(etat.activeCommuneName);
      setRueActive(etat.activeStreetName);
      setLibelleProjet((cache.libelleProjet || 'MÉTRO • RER / TRAIN • TRAM — PARIS').toUpperCase());

      cibleRef.current.set(0, 1.5, 0);
      spheriqueRef.current = { radius: 46, theta: 0.45, phi: 0.92 };
      majCameraDepuisSpherique(true);
      return true;
    },
    [majCameraDepuisSpherique]
  );

  // Initialise le fond de rues/bâtiments de Paris en arrière-plan (IndexedDB ou OSM initial)
  const initialiserSecteurParis = useCallback(async () => {
    const etat = etatUrbainRef.current;
    const requeteInit = 'Boulevard Haussmann, Paris';
    const enCache = await chargerSecteurIndexedDB(CLE_DERNIER_SECTEUR);
    if (enCache && estDansParis(enCache.originGeo?.lat, enCache.originGeo?.lon)) {
      if (restaurerSecteurDepuisCache(enCache)) return;
    }

    try {
      const geo = await geocoderAdresse(requeteInit);
      const refGeo = geo && estDansParis(geo.lat, geo.lon) ? geo : { ...CENTRE_PARIS, street: 'Boulevard Haussmann', city: 'Paris', label: 'Paris' };
      etat.originGeo = { lat: refGeo.lat, lon: refGeo.lon };
      etat.currentCenterGeo = { lat: refGeo.lat, lon: refGeo.lon };
      etat.loadedCenters = [{ x: 0, z: 0 }];
      etat.loadedOsmIds = new Set();
      etat.activeCommuneName = refGeo.city || 'Paris';
      etat.activeStreetName = refGeo.street || 'Paris';
      setOrigineGeo({ lat: refGeo.lat, lon: refGeo.lon });
      setSousTitreFiche(etat.activeCommuneName);
      setRueActive(etat.activeStreetName);

      const quartier = creerQuartierVideNeutre(etat.activeStreetName);
      etiqueterElementsParCommune(quartier, etat.activeCommuneName, quartier.communePolygons);
      synchroniserStatsTypologieQuartier(quartier);
      etat.lastDistrict = quartier;
      setQuartierCourant({ ...quartier });

      await sauvegarderSecteurIndexedDB(requeteInit, {
        originGeo: etat.originGeo,
        district: quartier,
        styleData: {},
        loadedCenters: etat.loadedCenters,
        loadedOsmIds: etat.loadedOsmIds,
        communeName: etat.activeCommuneName,
        streetName: etat.activeStreetName,
        libelleProjet: 'MÉTRO • RER / TRAIN • TRAM — PARIS'
      });
    } catch {
      /* le réseau de transport reste disponible même sans fond OSM */
    }
  }, [restaurerSecteurDepuisCache]);

  // Centre la caméra sur des coordonnées GPS validées et met à jour l'en-tête actif
  const centrerSurLieuGeo = useCallback(
    (lat, lon, nomLieu, commune = 'Île-de-France') => {
      if (!estDansParis(lat, lon)) {
        afficherToast("🗼 Carte limitée à l'Île-de-France");
        return false;
      }
      const orig = etatUrbainRef.current.originGeo || CENTRE_PARIS;
      const [nx, nz] = projeterGeoVersLocal(lat, lon, orig);
      cibleRef.current.set(nx, 1.5, nz);
      spheriqueRef.current.radius = 36;
      majCameraDepuisSpherique();

      etatUrbainRef.current.activeStreetName = nomLieu;
      etatUrbainRef.current.activeCommuneName = commune;
      setRueActive(nomLieu);
      setSousTitreFiche(commune);
      setLibelleProjet(`${nomLieu}, ${commune}`.toUpperCase());
      afficherToast(`📍 ${nomLieu}`);
      return true;
    },
    [afficherToast, majCameraDepuisSpherique]
  );

  // Recherche une station/gare ou une rue d'Île-de-France et y déplace la caméra
  const rechercherAdresseParis = useCallback(
    async (requete, catalogueStations = []) => {
      const q = (requete || '').trim();
      if (!q) {
        afficherToast('Veuillez saisir une station, une gare ou une rue');
        return;
      }
      const qNorm = normaliserTexteRecherche(q);
      const stationTrouvee = catalogueStations.find(st => normaliserTexteRecherche(st.nom).includes(qNorm));
      if (stationTrouvee) {
        setStationSelectionneeId(stationTrouvee.id);
        setStationDetailId(stationTrouvee.id);
        cibleRef.current.set(stationTrouvee.x, 1.5, stationTrouvee.z);
        spheriqueRef.current.radius = 34;
        majCameraDepuisSpherique();
        setRueActive(stationTrouvee.nom);
        setLibelleProjet(`${stationTrouvee.nom} • ${stationTrouvee.resumeLignes}`.toUpperCase());
        afficherToast(`${stationTrouvee.icone} ${stationTrouvee.nom} (${stationTrouvee.resumeLignes})`);
        return;
      }

      setChargementRecherche(true);
      try {
        const geo = await geocoderAdresse(q);
        if (!geo) {
          afficherToast(`⚠️ Lieu introuvable en Île-de-France : "${q}"`);
          return;
        }
        centrerSurLieuGeo(geo.lat, geo.lon, geo.street || q, geo.city || 'Île-de-France');
      } finally {
        setChargementRecherche(false);
      }
    },
    [afficherToast, centrerSurLieuGeo, majCameraDepuisSpherique]
  );

  // Centre la caméra et met à jour la flèche 2D sur le lieu ou la station sélectionné(e)
  const centrerCameraSurPoint = useCallback(
    (x, z, titre, details = null) => {
      cibleRef.current.set(x, 1.5, z);
      spheriqueRef.current.radius = Math.min(spheriqueRef.current.radius, 34);
      majCameraDepuisSpherique();
      if (etatUrbainRef.current.originGeo) {
        const orig = etatUrbainRef.current.originGeo;
        const geo = deprojeterLocalVersGeo(x, z, orig);
        const footprintGeo = Array.isArray(details?.footprint)
          ? details.footprint.map(([px, pz]) => {
            const pt = deprojeterLocalVersGeo(px, pz, orig);
            return [pt.lon, pt.lat];
          })
          : null;
        setLieuSelectionne({
          lat: geo.lat,
          lon: geo.lon,
          nom: titre || '',
          footprintGeo,
          hauteur: details?.height || 18,
          horodatage: Date.now()
        });
        if (details?.stationId) {
          setStationSelectionneeId(details.stationId);
        }
      }
      if (titre) afficherToast(`📍 ${titre}`);
    },
    [afficherToast, majCameraDepuisSpherique]
  );

  // Chargement initial : secteur Paris + Open Data Île-de-France Mobilités (stations, bus et tracés ferrés)
  useEffect(() => {
    initialiserSecteurParis();
    let annule = false;
    chargerStationsOpenDataParis().then(liste => {
      if (!annule && Array.isArray(liste) && liste.length > 0) {
        setStationsBrutes(liste);
      }
    });
    chargerTracesReseauFerreParis().then(collection => {
      if (!annule && collection?.features?.length > 0) {
        setTracesReseau(collection);
      }
    });
    return () => {
      annule = true;
    };
  }, [initialiserSecteurParis]);

  // Géolocalisation GPS de l'utilisateur dans Paris
  const localiserUtilisateur = () => {
    if (!navigator.geolocation) {
      afficherToast('Géolocalisation non supportée par ce navigateur');
      return;
    }
    afficherToast('Recherche de votre position GPS...');
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        if (!estDansParis(lat, lon)) {
          afficherToast('🗼 Position détectée hors de Paris intra-muros');
          return;
        }
        const etat = etatUrbainRef.current;
        etat.userGeo = { lat, lon, accuracy: pos.coords.accuracy };
        setPositionUtilisateurGeo({ lat, lon });

        const [ux, uz] = projeterGeoVersLocal(lat, lon, etat.originGeo);
        cibleRef.current.set(ux, 1.5, uz);
        spheriqueRef.current.radius = 34;
        majCameraDepuisSpherique();
        afficherToast('📍 Vous êtes localisé dans Paris');
      },
      () => afficherToast('Autorisez la localisation GPS dans votre navigateur'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const stationsToutes = projeterStationsParis(stationsBrutes, origineGeo, 'Tous');
  const stationsFiltrees = projeterStationsParis(stationsBrutes, origineGeo, filtreModeTransport);
  // Quand un itinéraire est actif, masque les gares non liées au trajet
  const stationsAffichees = useMemo(() => {
    if (!itineraireActif) return stationsFiltrees;
    const idsLies = new Set(itineraireActif.stationsLieesIds || []);
    [itineraireActif.depart?.id, itineraireActif.arrivee?.id].forEach(id => {
      if (typeof id === 'string' && id.startsWith('station-')) {
        idsLies.add(id.slice('station-'.length));
      }
    });
    return stationsToutes.filter(st => idsLies.has(st.id));
  }, [itineraireActif, stationsFiltrees, stationsToutes]);

  // Met à jour le polygone de la commune active selon la position de la caméra
  useEffect(() => {
    const centreActuel = deprojeterLocalVersGeo(vue2D.x, vue2D.z, origineGeo);
    if (contourCommuneActif?.geometry && estPointDansContourGeo(centreActuel.lat, centreActuel.lon, contourCommuneActif.geometry)) {
      return;
    }
    let annule = false;
    const minuteur = setTimeout(async () => {
      const contour = await recupererContourCommune(centreActuel.lat, centreActuel.lon);
      if (!annule && contour?.geometry) {
        setContourCommuneActif(contour);
        if (contour.nom) {
          etatUrbainRef.current.activeCommuneName = contour.nom;
          setSousTitreFiche(contour.nom);
        }
      }
    }, 220);
    return () => {
      annule = true;
      clearTimeout(minuteur);
    };
  }, [vue2D.x, vue2D.z, origineGeo, contourCommuneActif]);

  // Sans itinéraire actif, affiche dans la fiche de droite uniquement les stations de la même commune
  const stationsSecteurFiche = useMemo(() => {
    if (itineraireActif) return stationsAffichees;
    const centreActuel = deprojeterLocalVersGeo(vue2D.x, vue2D.z, origineGeo);
    const listeBase = contourCommuneActif?.geometry
      ? stationsFiltrees.filter(st => estPointDansContourGeo(st.lat, st.lon, contourCommuneActif.geometry))
      : stationsFiltrees.filter(st => distanceGeoMetres(centreActuel, { lat: st.lat, lon: st.lon }) <= 2500);
    return listeBase
      .map(st => ({
        ...st,
        distanceMetres: Math.round(distanceGeoMetres(centreActuel, { lat: st.lat, lon: st.lon }))
      }))
      .sort((a, b) => a.distanceMetres - b.distanceMetres);
  }, [itineraireActif, stationsAffichees, stationsFiltrees, contourCommuneActif, vue2D.x, vue2D.z, origineGeo]);
  const tracesFiltrees = filtrerTracesReseauParMode(tracesReseau, filtreModeTransport);
  const stationDetail =
    stationsFiltrees.find(st => st.id === stationDetailId) ||
    stationsToutes.find(st => st.id === stationDetailId) ||
    null;

  const ouvrirStation = st => {
    setStationSelectionneeId(st.id);
    setStationDetailId(st.id);
    centrerCameraSurPoint(st.x, st.z, `${st.nom} (${st.resumeLignes})`, {
      footprint: st.footprint,
      height: st.height,
      stationId: st.id
    });
  };

  // Centre la caméra sur une suggestion GPS ou station choisie dans la barre de recherche
  const selectionnerSuggestionRecherche = suggestion => {
    if (!suggestion) return;
    if (typeof suggestion.id === 'string' && suggestion.id.startsWith('station-')) {
      const stationTrouvee = stationsToutes.find(st => `station-${st.id}` === suggestion.id);
      if (stationTrouvee) {
        ouvrirStation(stationTrouvee);
        return;
      }
    }
    if (!Number.isFinite(suggestion.lat) || !Number.isFinite(suggestion.lon)) return;
    centrerSurLieuGeo(suggestion.lat, suggestion.lon, suggestion.libelle || 'Île-de-France');
  };

  const envoyerStationVersItineraire = (st, cible) => {
    setStationDetailId(null);
    setPlanVisible(false);
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setFicheVisible(false);
    }
    setItineraireVisible(true);
    setDemandePointExterne({
      cible,
      point: {
        id: `station-${st.id}`,
        libelle: st.nom,
        lat: st.lat,
        lon: st.lon
      },
      horodatage: Date.now()
    });
  };

  return (
    <>
      {/* Vue 3D Plein Écran (MapLibre GL + Bitruvius + Réseau IDFM) */}
      <main aria-label="Carte 3D des transports de Paris">
        <VueSatelliteMapLibre
          origineGeo={origineGeo}
          cibleVue={{ x: vue2D.x, z: vue2D.z }}
          positionUtilisateurGeo={positionUtilisateurGeo}
          onDeplacerCarte={(lat, lon, bearingDeg) => {
            const etat = etatUrbainRef.current;
            if (!etat.originGeo) return;
            const [nx, nz] = projeterGeoVersLocal(lat, lon, etat.originGeo);
            cibleRef.current.set(nx, 1.5, nz);
            if (typeof bearingDeg === 'number' && !isNaN(bearingDeg)) {
              spheriqueRef.current.theta = (-bearingDeg * Math.PI) / 180;
            }
            majCameraDepuisSpherique();
          }}
          onAjouterLieuxGoogle={ajouterLieuxGoogleDansQuartier}
          onToast={afficherToast}
          quartier={quartierCourant}
          itineraireActif={itineraireActif}
          tracesReseau={tracesFiltrees}
          stationsTransport={stationsAffichees}
          stationSelectionneeId={stationSelectionneeId}
          onSelectionnerStation={ouvrirStation}
          modeRotation={modeRotation}
          reperesVisibles={reperesVisibles}
          apercu3DVisible={apercu3DVisible}
        />
      </main>

      <BarreSuperieure
        libelleProjet={libelleProjet}
        planVisible={planVisible}
        ficheVisible={ficheVisible}
        itineraireVisible={itineraireVisible}
        modeRotation={modeRotation}
        onBasculerRotation={() => setModeRotation(v => !v)}
        reperesVisibles={reperesVisibles}
        onBasculerReperes={() => setReperesVisibles(v => !v)}
        apercu3DVisible={apercu3DVisible}
        onBasculerApercu3D={() => setApercu3DVisible(v => !v)}
        onLocaliser={localiserUtilisateur}
        onRecentrer={() => {
          cibleRef.current.set(0, 1.5, 0);
          spheriqueRef.current.radius = 46;
          spheriqueRef.current.theta = 0.45;
          spheriqueRef.current.phi = 0.92;
          majCameraDepuisSpherique();
          afficherToast('Vue recentrée sur Paris');
        }}
        onBasculerPlan={() => {
          setPlanVisible(v => {
            const prochain = !v;
            if (prochain) {
              setItineraireVisible(false);
              if (window.innerWidth < 640) setFicheVisible(false);
            }
            return prochain;
          });
        }}
        onBasculerItineraire={() => {
          setItineraireVisible(v => {
            const prochain = !v;
            if (prochain) {
              setPlanVisible(false);
              if (window.innerWidth < 640) setFicheVisible(false);
            }
            return prochain;
          });
        }}
        onBasculerFiche={() => {
          setFicheVisible(v => {
            const prochain = !v;
            if (prochain && window.innerWidth < 640) {
              setPlanVisible(false);
              setItineraireVisible(false);
            }
            return prochain;
          });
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
          etatUrbainRef.current.plan2dZoom = Math.max(0.002, Math.min(8.0, (etatUrbainRef.current.plan2dZoom || 1.0) * facteur));
          synchroniserVue2D();
        }}
        onReinitialiserZoom2D={() => {
          etatUrbainRef.current.plan2dZoom = 1.0;
          synchroniserVue2D();
        }}
        onAjusterToutAfficher={() => {
          const pts = stationsFiltrees.map(s => [s.x, s.z]);
          if (pts.length === 0) return;
          let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
          pts.forEach(([px, pz]) => {
            if (px < minX) minX = px;
            if (px > maxX) maxX = px;
            if (pz < minZ) minZ = pz;
            if (pz > maxZ) maxZ = pz;
          });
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
          const suffixe = etat.activeCommuneName || 'Paris';
          setRueActive(rue.name);
          setLibelleProjet(`${rue.name}, ${suffixe}`.toUpperCase());
          centrerCameraSurPoint(rue.x, rue.z, rue.name);
        }}
        itineraireActif={itineraireActif}
        tracesReseau={tracesFiltrees}
        lieuSelectionne={lieuSelectionne}
        stationsTransport={reperesVisibles ? stationsAffichees : []}
        onSelectionnerStation={ouvrirStation}
      />

      <PanneauItineraire
        visible={itineraireVisible}
        origineGeo={origineGeo}
        positionUtilisateurGeo={positionUtilisateurGeo}
        stations={stationsToutes}
        demandePointExterne={demandePointExterne}
        itineraireActif={itineraireActif}
        onDefinirItineraire={setItineraireActif}
        onCentrerGeo={coords => {
          if (!coords || !etatUrbainRef.current.originGeo) return;
          const [nx, nz] = projeterGeoVersLocal(coords.lat, coords.lon, etatUrbainRef.current.originGeo);
          cibleRef.current.set(nx, 1.5, nz);
          majCameraDepuisSpherique(true);
        }}
        onFermer={() => setItineraireVisible(false)}
        onToast={afficherToast}
      />

      <FicheUrbaine
        visible={ficheVisible}
        onFermer={() => setFicheVisible(false)}
        sousTitreFiche={sousTitreFiche}
        rueActive={rueActive}
        stationsTransport={stationsSecteurFiche}
        stationSelectionneeId={stationSelectionneeId}
        filtreModeTransport={filtreModeTransport}
        onChangerFiltreMode={setFiltreModeTransport}
        onSelectionnerStation={ouvrirStation}
      />

      <BarreRecherche
        requeteSaisie={requeteSaisie}
        onChangerRequete={setRequeteSaisie}
        chargementRecherche={chargementRecherche}
        onRechercherParis={() => rechercherAdresseParis(requeteSaisie, stationsFiltrees.length > 0 ? stationsFiltrees : stationsToutes)}
        origineGeo={origineGeo}
        stations={stationsToutes}
        onSelectionnerSuggestion={selectionnerSuggestionRecherche}
      />

      {stationDetail && (
        <FicheDetailStation
          key={stationDetail.id}
          station={stationDetail}
          onFermer={() => setStationDetailId(null)}
          onPartirIci={st => envoyerStationVersItineraire(st, 'depart')}
          onAllerIci={st => envoyerStationVersItineraire(st, 'arrivee')}
        />
      )}

      <NotificationToast message={toast.message} visible={toast.visible} />
    </>
  );
}
