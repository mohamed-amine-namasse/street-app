// Service mondial de détection des stations et lignes de transport (Métro, Train, Tram) via Overpass OSM
import { chargerTransportsZoneIndexedDB, sauvegarderTransportsZoneIndexedDB } from './cacheSecteurs.js';
import { estDansParis, obtenirCouleurLigne } from './transportsParis.js';

const MIROIRS_OVERPASS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

const cacheMemoireZones = new Map();

function cleGrille(lat, lon) {
  return `${Math.round(lat * 40)}_${Math.round(lon * 40)}`;
}

function normaliserNomCle(nom) {
  return String(nom || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7af]/g, '');
}

function convertirModeOsm(routeOuStation = '') {
  const t = String(routeOuStation).toLowerCase();
  if (t.includes('subway') || t.includes('metro') || t.includes('monorail')) return 'Métro';
  if (t.includes('tram') || t.includes('light_rail')) return 'Tram';
  return 'RER / Train';
}

function normaliserCouleurHexa(brute, mode, code) {
  const c = String(brute || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c;
  if (/^[0-9a-fA-F]{6}$/.test(c)) return `#${c}`;
  return obtenirCouleurLigne(mode, code);
}

// Exécute une requête Overpass en GET avec repli multi-miroirs
async function executerOverpass(requeteQl) {
  for (let i = 0; i < MIROIRS_OVERPASS.length; i++) {
    const url = `${MIROIRS_OVERPASS[i]}?data=${encodeURIComponent(requeteQl)}`;
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined
      });
      if (!res.ok) continue;
      const ctype = res.headers?.get?.('content-type') || '';
      if (ctype && !ctype.includes('json')) continue;
      const json = await res.json();
      if (Array.isArray(json?.elements)) return json.elements;
    } catch {
      /* tente le miroir suivant */
    }
  }
  return null;
}

// Parse les nœuds/ways/relations OSM en catalogue de stations et tracés GeoJSON
function parserElementsTransportOsm(elements) {
  const noeuds = new Map();
  const relations = [];
  const stationsBrutes = [];

  elements.forEach(el => {
    if (el.type === 'node') {
      noeuds.set(el.id, [el.lon, el.lat]);
      const tags = el.tags || {};
      if (
        tags.name &&
        (tags.railway === 'station' ||
          tags.railway === 'halt' ||
          tags.railway === 'tram_stop' ||
          tags.station === 'subway' ||
          tags.subway === 'yes' ||
          tags.public_transport === 'station')
      ) {
        stationsBrutes.push({
          osmId: el.id,
          nom: tags['name:fr'] || tags['name:en'] || tags.name,
          lat: el.lat,
          lon: el.lon,
          tags
        });
      }
    } else if (el.type === 'way') {
      const tags = el.tags || {};
      const lat = el.center?.lat;
      const lon = el.center?.lon;
      if (
        tags.name &&
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        (tags.railway === 'station' ||
          tags.railway === 'halt' ||
          tags.railway === 'tram_stop' ||
          tags.station === 'subway' ||
          tags.public_transport === 'station')
      ) {
        stationsBrutes.push({
          osmId: el.id,
          nom: tags['name:fr'] || tags['name:en'] || tags.name,
          lat,
          lon,
          tags
        });
      }
    } else if (el.type === 'relation' && el.tags?.type === 'route') {
      relations.push(el);
    }
  });

  const parNom = new Map();
  const enregistrerStation = (nom, lat, lon, exploitant, ligneObj) => {
    const cle = normaliserNomCle(nom);
    if (!cle || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
    if (!parNom.has(cle)) {
      parNom.set(cle, {
        id: `osm_${cle}`,
        nom,
        lat,
        lon,
        exploitant: exploitant || 'OSM Transit',
        lignes: []
      });
    }
    const st = parNom.get(cle);
    if (ligneObj) {
      const deja = st.lignes.some(l => l.mode === ligneObj.mode && l.code === ligneObj.code);
      if (!deja) st.lignes.push(ligneObj);
    }
  };

  // Associe les stations aux lignes via les relations OSM (route=subway|train|tram|light_rail)
  const lignesParNoeud = new Map();
  const traces = [];

  relations.forEach(rel => {
    const tags = rel.tags || {};
    const mode = convertirModeOsm(tags.route);
    const codeBrut = String(tags.ref || tags['name:en'] || tags.name || mode).trim();
    const code = codeBrut.length > 18 ? `${codeBrut.slice(0, 16)}…` : codeBrut;
    const couleur = normaliserCouleurHexa(tags.colour || tags.color, mode, code);
    const ligneObj = { mode, code, libelle: code, couleur };

    const coordStops = [];
    (rel.members || []).forEach(m => {
      if (m.type === 'node' && (m.role === 'stop' || m.role === 'platform' || !m.role)) {
        if (!lignesParNoeud.has(m.ref)) lignesParNoeud.set(m.ref, []);
        lignesParNoeud.get(m.ref).push({ ligneObj, exploitant: tags.operator || tags.network || 'OSM' });
        const pt = noeuds.get(m.ref);
        if (pt) coordStops.push(pt);
      }
    });

    if (coordStops.length >= 2) {
      traces.push({
        type: 'Feature',
        properties: { ligne: code, indice: code, mode, couleur },
        geometry: {
          type: 'LineString',
          coordinates: coordStops
        }
      });
    }
  });

  stationsBrutes.forEach(st => {
    const modeStation = convertirModeOsm(st.tags.station || st.tags.railway);
    const lignesRel = lignesParNoeud.get(st.osmId) || [];
    const exploitant = st.tags.operator || st.tags.network || lignesRel[0]?.exploitant || 'OSM Transit';

    if (lignesRel.length > 0) {
      lignesRel.forEach(({ ligneObj }) => {
        enregistrerStation(st.nom, st.lat, st.lon, exploitant, ligneObj);
      });
    } else {
      const refs = String(st.tags.line || st.tags.ref || '')
        .split(/[;,]/)
        .map(s => s.trim())
        .filter(Boolean);
      if (refs.length > 0) {
        refs.forEach(code => {
          enregistrerStation(st.nom, st.lat, st.lon, exploitant, {
            mode: modeStation,
            code,
            libelle: code,
            couleur: obtenirCouleurLigne(modeStation, code)
          });
        });
      } else {
        const labelDefaut = modeStation === 'Métro' ? 'M' : modeStation === 'Tram' ? 'T' : 'Rail';
        enregistrerStation(st.nom, st.lat, st.lon, exploitant, {
          mode: modeStation,
          code: labelDefaut,
          libelle: labelDefaut,
          couleur: obtenirCouleurLigne(modeStation, labelDefaut)
        });
      }
    }
  });

  return {
    stations: Array.from(parNom.values()),
    traces
  };
}

// Détection rapide des stations (métro, train, tram) via Photon reverse (index OSM mondial, < 200 ms)
async function chargerStationsViaPhoton(lat, lon, rayonMetres = 3500) {
  const rayonKm = Math.min(5, Math.max(1.5, rayonMetres / 1000)).toFixed(1);
  const url =
    `https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}&radius=${rayonKm}&limit=40&lang=en` +
    '&osm_tag=railway:station&osm_tag=railway:halt&osm_tag=railway:tram_stop';

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout ? AbortSignal.timeout(6500) : undefined
    });
    if (!res.ok) return null;
    const data = await res.json();
    const features = data?.features || [];
    if (features.length === 0) return { stations: [], traces: [] };

    const parNom = new Map();
    features.forEach(f => {
      const p = f.properties || {};
      const coords = f.geometry?.coordinates;
      const nom = String(p.name || '').trim();
      if (!nom || !Array.isArray(coords) || coords.length < 2) return;
      const [sLon, sLat] = coords;
      if (!Number.isFinite(sLat) || !Number.isFinite(sLon)) return;

      const cle = normaliserNomCle(nom);
      if (!cle) return;
      const val = String(p.osm_value || '').toLowerCase();
      const indiceTexte = `${nom} ${p.street || ''}`;
      const estTramExplicite = /\b(tram|tramway|m[eé]tro\s*l[eé]ger|light[\s-]*rail)\b/i.test(indiceTexte);
      const estMetroExplicite = !estTramExplicite && /\b(m[eé]tro|subway|underground|u-bahn)\b/i.test(indiceTexte);
      const mode =
        val === 'tram_stop' || estTramExplicite
          ? 'Tram'
          : estMetroExplicite
            ? 'Métro'
            : 'RER / Train';
      const code = mode === 'Tram' ? 'Tram' : mode === 'Métro' ? 'M' : 'Train';
      const ligneObj = {
        mode,
        code,
        libelle: code,
        couleur: obtenirCouleurLigne(mode, code)
      };

      if (!parNom.has(cle)) {
        parNom.set(cle, {
          id: `osm_${cle}`,
          nom,
          lat: sLat,
          lon: sLon,
          exploitant: p.city || p.state || 'OSM Transit',
          lignes: [ligneObj]
        });
      } else {
        const existant = parNom.get(cle);
        if (!existant.lignes.some(l => l.mode === ligneObj.mode && l.code === ligneObj.code)) {
          existant.lignes.push(ligneObj);
        }
      }
    });

    return { stations: Array.from(parNom.values()), traces: [] };
  } catch {
    return null;
  }
}

function estDansFranceMetropole(lat, lon) {
  return lat >= 41.3 && lat <= 51.2 && lon >= -5.2 && lon <= 9.6;
}

// Charge les gares voyageurs officielles via l'API Open Data SNCF (France hors Île-de-France)
async function chargerGaresSncfZone(lat, lon, rayonMetres = 4000) {
  if (!estDansFranceMetropole(lat, lon) || estDansParis(lat, lon)) return [];
  const rayonKm = Math.min(8, Math.max(2, Math.round(rayonMetres / 1000)));
  const where = `within_distance(geo_point_2d,geom'POINT(${lon} ${lat})',${rayonKm}km) AND voyageurs='O'`;
  const url = `https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/liste-des-gares/records?where=${encodeURIComponent(where)}&limit=40`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined
    });
    if (!res.ok) return [];
    const data = await res.json();
    const gares = [];
    (data?.results || []).forEach(g => {
      const nom = String(g?.libelle || '').trim();
      const sLat = Number(g?.geo_point_2d?.lat);
      const sLon = Number(g?.geo_point_2d?.lon);
      if (!nom || !Number.isFinite(sLat) || !Number.isFinite(sLon)) return;
      gares.push({
        id: `sncf_${normaliserNomCle(nom)}`,
        nom,
        lat: sLat,
        lon: sLon,
        exploitant: 'SNCF',
        lignes: [
          {
            mode: 'RER / Train',
            code: 'SNCF',
            libelle: 'SNCF',
            couleur: obtenirCouleurLigne('RER / Train', 'SNCF')
          }
        ]
      });
    });
    return gares;
  } catch {
    return [];
  }
}

// Charge les stations et tracés de transport en commun autour de (lat, lon) hors Île-de-France
export async function chargerTransportsMondiauxZone(lat, lon, rayonMetres = 2500) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || estDansParis(lat, lon)) {
    return null;
  }

  const cle = cleGrille(lat, lon);
  if (cacheMemoireZones.has(cle)) {
    return cacheMemoireZones.get(cle);
  }

  const promesse = (async () => {
    const enCache = await chargerTransportsZoneIndexedDB(lat, lon);
    if (enCache && (enCache.stations.length > 0 || enCache.traces.length > 0)) {
      return enCache;
    }

    // 1. Source principale rapide : Photon reverse + API Open Data SNCF (si en France)
    const [viaPhoton, garesSncf] = await Promise.all([
      chargerStationsViaPhoton(lat, lon, rayonMetres),
      chargerGaresSncfZone(lat, lon, Math.max(rayonMetres, 4000))
    ]);

    if ((viaPhoton && viaPhoton.stations.length > 0) || garesSncf.length > 0) {
      const parCle = new Map();
      [...garesSncf, ...(viaPhoton?.stations || [])].forEach(st => {
        const cleNom = normaliserNomCle(st.nom);
        if (!cleNom) return;
        if (!parCle.has(cleNom)) {
          parCle.set(cleNom, { ...st, lignes: [...(st.lignes || [])] });
        } else {
          const existant = parCle.get(cleNom);
          (st.lignes || []).forEach(l => {
            if (!existant.lignes.some(x => x.mode === l.mode && x.code === l.code)) {
              existant.lignes.push(l);
            }
          });
        }
      });
      const fusion = { stations: Array.from(parCle.values()), traces: viaPhoton?.traces || [] };
      await sauvegarderTransportsZoneIndexedDB(lat, lon, fusion);
      return fusion;
    }

    // 2. Repli Overpass si Photon ne renvoie aucune station
    const r = Math.min(4000, Math.max(1000, rayonMetres));
    const requete = `[out:json][timeout:10];
(
  node["railway"~"^(station|halt|tram_stop)$"](around:${r},${lat},${lon});
  node["station"="subway"](around:${r},${lat},${lon});
  node["public_transport"="station"](around:${r},${lat},${lon});
  way["railway"~"^(station|halt|tram_stop)$"](around:${r},${lat},${lon});
  way["public_transport"="station"](around:${r},${lat},${lon});
  relation["type"="route"]["route"~"^(subway|train|tram|light_rail|monorail)$"](around:${r},${lat},${lon});
);
out body center;`;

    const elements = await executerOverpass(requete);
    if (!elements) {
      cacheMemoireZones.delete(cle);
      return null;
    }

    const resultat = parserElementsTransportOsm(elements);
    if (resultat.stations.length > 0 || resultat.traces.length > 0) {
      await sauvegarderTransportsZoneIndexedDB(lat, lon, resultat);
    }
    return resultat;
  })();

  cacheMemoireZones.set(cle, promesse);
  return promesse;
}
