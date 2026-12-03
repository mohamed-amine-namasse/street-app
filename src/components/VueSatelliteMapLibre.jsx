import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getVectorDrape, prepareMapLibre, resolveSource, Tiles3DMeshLayer } from '@bitruvius/sdk-maplibre';
import { BORNES_PARIS } from '../services/transportsParis.js';
import { recupererLieuxGeoapify, recupererLieuxGooglePlaces } from '../services/apiUrbaine.js';
import {
  assurerCouchesItineraire,
  assurerCouchesReseauFerre,
  mettreAJourItineraireSurCarte,
  mettreAJourReseauFerreSurCarte
} from '../utils/carteItineraire.js';
import { deprojeterLocalVersGeo } from '../utils/geometrieGeo.js';

const CLE_STORAGE_CESIUM_TOKEN = 'urbanscan_cesium_ion_token';
const CLE_STORAGE_CESIUM_ASSET = 'urbanscan_cesium_asset_id';
const CLE_STORAGE_GOOGLE_TILES = 'urbanscan_google_map_tiles_key';
const CLE_STORAGE_GOOGLE_PLACES = 'urbanscan_google_places_key';
const CLE_STORAGE_GEOAPIFY = 'urbanscan_geoapify_key';
const CLE_STORAGE_URL_TILES = 'urbanscan_bitruvius_tileset_url';

function obtenirStyleCarte(cleGeo) {
  const cle = (cleGeo || '').trim();
  if (cle) {
    return `https://maps.geoapify.com/v1/styles/osm-bright/style.json?apiKey=${encodeURIComponent(cle)}`;
  }
  return 'https://tiles.openfreemap.org/styles/liberty';
}

// Vue 3D propulsée par MapLibre GL JS + Cesium ion / Bitruvius SDK (@bitruvius/sdk-maplibre)
export function VueSatelliteMapLibre({
  origineGeo,
  cibleVue,
  positionUtilisateurGeo,
  onDeplacerCarte,
  onAjouterLieuxGoogle,
  onToast,
  itineraireActif = null,
  tracesReseau = null,
  stationsTransport = [],
  stationSelectionneeId = null,
  onSelectionnerStation
}) {
  const conteneurRef = useRef(null);
  const carteRef = useRef(null);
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

  const [panneauConfigOuvert, setPanneauConfigOuvert] = useState(false);
  const [cleGoogle, setCleGoogle] = useState(
    () => import.meta.env.VITE_GOOGLE_MAP_TILES_KEY || localStorage.getItem(CLE_STORAGE_GOOGLE_TILES) || ''
  );
  const [cleGooglePlaces, setCleGooglePlaces] = useState(
    () => import.meta.env.VITE_GOOGLE_PLACES_KEY || localStorage.getItem(CLE_STORAGE_GOOGLE_PLACES) || ''
  );
  const [cleGeoapify, setCleGeoapify] = useState(
    () => import.meta.env.VITE_GEOAPIFY_API_KEY || localStorage.getItem(CLE_STORAGE_GEOAPIFY) || ''
  );
  const [cesiumToken, setCesiumToken] = useState(
    () => import.meta.env.VITE_CESIUM_ION_TOKEN || localStorage.getItem(CLE_STORAGE_CESIUM_TOKEN) || ''
  );
  const [cesiumAssetId, setCesiumAssetId] = useState(
    () => import.meta.env.VITE_CESIUM_ASSET_ID || localStorage.getItem(CLE_STORAGE_CESIUM_ASSET) || '2275207'
  );
  const [urlTilesetPerso, setUrlTilesetPerso] = useState(
    () => import.meta.env.VITE_BITRUVIUS_TILESET_URL || localStorage.getItem(CLE_STORAGE_URL_TILES) || ''
  );
  const [sourceActive, setSourceActive] = useState('vector'); // 'vector' | 'bitruvius' | 'cesium'
  const cesiumTokenRef = useRef(cesiumToken);
  const cesiumAssetIdRef = useRef(cesiumAssetId);
  const cleGoogleRef = useRef(cleGoogle);
  const urlTilesetPersoRef = useRef(urlTilesetPerso);
  useEffect(() => {
    cesiumTokenRef.current = cesiumToken;
    cesiumAssetIdRef.current = cesiumAssetId;
    cleGoogleRef.current = cleGoogle;
    urlTilesetPersoRef.current = urlTilesetPerso;
  }, [cesiumToken, cesiumAssetId, cleGoogle, urlTilesetPerso]);

  const geoCentre = useMemo(() => {
    if (!origineGeo) return { lat: 48.873, lon: 2.332 };
    if (cibleVue && (cibleVue.x !== 0 || cibleVue.z !== 0)) {
      return deprojeterLocalVersGeo(cibleVue.x, cibleVue.z, origineGeo);
    }
    return origineGeo;
  }, [origineGeo, cibleVue]);

  // Initialisation de la carte MapLibre GL JS (vue 3D + repères + Cesium ion)
  useEffect(() => {
    if (!conteneurRef.current) return;
    let annule = false;

    const demarrerCarte = async () => {
      await prepareMapLibre(maplibregl);
      if (annule || !conteneurRef.current) return;

      const carte = new maplibregl.Map({
        container: conteneurRef.current,
        style: obtenirStyleCarte(cleGeoapify),
        center: [geoCentre.lon, geoCentre.lat],
        zoom: 16.2,
        minZoom: 11.5,
        maxBounds: BORNES_PARIS,
        pitch: 55,
        bearing: -15,
        maxPitch: 85,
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

      carte.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');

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
        const layersStyle = carte.getStyle()?.layers || [];

        // Masque les extrusions et les symboles 2D sur la vue 3D (les symboles sont affichés sur la carte 2D)
        layersStyle.forEach(l => {
          if (l.type === 'fill-extrusion' || l.type === 'symbol') {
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

        const urlInit = cleGoogleRef.current.trim()
          ? `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(cleGoogleRef.current.trim())}`
          : urlTilesetPersoRef.current.trim();
        if (cesiumTokenRef.current.trim() || urlInit) {
          chargerCoucheBitruvius(carte, {
            urlTileset: urlInit,
            tokenCesium: cesiumTokenRef.current.trim(),
            assetIdCesium: cesiumAssetIdRef.current.trim() || '2275207',
            centre: derniereCibleEnvoyeRef.current
          });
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

  const chargerCoucheBitruvius = async (carte, config) => {
    if (!carte || !cartePreteRef.current) return;
    if (coucheBitruviusRef.current && carte.getLayer('bitruvius-3d-tiles')) {
      carte.removeLayer('bitruvius-3d-tiles');
      coucheBitruviusRef.current = null;
    }

    const basculerExtrusionsStyle = visible => {
      const couches = carte.getStyle()?.layers || [];
      couches.forEach(l => {
        if (l.type === 'fill-extrusion') {
          carte.setLayoutProperty(l.id, 'visibility', visible ? 'visible' : 'none');
        }
      });
    };

    const { urlTileset = '', tokenCesium = '', assetIdCesium = '2275207', centre = geoCentre } = config || {};
    if (!tokenCesium && !urlTileset) {
      setSourceActive('vector');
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
        setSourceActive('cesium');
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
        setSourceActive('bitruvius');
        if (onToast) onToast('🛰️ Couche 3D Tiles activée');
      }

      const avantCouche = carte.getLayer('itineraire-contour') ? 'itineraire-contour' : undefined;
      carte.addLayer(couche, avantCouche);
      coucheBitruviusRef.current = couche;
      basculerExtrusionsStyle(false);
    } catch (err) {
      console.error('[Cesium / Bitruvius]', err);
      setSourceActive('satellite');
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
      pitch: 55,
      duration: 850,
      essential: true
    });
  }, [geoCentre]);

  // Met à jour le tracé des lignes ferrées (Métro / RER / Tram) sur la vue 3D
  useEffect(() => {
    tracesReseauRef.current = tracesReseau;
    const carte = carteRef.current;
    if (!carte || !cartePreteRef.current) return;
    mettreAJourReseauFerreSurCarte(carte, tracesReseau);
    getVectorDrape(carte)?.refresh();
  }, [tracesReseau]);

  // Affiche les pastilles des stations de Métro / RER / Train / Bus ancrées en 3D (zéro parallaxe)
  useEffect(() => {
    const carte = carteRef.current;
    marqueursStationsRef.current.forEach(m => m.remove());
    marqueursStationsRef.current = [];
    if (!carte || !cartePreteRef.current || !Array.isArray(stationsTransport) || stationsTransport.length === 0) return;

    const idCouche = 'stations-3d-projecteur';
    if (carte.getLayer(idCouche)) {
      carte.removeLayer(idCouche);
    }

    const conteneurOverlay = document.createElement('div');
    conteneurOverlay.style.cssText = 'position:absolute;inset:0;z-index:4;pointer-events:none;overflow:hidden;';
    carte.getCanvasContainer().appendChild(conteneurOverlay);
    boutonsStationsRef.current.clear();

    const elements = stationsTransport.map(station => {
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
        `z-index:${estSel ? '10' : '1'}`,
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
      const codePremier = station.lignes?.[0]?.libelle || station.modePrincipal;
      btn.textContent = `${station.icone} ${station.nom} · ${codePremier}`;
      boutonsStationsRef.current.set(station.id, btn);

      btn.addEventListener('click', e => {
        e.stopPropagation();
        onSelectionnerStationRef.current?.(station);
      });

      conteneurOverlay.appendChild(btn);
      return {
        station,
        btn,
        altitude: carte.queryTerrainElevation?.({ lng: station.lon, lat: station.lat }) || 0
      };
    });

    const sonderAltitudes3D = () => {
      const couche3D = coucheBitruviusRef.current;
      if (!couche3D || typeof couche3D.sampleSurfaceHeights !== 'function') return;
      try {
        const bounds = carte.getBounds();
        const indicesVisibles = [];
        const ptsVisibles = [];
        elements.forEach((el, idx) => {
          if (bounds.contains([el.station.lon, el.station.lat])) {
            indicesVisibles.push(idx);
            ptsVisibles.push({ lng: el.station.lon, lat: el.station.lat });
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
        for (let i = 0; i < elements.length; i++) {
          const item = elements[i];
          const merc = maplibregl.MercatorCoordinate.fromLngLat(
            [item.station.lon, item.station.lat],
            item.altitude
          );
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
  }, [stationsTransport, sourceActive]);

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

  // Collecte automatique des lieux Google Maps (Places API New) si une clé Google Places est renseignée
  useEffect(() => {
    const cleEffective = (cleGooglePlaces || cleGoogle || '').trim();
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
  }, [cleGooglePlaces, cleGoogle, geoCentre, origineGeo, onAjouterLieuxGoogle]);

  // Collecte automatique des lieux Geoapify (gratuit sans CB) si une clé Geoapify est renseignée
  useEffect(() => {
    const cleGeo = cleGeoapify.trim();
    if (!cleGeo || !origineGeo || !geoCentre || !onAjouterLieuxGoogle) return;
    let annule = false;
    const timer = setTimeout(async () => {
      const bloc = await recupererLieuxGeoapify(geoCentre.lat, geoCentre.lon, origineGeo, cleGeo, 650);
      if (!annule && bloc && (bloc.buildings.length > 0 || bloc.trainStations.length > 0)) {
        onAjouterLieuxGoogle(bloc);
      }
    }, 400);
    return () => {
      annule = true;
      clearTimeout(timer);
    };
  }, [cleGeoapify, geoCentre, origineGeo, onAjouterLieuxGoogle]);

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

  const appliquerConfigGoogle = e => {
    e.preventDefault();
    const tokenIon = cesiumToken.trim();
    const assetIon = cesiumAssetId.trim() || '2275207';
    const cleTiles = cleGoogle.trim();
    const clePlaces = cleGooglePlaces.trim();
    const cleGeo = cleGeoapify.trim();
    const urlPropre = urlTilesetPerso.trim();
    localStorage.setItem(CLE_STORAGE_CESIUM_TOKEN, tokenIon);
    localStorage.setItem(CLE_STORAGE_CESIUM_ASSET, assetIon);
    localStorage.setItem(CLE_STORAGE_GOOGLE_TILES, cleTiles);
    localStorage.setItem(CLE_STORAGE_GOOGLE_PLACES, clePlaces);
    localStorage.setItem(CLE_STORAGE_GEOAPIFY, cleGeo);
    localStorage.setItem(CLE_STORAGE_URL_TILES, urlPropre);
    const urlFinale = cleTiles
      ? `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(cleTiles)}`
      : urlPropre;
    chargerCoucheBitruvius(carteRef.current, {
      urlTileset: urlFinale,
      tokenCesium: tokenIon,
      assetIdCesium: assetIon,
      centre: geoCentre
    });
    if (cleGeo) {
      if (carteRef.current) {
        cartePreteRef.current = false;
        carteRef.current.setStyle(obtenirStyleCarte(cleGeo));
      }
      if (!tokenIon && onToast) onToast('📍 Geoapify 3D & lieux activés');
    } else if (!tokenIon && (clePlaces || cleTiles)) {
      if (onToast) onToast('📍 Collecte des lieux Google Maps activée');
    }
    setPanneauConfigOuvert(false);
  };

  return (
    <div className="fixed inset-0 z-0 bg-slate-900">
      <div ref={conteneurRef} className="w-full h-full" />

      {/* Contrôle Cesium ion & APIs lieux */}
      <div className="fixed top-28 sm:top-16 left-2.5 sm:left-3 z-20 flex flex-col items-start gap-1.5 pointer-events-auto">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPanneauConfigOuvert(v => !v)}
            aria-expanded={panneauConfigOuvert}
            className="glass-panel rounded-xl px-2.5 py-1.5 text-[11px] font-mono-tech text-sky-200 border border-sky-400/40 hover:bg-sky-500/20 active:scale-95 transition flex items-center gap-1.5"
            title="Configurer Cesium ion 3D, Geoapify Places (gratuit) et Google Places"
          >
            <span>⚙️</span>
            <span>
              {sourceActive === 'cesium'
                ? 'Cesium ion 3D ON'
                : sourceActive === 'bitruvius'
                  ? '3D Tiles ON'
                  : cleGeoapify.trim()
                    ? 'Geoapify ON'
                    : cleGooglePlaces.trim()
                      ? 'Google Places ON'
                      : 'Cesium / APIs 3D'}
            </span>
          </button>
        </div>

        {panneauConfigOuvert && (
          <form
            onSubmit={appliquerConfigGoogle}
            aria-label="Configuration Cesium ion et APIs 3D"
            className="glass-panel rounded-2xl p-3 w-[calc(100vw-1.25rem)] max-w-80 border border-sky-400/35 space-y-2 shadow-2xl max-h-[65vh] overflow-y-auto ds-scrollbar"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono-tech uppercase tracking-wider text-sky-300">
                Cesium ion • Geoapify • 3D Tiles
              </span>
              <button
                type="button"
                onClick={() => setPanneauConfigOuvert(false)}
                aria-label="Fermer la configuration 3D"
                className="text-xs text-zinc-400 hover:text-white px-1"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-sky-500/10 border border-sky-400/30 p-2 space-y-1.5">
              <label className="block text-[10px] font-mono-tech text-sky-300">
                Token Cesium ion (3D Tiles mondial)
              </label>
              <input
                type="password"
                value={cesiumToken}
                onChange={e => setCesiumToken(e.target.value)}
                placeholder="eyJhbGci..."
                className="w-full bg-slate-950/90 border border-sky-400/30 focus:border-sky-400/70 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={cesiumAssetId}
                  onChange={e => setCesiumAssetId(e.target.value)}
                  placeholder="Asset ID (ex: 2275207)"
                  className="w-28 bg-slate-950/90 border border-white/15 focus:border-sky-400/60 rounded-lg px-2 py-1 text-[11px] font-mono-tech text-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCesiumAssetId('2275207')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono-tech border transition ${cesiumAssetId === '2275207'
                    ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                    }`}
                  title="Google Photorealistic 3D Tiles via Cesium ion"
                >
                  Google 3D
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-mono-tech text-emerald-300 mb-1">
                Clé Geoapify Places (3 000 req/j gratuit sans CB)
              </label>
              <input
                type="password"
                value={cleGeoapify}
                onChange={e => setCleGeoapify(e.target.value)}
                placeholder="Clé Geoapify..."
                className="w-full bg-slate-950/90 border border-emerald-400/30 focus:border-emerald-400/70 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono-tech text-zinc-300 mb-1">
                Clé Google Places API (optionnel)
              </label>
              <input
                type="password"
                value={cleGooglePlaces}
                onChange={e => setCleGooglePlaces(e.target.value)}
                placeholder="AIza..."
                className="w-full bg-slate-950/90 border border-white/15 focus:border-sky-400/60 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono-tech text-zinc-300 mb-1">
                Clé Google Map Tiles API (Photorealistic 3D)
              </label>
              <input
                type="password"
                value={cleGoogle}
                onChange={e => setCleGoogle(e.target.value)}
                placeholder="AIza..."
                className="w-full bg-slate-950/90 border border-white/15 focus:border-sky-400/60 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-mono-tech text-zinc-300 mb-1">
                Ou URL tileset.json 3D Tiles (Open Data)
              </label>
              <input
                type="url"
                value={urlTilesetPerso}
                onChange={e => setUrlTilesetPerso(e.target.value)}
                placeholder="https://.../tileset.json"
                className="w-full bg-slate-950/90 border border-white/15 focus:border-sky-400/60 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCesiumToken('');
                  setCesiumAssetId('2275207');
                  setCleGoogle('');
                  setCleGooglePlaces('');
                  setCleGeoapify('');
                  setUrlTilesetPerso('');
                  localStorage.removeItem(CLE_STORAGE_CESIUM_TOKEN);
                  localStorage.removeItem(CLE_STORAGE_CESIUM_ASSET);
                  localStorage.removeItem(CLE_STORAGE_GOOGLE_TILES);
                  localStorage.removeItem(CLE_STORAGE_GOOGLE_PLACES);
                  localStorage.removeItem(CLE_STORAGE_GEOAPIFY);
                  localStorage.removeItem(CLE_STORAGE_URL_TILES);
                  chargerCoucheBitruvius(carteRef.current, {});
                  setPanneauConfigOuvert(false);
                }}
                className="text-[10px] font-mono-tech text-zinc-400 hover:text-rose-300 px-2 py-1"
              >
                Réinitialiser
              </button>
              <button
                type="submit"
                className="bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg px-3 py-1.5 transition active:scale-95"
              >
                Appliquer
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
