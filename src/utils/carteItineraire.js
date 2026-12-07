import * as maplibregl from 'maplibre-gl';

const COLLECTION_VIDE = { type: 'FeatureCollection', features: [] };

// Force les étiquettes OpenFreeMap en français (name:fr puis name local OSM) au lieu de l'anglais (name:en)
function traduireTextFieldEnFrancais(expr) {
  if (typeof expr === 'string') {
    return expr.replace(/\{name[_:]en\}/g, '{name:fr}');
  }
  if (!Array.isArray(expr)) return expr;
  if (expr[0] === 'get' && (expr[1] === 'name:en' || expr[1] === 'name_en')) {
    return ['coalesce', ['get', 'name:fr'], ['get', 'name']];
  }
  if (expr[0] === 'get' && expr[1] === 'name:latin') {
    return ['coalesce', ['get', 'name:fr'], ['get', 'name'], ['get', 'name:latin']];
  }
  return expr.map(traduireTextFieldEnFrancais);
}

// Retire les couches shield OpenFreeMap et passe les étiquettes de la carte en français
export function nettoyerStyleOpenFreeMap(_prev, next) {
  if (!next || !Array.isArray(next.layers)) return next;
  return {
    ...next,
    layers: next.layers
      .filter(l => !/shield/i.test(l.id || ''))
      .map(l => {
        if (l.type !== 'symbol' || !l.layout || l.layout['text-field'] === undefined) {
          return l;
        }
        return {
          ...l,
          layout: {
            ...l.layout,
            'text-field': traduireTextFieldEnFrancais(l.layout['text-field'])
          }
        };
      })
  };
}

function creerPastilleMarqueur(texte, couleurFond) {
  const el = document.createElement('div');
  el.style.cssText = [
    'width:24px',
    'height:24px',
    'border-radius:9999px',
    `background:${couleurFond}`,
    'color:#ffffff',
    'font-size:11px',
    'font-weight:700',
    'font-family:Inter,sans-serif',
    'display:flex',
    'align-items:center',
    'justify-content:center',
    'border:2.5px solid #ffffff',
    'box-shadow:0 2px 8px rgba(0,0,0,0.45)'
  ].join(';');
  el.textContent = texte;
  return el;
}

// Ajoute la couche des lignes officielles du réseau ferré parisien (contour blanc + tracé couleur RATP)
export function assurerCouchesReseauFerre(carte, avantCoucheId = undefined) {
  if (!carte) return;
  if (!carte.getSource('reseau-ferre-paris')) {
    carte.addSource('reseau-ferre-paris', {
      type: 'geojson',
      data: COLLECTION_VIDE
    });
  }
  const avant = avantCoucheId && carte.getLayer(avantCoucheId) ? avantCoucheId : undefined;
  if (!carte.getLayer('reseau-ferre-contour')) {
    carte.addLayer(
      {
        id: 'reseau-ferre-contour',
        type: 'line',
        source: 'reseau-ferre-paris',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#ffffff',
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 3.8, 11, 4.4, 14, 5.6, 17, 7.2],
          'line-offset': ['coalesce', ['get', 'decalage'], 0],
          'line-opacity': 0.85
        }
      },
      avant
    );
  }
  if (!carte.getLayer('reseau-ferre-lignes')) {
    carte.addLayer(
      {
        id: 'reseau-ferre-lignes',
        type: 'line',
        source: 'reseau-ferre-paris',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['coalesce', ['get', 'couleur'], '#3b82f6'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 2.2, 11, 2.8, 14, 3.6, 17, 5],
          'line-offset': ['coalesce', ['get', 'decalage'], 0],
          'line-opacity': 0.94
        }
      },
      avant
    );
  }
  if (!carte.getLayer('reseau-ferre-noms')) {
    carte.addLayer(
      {
        id: 'reseau-ferre-noms',
        type: 'symbol',
        source: 'reseau-ferre-paris',
        minzoom: 10.5,
        layout: {
          'symbol-placement': 'line',
          'symbol-spacing': 450,
          'text-field': ['coalesce', ['get', 'ligne'], ['get', 'indice'], ''],
          'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 10.5, 9.5, 13, 11, 16, 12.5],
          'text-keep-upright': true,
          'text-padding': 4
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': ['coalesce', ['get', 'couleur'], '#0f172a'],
          'text-halo-width': 2.5,
          'text-halo-blur': 0.4
        }
      },
      avant
    );
  }
}

// Ajoute les cercles et noms de stations façon plan métro RATP sur la carte 2D
export function assurerCouchesStations2D(carte) {
  if (!carte) return;
  if (!carte.getSource('stations-paris-2d')) {
    carte.addSource('stations-paris-2d', {
      type: 'geojson',
      data: COLLECTION_VIDE
    });
  }
  if (!carte.getLayer('stations-cercles')) {
    carte.addLayer({
      id: 'stations-cercles',
      type: 'circle',
      source: 'stations-paris-2d',
      paint: {
        'circle-radius': [
          'case',
          ['>=', ['get', 'nbLignes'], 2],
          ['interpolate', ['linear'], ['zoom'], 6, 3.5, 11, 4.2, 14, 5.8, 17, 7.5],
          ['interpolate', ['linear'], ['zoom'], 6, 2.6, 11, 3.2, 14, 4.4, 17, 5.8]
        ],
        'circle-color': '#ffffff',
        'circle-stroke-color': ['coalesce', ['get', 'couleur'], '#0f172a'],
        'circle-stroke-width': ['case', ['>=', ['get', 'nbLignes'], 2], 2.5, 1.8]
      }
    });
  }
  if (!carte.getLayer('stations-noms')) {
    carte.addLayer({
      id: 'stations-noms',
      type: 'symbol',
      source: 'stations-paris-2d',
      minzoom: 12.6,
      layout: {
        'text-field': ['get', 'label'],
        'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 12.6, 9.5, 15, 11.5],
        'text-offset': [0, 0.9],
        'text-anchor': 'top',
        'text-max-width': 11,
        'text-optional': true
      },
      paint: {
        'text-color': '#0f172a',
        'text-halo-color': '#ffffff',
        'text-halo-width': 1.8
      }
    });
  }
}

export function mettreAJourStationsSurCarte2D(carte, stations = []) {
  if (!carte) return;
  if (!carte.getSource('stations-paris-2d')) {
    assurerCouchesStations2D(carte);
  }
  const src = carte.getSource('stations-paris-2d');
  if (!src || typeof src.setData !== 'function') return;

  const features = (stations || []).map(st => ({
    type: 'Feature',
    properties: {
      id: st.id,
      nom: st.nom,
      label: st.nom,
      couleur: st.couleurPrincipale || '#0f172a',
      nbLignes: (st.lignes || []).length
    },
    geometry: {
      type: 'Point',
      coordinates: [st.lon, st.lat]
    }
  }));

  src.setData({ type: 'FeatureCollection', features });
}

export function mettreAJourReseauFerreSurCarte(carte, collectionTraces) {
  if (!carte) return;
  if (!carte.getSource('reseau-ferre-paris')) {
    const avantItin = carte.getLayer('itineraire-contour') ? 'itineraire-contour' : undefined;
    assurerCouchesReseauFerre(carte, avantItin);
  }
  const src = carte.getSource('reseau-ferre-paris');
  if (src && typeof src.setData === 'function') {
    src.setData(collectionTraces?.features ? collectionTraces : COLLECTION_VIDE);
  }
}

// Ajoute les couches GeoJSON d'itinéraire multimodal (supporte les couleurs par ligne de métro/RER/bus)
export function assurerCouchesItineraire(carte, avantCoucheId = undefined) {
  if (!carte) return;
  if (!carte.getSource('itineraire-trace')) {
    carte.addSource('itineraire-trace', {
      type: 'geojson',
      data: COLLECTION_VIDE
    });
  }

  const avant = avantCoucheId && carte.getLayer(avantCoucheId) ? avantCoucheId : undefined;

  if (!carte.getLayer('itineraire-contour')) {
    carte.addLayer(
      {
        id: 'itineraire-contour',
        type: 'line',
        source: 'itineraire-trace',
        filter: ['!=', ['get', 'pointille'], true],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#0f172a',
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 7.5, 12, 9.5, 16, 12.5],
          'line-opacity': 0.9
        }
      },
      avant
    );
  }

  if (!carte.getLayer('itineraire-ligne')) {
    carte.addLayer(
      {
        id: 'itineraire-ligne',
        type: 'line',
        source: 'itineraire-trace',
        filter: ['!=', ['get', 'pointille'], true],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['coalesce', ['get', 'couleur'], '#4285F4'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 4.5, 12, 6, 16, 8.5],
          'line-opacity': 1
        }
      },
      avant
    );
  }

  if (!carte.getLayer('itineraire-marche-pointille')) {
    carte.addLayer(
      {
        id: 'itineraire-marche-pointille',
        type: 'line',
        source: 'itineraire-trace',
        filter: ['==', ['get', 'pointille'], true],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['coalesce', ['get', 'couleur'], '#38bdf8'],
          'line-width': ['interpolate', ['linear'], ['zoom'], 6, 4.5, 12, 6, 16, 8],
          'line-dasharray': [0.4, 1.8],
          'line-opacity': 0.95
        }
      },
      avant
    );
  }
}

function extraireToutesCoordonnees(geometrie) {
  if (!geometrie) return [];
  if (geometrie.type === 'FeatureCollection') {
    return (geometrie.features || []).flatMap(f => f?.geometry?.coordinates || []);
  }
  if (geometrie.type === 'Feature') {
    return geometrie.geometry?.coordinates || [];
  }
  return [];
}

// Met à jour le tracé multimodal, les marqueurs A/B et recadre la carte
export function mettreAJourItineraireSurCarte(carte, itineraire, marqueursRef, options = {}) {
  if (!carte) return;
  const { recadrer = true, padding = 70 } = options;

  if (!carte.getSource('itineraire-trace')) {
    const premiereSymbole = (carte.getStyle()?.layers || []).find(l => l.type === 'symbol')?.id;
    assurerCouchesItineraire(carte, premiereSymbole);
  }

  const src = carte.getSource('itineraire-trace');
  if (src && typeof src.setData === 'function') {
    let data = COLLECTION_VIDE;
    if (itineraire?.geometrie) {
      data =
        itineraire.geometrie.type === 'FeatureCollection'
          ? itineraire.geometrie
          : { type: 'FeatureCollection', features: [itineraire.geometrie] };
    }
    src.setData(data);
  }

  if (!itineraire || !itineraire.depart || !itineraire.arrivee) {
    if (marqueursRef.current?.depart) {
      marqueursRef.current.depart.remove();
      marqueursRef.current.depart = null;
    }
    if (marqueursRef.current?.arrivee) {
      marqueursRef.current.arrivee.remove();
      marqueursRef.current.arrivee = null;
    }
    return;
  }

  const { depart, arrivee } = itineraire;
  if (!marqueursRef.current.depart) {
    marqueursRef.current.depart = new maplibregl.Marker({
      element: creerPastilleMarqueur('A', '#10b981')
    })
      .setLngLat([depart.lon, depart.lat])
      .addTo(carte);
  } else {
    marqueursRef.current.depart.setLngLat([depart.lon, depart.lat]);
  }

  if (!marqueursRef.current.arrivee) {
    marqueursRef.current.arrivee = new maplibregl.Marker({
      element: creerPastilleMarqueur('B', '#ef4444')
    })
      .setLngLat([arrivee.lon, arrivee.lat])
      .addTo(carte);
  } else {
    marqueursRef.current.arrivee.setLngLat([arrivee.lon, arrivee.lat]);
  }

  if (recadrer) {
    const coords = extraireToutesCoordonnees(itineraire.geometrie);
    if (coords.length > 1) {
      const bounds = new maplibregl.LngLatBounds(coords[0], coords[0]);
      for (let i = 1; i < coords.length; i++) {
        bounds.extend(coords[i]);
      }
      carte.fitBounds(bounds, { padding, duration: 750, maxZoom: 16.2 });
    }
  }
}
