import { useEffect, useMemo, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { getVectorDrape, prepareMapLibre, resolveSource, Tiles3DMeshLayer } from '@bitruvius/sdk-maplibre';
import { BORNES_PARIS } from '../services/transportsParis.js';
import { recupererLieuxGooglePlaces } from '../services/apiUrbaine.js';
import {
  assurerCouchesItineraire,
  assurerCouchesReseauFerre,
  mettreAJourItineraireSurCarte,
  mettreAJourReseauFerreSurCarte,
  nettoyerStyleOpenFreeMap
} from '../utils/carteItineraire.js';
import { deprojeterLocalVersGeo } from '../utils/geometrieGeo.js';

const ENV_CESIUM_TOKEN = (import.meta.env.VITE_CESIUM_ION_TOKEN || '').trim();
const ENV_CESIUM_ASSET_ID = (import.meta.env.VITE_CESIUM_ASSET_ID || '2275207').trim();
const ENV_GOOGLE_MAP_TILES_KEY = (import.meta.env.VITE_GOOGLE_MAP_TILES_KEY || '').trim();
const ENV_GOOGLE_PLACES_KEY = (import.meta.env.VITE_GOOGLE_PLACES_KEY || '').trim();
const ENV_BITRUVIUS_TILESET_URL = (import.meta.env.VITE_BITRUVIUS_TILESET_URL || '').trim();
const STYLE_CARTE_OPENFREEMAP = 'https://tiles.openfreemap.org/styles/liberty';

// Vue 3D propulsée par MapLibre GL JS + Cesium ion / Bitruvius SDK (@bitruvius/sdk-maplibre)
export function VueSatelliteMapLibre({
  origineGeo,
  cibleVue,
  positionUtilisateurGeo,
  onDeplacerCarte,
  onAjouterLieuxGoogle,
  onToast,
  quartier = null,
  itineraireActif = null,
  tracesReseau = null,
  stationsTransport = [],
  stationSelectionneeId = null,
  onSelectionnerStation,
  modeRotation = false,
  reperesVisibles = true,
  apercu3DVisible = true
}) {
  const conteneurRef = useRef(null);
  const carteRef = useRef(null);
  const modeRotationRef = useRef(modeRotation);
  const apercu3DVisibleRef = useRef(apercu3DVisible);
  const marqueurGpsRef = useRef(null);
  const marqueursStationsRef = useRef([]);
  const boutonsStationsRef = useRef(new Map());
  const stationSelectionneeIdRef = useRef(stationSelectionneeId);
  const onSelectionnerStationRef = useRef(onSelectionnerStation);
  useEffect(() => {
    onSelectionnerStationRef.current = onSelectionnerStation;
  }, [onSelectionnerStation]);
  useEffect(() => {
    stationSelectionneeIdRef.current = stationSelectionneeId;
  }, [stationSelectionneeId]);
  const marqueursItineraireRef = useRef({ depart: null, arrivee: null });
  const itineraireActifRef = useRef(itineraireActif);
  const tracesReseauRef = useRef(tracesReseau);
  const coucheBitruviusRef = useRef(null);
  const cartePreteRef = useRef(false);
  const deplacementInterneRef = useRef(false);
  const derniereCibleEnvoyeRef = useRef({ lat: 48.873, lon: 2.332 });
  const onDeplacerCarteRef = useRef(onDeplacerCarte);

  useEffect(() => {
    onDeplacerCarteRef.current = onDeplacerCarte;
  }, [onDeplacerCarte]);

  const geoCentre = useMemo(() => {
    if (!origineGeo) return { lat: 48.873, lon: 2.332 };
    if (cibleVue && (cibleVue.x !== 0 || cibleVue.z !== 0)) {
      return deprojeterLocalVersGeo(cibleVue.x, cibleVue.z, origineGeo);
    }
    return origineGeo;
  }, [origineGeo, cibleVue]);

  // Extrait jusqu'à 18 boulevards, avenues et rues nommés autour de la caméra (affichés si 3D Tiles couvre la carte)
  const ruesNommees3D = useMemo(() => {
    if (!quartier || !Array.isArray(quartier.roads) || !origineGeo) return [];
    const cx = cibleVue?.x || 0;
    const cz = cibleVue?.z || 0;
    const parNom = new Map();
    for (let i = 0; i < quartier.roads.length; i++) {
      const r = quartier.roads[i];
      const nom = String(r?.name || '').trim();
      if (!nom || nom.length < 3 || !Array.isArray(r.pts) || r.pts.length < 2) continue;
      const mid = r.pts[Math.floor(r.pts.length / 2)];
      if (!Array.isArray(mid) || mid.length < 2) continue;
      const dist = Math.hypot(mid[0] - cx, mid[1] - cz);
      if (dist > 360) continue;
      const cle = nom.toLowerCase();
      const existant = parNom.get(cle);
      if (!existant || dist < existant.dist) {
        const geo = deprojeterLocalVersGeo(mid[0], mid[1], origineGeo);
        parNom.set(cle, {
          id: `rue-3d-${cle}`,
          label: nom,
          lat: geo.lat,
          lon: geo.lon,
          isMain: Boolean(r.isMain),
          dist
        });
      }
    }
    return Array.from(parNom.values())
      .sort((a, b) => (a.isMain === b.isMain ? a.dist - b.dist : a.isMain ? -1 : 1))
      .slice(0, 18);
  }, [quartier, origineGeo, cibleVue]);

  // Initialisation de la carte MapLibre GL JS (vue 3D + repères + Cesium ion)
  useEffect(() => {
    if (!conteneurRef.current) return;
    let annule = false;

    const demarrerCarte = async () => {
      await prepareMapLibre(maplibregl, { workerUrl: maplibreWorkerUrl });
      if (annule || !conteneurRef.current) return;

      const carte = new maplibregl.Map({
        container: conteneurRef.current,
        style: STYLE_CARTE_OPENFREEMAP,
        transformStyle: nettoyerStyleOpenFreeMap,
        center: [geoCentre.lon, geoCentre.lat],
        zoom: 16.2,
        minZoom: 11.5,
        maxBounds: BORNES_PARIS,
        pitch: 55,
        bearing: -15,
        minPitch: 0,
        maxPitch: 60,
        renderWorldCopies: false,
        canvasContextAttributes: { antialias: true }
      });

      let repliOpenFreeMapFait = false;
      carte.on('error', e => {
        if (!repliOpenFreeMapFait && !cartePreteRef.current && e?.error) {
          repliOpenFreeMapFait = true;
          carte.setStyle('https://tiles.openfreemap.org/styles/liberty');
        }
      });

      carte.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

      // Synchronise le déplacement utilisateur sur MapLibre avec App.jsx (voie survolée, Plan 2D, streaming OSM)
      carte.on('moveend', () => {
        if (deplacementInterneRef.current) {
          deplacementInterneRef.current = false;
          return;
        }
        const c = carte.getCenter();
        derniereCibleEnvoyeRef.current = { lat: c.lat, lon: c.lng };
        if (onDeplacerCarteRef.current) {
          onDeplacerCarteRef.current(c.lat, c.lng, carte.getBearing());
        }
      });

      carte.on('style.load', () => {
        if (annule) return;
        cartePreteRef.current = true;
        // Garde les noms de boulevards/rues style Google Maps et masque les icônes POI superflues
        (carte.getStyle()?.layers || []).forEach(l => {
          if (l.type === 'symbol' && /poi/i.test(l.id)) {
            carte.setLayoutProperty(l.id, 'visibility', 'none');
          }
        });

        assurerCouchesReseauFerre(carte);
        mettreAJourReseauFerreSurCarte(carte, tracesReseauRef.current);
        assurerCouchesItineraire(carte);
        mettreAJourItineraireSurCarte(carte, itineraireActifRef.current, marqueursItineraireRef, {
          recadrer: false,
          padding: 90
        });

        const urlInit = ENV_GOOGLE_MAP_TILES_KEY
          ? `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(ENV_GOOGLE_MAP_TILES_KEY)}`
          : ENV_BITRUVIUS_TILESET_URL;
        if (apercu3DVisibleRef.current && (ENV_CESIUM_TOKEN || urlInit)) {
          chargerCoucheBitruvius(carte, {
            urlTileset: urlInit,
            tokenCesium: ENV_CESIUM_TOKEN,
            assetIdCesium: ENV_CESIUM_ASSET_ID || '2275207',
            centre: derniereCibleEnvoyeRef.current
          });
        } else if (!apercu3DVisibleRef.current) {
          basculerExtrusionsStyle(carte, false);
        }
      });

      carteRef.current = carte;
    };

    demarrerCarte();

    const marqueursItin = marqueursItineraireRef.current;

    return () => {
      annule = true;
      cartePreteRef.current = false;
      coucheBitruviusRef.current = null;
      if (marqueurGpsRef.current) {
        marqueurGpsRef.current.remove();
        marqueurGpsRef.current = null;
      }
      marqueursStationsRef.current.forEach(m => m.remove());
      marqueursStationsRef.current = [];
      if (marqueursItin.depart) {
        marqueursItin.depart.remove();
        marqueursItin.depart = null;
      }
      if (marqueursItin.arrivee) {
        marqueursItin.arrivee.remove();
        marqueursItin.arrivee = null;
      }
      if (carteRef.current) {
        carteRef.current.remove();
        carteRef.current = null;
      }
    };
    // Initialisation unique au montage du composant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const basculerExtrusionsStyle = (carte, visible) => {
    const couches = carte.getStyle()?.layers || [];
    couches.forEach(l => {
      if (l.type === 'fill-extrusion') {
        carte.setLayoutProperty(l.id, 'visibility', visible ? 'visible' : 'none');
      }
    });
  };

  const chargerCoucheBitruvius = async (carte, config) => {
    if (!carte || !cartePreteRef.current || !apercu3DVisibleRef.current) return;
    if (coucheBitruviusRef.current && carte.getLayer('bitruvius-3d-tiles')) {
      carte.removeLayer('bitruvius-3d-tiles');
      coucheBitruviusRef.current = null;
    }

    const { urlTileset = '', tokenCesium = '', assetIdCesium = '2275207', centre = geoCentre } = config || {};
    if (!tokenCesium && !urlTileset) {
      return;
    }

    try {
      let couche;
      if (tokenCesium) {
        const assetNum = parseInt(assetIdCesium, 10) || 2275207;
        const src = await resolveSource(assetNum, tokenCesium);
        if (!cartePreteRef.current) return;
        couche = new Tiles3DMeshLayer({
          id: 'bitruvius-3d-tiles',
          url: src.tilesetUrl,
          json: src.json,
          baseUrl: src.baseUrl,
          requestInit: src.requestInit,
          queryParams: src.queryParams,
          groundSurface: assetNum === 2275207,
          maxScreenSpaceError: 4,
          anchor: { lng: centre.lon, lat: centre.lat }
        });
        if (onToast) {
          onToast(
            assetNum === 2275207
              ? '🌍 Cesium ion (Google 3D Tiles) activé'
              : `🏙️ Cesium ion 3D (Asset #${assetNum}) activé`
          );
        }
      } else {
        couche = new Tiles3DMeshLayer({
          id: 'bitruvius-3d-tiles',
          url: urlTileset,
          groundSurface: true,
          maxScreenSpaceError: 4,
          anchor: { lng: centre.lon, lat: centre.lat }
        });
        if (onToast) onToast('🛰️ Couche 3D Tiles activée');
      }

      const avantCouche = carte.getLayer('itineraire-contour') ? 'itineraire-contour' : undefined;
      carte.addLayer(couche, avantCouche);
      coucheBitruviusRef.current = couche;
      basculerExtrusionsStyle(carte, false);
    } catch (err) {
      console.error('[Cesium / Bitruvius]', err);
      if (onToast) onToast(`⚠️ Erreur Cesium / 3D Tiles : ${err?.message || 'token ou asset invalide'}`);
    }
  };

  // Synchronise la caméra MapLibre lors d'un changement externe (recherche, clic badge, Plan 2D, GPS)
  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !geoCentre) return;
    const distDeg = Math.hypot(
      geoCentre.lat - derniereCibleEnvoyeRef.current.lat,
      geoCentre.lon - derniereCibleEnvoyeRef.current.lon
    );
    if (distDeg < 0.00004) return;
    derniereCibleEnvoyeRef.current = { lat: geoCentre.lat, lon: geoCentre.lon };
    deplacementInterneRef.current = true;
    carte.flyTo({
      center: [geoCentre.lon, geoCentre.lat],
      zoom: Math.max(carte.getZoom(), 16.2),
      pitch: apercu3DVisibleRef.current ? 55 : 0,
      duration: 850,
      essential: true
    });
  }, [geoCentre]);

  // Bascule l'affichage de l'aperçu 3D (Google 3D Tiles + bâtiments extrudés)
  useEffect(() => {
    apercu3DVisibleRef.current = apercu3DVisible;
    const carte = carteRef.current;
    if (!carte || !cartePreteRef.current) return;

    if (!apercu3DVisible) {
      if (carte.getLayer('bitruvius-3d-tiles')) {
        carte.removeLayer('bitruvius-3d-tiles');
        coucheBitruviusRef.current = null;
      }
      basculerExtrusionsStyle(carte, false);
      carte.easeTo({ pitch: 0, duration: 350 });
      return;
    }

    basculerExtrusionsStyle(carte, true);
    carte.easeTo({ pitch: 55, duration: 350 });
    const urlInit = ENV_GOOGLE_MAP_TILES_KEY
      ? `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(ENV_GOOGLE_MAP_TILES_KEY)}`
      : ENV_BITRUVIUS_TILESET_URL;
    if ((ENV_CESIUM_TOKEN || urlInit) && !carte.getLayer('bitruvius-3d-tiles')) {
      chargerCoucheBitruvius(carte, {
        urlTileset: urlInit,
        tokenCesium: ENV_CESIUM_TOKEN,
        assetIdCesium: ENV_CESIUM_ASSET_ID || '2275207',
        centre: derniereCibleEnvoyeRef.current
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apercu3DVisible]);

  // Met à jour le tracé des lignes ferrées (Métro / RER / Tram) sur la vue 3D
  useEffect(() => {
    tracesReseauRef.current = tracesReseau;
    const carte = carteRef.current;
    if (!carte || !cartePreteRef.current) return;
    mettreAJourReseauFerreSurCarte(carte, tracesReseau);
    getVectorDrape(carte)?.refresh();
  }, [tracesReseau]);

  // Affiche les pastilles des stations + les noms de boulevards/rues en 3D (si 3D Tiles actif)
  useEffect(() => {
    const carte = carteRef.current;
    marqueursStationsRef.current.forEach(m => m.remove());
    marqueursStationsRef.current = [];
    const aStations = Array.isArray(stationsTransport) && stationsTransport.length > 0;
    const aRues = Array.isArray(ruesNommees3D) && ruesNommees3D.length > 0;
    if (!carte || !cartePreteRef.current || !reperesVisibles || (!aStations && !aRues)) return;

    const idCouche = 'stations-3d-projecteur';
    if (carte.getLayer(idCouche)) {
      carte.removeLayer(idCouche);
    }

    const conteneurOverlay = document.createElement('div');
    conteneurOverlay.style.cssText = 'position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden;';
    carte.getCanvasContainer().appendChild(conteneurOverlay);
    boutonsStationsRef.current.clear();

    const elementsStations = (stationsTransport || []).map(station => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', `${station.nom}, ${station.resumeLignes || station.modePrincipal}`);
      const estSel = station.id === stationSelectionneeIdRef.current;
      btn.className = estSel ? 'offre-clignotante' : '';
      btn.dataset.couleur = station.couleurPrincipale || '#3b82f6';
      btn.style.cssText = [
        'position:absolute',
        'left:0',
        'top:0',
        `z-index:${estSel ? '10' : '2'}`,
        'pointer-events:auto',
        'display:none',
        'padding:3px 8px',
        'border-radius:9999px',
        `background:${estSel ? '#fbbf24' : 'rgba(15,23,42,0.92)'}`,
        `color:${estSel ? '#0f172a' : '#f8fafc'}`,
        `border:2px solid ${estSel ? '#ffffff' : station.couleurPrincipale || '#38bdf8'}`,
        'font-family:"JetBrains Mono",monospace',
        'font-size:10.5px',
        'font-weight:700',
        'box-shadow:0 4px 12px rgba(0,0,0,0.5)',
        'cursor:pointer',
        'white-space:nowrap',
        'will-change:transform'
      ].join(';');
      btn.textContent = `${station.icone} ${station.nom}`;
      boutonsStationsRef.current.set(station.id, btn);

      btn.addEventListener('click', e => {
        e.stopPropagation();
        onSelectionnerStationRef.current?.(station);
      });

      conteneurOverlay.appendChild(btn);
      return {
        estLieu: false,
        lon: station.lon,
        lat: station.lat,
        btn,
        altitude: carte.queryTerrainElevation?.({ lng: station.lon, lat: station.lat }) || 0
      };
    });

    const elementsRues = (ruesNommees3D || []).map(rue => {
      const etiquette = document.createElement('span');
      etiquette.style.cssText = [
        'position:absolute',
        'left:0',
        'top:0',
        'z-index:1',
        'pointer-events:none',
        'display:none',
        'color:#ffffff',
        'text-shadow:0 1px 3px rgba(0,0,0,0.95),0 0 2px rgba(0,0,0,0.95)',
        'font-family:Inter,sans-serif',
        `font-size:${rue.isMain ? '11.5px' : '10.5px'}`,
        `font-weight:${rue.isMain ? '700' : '600'}`,
        'letter-spacing:0.01em',
        'white-space:nowrap',
        'will-change:transform'
      ].join(';');
      etiquette.textContent = rue.label;
      conteneurOverlay.appendChild(etiquette);
      return {
        estRue: true,
        lon: rue.lon,
        lat: rue.lat,
        btn: etiquette,
        altitude: carte.queryTerrainElevation?.({ lng: rue.lon, lat: rue.lat }) || 0
      };
    });

    const elements = [...elementsStations, ...elementsRues];

    const sonderAltitudes3D = () => {
      const couche3D = coucheBitruviusRef.current;
      if (!couche3D || typeof couche3D.sampleSurfaceHeights !== 'function') return;
      try {
        const bounds = carte.getBounds();
        const indicesVisibles = [];
        const ptsVisibles = [];
        elements.forEach((el, idx) => {
          if (bounds.contains([el.lon, el.lat])) {
            indicesVisibles.push(idx);
            ptsVisibles.push({ lng: el.lon, lat: el.lat });
          }
        });
        if (ptsVisibles.length === 0) return;

        const hauteurs = couche3D.sampleSurfaceHeights(ptsVisibles, { gridPx: 128, marginM: 14 });
        if (Array.isArray(hauteurs)) {
          hauteurs.forEach((h, i) => {
            if (typeof h === 'number' && Number.isFinite(h)) {
              elements[indicesVisibles[i]].altitude = h + 2.0;
            }
          });
          carte.triggerRepaint();
        }
      } catch {
        /* ignore si tuiles 3D en cours de chargement */
      }
    };
    sonderAltitudes3D();

    const coucheProjection = {
      id: idCouche,
      type: 'custom',
      renderingMode: '3d',
      render(gl, options) {
        const m = options?.defaultProjectionData?.mainMatrix;
        if (!m) return;
        const rect = carte.getCanvas().getBoundingClientRect();
        const zoomActuel = carte.getZoom();
        const tiles3DActives = Boolean(coucheBitruviusRef.current);
        for (let i = 0; i < elements.length; i++) {
          const item = elements[i];
          if (item.estRue && (!tiles3DActives || zoomActuel < 14.5)) {
            item.btn.style.display = 'none';
            continue;
          }
          const merc = maplibregl.MercatorCoordinate.fromLngLat([item.lon, item.lat], item.altitude);
          const cx = m[0] * merc.x + m[4] * merc.y + m[8] * merc.z + m[12];
          const cy = m[1] * merc.x + m[5] * merc.y + m[9] * merc.z + m[13];
          const cw = m[3] * merc.x + m[7] * merc.y + m[11] * merc.z + m[15];
          if (cw <= 0) {
            item.btn.style.display = 'none';
            continue;
          }
          const ndcX = cx / cw;
          const ndcY = cy / cw;
          if (ndcX < -1.1 || ndcX > 1.1 || ndcY < -1.1 || ndcY > 1.1) {
            item.btn.style.display = 'none';
            continue;
          }
          const px = (ndcX * 0.5 + 0.5) * rect.width;
          const py = (-ndcY * 0.5 + 0.5) * rect.height;
          item.btn.style.display = 'block';
          item.btn.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
        }
      }
    };

    carte.addLayer(coucheProjection);
    carte.on('idle', sonderAltitudes3D);
    carte.triggerRepaint();

    const nettoyer = () => {
      carte.off('idle', sonderAltitudes3D);
      boutonsStationsRef.current.clear();
      if (carte.getLayer(idCouche)) {
        carte.removeLayer(idCouche);
      }
      conteneurOverlay.remove();
    };
    marqueursStationsRef.current = [{ remove: nettoyer }];

    return () => {
      nettoyer();
      marqueursStationsRef.current = [];
    };
}, [stationsTransport, ruesNommees3D, reperesVisibles]);

// Fait clignoter la pastille de la station sélectionnée
useEffect(() => {
  boutonsStationsRef.current.forEach((btn, id) => {
    const estSel = id === stationSelectionneeId;
    const couleur = btn.dataset.couleur || '#38bdf8';
    btn.className = estSel ? 'offre-clignotante' : '';
    btn.style.background = estSel ? '#fbbf24' : 'rgba(15,23,42,0.92)';
    btn.style.color = estSel ? '#0f172a' : '#f8fafc';
    btn.style.borderColor = estSel ? '#ffffff' : couleur;
    btn.style.zIndex = estSel ? '10' : '1';
  });
}, [stationSelectionneeId]);

// Affiche le marqueur GPS bleu pulsant sur la vue satellite dès que la position utilisateur est connue
useEffect(() => {
  const carte = carteRef.current;
  if (!carte || !positionUtilisateurGeo) return;

  if (!marqueurGpsRef.current) {
    const el = document.createElement('div');
    el.style.cssText = 'position:relative;width:18px;height:18px;display:flex;align-items:center;justify-content:center;';
    const halo = document.createElement('span');
    halo.style.cssText = 'position:absolute;inset:-8px;border-radius:9999px;background:rgba(59,130,246,0.35);border:1.5px solid rgba(147,197,253,0.8);';
    const point = document.createElement('span');
    point.style.cssText = 'width:12px;height:12px;border-radius:9999px;background:#2563eb;border:2.5px solid #ffffff;box-shadow:0 0 10px rgba(37,99,235,0.9);';
    el.appendChild(halo);
    el.appendChild(point);

    marqueurGpsRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([positionUtilisateurGeo.lon, positionUtilisateurGeo.lat])
      .addTo(carte);
  } else {
    marqueurGpsRef.current.setLngLat([positionUtilisateurGeo.lon, positionUtilisateurGeo.lat]);
  }
}, [positionUtilisateurGeo]);

// Collecte automatique des lieux Google Maps (Places API New) si une clé est configurée dans .env
useEffect(() => {
  const cleEffective = ENV_GOOGLE_PLACES_KEY || ENV_GOOGLE_MAP_TILES_KEY;
  if (!cleEffective || !origineGeo || !geoCentre || !onAjouterLieuxGoogle) return;
  let annule = false;
  const timer = setTimeout(async () => {
    const bloc = await recupererLieuxGooglePlaces(geoCentre.lat, geoCentre.lon, origineGeo, cleEffective, 450);
    if (!annule && bloc && (bloc.buildings.length > 0 || bloc.trainStations.length > 0)) {
      onAjouterLieuxGoogle(bloc);
    }
  }, 450);
  return () => {
    annule = true;
    clearTimeout(timer);
  };
}, [geoCentre, origineGeo, onAjouterLieuxGoogle]);

// Met à jour l'itinéraire et recadre la vue principale
useEffect(() => {
  itineraireActifRef.current = itineraireActif;
  const carte = carteRef.current;
  if (!carte || !cartePreteRef.current) return;
  if (itineraireActif) {
    deplacementInterneRef.current = true;
  }
  mettreAJourItineraireSurCarte(carte, itineraireActif, marqueursItineraireRef, {
    recadrer: true,
    padding: 90
  });
  getVectorDrape(carte)?.refresh();
}, [itineraireActif]);

// Active ou désactive le mode "Pivoter / Incliner au clic gauche"
useEffect(() => {
  modeRotationRef.current = modeRotation;
  const carte = carteRef.current;
  if (!carte) return;

  const toile = carte.getCanvas();
  if (modeRotation) {
    carte.dragPan.disable();
    toile.style.cursor = 'grab';
  } else {
    carte.dragPan.enable();
    toile.style.cursor = '';
    return undefined;
  }

  let glissementActif = false;
  let aPivote = false;
  let dernierX = 0;
  let dernierY = 0;
  let idPointeur = null;

  const surAppui = e => {
    if (!modeRotationRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    glissementActif = true;
    aPivote = false;
    dernierX = e.clientX;
    dernierY = e.clientY;
    idPointeur = e.pointerId;
    toile.setPointerCapture?.(e.pointerId);
    toile.style.cursor = 'grabbing';
  };

  const surDeplacement = e => {
    if (!glissementActif || e.pointerId !== idPointeur) return;
    const dx = e.clientX - dernierX;
    const dy = e.clientY - dernierY;
    dernierX = e.clientX;
    dernierY = e.clientY;
    if (dx === 0 && dy === 0) return;
    aPivote = true;
    carte.setBearing(carte.getBearing() + dx * 0.45);
    const nouveauPitch = Math.max(0, Math.min(60, carte.getPitch() - dy * 0.35));
    carte.setPitch(nouveauPitch);
  };

  const surRelachement = e => {
    if (!glissementActif || e.pointerId !== idPointeur) return;
    glissementActif = false;
    idPointeur = null;
    toile.style.cursor = modeRotationRef.current ? 'grab' : '';
    if (aPivote && onDeplacerCarteRef.current) {
      const c = carte.getCenter();
      onDeplacerCarteRef.current(c.lat, c.lng, carte.getBearing());
    }
  };

  toile.addEventListener('pointerdown', surAppui);
  toile.addEventListener('pointermove', surDeplacement);
  toile.addEventListener('pointerup', surRelachement);
  toile.addEventListener('pointercancel', surRelachement);

  return () => {
    toile.removeEventListener('pointerdown', surAppui);
    toile.removeEventListener('pointermove', surDeplacement);
    toile.removeEventListener('pointerup', surRelachement);
    toile.removeEventListener('pointercancel', surRelachement);
    toile.style.cursor = '';
    if (carte.dragPan && !carte.dragPan.isEnabled()) {
      carte.dragPan.enable();
    }
  };
}, [modeRotation]);

return (
  <div className="fixed inset-0 z-0 bg-slate-900">
    <div ref={conteneurRef} className="w-full h-full" />
  </div>
);
}
