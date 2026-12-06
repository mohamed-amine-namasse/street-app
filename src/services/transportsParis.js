import { ECHELLE_CARTE_GEO, projeterGeoVersLocal } from '../utils/geometrieGeo.js';

// Limites géographiques de l'Île-de-France (Paris, Versailles, Évry, Corbeil-Essonnes, etc.)
export const BORNES_PARIS = [
  [1.44, 48.12],
  [3.56, 49.25]
];

export const CENTRE_PARIS = { lat: 48.8584, lon: 2.347 };

// Couleurs officielles RATP / Île-de-France Mobilités
export const COULEURS_LIGNES = {
  '1': '#FFCE00',
  '2': '#0064B0',
  '3': '#9F9825',
  '3bis': '#98D4E2',
  '4': '#C04191',
  '5': '#F28E42',
  '6': '#83C491',
  '7': '#F3A4BA',
  '7bis': '#83C491',
  '8': '#CEADD2',
  '9': '#D5C900',
  '10': '#E3B32A',
  '11': '#8D5E2A',
  '12': '#00814F',
  '13': '#98D4E2',
  '14': '#662483',
  A: '#E3051C',
  B: '#5291CE',
  C: '#FFCE00',
  D: '#00814F',
  E: '#C04191',
  H: '#8D5E2A',
  J: '#D5C900',
  K: '#9F9825',
  L: '#CEADD2',
  N: '#00A88F',
  P: '#F28E42',
  R: '#F3A4BA',
  U: '#B90845',
  T1: '#0064B0',
  T2: '#C04191',
  T3a: '#F28E42',
  T3b: '#00814F',
  T4: '#E3B32A',
  T5: '#662483',
  T6: '#E3051C',
  T7: '#8D5E2A',
  T8: '#9F9825',
  T9: '#5291CE',
  T10: '#9F9825',
  T11: '#F28E42',
  T12: '#B90845',
  T13: '#8D5E2A'
};

export function estDansParis(lat, lon) {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    lon >= BORNES_PARIS[0][0] &&
    lon <= BORNES_PARIS[1][0] &&
    lat >= BORNES_PARIS[0][1] &&
    lat <= BORNES_PARIS[1][1]
  );
}

export function normaliserModeTransport(modeBrut = '') {
  const m = String(modeBrut).toUpperCase();
  if (m.includes('METRO')) return 'Métro';
  if (m.includes('RER') || m.includes('TRAIN') || m.includes('TRANSILIEN')) return 'RER / Train';
  if (m.includes('TRAM')) return 'Tram';
  return 'Métro';
}

function estLigneExclueTer(props = {}) {
  const texte = `${props.mode || ''} ${props.indice_lig || ''} ${props.res_com || ''} ${props.exploitant || ''}`.toUpperCase();
  return /\bTER\b|NOMAD|NORMAN/.test(texte);
}

function formaterCodeLigne(modePropre, codeBrut) {
  const code = String(codeBrut || '').trim();
  if (modePropre === 'Tram') {
    if (!code) return 'T';
    return /^t/i.test(code) ? `T${code.slice(1)}` : `T${code}`;
  }
  return code;
}

export function obtenirCouleurLigne(mode, code) {
  const m = normaliserModeTransport(mode);
  const brute = String(code || '').trim();
  const cle = m === 'Tram' && brute && !/^t/i.test(brute) ? `T${brute}` : brute;
  if (COULEURS_LIGNES[cle]) return COULEURS_LIGNES[cle];
  if (m !== 'Tram' && COULEURS_LIGNES[brute]) return COULEURS_LIGNES[brute];
  if (m === 'RER / Train') return '#3b82f6';
  if (m === 'Tram') return '#14b8a6';
  return '#f59e0b';
}

export function obtenirIconeMode(mode) {
  const m = normaliserModeTransport(mode);
  if (m === 'Métro') return '🚇';
  if (m === 'RER / Train') return '🚆';
  return '🚊';
}

// Retourne les classes Tailwind d'une pastille de ligne (ronde pour le métro, rectangulaire arrondie sinon)
export function obtenirClassePastilleLigne(mode, compact = false) {
  const estMetro = normaliserModeTransport(mode) === 'Métro';
  if (compact) {
    return estMetro
      ? 'inline-flex items-center justify-center min-w-4.5 h-4.5 px-1 rounded-full text-[9px] font-mono-tech font-bold text-slate-950'
      : 'inline-block text-[9px] font-mono-tech font-bold px-1.5 py-0.5 rounded text-slate-950';
  }
  return estMetro
    ? 'inline-flex items-center justify-center min-w-6 h-6 px-1.5 rounded-full text-xs font-mono-tech font-bold text-slate-950 shadow'
    : 'inline-flex items-center text-xs font-mono-tech font-bold px-2.5 py-0.5 rounded-lg text-slate-950 shadow';
}

function creerLigne(mode, code) {
  const modePropre = normaliserModeTransport(mode);
  const codePropre = formaterCodeLigne(modePropre, code);
  const libelle =
    modePropre === 'RER / Train' && /^[A-E]$/i.test(codePropre)
      ? codePropre.toUpperCase()
      : codePropre;
  return {
    mode: modePropre,
    code: codePropre,
    libelle,
    couleur: obtenirCouleurLigne(modePropre, codePropre)
  };
}

// Pôles majeurs parisiens (Métro, RER / Train, Tramway) disponibles dès le démarrage
const STATIONS_SOCLE_PARIS = [
  { id: 'st_chatelet', nom: 'Châtelet – Les Halles', lat: 48.8606, lon: 2.347, exploitant: 'RATP / SNCF', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '4'), creerLigne('Métro', '7'), creerLigne('Métro', '11'), creerLigne('Métro', '14'), creerLigne('RER', 'A'), creerLigne('RER', 'B'), creerLigne('RER', 'D')] },
  { id: 'st_gdn', nom: 'Gare du Nord', lat: 48.8809, lon: 2.3553, exploitant: 'SNCF / RATP', lignes: [creerLigne('Métro', '4'), creerLigne('Métro', '5'), creerLigne('RER', 'B'), creerLigne('RER', 'D'), creerLigne('RER', 'E'), creerLigne('TRAIN', 'H'), creerLigne('TRAIN', 'K')] },
  { id: 'st_gdl', nom: 'Gare de Lyon', lat: 48.8448, lon: 2.3735, exploitant: 'SNCF / RATP', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '14'), creerLigne('RER', 'A'), creerLigne('RER', 'D'), creerLigne('TRAIN', 'R')] },
  { id: 'st_stlazare', nom: 'Gare Saint-Lazare', lat: 48.8763, lon: 2.3254, exploitant: 'SNCF / RATP', lignes: [creerLigne('Métro', '3'), creerLigne('Métro', '12'), creerLigne('Métro', '13'), creerLigne('Métro', '14'), creerLigne('RER', 'E'), creerLigne('TRAIN', 'J'), creerLigne('TRAIN', 'L')] },
  { id: 'st_montparnasse', nom: 'Gare Montparnasse', lat: 48.8414, lon: 2.321, exploitant: 'SNCF / RATP', lignes: [creerLigne('Métro', '4'), creerLigne('Métro', '6'), creerLigne('Métro', '12'), creerLigne('Métro', '13'), creerLigne('TRAIN', 'N')] },
  { id: 'st_est', nom: "Gare de l'Est", lat: 48.8768, lon: 2.359, exploitant: 'SNCF / RATP', lignes: [creerLigne('Métro', '4'), creerLigne('Métro', '5'), creerLigne('Métro', '7'), creerLigne('TRAIN', 'P')] },
  { id: 'st_republique', nom: 'République', lat: 48.8674, lon: 2.3636, exploitant: 'RATP', lignes: [creerLigne('Métro', '3'), creerLigne('Métro', '5'), creerLigne('Métro', '8'), creerLigne('Métro', '9'), creerLigne('Métro', '11')] },
  { id: 'st_bastille', nom: 'Bastille', lat: 48.8531, lon: 2.3691, exploitant: 'RATP', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '5'), creerLigne('Métro', '8')] },
  { id: 'st_nation', nom: 'Nation', lat: 48.8483, lon: 2.3958, exploitant: 'RATP', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '2'), creerLigne('Métro', '6'), creerLigne('Métro', '9'), creerLigne('RER', 'A')] },
  { id: 'st_etoile', nom: 'Charles de Gaulle – Étoile', lat: 48.8738, lon: 2.295, exploitant: 'RATP', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '2'), creerLigne('Métro', '6'), creerLigne('RER', 'A')] },
  { id: 'st_opera', nom: 'Opéra / Auber', lat: 48.8706, lon: 2.3324, exploitant: 'RATP', lignes: [creerLigne('Métro', '3'), creerLigne('Métro', '7'), creerLigne('Métro', '8'), creerLigne('RER', 'A')] },
  { id: 'st_concorde', nom: 'Concorde', lat: 48.8656, lon: 2.3212, exploitant: 'RATP', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '8'), creerLigne('Métro', '12')] },
  { id: 'st_hoteldeville', nom: 'Hôtel de Ville', lat: 48.8574, lon: 2.3515, exploitant: 'RATP', lignes: [creerLigne('Métro', '1'), creerLigne('Métro', '11')] },
  { id: 'st_odeon', nom: 'Odéon / Saint-Michel', lat: 48.8528, lon: 2.341, exploitant: 'RATP / SNCF', lignes: [creerLigne('Métro', '4'), creerLigne('Métro', '10'), creerLigne('RER', 'B'), creerLigne('RER', 'C')] },
  { id: 'st_luxembourg', nom: 'Luxembourg', lat: 48.8456, lon: 2.3398, exploitant: 'RATP', lignes: [creerLigne('RER', 'B')] },
  { id: 'st_denfert', nom: 'Denfert-Rochereau', lat: 48.8339, lon: 2.3324, exploitant: 'RATP', lignes: [creerLigne('Métro', '4'), creerLigne('Métro', '6'), creerLigne('RER', 'B')] },
  { id: 'st_italie', nom: "Place d'Italie", lat: 48.8312, lon: 2.3556, exploitant: 'RATP', lignes: [creerLigne('Métro', '5'), creerLigne('Métro', '6'), creerLigne('Métro', '7')] },
  { id: 'st_bfm', nom: 'Bibliothèque François-Mitterrand', lat: 48.8298, lon: 2.376, exploitant: 'RATP / SNCF', lignes: [creerLigne('Métro', '14'), creerLigne('RER', 'C')] },
  { id: 'st_trocadero', nom: 'Trocadéro', lat: 48.863, lon: 2.2872, exploitant: 'RATP', lignes: [creerLigne('Métro', '6'), creerLigne('Métro', '9')] },
  { id: 'st_birhakeim', nom: 'Bir-Hakeim / Champ de Mars', lat: 48.8549, lon: 2.2896, exploitant: 'RATP / SNCF', lignes: [creerLigne('Métro', '6'), creerLigne('RER', 'C')] },
  { id: 'st_motte', nom: 'La Motte-Picquet – Grenelle', lat: 48.8491, lon: 2.2981, exploitant: 'RATP', lignes: [creerLigne('Métro', '6'), creerLigne('Métro', '8'), creerLigne('Métro', '10')] },
  { id: 'st_invalides', nom: 'Invalides', lat: 48.8612, lon: 2.3144, exploitant: 'RATP / SNCF', lignes: [creerLigne('Métro', '8'), creerLigne('Métro', '13'), creerLigne('RER', 'C')] },
  { id: 'st_pigalle', nom: 'Pigalle', lat: 48.8822, lon: 2.3375, exploitant: 'RATP', lignes: [creerLigne('Métro', '2'), creerLigne('Métro', '12')] },
  { id: 'st_barbes', nom: 'Barbès – Rochechouart', lat: 48.8838, lon: 2.3496, exploitant: 'RATP', lignes: [creerLigne('Métro', '2'), creerLigne('Métro', '4')] },
  { id: 'st_belleville', nom: 'Belleville', lat: 48.8721, lon: 2.3769, exploitant: 'RATP', lignes: [creerLigne('Métro', '2'), creerLigne('Métro', '11')] },
  { id: 'st_gambetta', nom: 'Gambetta', lat: 48.8649, lon: 2.3985, exploitant: 'RATP', lignes: [creerLigne('Métro', '3'), creerLigne('Métro', '3bis')] },
  { id: 'st_portemaillot', nom: 'Porte Maillot', lat: 48.878, lon: 2.2824, exploitant: 'RATP / SNCF', lignes: [creerLigne('Métro', '1'), creerLigne('RER', 'C'), creerLigne('RER', 'E'), creerLigne('TRAMWAY', '3b')] },
  { id: 'st_portevincennes', nom: 'Porte de Vincennes', lat: 48.8471, lon: 2.4108, exploitant: 'RATP', lignes: [creerLigne('Métro', '1'), creerLigne('TRAMWAY', '3a'), creerLigne('TRAMWAY', '3b')] },
  { id: 'st_citeu', nom: 'Cité Universitaire', lat: 48.8213, lon: 2.3389, exploitant: 'RATP', lignes: [creerLigne('RER', 'B'), creerLigne('TRAMWAY', '3a')] },
  { id: 'st_portedversailles', nom: 'Porte de Versailles', lat: 48.8322, lon: 2.2877, exploitant: 'RATP', lignes: [creerLigne('Métro', '12'), creerLigne('TRAMWAY', 'T2'), creerLigne('TRAMWAY', '3a')] },
  { id: 'st_balard', nom: 'Balard', lat: 48.8364, lon: 2.2781, exploitant: 'RATP', lignes: [creerLigne('Métro', '8'), creerLigne('TRAMWAY', '3a')] },
  { id: 'st_rosaparks', nom: 'Rosa Parks', lat: 48.8964, lon: 2.3738, exploitant: 'SNCF / RATP', lignes: [creerLigne('RER', 'E'), creerLigne('TRAMWAY', '3b')] },
  { id: 'st_chapelle', nom: 'Porte de la Chapelle', lat: 48.8979, lon: 2.3592, exploitant: 'RATP', lignes: [creerLigne('Métro', '12'), creerLigne('TRAMWAY', '3b')] },
  { id: 'st_garigliano', nom: 'Pont du Garigliano', lat: 48.8384, lon: 2.2704, exploitant: 'RATP / SNCF', lignes: [creerLigne('RER', 'C'), creerLigne('TRAMWAY', '3a')] },
  { id: 'st_louvre', nom: 'Louvre – Rivoli', lat: 48.8608, lon: 2.3411, exploitant: 'RATP', lignes: [creerLigne('Métro', '1')] }
];

let cacheStationsMemoire = null;
let cacheTracesMemoire = null;
const cacheGraphesTraces = new Map();

// Récupère toutes les stations du réseau ferré parisien (Métro, RER, Train, Tramway) depuis Open Data IDFM
export async function chargerStationsOpenDataParis() {
  if (cacheStationsMemoire) return cacheStationsMemoire;

  const parNom = new Map();
  const enregistrerStation = (nomBrut, lat, lon, exploitant, ligneObj) => {
    const nom = String(nomBrut || '').trim();
    if (!nom || !estDansParis(lat, lon)) return;
    const cle = nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    if (!parNom.has(cle)) {
      parNom.set(cle, {
        id: `idfm_${cle}`,
        nom,
        lat,
        lon,
        exploitant: exploitant || 'RATP',
        lignes: []
      });
    }
    const st = parNom.get(cle);
    const existe = st.lignes.some(l => l.mode === ligneObj.mode && l.code === ligneObj.code);
    if (!existe) st.lignes.push(ligneObj);
  };

  STATIONS_SOCLE_PARIS.forEach(s => {
    s.lignes.forEach(l => enregistrerStation(s.nom, s.lat, s.lon, s.exploitant, l));
  });

  try {
    const urlGares =
      'https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/emplacement-des-gares-idf/exports/geojson?where=in_bbox(geo_point_2d,48.12,1.44,49.25,3.56)';
    const resGares = await fetch(urlGares);
    if (resGares.ok) {
      const jsonGares = await resGares.json();
      // 1) JSON global brut retourné par l'API IDFM
      console.log('[IDFM] JSON global (total entrées brutes) :', jsonGares?.features?.[0]);

      (jsonGares?.features || []).forEach(feat => {
        const p = feat?.properties || {};
        if (estLigneExclueTer(p)) return;
        const coords = feat?.geometry?.coordinates;
        const lat = Number(p.geo_point_2d?.lat ?? coords?.[1]);
        const lon = Number(p.geo_point_2d?.lon ?? coords?.[0]);
        const indice = p.indice_lig || p.res_com || '';
        if (indice && Number.isFinite(lat) && Number.isFinite(lon)) {
          // 2) Ciblage d'une station précise dans le flux brut (ex. Châtelet)
          if (/chatelet|châtelet/i.test(p.nom_zdc || p.nom_gares || '')) {
            console.log('[IDFM] Entrée brute ciblée (Châtelet) :', {
              nom: p.nom_zdc || p.nom_gares,
              mode: p.mode,
              ligne: indice,
              lat,
              lon
            });
          }
          enregistrerStation(
            p.nom_zdc || p.nom_gares,
            lat,
            lon,
            p.exploitant || 'IDFM',
            creerLigne(p.mode || 'METRO', indice)
          );
        }
      });
    }
  } catch {
    /* repli transparent sur STATIONS_SOCLE_PARIS */
  }

  const resultat = Array.from(parNom.values());
  // 3) Résultat final fusionné par pôle (ex. toutes les lignes de Châtelet regroupées)
  console.log('[IDFM] Station fusionnée finale (Châtelet) :', resultat.find(s => /châtelet/i.test(s.nom)));
  if (resultat.length > STATIONS_SOCLE_PARIS.length) {
    cacheStationsMemoire = resultat;
  }
  return resultat;
}

// Charge l'intégralité des tracés linéaires colorés du réseau ferré parisien (Métro, RER, Train, Tram)
export async function chargerTracesReseauFerreParis() {
  if (cacheTracesMemoire) return cacheTracesMemoire;

  try {
    const url =
      'https://data.iledefrance-mobilites.fr/api/explore/v2.1/catalog/datasets/traces-du-reseau-ferre-idf/exports/geojson?where=in_bbox(geo_point_2d,48.12,1.44,49.25,3.56)';
    const res = await fetch(url);
    if (!res.ok) return { type: 'FeatureCollection', features: [] };
    const data = await res.json();
    const features = [];
    (data?.features || []).forEach(feat => {
      if (!feat?.geometry) return;
      const p = feat.properties || {};
      if (estLigneExclueTer(p)) return;
      const mode = normaliserModeTransport(p.mode);
      const indiceFormate = formaterCodeLigne(mode, p.indice_lig || p.res_com || '');
      const hexa = String(p.colourweb_hexa || '').trim();
      const couleur = /^[0-9a-fA-F]{6}$/.test(hexa)
        ? `#${hexa}`
        : obtenirCouleurLigne(mode, indiceFormate);
      features.push({
        type: 'Feature',
        properties: {
          ligne: p.res_com ? formaterCodeLigne(mode, p.res_com) : indiceFormate,
          indice: indiceFormate,
          mode,
          couleur
        },
        geometry: feat.geometry
      });
    });
    const collection = { type: 'FeatureCollection', features };
    if (features.length > 0) cacheTracesMemoire = collection;
    return collection;
  } catch {
    return { type: 'FeatureCollection', features: [] };
  }
}

// Retourne la liste initiale synchrone pour un premier rendu immédiat
export function obtenirStationsInitialesParis() {
  return STATIONS_SOCLE_PARIS;
}

// Filtre les tracés linéaires du réseau ferré selon le mode sélectionné ('Tous', 'Métro', 'RER / Train', 'Tram')
export function filtrerTracesReseauParMode(collectionTraces, filtreMode = 'Tous') {
  if (!collectionTraces || !Array.isArray(collectionTraces.features)) {
    return { type: 'FeatureCollection', features: [] };
  }
  if (!filtreMode || filtreMode === 'Tous') return collectionTraces;
  return {
    type: 'FeatureCollection',
    features: collectionTraces.features.filter(f => f?.properties?.mode === filtreMode)
  };
}

// Projette les stations dans le repère local et ne conserve strictement que les lignes du mode filtré
export function projeterStationsParis(listeStations, origineGeo, filtreMode = 'Tous') {
  const ref = origineGeo || CENTRE_PARIS;
  const source = Array.isArray(listeStations) && listeStations.length > 0 ? listeStations : STATIONS_SOCLE_PARIS;
  const estFiltreActif = Boolean(filtreMode && filtreMode !== 'Tous');

  const resultat = [];
  source.forEach(st => {
    const lignesActives = estFiltreActif
      ? (st.lignes || []).filter(l => l.mode === filtreMode)
      : st.lignes || [];

    if (lignesActives.length === 0) return;

    const [x, z] = projeterGeoVersLocal(st.lat, st.lon, ref);
    const modesPresents = [...new Set(lignesActives.map(l => l.mode))];
    const modePrincipal = estFiltreActif
      ? filtreMode
      : modesPresents.includes('RER / Train')
        ? 'RER / Train'
        : modesPresents.includes('Métro')
          ? 'Métro'
          : 'Tram';

    const demi = 7 * ECHELLE_CARTE_GEO;
    const footprint = [
      [x - demi, z - demi],
      [x + demi, z - demi],
      [x + demi, z + demi],
      [x - demi, z + demi]
    ];

    const couleurPrincipale = lignesActives[0]?.couleur || obtenirCouleurLigne(modePrincipal, '');

    resultat.push({
      ...st,
      lignes: lignesActives,
      modePrincipal,
      modesPresents,
      icone: obtenirIconeMode(modePrincipal),
      couleurPrincipale,
      resumeLignes: lignesActives.slice(0, 4).map(l => l.libelle).join(' · '),
      x,
      z,
      footprint,
      height: 16
    });
  });

  return resultat;
}

function distanceMetresGeo(a, b) {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const latMoy = (((a.lat + b.lat) * 0.5) * Math.PI) / 180;
  const x = dLon * Math.cos(latMoy) * 6371000;
  const y = dLat * 6371000;
  return Math.hypot(x, y);
}

function vitesseModeTransport(mode) {
  if (mode === 'RER / Train') return 11.5;
  if (mode === 'Métro') return 7.8;
  return 4.8;
}

function coutMarche(distanceMetres) {
  return distanceMetres > 400
    ? distanceMetres / 1.25 + (distanceMetres - 400) * 1.4
    : distanceMetres / 1.25;
}

// File de priorité minimale pour Dijkstra sur le graphe des stations IDFM
function pousserTas(tas, noeud) {
  tas.push(noeud);
  let i = tas.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (tas[parent].cout <= tas[i].cout) break;
    [tas[parent], tas[i]] = [tas[i], tas[parent]];
    i = parent;
  }
}

function extraireTas(tas) {
  const sommet = tas[0];
  const dernier = tas.pop();
  if (tas.length > 0) {
    tas[0] = dernier;
    let i = 0;
    const n = tas.length;
    while (true) {
      let minIdx = i;
      const g = 2 * i + 1;
      const d = 2 * i + 2;
      if (g < n && tas[g].cout < tas[minIdx].cout) minIdx = g;
      if (d < n && tas[d].cout < tas[minIdx].cout) minIdx = d;
      if (minIdx === i) break;
      [tas[i], tas[minIdx]] = [tas[minIdx], tas[i]];
      i = minIdx;
    }
  }
  return sommet;
}

// Recherche le meilleur chemin multi-correspondances (0 à 2 correspondances) via Dijkstra
function rechercherCheminMultiCorrespondances(depart, arrivee, catalogue, penalitesLignes = new Map()) {
  const stationsParLigne = new Map();
  catalogue.forEach(st => {
    (st.lignes || []).forEach(l => {
      const cle = `${l.mode}|${l.code}`;
      if (!stationsParLigne.has(cle)) stationsParLigne.set(cle, { ligne: l, stations: [] });
      stationsParLigne.get(cle).stations.push(st);
    });
  });

  const prochesDepart = [...catalogue]
    .map(s => ({ station: s, dist: distanceMetresGeo(depart, s) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 6);

  const prochesArrivee = [...catalogue]
    .map(s => ({ station: s, dist: distanceMetresGeo(arrivee, s) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 8);

  const ciblesArrivee = new Map(prochesArrivee.map(c => [c.station.id, c.dist]));
  const meilleursCouts = new Map();
  const tas = [];

  prochesDepart.forEach(c => {
    pousserTas(tas, {
      station: c.station,
      nbTroncons: 0,
      cout: coutMarche(c.dist),
      distDep: c.dist,
      apresMarche: false,
      precedent: null
    });
  });

  let meilleureArrivee = null;

  while (tas.length > 0) {
    const courant = extraireTas(tas);
    if (meilleureArrivee && courant.cout >= meilleureArrivee.coutTotal) break;

    const cleVisite = `${courant.station.id}|${courant.nbTroncons}`;
    if ((meilleursCouts.get(cleVisite) ?? Infinity) <= courant.cout) continue;
    meilleursCouts.set(cleVisite, courant.cout);

    const distArr = ciblesArrivee.get(courant.station.id);
    if (distArr !== undefined && courant.nbTroncons >= 1) {
      const coutTotal = courant.cout + coutMarche(distArr);
      if (!meilleureArrivee || coutTotal < meilleureArrivee.coutTotal) {
        meilleureArrivee = { noeud: courant, distArr, coutTotal };
      }
    }

    if (courant.nbTroncons >= 3) continue;

    // 1. Tronçons ferrés sur chaque ligne desservant la station
    (courant.station.lignes || []).forEach(ligne => {
      const groupe = stationsParLigne.get(`${ligne.mode}|${ligne.code}`);
      if (!groupe) return;
      const vitesse = vitesseModeTransport(ligne.mode);
      const penalite = courant.nbTroncons === 0 ? 150 : 180;
      groupe.stations.forEach(voisine => {
        if (voisine.id === courant.station.id) return;
        const distRail = distanceMetresGeo(courant.station, voisine);
        const penaliteLigne = penalitesLignes.get(`${ligne.mode}|${ligne.code}`) || 0;
        const coutSuivant = courant.cout + distRail / vitesse + penalite + penaliteLigne;
        if (meilleureArrivee && coutSuivant >= meilleureArrivee.coutTotal) return;
        pousserTas(tas, {
          station: voisine,
          nbTroncons: courant.nbTroncons + 1,
          cout: coutSuivant,
          apresMarche: false,
          precedent: courant,
          typeSegment: 'transit',
          ligne,
          distSegment: distRail
        });
      });
    });

    // 2. Correspondance piétonne courte (< 300 m) vers une station voisine
    if (courant.nbTroncons >= 1 && !courant.apresMarche) {
      catalogue.forEach(voisine => {
        if (voisine.id === courant.station.id) return;
        const distPied = distanceMetresGeo(courant.station, voisine);
        if (distPied > 300) return;
        const coutSuivant = courant.cout + distPied / 1.25 + 120;
        if (meilleureArrivee && coutSuivant >= meilleureArrivee.coutTotal) return;
        pousserTas(tas, {
          station: voisine,
          nbTroncons: courant.nbTroncons,
          cout: coutSuivant,
          apresMarche: true,
          precedent: courant,
          typeSegment: 'corresp_pied',
          distSegment: distPied
        });
      });
    }
  }

  if (meilleureArrivee) {
    const segments = [];
    let curseur = meilleureArrivee.noeud;
    let stDep = curseur.station;
    let distDep = curseur.distDep ?? 0;
    while (curseur) {
      if (curseur.precedent) {
        segments.unshift({
          type: curseur.typeSegment,
          de: curseur.precedent.station,
          vers: curseur.station,
          ligne: curseur.ligne,
          dist: curseur.distSegment
        });
      } else {
        stDep = curseur.station;
        distDep = curseur.distDep ?? 0;
      }
      curseur = curseur.precedent;
    }
    return {
      stDep,
      distDep,
      stArr: meilleureArrivee.noeud.station,
      distArr: meilleureArrivee.distArr,
      segments
    };
  }

  // Repli garanti entre les stations les plus proches si aucun chemin n'est relié
  const depCand = prochesDepart[0];
  const arrCand = prochesArrivee[0];
  const ligneSecours = depCand.station.lignes[0] || creerLigne('Métro', '1');
  return {
    stDep: depCand.station,
    distDep: depCand.dist,
    stArr: arrCand.station,
    distArr: arrCand.dist,
    segments: [
      {
        type: 'transit',
        de: depCand.station,
        vers: arrCand.station,
        ligne: ligneSecours,
        dist: distanceMetresGeo(depCand.station, arrCand.station)
      }
    ]
  };
}

// Construit (et met en cache) le graphe topologique des voies d'une ligne à partir des tracés IDFM
function obtenirGrapheTraceLigne(ligne) {
  if (!ligne || !cacheTracesMemoire?.features?.length) return null;
  const cle = `${ligne.mode}|${ligne.code}`;
  if (cacheGraphesTraces.has(cle)) return cacheGraphesTraces.get(cle);

  const featuresLigne = cacheTracesMemoire.features.filter(f => {
    const p = f.properties || {};
    return (
      p.mode === ligne.mode &&
      (p.indice === ligne.code || p.ligne === ligne.code || p.ligne === ligne.libelle)
    );
  });
  if (featuresLigne.length === 0) {
    cacheGraphesTraces.set(cle, null);
    return null;
  }

  const sommets = [];
  const indexParCle = new Map();
  const extremites = [];

  const obtenirSommet = (lon, lat, groupeId) => {
    const clePt = `${Math.round(lon * 1e5)}_${Math.round(lat * 1e5)}`;
    if (indexParCle.has(clePt)) return indexParCle.get(clePt);
    const idx = sommets.length;
    sommets.push({ lon, lat, groupeId, voisins: [] });
    indexParCle.set(clePt, idx);
    return idx;
  };

  const ajouterArete = (a, b, dist) => {
    if (a === b) return;
    if (!sommets[a].voisins.some(v => v.idx === b)) {
      sommets[a].voisins.push({ idx: b, dist });
    }
    if (!sommets[b].voisins.some(v => v.idx === a)) {
      sommets[b].voisins.push({ idx: a, dist });
    }
  };

  let groupeId = 0;
  featuresLigne.forEach(feat => {
    const geom = feat.geometry;
    if (!geom) return;
    const polylignes =
      geom.type === 'LineString'
        ? [geom.coordinates]
        : geom.type === 'MultiLineString'
          ? geom.coordinates
          : [];
    polylignes.forEach(coords => {
      if (!Array.isArray(coords) || coords.length < 2) return;
      const gId = groupeId++;
      let prevIdx = null;
      let firstIdx = null;
      coords.forEach(([lon, lat]) => {
        if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
        const idx = obtenirSommet(lon, lat, gId);
        if (firstIdx === null) firstIdx = idx;
        if (prevIdx !== null && prevIdx !== idx) {
          const dist = distanceMetresGeo(sommets[prevIdx], sommets[idx]);
          ajouterArete(prevIdx, idx, dist);
        }
        prevIdx = idx;
      });
      if (firstIdx !== null) extremites.push(firstIdx);
      if (prevIdx !== null && prevIdx !== firstIdx) extremites.push(prevIdx);
    });
  });

  if (sommets.length < 2) {
    cacheGraphesTraces.set(cle, null);
    return null;
  }

  // Raccorde les extrémités de tronçons proches (< 150 m) pour assurer la continuité aux bifurcations
  extremites.forEach(idxExt => {
    const sA = sommets[idxExt];
    let meilleurIdx = -1;
    let meilleurDist = 150;
    for (let i = 0; i < sommets.length; i++) {
      if (i === idxExt || sommets[i].groupeId === sA.groupeId) continue;
      const d = distanceMetresGeo(sA, sommets[i]);
      if (d < meilleurDist) {
        meilleurDist = d;
        meilleurIdx = i;
      }
    }
    if (meilleurIdx !== -1) {
      ajouterArete(idxExt, meilleurIdx, meilleurDist);
    }
  });

  const graphe = { sommets };
  cacheGraphesTraces.set(cle, graphe);
  return graphe;
}

// Calcule le chemin réel le long des voies IDFM entre deux stations d'une même ligne
function tracerCheminSurReseauLigne(stationDep, stationArr, ligne) {
  const graphe = obtenirGrapheTraceLigne(ligne);
  if (!graphe) return null;
  const { sommets } = graphe;

  let idxDep = -1;
  let distDepMin = 1500;
  let idxArr = -1;
  let distArrMin = 1500;

  for (let i = 0; i < sommets.length; i++) {
    const d1 = distanceMetresGeo(stationDep, sommets[i]);
    if (d1 < distDepMin) {
      distDepMin = d1;
      idxDep = i;
    }
    const d2 = distanceMetresGeo(stationArr, sommets[i]);
    if (d2 < distArrMin) {
      distArrMin = d2;
      idxArr = i;
    }
  }
  if (idxDep === -1 || idxArr === -1) return null;

  const dists = new Float64Array(sommets.length).fill(Infinity);
  const precedents = new Int32Array(sommets.length).fill(-1);
  const visites = new Uint8Array(sommets.length);
  dists[idxDep] = 0;

  const tas = [];
  pousserTas(tas, { idx: idxDep, cout: 0 });

  while (tas.length > 0) {
    const { idx } = extraireTas(tas);
    if (visites[idx]) continue;
    visites[idx] = 1;
    if (idx === idxArr) break;

    const voisins = sommets[idx].voisins;
    for (let i = 0; i < voisins.length; i++) {
      const { idx: vIdx, dist } = voisins[i];
      if (visites[vIdx]) continue;
      const nvDist = dists[idx] + dist;
      if (nvDist < dists[vIdx]) {
        dists[vIdx] = nvDist;
        precedents[vIdx] = idx;
        pousserTas(tas, { idx: vIdx, cout: nvDist });
      }
    }
  }

  if (!Number.isFinite(dists[idxArr])) return null;

  const cheminIndices = [];
  let cur = idxArr;
  while (cur !== -1) {
    cheminIndices.push(cur);
    if (cur === idxDep) break;
    cur = precedents[cur];
  }
  cheminIndices.reverse();

  const coords = [
    [stationDep.lon, stationDep.lat],
    ...cheminIndices.map(i => [sommets[i].lon, sommets[i].lat]),
    [stationArr.lon, stationArr.lat]
  ];
  return {
    coords,
    distanceMetres: dists[idxArr] + distDepMin + distArrMin
  };
}

// Extrait et trie dans l'ordre du trajet les arrêts intermédiaires d'une ligne entre deux stations
function extraireArretsIntermediaires(stationDep, stationArr, ligne, catalogue = [], traceLigne = null) {
  if (!stationDep || !stationArr || !ligne || !Array.isArray(catalogue) || catalogue.length === 0) {
    return [];
  }
  const kx = 111320 * Math.cos((stationDep.lat * Math.PI) / 180);
  const ky = 111132;
  const normNom = s => String(s || '').trim().toLowerCase();
  const nomDep = normNom(stationDep.nom);
  const nomArr = normNom(stationArr.nom);

  // Si on dispose du tracé réel sur les voies IDFM, on filtre strictement le long de ce tracé
  if (traceLigne?.coords?.length >= 2) {
    const pts = traceLigne.coords;
    const cumul = [0];
    for (let i = 1; i < pts.length; i++) {
      const dx = (pts[i][0] - pts[i - 1][0]) * kx;
      const dy = (pts[i][1] - pts[i - 1][1]) * ky;
      cumul.push(cumul[i - 1] + Math.hypot(dx, dy));
    }
    const totalLen = cumul[cumul.length - 1];
    if (totalLen > 1) {
      const vus = new Set([nomDep, nomArr]);
      const candidats = [];
      const seuilRail = 450;

      for (let i = 0; i < catalogue.length; i++) {
        const st = catalogue[i];
        const nomCle = normNom(st.nom);
        if (!nomCle || vus.has(nomCle)) continue;
        const dessertLigne = (st.lignes || []).some(l => l.mode === ligne.mode && l.code === ligne.code);
        if (!dessertLigne) continue;

        let dMin = Infinity;
        let sMeilleur = 0;
        for (let k = 1; k < pts.length; k++) {
          const ax = (pts[k - 1][0] - stationDep.lon) * kx;
          const ay = (pts[k - 1][1] - stationDep.lat) * ky;
          const bx = (pts[k][0] - stationDep.lon) * kx;
          const by = (pts[k][1] - stationDep.lat) * ky;
          const sx = (st.lon - stationDep.lon) * kx;
          const sy = (st.lat - stationDep.lat) * ky;
          const vx = bx - ax;
          const vy = by - ay;
          const segLen2 = vx * vx + vy * vy;
          const frac = segLen2 > 0 ? Math.max(0, Math.min(1, ((sx - ax) * vx + (sy - ay) * vy) / segLen2)) : 0;
          const px = ax + frac * vx;
          const py = ay + frac * vy;
          const d = Math.hypot(sx - px, sy - py);
          if (d < dMin) {
            dMin = d;
            sMeilleur = cumul[k - 1] + frac * (cumul[k] - cumul[k - 1]);
          }
        }

        if (dMin <= seuilRail && sMeilleur > totalLen * 0.01 && sMeilleur < totalLen * 0.99) {
          vus.add(nomCle);
          candidats.push({ id: st.id, nom: st.nom, lat: st.lat, lon: st.lon, s: sMeilleur });
        }
      }

      if (candidats.length > 0) {
        candidats.sort((a, b) => a.s - b.s);
        return candidats.map(({ id, nom, lat, lon }) => ({ id, nom, lat, lon }));
      }
    }
  }

  const vx = (stationArr.lon - stationDep.lon) * kx;
  const vy = (stationArr.lat - stationDep.lat) * ky;
  const len2 = vx * vx + vy * vy;
  if (len2 < 1) return [];
  const len = Math.sqrt(len2);
  const seuilPerp = ligne.mode === 'RER / Train' ? 3500 : 1200;

  const vus = new Set([nomDep, nomArr]);
  const candidats = [];

  for (let i = 0; i < catalogue.length; i++) {
    const st = catalogue[i];
    const nomCle = normNom(st.nom);
    if (!nomCle || vus.has(nomCle)) continue;
    const dessertLigne = (st.lignes || []).some(l => l.mode === ligne.mode && l.code === ligne.code);
    if (!dessertLigne) continue;

    const px = (st.lon - stationDep.lon) * kx;
    const py = (st.lat - stationDep.lat) * ky;
    const t = (px * vx + py * vy) / len2;
    if (t <= 0.02 || t >= 0.98) continue;

    const dPerp = Math.abs(px * vy - py * vx) / len;
    if (dPerp > seuilPerp) continue;

    vus.add(nomCle);
    candidats.push({ id: st.id, nom: st.nom, lat: st.lat, lon: st.lon, t });
  }

  candidats.sort((a, b) => a.t - b.t);
  return candidats.map(({ id, nom, lat, lon }) => ({ id, nom, lat, lon }));
}

const cacheMarcheOsrm = new Map();

// Récupère le tracé piéton réel via OSRM (trottoirs/rues) pour éviter les pointillés en vol d'oiseau
async function obtenirTrajetPiedOsrm(pointA, pointB) {
  const distVol = distanceMetresGeo(pointA, pointB);
  const repli = {
    coordinates: [
      [pointA.lon, pointA.lat],
      [pointB.lon, pointB.lat]
    ],
    distanceMetres: Math.max(30, Math.round(distVol * 1.18))
  };
  if (distVol < 25) return repli;

  const cle = `${pointA.lon.toFixed(5)},${pointA.lat.toFixed(5)}->${pointB.lon.toFixed(5)},${pointB.lat.toFixed(5)}`;
  if (cacheMarcheOsrm.has(cle)) return cacheMarcheOsrm.get(cle);

  const promesse = (async () => {
    try {
      const url = `https://router.project-osrm.org/route/v1/foot/${pointA.lon},${pointA.lat};${pointB.lon},${pointB.lat}?overview=full&geometries=geojson`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout ? AbortSignal.timeout(3500) : undefined
      });
      if (!res.ok) return repli;
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route?.geometry?.coordinates?.length >= 2) {
        return {
          coordinates: route.geometry.coordinates,
          distanceMetres: Math.max(20, Math.round(Number(route.distance) || distVol))
        };
      }
    } catch {
      /* repli sur la ligne directe si OSRM est indisponible */
    }
    return repli;
  })();

  cacheMarcheOsrm.set(cle, promesse);
  return promesse;
}

async function construireResultatItineraire(depart, arrivee, chemin, index = 0, catalogue = []) {
  const features = [];
  const etapes = [];
  const idsStations = new Set([chemin.stDep.id, chemin.stArr.id]);
  const libellesLignes = [];
  const lignesApercu = [];

  // Précharge en parallèle les tracés piétons réels (approche, correspondances à pied, arrivée)
  const segmentsPied = chemin.segments
    .map((seg, idx) => (seg.type === 'corresp_pied' ? { idx, seg } : null))
    .filter(Boolean);
  const [marcheApproche, marcheFinale, ...marchesCorresp] = await Promise.all([
    obtenirTrajetPiedOsrm(depart, chemin.stDep),
    obtenirTrajetPiedOsrm(chemin.stArr, arrivee),
    ...segmentsPied.map(({ seg }) => obtenirTrajetPiedOsrm(seg.de, seg.vers))
  ]);
  const carteMarcheCorresp = new Map();
  segmentsPied.forEach(({ idx }, pos) => {
    carteMarcheCorresp.set(idx, marchesCorresp[pos]);
  });

  let distanceTotale = 0;

  // Étape marche d'approche
  const distMarche1 = marcheApproche.distanceMetres;
  const dureeMarche1 = Math.max(45, Math.round(distMarche1 / 1.25));
  distanceTotale += distMarche1;
  features.push({
    type: 'Feature',
    properties: { couleur: '#38bdf8', pointille: true },
    geometry: {
      type: 'LineString',
      coordinates: marcheApproche.coordinates
    }
  });
  etapes.push({
    id: `etape-marche-1-${index}`,
    icone: '🚶',
    instruction: `Marcher jusqu'à la station ${chemin.stDep.nom}`,
    distanceMetres: distMarche1,
    dureeSecondes: dureeMarche1,
    coordonnees: { lon: chemin.stDep.lon, lat: chemin.stDep.lat }
  });

  // Étapes ferrées et correspondances
  chemin.segments.forEach((seg, idx) => {
    idsStations.add(seg.de.id);
    idsStations.add(seg.vers.id);

    if (seg.type === 'corresp_pied') {
      const trajetCorresp = carteMarcheCorresp.get(idx);
      const distPied = trajetCorresp?.distanceMetres ?? Math.max(30, Math.round(seg.dist * 1.15));
      const dureePied = Math.max(45, Math.round(distPied / 1.25));
      distanceTotale += distPied;
      features.push({
        type: 'Feature',
        properties: { couleur: '#38bdf8', pointille: true },
        geometry: {
          type: 'LineString',
          coordinates: trajetCorresp?.coordinates || [
            [seg.de.lon, seg.de.lat],
            [seg.vers.lon, seg.vers.lat]
          ]
        }
      });
      etapes.push({
        id: `etape-corresp-pied-${index}-${idx}`,
        icone: '🔄',
        instruction: `Correspondance à pied de ${seg.de.nom} vers ${seg.vers.nom}`,
        distanceMetres: distPied,
        dureeSecondes: dureePied,
        coordonnees: { lon: seg.vers.lon, lat: seg.vers.lat }
      });
      return;
    }

    if (idx > 0 && chemin.segments[idx - 1].type === 'transit') {
      etapes.push({
        id: `etape-corresp-${index}-${idx}`,
        icone: '🔄',
        instruction: `Correspondance à ${seg.de.nom} vers ${seg.ligne.libelle}`,
        distanceMetres: 110,
        dureeSecondes: 180,
        coordonnees: { lon: seg.de.lon, lat: seg.de.lat }
      });
      distanceTotale += 110;
    }

    libellesLignes.push(seg.ligne.libelle);
    lignesApercu.push({
      mode: seg.ligne.mode,
      code: seg.ligne.code,
      libelle: seg.ligne.libelle,
      couleur: seg.ligne.couleur
    });
    const traceLigne = tracerCheminSurReseauLigne(seg.de, seg.vers, seg.ligne);
    const arretsIntermediaires = extraireArretsIntermediaires(seg.de, seg.vers, seg.ligne, catalogue, traceLigne);
    arretsIntermediaires.forEach(a => idsStations.add(a.id));
    const nbArrets = arretsIntermediaires.length > 0 ? arretsIntermediaires.length + 1 : Math.max(1, Math.round(seg.dist / 520));
    const distSeg = traceLigne ? Math.round(traceLigne.distanceMetres) : Math.round(seg.dist * 1.12);
    const dureeSeg = Math.max(120, Math.round(distSeg / vitesseModeTransport(seg.ligne.mode)) + 60);
    distanceTotale += distSeg;

    const coordsLigne = traceLigne
      ? traceLigne.coords
      : [
          [seg.de.lon, seg.de.lat],
          ...arretsIntermediaires.map(a => [a.lon, a.lat]),
          [seg.vers.lon, seg.vers.lat]
        ];

    features.push({
      type: 'Feature',
      properties: { couleur: seg.ligne.couleur, pointille: false },
      geometry: {
        type: 'LineString',
        coordinates: coordsLigne
      }
    });
    etapes.push({
      id: `etape-transit-${index}-${idx}`,
      icone: obtenirIconeMode(seg.ligne.mode),
      badgeLigne: seg.ligne.libelle,
      couleurLigne: seg.ligne.couleur,
      stationDepart: seg.de.nom,
      stationArrivee: seg.vers.nom,
      nbArrets,
      arrets: arretsIntermediaires,
      instruction: `Prendre ${seg.ligne.libelle} de ${seg.de.nom} à ${seg.vers.nom} (${nbArrets} arrêt${nbArrets > 1 ? 's' : ''})`,
      distanceMetres: distSeg,
      dureeSecondes: dureeSeg,
      coordonnees: { lon: seg.vers.lon, lat: seg.vers.lat }
    });
  });

  // Étape marche finale
  const distMarche2 = marcheFinale.distanceMetres;
  const dureeMarche2 = Math.max(45, Math.round(distMarche2 / 1.25));
  distanceTotale += distMarche2;
  features.push({
    type: 'Feature',
    properties: { couleur: '#38bdf8', pointille: true },
    geometry: {
      type: 'LineString',
      coordinates: marcheFinale.coordinates
    }
  });
  etapes.push({
    id: `etape-marche-2-${index}`,
    icone: '🚶',
    instruction: `Marcher jusqu'à ${arrivee.libelle || 'votre destination'}`,
    distanceMetres: distMarche2,
    dureeSecondes: dureeMarche2,
    coordonnees: { lon: arrivee.lon, lat: arrivee.lat }
  });

  const dureeTotale = etapes.reduce((acc, e) => acc + (e.dureeSecondes || 0), 0);

  return {
    id: `idfm-itineraire-${index}`,
    source: 'IDFM Multimodal',
    mode: 'transport',
    resumeLigne: libellesLignes.join(' → '),
    lignesApercu,
    distanceMetres: distanceTotale,
    dureeSecondes: dureeTotale,
    geometrie: {
      type: 'FeatureCollection',
      features
    },
    etapes,
    stationsLieesIds: Array.from(idsStations),
    depart,
    arrivee
  };
}

// Calcule jusqu'à 3 propositions d'itinéraires en transports en commun (Métro / RER / Train / Tram + marche)
export async function calculerItinerairesTransportCommun({ depart, arrivee, stations = [], maxPropositions = 3 }) {
  const catalogue = stations.length > 0 ? stations : STATIONS_SOCLE_PARIS;
  const distTotaleVol = distanceMetresGeo(depart, arrivee);

  // Si les deux points sont très proches (< 550 m), la marche directe est plus pertinente
  if (distTotaleVol < 550) {
    const trajetDirect = await obtenirTrajetPiedOsrm(depart, arrivee);
    const dureeMarche = Math.max(60, Math.round(trajetDirect.distanceMetres / 1.25));
    return [
      {
        id: 'idfm-marche-unique',
        source: 'IDFM Multimodal',
        mode: 'transport',
        distanceMetres: trajetDirect.distanceMetres,
        dureeSecondes: dureeMarche,
        resumeLigne: 'À pied direct',
        lignesApercu: [],
        geometrie: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: { couleur: '#38bdf8', pointille: true },
              geometry: {
                type: 'LineString',
                coordinates: trajetDirect.coordinates
              }
            }
          ]
        },
        etapes: [
          {
            id: 'marche-unique',
            icone: '🚶',
            instruction: `Marcher directement jusqu'à ${arrivee.libelle || 'la destination'}`,
            distanceMetres: trajetDirect.distanceMetres,
            dureeSecondes: dureeMarche,
            coordonnees: { lon: arrivee.lon, lat: arrivee.lat }
          }
        ],
        stationsLieesIds: [],
        depart,
        arrivee
      }
    ];
  }

  const propositions = [];
  const signaturesVues = new Set();
  const penalitesLignes = new Map();
  let dureeReference = null;

  for (let passe = 0; passe < maxPropositions + 2 && propositions.length < maxPropositions; passe++) {
    const chemin = rechercherCheminMultiCorrespondances(depart, arrivee, catalogue, penalitesLignes);
    const resultat = await construireResultatItineraire(depart, arrivee, chemin, propositions.length, catalogue);

    if (dureeReference === null) {
      dureeReference = resultat.dureeSecondes;
    }

    if (!signaturesVues.has(resultat.resumeLigne) && resultat.dureeSecondes <= dureeReference * 1.75) {
      signaturesVues.add(resultat.resumeLigne);
      propositions.push(resultat);
    }

    const segmentsTransit = chemin.segments.filter(seg => seg.type === 'transit' && seg.ligne);
    segmentsTransit.forEach((seg, idx) => {
      const cle = `${seg.ligne.mode}|${seg.ligne.code}`;
      const ajout = idx === 0 && segmentsTransit.length > 1 ? 350 : 1100;
      penalitesLignes.set(cle, (penalitesLignes.get(cle) || 0) + ajout);
    });
  }

  return propositions.sort((a, b) => a.dureeSecondes - b.dureeSecondes);
}
