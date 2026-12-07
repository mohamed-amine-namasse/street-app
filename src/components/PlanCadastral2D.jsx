import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import { normaliserTexteRecherche } from '../constants/typologies.js';
import {
  assurerCouchesItineraire,
  assurerCouchesReseauFerre,
  assurerCouchesStations2D,
  mettreAJourItineraireSurCarte,
  mettreAJourReseauFerreSurCarte,
  mettreAJourStationsSurCarte2D,
  nettoyerStyleOpenFreeMap
} from '../utils/carteItineraire.js';
import { deprojeterLocalVersGeo, projeterGeoVersLocal } from '../utils/geometrieGeo.js';
import { suggererAdresses } from '../services/itineraireApi.js';

// Style 2D "Plan Métro de Paris avec rues" (fond vectoriel clair OpenFreeMap Positron sans clé API ou rues OSM)
function obtenirStyle2D(fond = 'ratp') {
  if (fond !== 'osm') {
    return 'https://tiles.openfreemap.org/styles/positron';
  }

  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      fond2d: {
        type: 'raster',
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        tileSize: 256,
        maxzoom: 19
      }
    },
    layers: [{ id: 'fond-raster-2d', type: 'raster', source: 'fond2d' }]
  };
}

// Carte 2D "Métro de Paris avec rues" (lignes RATP colorées, stations cliquables, rues et plein écran)
export function PlanCadastral2D({
  visible = true,
  onFermer,
  quartier,
  origineGeo,
  positionUtilisateurGeo,
  cibleVue,
  zoomPlan2D,
  onAjusterZoom2D,
  onReinitialiserZoom2D,
  onAjusterToutAfficher,
  onDeplacerVue2D,
  onSelectionnerRue,
  itineraireActif = null,
  paysCode = '',
  tracesReseau = null,
  lieuSelectionne = null,
  stationsTransport = [],
  onSelectionnerStation
}) {
  const [rechercheRue, setRechercheRue] = useState('');
  const [ruesExternes, setRuesExternes] = useState([]);
  const [chargementRues, setChargementRues] = useState(false);
  const [resultatsOuverts, setResultatsOuverts] = useState(false);
  const [pleinEcran, setPleinEcran] = useState(false);
  const [fondCarte, setFondCarte] = useState('ratp'); // 'ratp' | 'osm'

  const conteneurCarteRef = useRef(null);
  const carteRef = useRef(null);
  const marqueurCibleRef = useRef(null);
  const marqueurGpsRef = useRef(null);
  const marqueurLieuRef = useRef(null);
  const marqueursItineraireRef = useRef({ depart: null, arrivee: null });
  const cartePreteRef = useRef(false);
  const dernierCentreRef = useRef({ lat: 48.8584, lon: 2.347 });
  const deplacementInterne2DRef = useRef(false);
  const itineraireActifRef = useRef(itineraireActif);
  const tracesReseauRef = useRef(tracesReseau);
  const stationsRef = useRef(stationsTransport);
  const onSelectionnerStationRef = useRef(onSelectionnerStation);
  const conteneurRechercheRef = useRef(null);
  const cibleVueRef = useRef(cibleVue);
  const origineGeoRef = useRef(origineGeo);
  const onDeplacerVue2DRef = useRef(onDeplacerVue2D);

  useEffect(() => {
    cibleVueRef.current = cibleVue;
    origineGeoRef.current = origineGeo;
    onDeplacerVue2DRef.current = onDeplacerVue2D;
    onSelectionnerStationRef.current = onSelectionnerStation;
  }, [cibleVue, origineGeo, onDeplacerVue2D, onSelectionnerStation]);

  const cibleX = cibleVue?.x || 0;
  const cibleZ = cibleVue?.z || 0;
  const geoCible = useMemo(() => {
    const orig = origineGeo || { lat: 48.873, lon: 2.332 };
    if (cibleX !== 0 || cibleZ !== 0) {
      return deprojeterLocalVersGeo(cibleX, cibleZ, orig);
    }
    return orig;
  }, [origineGeo, cibleX, cibleZ]);

  const coordsAffichees = useMemo(
    () => `${geoCible.lat.toFixed(3)}°N ${geoCible.lon.toFixed(3)}°E`,
    [geoCible]
  );

  // Touche Échap pour quitter le plein écran et redimensionnement MapLibre
  useEffect(() => {
    if (!pleinEcran) return;
    const surEchap = e => {
      if (e.key === 'Escape') setPleinEcran(false);
    };
    window.addEventListener('keydown', surEchap);
    return () => window.removeEventListener('keydown', surEchap);
  }, [pleinEcran]);

  useEffect(() => {
    if (!carteRef.current) return;
    const timer = setTimeout(() => {
      carteRef.current?.resize();
    }, 60);
    return () => clearTimeout(timer);
  }, [pleinEcran, visible]);

  // Ferme la liste déroulante des rues si clic à l'extérieur
  useEffect(() => {
    const fermerSiExterieur = e => {
      if (conteneurRechercheRef.current && !conteneurRechercheRef.current.contains(e.target)) {
        setResultatsOuverts(false);
      }
    };
    document.addEventListener('click', fermerSiExterieur);
    return () => document.removeEventListener('click', fermerSiExterieur);
  }, []);

  // Initialisation de la carte 2D plate MapLibre (couverture mondiale)
  useEffect(() => {
    if (!visible || !conteneurCarteRef.current) return;

    const carte = new maplibregl.Map({
      container: conteneurCarteRef.current,
      style: obtenirStyle2D(fondCarte),
      transformStyle: nettoyerStyleOpenFreeMap,
      center: [geoCible.lon, geoCible.lat],
      zoom: 13.8,
      minZoom: 2,
      maxZoom: 19,
      pitch: 0,
      maxPitch: 0,
      bearing: 0,
      dragRotate: false,
      pitchWithRotate: false,
      renderWorldCopies: false,
      fadeDuration: 0,
      attributionControl: false
    });

    carte.on('error', () => {
      /* ignore erreur réseau tuile isolée */
    });

    const canvas = carte.getCanvas();
    const surContextePerdu = e => {
      e.preventDefault();
    };
    const surContexteRestaure = () => {
      carte.resize();
      carte.triggerRepaint();
    };
    canvas.addEventListener('webglcontextlost', surContextePerdu);
    canvas.addEventListener('webglcontextrestored', surContexteRestaure);

    const observateurTaille =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
          carte.resize();
        })
        : null;
    if (observateurTaille && conteneurCarteRef.current) {
      observateurTaille.observe(conteneurCarteRef.current);
    }

    carte.on('load', () => {
      carte.resize();
    });

    carte.on('style.load', () => {
      cartePreteRef.current = true;
      assurerCouchesReseauFerre(carte);
      const sourceVec = Object.keys(carte.getStyle()?.sources || {}).find(
        k => carte.getStyle().sources[k]?.type === 'vector'
      );
      if (carte.getLayer('railway_transit')) {
        carte.setPaintProperty('railway_transit', 'line-color', '#14b8a6');
        carte.setPaintProperty('railway_transit', 'line-width', ['interpolate', ['linear'], ['zoom'], 6, 2.4, 11, 2.8, 14, 3.6, 17, 5]);
        carte.setLayerZoomRange?.('railway_transit', 5, 24);
      }
      if (carte.getLayer('railway_transit_dashline')) {
        carte.setPaintProperty('railway_transit_dashline', 'line-color', '#14b8a6');
        carte.setLayerZoomRange?.('railway_transit_dashline', 5, 24);
      }
      if (sourceVec && !carte.getLayer('tramways-monde-2d')) {
        carte.addLayer(
          {
            id: 'tramways-monde-2d',
            type: 'line',
            source: sourceVec,
            'source-layer': 'transportation',
            minzoom: 5,
            filter: [
              'any',
              ['==', ['get', 'class'], 'transit'],
              ['==', ['get', 'subclass'], 'tram'],
              ['==', ['get', 'subclass'], 'light_rail']
            ],
            layout: { 'line-cap': 'round', 'line-join': 'round' },
            paint: {
              'line-color': '#14b8a6',
              'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.4, 11, 2.8, 14, 3.6, 17, 5],
              'line-opacity': 0.95
            }
          },
          carte.getLayer('reseau-ferre-contour') ? 'reseau-ferre-contour' : undefined
        );
      }
      mettreAJourReseauFerreSurCarte(carte, tracesReseauRef.current);
      assurerCouchesStations2D(carte);
      mettreAJourStationsSurCarte2D(carte, stationsRef.current);
      assurerCouchesItineraire(carte);
      mettreAJourItineraireSurCarte(carte, itineraireActifRef.current, marqueursItineraireRef, {
        recadrer: false,
        padding: 28
      });
    });

    carte.on('moveend', () => {
      if (deplacementInterne2DRef.current) {
        deplacementInterne2DRef.current = false;
        return;
      }
      const orig = origineGeoRef.current;
      const cible = cibleVueRef.current || { x: 0, z: 0 };
      if (!orig || !onDeplacerVue2DRef.current) return;
      const c = carte.getCenter();
      dernierCentreRef.current = { lat: c.lat, lon: c.lng };
      const [nx, nz] = projeterGeoVersLocal(c.lat, c.lng, orig);
      if (Math.hypot(nx - cible.x, nz - cible.z) < 20) return;
      onDeplacerVue2DRef.current(nx - cible.x, nz - cible.z, false);
    });

    carte.on('mouseenter', 'stations-cercles', () => {
      carte.getCanvas().style.cursor = 'pointer';
    });
    carte.on('mouseleave', 'stations-cercles', () => {
      carte.getCanvas().style.cursor = '';
    });

    // Clic sur une station => ouvre sa fiche ; sinon déplace la vue 3D à l'endroit cliqué
    carte.on('click', e => {
      const couches = ['stations-cercles', 'stations-noms'].filter(id => Boolean(carte.getLayer(id)));
      if (couches.length > 0) {
        const hits = carte.queryRenderedFeatures(e.point, { layers: couches });
        if (hits.length > 0) {
          const stId = hits[0].properties?.id;
          const stObj = (stationsRef.current || []).find(s => s.id === stId);
          if (stObj && onSelectionnerStationRef.current) {
            onSelectionnerStationRef.current(stObj);
            return;
          }
        }
      }
      const orig = origineGeoRef.current;
      const cible = cibleVueRef.current || { x: 0, z: 0 };
      if (!orig || !onDeplacerVue2DRef.current) return;
      const [nx, nz] = projeterGeoVersLocal(e.lngLat.lat, e.lngLat.lng, orig);
      onDeplacerVue2DRef.current(nx - cible.x, nz - cible.z, true);
    });

    // Marqueur position caméra principale
    const elCible = document.createElement('div');
    elCible.style.cssText = 'width:12px;height:12px;border-radius:9999px;background:#f59e0b;border:2px solid #ffffff;box-shadow:0 0 8px rgba(245,158,11,0.9);';
    marqueurCibleRef.current = new maplibregl.Marker({ element: elCible })
      .setLngLat([geoCible.lon, geoCible.lat])
      .addTo(carte);

    carteRef.current = carte;

    const marqueursItin = marqueursItineraireRef.current;

    return () => {
      cartePreteRef.current = false;
      observateurTaille?.disconnect();
      canvas.removeEventListener('webglcontextlost', surContextePerdu);
      canvas.removeEventListener('webglcontextrestored', surContexteRestaure);
      if (marqueurCibleRef.current) {
        marqueurCibleRef.current.remove();
        marqueurCibleRef.current = null;
      }
      if (marqueurGpsRef.current) {
        marqueurGpsRef.current.remove();
        marqueurGpsRef.current = null;
      }
      if (marqueurLieuRef.current) {
        marqueurLieuRef.current.remove();
        marqueurLieuRef.current = null;
      }
      if (marqueursItin.depart) {
        marqueursItin.depart.remove();
        marqueursItin.depart = null;
      }
      if (marqueursItin.arrivee) {
        marqueursItin.arrivee.remove();
        marqueursItin.arrivee = null;
      }
      carte.remove();
      carteRef.current = null;
    };
    // Initialisation à l'ouverture du panneau 2D
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Synchronise l'itinéraire affiché sur la carte 2D
  useEffect(() => {
    itineraireActifRef.current = itineraireActif;
    const carte = carteRef.current;
    if (!carte || !cartePreteRef.current) return;
    mettreAJourItineraireSurCarte(carte, itineraireActif, marqueursItineraireRef, {
      recadrer: true,
      padding: 28
    });
  }, [itineraireActif, visible]);

  // Synchronise le centre et le marqueur quand la vue principale change réellement
  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !geoCible) return;
    if (marqueurCibleRef.current) {
      marqueurCibleRef.current.setLngLat([geoCible.lon, geoCible.lat]);
    }
    const distDeg = Math.hypot(
      geoCible.lat - dernierCentreRef.current.lat,
      geoCible.lon - dernierCentreRef.current.lon
    );
    if (distDeg < 0.00003) return;
    dernierCentreRef.current = { lat: geoCible.lat, lon: geoCible.lon };
    deplacementInterne2DRef.current = true;
    carte.easeTo({
      center: [geoCible.lon, geoCible.lat],
      duration: 350
    });
  }, [geoCible]);

  // Synchronise le zoom 2D avec les boutons +/-/1.0x
  useEffect(() => {
    const carte = carteRef.current;
    if (!carte) return;
    const zoomCible = Math.max(6, Math.min(19, 15.2 + Math.log2(Math.max(0.002, zoomPlan2D || 1))));
    carte.easeTo({ zoom: zoomCible, duration: 250 });
  }, [zoomPlan2D]);

  // Fait clignoter en continu une flèche vers le bas sur la carte 2D pour le lieu sélectionné
  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !visible || !lieuSelectionne || typeof lieuSelectionne.lat !== 'number' || typeof lieuSelectionne.lon !== 'number') {
      return;
    }

    if (marqueurLieuRef.current) {
      marqueurLieuRef.current.remove();
      marqueurLieuRef.current = null;
    }

    const conteneur = document.createElement('div');
    conteneur.style.cssText = 'pointer-events:none;display:flex;align-items:center;justify-content:center;';

    const fleche = document.createElement('div');
    fleche.className = 'lieu-clignotant';
    fleche.style.cssText = 'width:26px;height:28px;display:flex;align-items:center;justify-content:center;';
    fleche.innerHTML = `
      <svg viewBox="0 0 28 30" width="26" height="28" style="filter:drop-shadow(0 2px 5px rgba(0,0,0,0.85));">
        <path d="M14 28 L3 13 H10 V2 H18 V13 H25 Z" fill="#fbbf24" stroke="#ffffff" stroke-width="2" stroke-linejoin="round" />
      </svg>
    `;
    conteneur.appendChild(fleche);

    const marqueur = new maplibregl.Marker({ element: conteneur, anchor: 'bottom' })
      .setLngLat([lieuSelectionne.lon, lieuSelectionne.lat])
      .addTo(carte);
    marqueurLieuRef.current = marqueur;

    return () => {
      marqueur.remove();
      if (marqueurLieuRef.current === marqueur) {
        marqueurLieuRef.current = null;
      }
    };
  }, [lieuSelectionne, visible]);

  // Synchronise le tracé des lignes ferrées sur la carte 2D
  useEffect(() => {
    tracesReseauRef.current = tracesReseau;
    const carte = carteRef.current;
    if (!carte || !cartePreteRef.current) return;
    mettreAJourReseauFerreSurCarte(carte, tracesReseau);
  }, [tracesReseau, visible]);

  // Synchronise les cercles et noms de stations de Métro / RER / Train / Bus sur la carte 2D
  useEffect(() => {
    stationsRef.current = stationsTransport;
    const carte = carteRef.current;
    if (!carte || !cartePreteRef.current) return;
    mettreAJourStationsSurCarte2D(carte, stationsTransport);
  }, [stationsTransport, visible]);

  // Bascule entre le fond clair "Plan Métro RATP" et le fond détaillé "Rues OSM"
  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !visible || !cartePreteRef.current) return;
    cartePreteRef.current = false;
    carte.setStyle(obtenirStyle2D(fondCarte));
  }, [fondCarte, visible]);

  // Marqueur GPS utilisateur sur la carte 2D
  useEffect(() => {
    const carte = carteRef.current;
    if (!carte || !positionUtilisateurGeo) return;
    if (!marqueurGpsRef.current) {
      const elGps = document.createElement('div');
      elGps.style.cssText = 'width:10px;height:10px;border-radius:9999px;background:#3b82f6;border:2px solid #ffffff;box-shadow:0 0 6px rgba(59,130,246,0.9);';
      marqueurGpsRef.current = new maplibregl.Marker({ element: elGps })
        .setLngLat([positionUtilisateurGeo.lon, positionUtilisateurGeo.lat])
        .addTo(carte);
    } else {
      marqueurGpsRef.current.setLngLat([positionUtilisateurGeo.lon, positionUtilisateurGeo.lat]);
    }
  }, [positionUtilisateurGeo]);

  // Liste unique des rues générées pour l'autocomplétion
  const ruesUniques = useMemo(() => {
    if (!quartier || !Array.isArray(quartier.roads)) return [];
    const groupe = new Map();
    quartier.roads.forEach(r => {
      const nomPropre = (r.name || '').trim();
      if (!nomPropre || !Array.isArray(r.pts) || r.pts.length === 0) return;
      let sx = 0;
      let sz = 0;
      r.pts.forEach(([px, pz]) => { sx += px; sz += pz; });
      const midX = sx / r.pts.length;
      const midZ = sz / r.pts.length;
      const cle = nomPropre.toLowerCase();
      if (!groupe.has(cle)) {
        groupe.set(cle, { name: nomPropre, isMain: Boolean(r.isMain), points: [[midX, midZ]] });
      } else {
        const entree = groupe.get(cle);
        if (r.isMain) entree.isMain = true;
        entree.points.push([midX, midZ]);
      }
    });

    return Array.from(groupe.values())
      .map(item => ({
        name: item.name,
        isMain: item.isMain,
        x: item.points.reduce((acc, p) => acc + p[0], 0) / item.points.length,
        z: item.points.reduce((acc, p) => acc + p[1], 0) / item.points.length
      }))
      .sort((a, b) => (a.isMain !== b.isMain ? (a.isMain ? -1 : 1) : a.name.localeCompare(b.name, 'fr')));
  }, [quartier]);

  const ruesFiltrees = useMemo(() => {
    const norm = normaliserTexteRecherche(rechercheRue);
    if (!norm) return [];
    return ruesUniques.filter(r => normaliserTexteRecherche(r.name).includes(norm)).slice(0, 12);
  }, [rechercheRue, ruesUniques]);

  // Autocomplétion externe (BAN data.gouv / stations / Photon) pour fonctionner aussi en ligne sans Overpass
  useEffect(() => {
    const q = rechercheRue.trim();
    if (!resultatsOuverts || q.length < 2) {
      setRuesExternes([]);
      setChargementRues(false);
      return undefined;
    }
    let annule = false;
    setChargementRues(true);
    const timer = setTimeout(async () => {
      try {
        const orig = origineGeo || { lat: 48.873, lon: 2.332 };
        const biais = cibleVue ? deprojeterLocalVersGeo(cibleVue.x, cibleVue.z, orig) : orig;
        const suggestions = await suggererAdresses(
          q,
          biais,
          stationsTransport,
          paysCode ? { countryCode: paysCode } : {}
        );
        if (annule) return;
        const converties = (suggestions || [])
          .filter(s => typeof s.lat === 'number' && typeof s.lon === 'number')
          .map(s => {
            const [px, pz] = projeterGeoVersLocal(s.lat, s.lon, orig);
            return {
              id: s.id,
              name: s.libelle,
              sousTitre: s.sousTitre || '',
              isMain: false,
              x: px,
              z: pz
            };
          });
        setRuesExternes(converties);
      } finally {
        if (!annule) setChargementRues(false);
      }
    }, 220);
    return () => {
      annule = true;
      clearTimeout(timer);
    };
  }, [rechercheRue, resultatsOuverts, origineGeo, cibleVue, stationsTransport, paysCode]);

  const ruesAffichees = useMemo(() => {
    const vus = new Set(ruesFiltrees.map(r => normaliserTexteRecherche(r.name)));
    const extras = ruesExternes.filter(r => !vus.has(normaliserTexteRecherche(r.name)));
    return [...ruesFiltrees, ...extras].slice(0, 12);
  }, [ruesFiltrees, ruesExternes]);

  const choisirRue = rue => {
    if (!rue) return;
    setRechercheRue(rue.name);
    setResultatsOuverts(false);
    onSelectionnerRue(rue);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Plan Métro Paris avec rues 2D"
      className={
        pleinEcran
          ? 'fixed inset-2 sm:inset-5 z-40 glass-panel rounded-2xl p-2.5 sm:p-4 flex flex-col pointer-events-auto max-h-[calc(100dvh-1rem)] sm:max-h-none'
          : 'fixed top-[7.25rem] sm:top-28 left-2.5 sm:left-3 z-20 glass-panel rounded-2xl p-2 sm:p-2.5 w-[calc(100vw-1.25rem)] sm:w-72 max-h-[calc(100dvh-13rem)] sm:max-h-none overflow-y-auto no-scrollbar pointer-events-auto'
      }
    >
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="text-[10px] font-mono-tech uppercase tracking-wider text-sky-300 font-semibold truncate">
          {pleinEcran ? 'Plan Métro Paris avec rues — Plein écran' : 'Plan Métro 2D'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setPleinEcran(v => !v);
            }}
            className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-[10px] text-amber-200"
            aria-label={pleinEcran ? 'Réduire la Carte 2D' : 'Afficher la Carte 2D en plein écran'}
            title={pleinEcran ? 'Réduire la Carte 2D (Échap)' : 'Afficher la Carte 2D en plein écran'}
          >
            {pleinEcran ? '⤡' : '⛶'}
          </button>
          {(onFermer || pleinEcran) && (
            <button
              type="button"
              onClick={() => {
                if (pleinEcran) setPleinEcran(false);
                else if (onFermer) onFermer();
              }}
              className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] text-zinc-300"
              aria-label={pleinEcran ? 'Quitter le plein écran' : 'Fermer la Carte 2D'}
              title={pleinEcran ? 'Quitter le plein écran' : 'Fermer la Carte 2D'}
            >
              ✕
            </button>
          )}
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onAjusterToutAfficher(); }}
            className="w-5 h-5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/35 active:scale-95 flex items-center justify-center text-[10px] font-mono-tech text-amber-200"
            aria-label="Voir tout le secteur sur la carte 2D"
            title="Voir tout le secteur"
          >
            ⊞
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onAjusterZoom2D(0.75); }}
            className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-xs font-mono-tech text-white"
            aria-label="Dézoomer la carte 2D"
            title="Dézoomer la carte 2D"
          >
            −
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onReinitialiserZoom2D(); }}
            className="text-[9px] font-mono-tech text-zinc-300 min-w-[30px] text-center"
            aria-label="Réinitialiser le zoom 2D"
            title="Réinitialiser le zoom"
          >
            {zoomPlan2D < 0.2 ? zoomPlan2D.toFixed(2) : zoomPlan2D.toFixed(1)}x
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onAjusterZoom2D(1.33); }}
            className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-xs font-mono-tech text-white"
            aria-label="Zoomer la carte 2D"
            title="Zoomer la carte 2D"
          >
            +
          </button>
        </div>
      </div>



      {/* Barre de recherche des rues & boulevards */}
      <div ref={conteneurRechercheRef} className="relative mb-1.5">
        <input
          type="text"
          value={rechercheRue}
          onChange={e => {
            setRechercheRue(e.target.value);
            setResultatsOuverts(true);
          }}
          onFocus={() => {
            if (rechercheRue.trim().length > 0) setResultatsOuverts(true);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && ruesAffichees.length > 0) {
              e.preventDefault();
              choisirRue(ruesAffichees[0]);
            }
          }}
          placeholder="Chercher une rue..."
          aria-label="Chercher une rue sur la carte 2D"
          autoComplete="off"
          className="w-full bg-slate-950/85 border border-white/15 focus:border-amber-400/70 rounded-lg px-2 py-1 pr-6 text-[10px] text-white placeholder-zinc-500 focus:outline-none"
        />
        {rechercheRue && (
          <button
            type="button"
            onClick={() => {
              setRechercheRue('');
              setResultatsOuverts(false);
            }}
            aria-label="Effacer la recherche de rue"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 hover:text-white"
          >
            ✕
          </button>
        )}
        {resultatsOuverts && rechercheRue.trim().length > 0 && (
          <ul className="absolute left-0 right-0 top-full mt-1 z-30 max-h-36 overflow-y-auto ds-scrollbar rounded-xl bg-slate-950/95 border border-white/15 shadow-2xl p-1 space-y-0.5">
            {ruesAffichees.length === 0 ? (
              <li className="text-[10px] font-mono-tech text-zinc-400 px-2 py-1.5">
                {chargementRues ? 'Recherche...' : 'Aucune rue trouvée'}
              </li>
            ) : (
              ruesAffichees.map(r => (
                <li key={r.id || r.name}>
                  <button
                    type="button"
                    onClick={() => choisirRue(r)}
                    className="w-full text-left px-2 py-1 rounded-lg hover:bg-white/10 text-[10px] text-zinc-100 flex items-center justify-between gap-1.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate">{r.name}</div>
                      {r.sousTitre && <div className="text-[9px] text-zinc-400 truncate">{r.sousTitre}</div>}
                    </div>
                    <span className="text-[8px] font-mono-tech text-amber-300 shrink-0">
                      {r.isMain ? 'AXE' : 'RUE'}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* Fond cartographique 2D MapLibre (Plan Métro & Rues) */}
      <div
        className={`rounded-xl overflow-hidden border-2 border-white/20 bg-slate-100 relative ${pleinEcran ? 'w-full flex-1 min-h-0' : 'w-full h-48 sm:h-60'
          }`}
      >
        <div ref={conteneurCarteRef} className="w-full h-full" />
        <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 text-[8px] font-mono-tech font-bold text-slate-900 bg-white/80 px-1.5 rounded z-10 shadow">
          N
        </span>
      </div>
    </aside>
  );
}
