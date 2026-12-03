import {
  classerTypologieBatiment,
  estPointProcheOuDansPolygone,
  obtenirCleBadgeCanonique,
  synchroniserStatsTypologieQuartier
} from '../constants/typologies.js';
import {
  assemblerSegmentsEnAnneaux,
  batimentChevaucheTram,
  projeterGeoVersLocal,
  segmentsSeCroisent2D
} from '../utils/geometrieGeo.js';

const SERVEURS_OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
];

export const cacheBlocsOsm = new Map();

// Géocode une adresse ou une ville (Nominatim -> Photon -> API Adresse)
export async function geocoderAdresse(requete) {
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(requete)}`;
    const nomRes = await fetch(nomUrl, { headers: { 'Accept-Language': 'fr' } });
    if (nomRes.ok) {
      const arr = await nomRes.json();
      console.log('[Nominatim]', arr);
      if (Array.isArray(arr) && arr.length > 0) {
        const item = arr[0];
        const addr = item.address || {};
        const city = addr.city || addr.town || addr.village || addr.municipality || addr.state || item.name || requete;
        const street = addr.road || addr.pedestrian || addr.square || item.name || requete;
        const country = addr.country || '';
        const shortLabel =
          street && street !== city
            ? `${street}, ${city}${country && country !== 'France' ? ` (${country})` : ''}`
            : `${city}${country && country !== 'France' ? `, ${country}` : ''}`;
        return {
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon),
          label: shortLabel || item.display_name || requete,
          street,
          city,
          country,
          postcode: addr.postcode || ''
        };
      }
    }
  } catch {
    /* repli sur la boîte englobante par défaut */
  }

  try {
    const phRes = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(requete)}&limit=1`);
    if (phRes.ok) {
      const phData = await phRes.json();
      console.log('[Photon]', phData);
      if (phData.features && phData.features.length > 0) {
        const feat = phData.features[0];
        const [lon, lat] = feat.geometry.coordinates;
        const p = feat.properties || {};
        const city = p.city || p.town || p.village || p.name || requete;
        const street = p.street || p.name || requete;
        const country = p.country || '';
        return {
          lat,
          lon,
          label: street !== city ? `${street}, ${city}` : `${city}${country ? `, ${country}` : ''}`,
          street,
          city,
          country,
          postcode: p.postcode || ''
        };
      }
    }
  } catch {
    /* repli sur la boîte englobante par défaut */
  }

  try {
    const res = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(requete)}&limit=1`);
    console.log('[API Adresse]', res);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.features || data.features.length === 0) return null;
    const feat = data.features[0];
    const [lon, lat] = feat.geometry.coordinates;

    return {
      lat,
      lon,
      label: feat.properties.label || requete,
      street: feat.properties.street || feat.properties.name || requete,
      city: feat.properties.city || feat.properties.name || requete,
      country: 'France',
      postcode: feat.properties.postcode || ''
    };

  } catch {
    return null;
  }
}

// Géocodage inverse d'un couple (lat, lon) via Nominatim
export async function geocoderInverseCoords(lat, lon) {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, {
      headers: { 'Accept-Language': 'fr' }
    });
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.municipality || '';
      const street = addr.road || addr.pedestrian || data.name || '';
      const label = [street, city, addr.country].filter(Boolean).join(', ') || data.display_name;
      if (label) return { lat, lon, label, street, city };
    }
  } catch {
    /* repli sur la boîte englobante par défaut */
  }
  return { lat, lon, label: `Position (${lat.toFixed(4)}, ${lon.toFixed(4)})`, street: '', city: '' };
}

// Interroge plusieurs miroirs Overpass en parallèle et garde la première réponse
export async function requeteOverpassRapide(requete) {
  const body = 'data=' + encodeURIComponent(requete);
  const controleurs = SERVEURS_OVERPASS.map(() => new AbortController());

  const appels = SERVEURS_OVERPASS.map((url, idx) => {
    const ctrl = controleurs[idx];
    const minuteur = setTimeout(() => ctrl.abort(), 20000);
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
      signal: ctrl.signal
    })
      .then(async res => {
        clearTimeout(minuteur);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        controleurs.forEach((c, i) => {
          if (i !== idx) c.abort();
        });
        return json;
      })
      .catch(err => {
        clearTimeout(minuteur);
        throw err;
      });
  });

  try {
    return await Promise.any(appels);
  } catch {
    return null;
  }
}

// Récupère les données OSM d'un secteur autour de (lat, lon) ou dans une bbox
export async function recupererQuartierOSM(
  lat,
  lon,
  nomRueCible,
  origineGeo = null,
  rayonPerso = 155,
  bboxPerso = null,
  etatUrbain = null
) {
  const refOrigine = origineGeo || { lat, lon };
  const cleCache = bboxPerso
    ? `bbox_${bboxPerso.map(v => v.toFixed(4)).join('_')}`
    : `${lat.toFixed(4)}_${lon.toFixed(4)}_${rayonPerso}`;
  if (cacheBlocsOsm.has(cleCache) && !origineGeo) return cacheBlocsOsm.get(cleCache);

  let filtreZone = `(around:${rayonPerso},${lat},${lon})`;
  if (Array.isArray(bboxPerso) && bboxPerso.length === 4) {
    const [s, w, n, e] = bboxPerso;
    filtreZone = `(${s.toFixed(6)},${w.toFixed(6)},${n.toFixed(6)},${e.toFixed(6)})`;
  }

  const requete = `[out:json][timeout:22];(
    way["building"]${filtreZone};
    way["leisure"="stadium"]${filtreZone};
    way["highway"~"^(trunk|primary|secondary|tertiary|residential|unclassified|pedestrian)$"]${filtreZone};
    way["tunnel"]["tunnel"!="no"]${filtreZone};
    way["railway"="tram"]${filtreZone};
    way["railway"~"^(station|halt)$"]${filtreZone};
    way["aeroway"~"^(runway|aerodrome|terminal)$"]${filtreZone};
    way["natural"="coastline"]${filtreZone};
    way["natural"~"^(ridge|cliff)$"]${filtreZone};
    way["natural"="water"]["water"~"^(sea|ocean)$"]${filtreZone};
    relation["natural"="water"]["water"~"^(sea|ocean)$"]${filtreZone};
    relation["boundary"="administrative"]["admin_level"="8"]${filtreZone};
    node["railway"~"^(tram_stop|station|halt)$"]${filtreZone};
    node["public_transport"="station"]${filtreZone};
    node["aeroway"~"^(aerodrome|terminal|helipad)$"]${filtreZone};
    node["highway"="bus_stop"]${filtreZone};
    node["natural"="tree"]${filtreZone};
    node["natural"~"^(peak|volcano|saddle)$"]${filtreZone};
    node["amenity"]${filtreZone};
    node["shop"]${filtreZone};
    node["tourism"]${filtreZone};
    node["office"]${filtreZone};
    node["leisure"="stadium"]${filtreZone};
    way["amenity"]["name"]${filtreZone};
    way["shop"]["name"]${filtreZone};
    way["tourism"]["name"]${filtreZone};
  );out geom;`;

  const data = await requeteOverpassRapide(requete);
  console.log('[Overpass]', data);
  if (!data) return null;

  const idsOsm = etatUrbain?.loadedOsmIds || new Set();
  const dernierQuartier = etatUrbain?.lastDistrict || null;
  const nbBatimentsDejaPresents = etatUrbain?.buildingMeshes?.length || 0;

  const noeudsNommes = [];
  const arretsTramBruts = [];
  const busStops = [];
  const trainStations = [];
  const airports = [];
  const trees = [];
  const mountains = [];
  const garesExistantes = dernierQuartier?.trainStations || [];
  const estGareFerroviaire = tags => {
    const nom = tags.name || '';
    const estBoutique = Boolean(tags.shop) || /\b(boutique|agence|billetterie|magasin|relais|relay)\b/i.test(nom);
    const estMetroOuTram =
      tags.station === 'subway' || tags.subway === 'yes' || tags.station === 'tram' || tags.railway === 'tram_stop';
    if (estMetroOuTram) return false;
    if (tags.building === 'train_station') return true;
    if (tags.railway === 'station' || tags.railway === 'halt') return true;
    if (tags.public_transport === 'station' && (tags.train === 'yes' || /\bgare\b/i.test(nom))) return true;
    return !estBoutique && /\bsncf\b/i.test(`${nom} ${tags.operator || ''} ${tags.brand || ''} ${tags.network || ''}`);
  };
  const ajouterGareUnique = (id, x, z, nom) => {
    const dejaPresente =
      trainStations.some(g => Math.hypot(g.x - x, g.z - z) < 35) ||
      garesExistantes.some(g => Math.hypot(g.x - x, g.z - z) < 35);
    if (!dejaPresente) {
      trainStations.push({ id, x, z, name: nom || 'Gare' });
    }
  };

  (data.elements || []).forEach(el => {
    if (el.type !== 'node') return;
    const [px, pz] = projeterGeoVersLocal(el.lat, el.lon, refOrigine);
    const tags = el.tags || {};
    const estGare = estGareFerroviaire(tags);

    if (estGare || tags.railway === 'tram_stop' || tags.railway === 'station' || tags.railway === 'halt') {
      if (idsOsm.has(`n_${el.id}`)) return;
      idsOsm.add(`n_${el.id}`);
      if (estGare) {
        ajouterGareUnique(el.id, px, pz, tags.name || 'Gare');
        return;
      }
      const estTram =
        tags.railway === 'tram_stop' ||
        tags.station === 'tram' ||
        tags.tram === 'yes' ||
        /tram/i.test(tags.name || '');
      const estMetro = tags.station === 'subway' || tags.subway === 'yes' || /^m[ée]tro\b/i.test(tags.name || '');

      if (estTram) {
        const isTerm = tags.terminus === 'yes' || /terminus/i.test(tags.name || '');
        arretsTramBruts.push({ id: el.id, x: px, z: pz, name: tags.name || 'Station Tram', isTerminus: isTerm });
      } else if (!estMetro) {
        ajouterGareUnique(el.id, px, pz, tags.name || 'Gare');
      }
    } else if (tags.aeroway === 'aerodrome' || tags.aeroway === 'terminal' || tags.aeroway === 'helipad') {
      if (idsOsm.has(`n_${el.id}`)) return;
      idsOsm.add(`n_${el.id}`);
      airports.push({
        id: el.id,
        x: px,
        z: pz,
        name: tags.name || tags.iata || (tags.aeroway === 'helipad' ? 'Héliport' : 'Aéroport'),
        iata: tags.iata || '',
        kind: tags.aeroway
      });
    } else if (tags.highway === 'bus_stop') {
      if (idsOsm.has(`n_${el.id}`)) return;
      idsOsm.add(`n_${el.id}`);
      busStops.push({ id: el.id, x: px, z: pz, name: tags.name || 'Arrêt Bus' });
    } else if (tags.natural === 'tree') {
      if (idsOsm.has(`n_${el.id}`)) return;
      idsOsm.add(`n_${el.id}`);
      trees.push([px, pz]);
    } else if (tags.natural === 'peak' || tags.natural === 'volcano' || tags.natural === 'saddle') {
      if (idsOsm.has(`n_${el.id}`)) return;
      idsOsm.add(`n_${el.id}`);
      const altitude = parseFloat(tags.ele) || 0;
      mountains.push({
        id: el.id,
        x: px,
        z: pz,
        name: tags.name || (tags.natural === 'volcano' ? 'Volcan' : tags.natural === 'saddle' ? 'Col' : 'Sommet'),
        ele: altitude,
        kind: tags.natural
      });
    } else if (tags.amenity || tags.shop || tags.tourism || tags.office || tags.craft) {
      const typo = classerTypologieBatiment(tags, 4, 0);
      if (typo.isMajor) {
        const nomAffiche = tags.name ? `${typo.icon} ${tags.name}` : `${typo.icon} ${typo.category}`;
        noeudsNommes.push({
          x: px,
          z: pz,
          name: nomAffiche,
          icon: typo.icon,
          category: typo.category,
          themeKey: typo.themeKey,
          assigned: false
        });
      }
    }
  });

  const buildings = [];
  const roads = [];
  const tramTracks = [];
  const tramStops = [];
  const rawCoastlines = [];
  const waterPolygons = [];
  const communePolygons = [];
  const ridges = [];
  const tunnels = [];
  const runways = [];
  const arretsTramExistants = dernierQuartier?.tramStops || [];

  arretsTramBruts.forEach(arret => {
    const normNom = (arret.name || '').trim().toLowerCase();
    const doublonExistant = arretsTramExistants.find(
      s => Math.hypot(s.x - arret.x, s.z - arret.z) < 18 || (normNom && normNom !== 'station tram' && (s.name || '').trim().toLowerCase() === normNom && Math.hypot(s.x - arret.x, s.z - arret.z) < 35)
    );
    if (doublonExistant) {
      if (arret.isTerminus) doublonExistant.isTerminus = true;
      return;
    }

    const doublonLocal = tramStops.find(
      s => Math.hypot(s.x - arret.x, s.z - arret.z) < 18 || (normNom && normNom !== 'station tram' && (s.name || '').trim().toLowerCase() === normNom && Math.hypot(s.x - arret.x, s.z - arret.z) < 35)
    );
    if (doublonLocal) {
      doublonLocal.x = (doublonLocal.x + arret.x) / 2;
      doublonLocal.z = (doublonLocal.z + arret.z) / 2;
      if (arret.isTerminus) doublonLocal.isTerminus = true;
    } else {
      tramStops.push({ ...arret });
    }
  });

  const typologyCounts = {};
  const typologyThemesMap = {};
  let totalNiveaux = 0;
  const rueMinuscule = (nomRueCible || '').toLowerCase();

  (data.elements || []).forEach(el => {
    if (el.type !== 'way' || !el.geometry || el.geometry.length < 2) return;
    const tags = el.tags || {};
    if (tags.railway === 'tram') {
      if (idsOsm.has(`w_${el.id}`)) return;
      const pts = el.geometry.map(g => projeterGeoVersLocal(g.lat, g.lon, refOrigine));
      if (pts.length >= 2) {
        idsOsm.add(`w_${el.id}`);
        tramTracks.push(pts);
        if (tags.tunnel && tags.tunnel !== 'no') {
          tunnels.push({ id: el.id, pts, name: tags.name || '', kind: 'rail', width: 2.4 });
        }
      }
    }
  });

  const toutesVoiesTram = [...(dernierQuartier?.tramTracks || []), ...tramTracks];

  (data.elements || []).forEach(el => {
    if (el.type !== 'way' || !el.geometry || el.geometry.length < 2) return;
    if (idsOsm.has(`w_${el.id}`)) return;

    const tags = el.tags || {};
    const pts = el.geometry.map(g => projeterGeoVersLocal(g.lat, g.lon, refOrigine));
    if (pts.length < 2) return;

    if (tags.building && pts.length >= 3) {
      if (batimentChevaucheTram(pts, toutesVoiesTram)) {
        idsOsm.add(`w_${el.id}`);
        return;
      }
      idsOsm.add(`w_${el.id}`);
      const niveaux = parseFloat(tags['building:levels']) || (tags.height ? Math.round(parseFloat(tags.height) / 3.1) : 4);
      const hauteur = parseFloat(tags.height) || niveaux * 3.1;
      const typo = classerTypologieBatiment(tags, niveaux, buildings.length + nbBatimentsDejaPresents);

      let cx = 0;
      let cz = 0;
      pts.forEach(([x, z]) => { cx += x; cz += z; });
      cx /= pts.length;
      cz /= pts.length;

      if (estGareFerroviaire(tags)) {
        ajouterGareUnique(el.id, cx, cz, tags.name || 'Gare');
      }

      let label = tags.name ? `${typo.icon} ${tags.name}` : typo.themeKey === 'pharmacy' ? '✚ Pharmacie' : '';
      let subLabel = tags.name || typo.themeKey === 'pharmacy' ? typo.category.toUpperCase() : '';
      let isPoi = Boolean((tags.name || typo.themeKey === 'pharmacy') && typo.isMajor);
      let finalCat = typo.category;
      let finalThemeKey = typo.themeKey;
      let finalThemeKeys = null;
      const activitesDetectees = [];
      const clesCategories = [];
      const libellesParCle = {};

      if (typo.isMajor) {
        activitesDetectees.push({
          icon: typo.icon,
          category: typo.category,
          themeKey: typo.themeKey,
          label: tags.name ? `${typo.icon} ${tags.name}` : `${typo.icon} ${typo.category}`
        });
      }

      const poisProches = typo.themeKey === 'gare'
        ? []
        : noeudsNommes
            .filter(n => !n.assigned && estPointProcheOuDansPolygone(n.x, n.z, pts, 1.45))
            .sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));

      poisProches.forEach(n => {
        n.assigned = true;
        const existeDeja = activitesDetectees.some(
          act => act.label.toLowerCase() === n.name.toLowerCase() || (act.themeKey === n.themeKey && n.name === `${n.icon} ${n.category}`)
        );
        if (!existeDeja) {
          activitesDetectees.push({ icon: n.icon, category: n.category, themeKey: n.themeKey, label: n.name });
        }
      });

      if (activitesDetectees.length > 0) {
        const principal = activitesDetectees[0];
        finalCat = principal.category;
        finalThemeKey = principal.themeKey;
        isPoi = true;
        if (activitesDetectees.length === 1) {
          label = principal.label;
          subLabel = principal.category.toUpperCase();
        } else {
          label = activitesDetectees.map(a => a.label).join('\n');
          subLabel = [...new Set(activitesDetectees.map(a => a.category.replace(/\s★+.*$/, '').toUpperCase()))].join(' + ');
          finalThemeKeys = activitesDetectees.map(a => a.themeKey);
        }
      } else if (!label && tags['addr:housenumber']) {
        label = `${typo.icon} N° ${tags['addr:housenumber']}`;
        subLabel = typo.category.toUpperCase();
      }

      if (activitesDetectees.length > 0) {
        activitesDetectees.forEach(act => {
          const cCle = obtenirCleBadgeCanonique(act.icon, act.category);
          if (cCle && !cCle.includes('undefined')) {
            typologyCounts[cCle] = (typologyCounts[cCle] || 0) + 1;
            typologyThemesMap[cCle] = act.themeKey;
            if (!clesCategories.includes(cCle)) clesCategories.push(cCle);
            if (!libellesParCle[cCle]) libellesParCle[cCle] = act.label;
          }
        });
      } else {
        const cleCompteur = obtenirCleBadgeCanonique(typo.icon, finalCat);
        if (cleCompteur && !cleCompteur.includes('undefined')) {
          typologyCounts[cleCompteur] = (typologyCounts[cleCompteur] || 0) + 1;
          typologyThemesMap[cleCompteur] = finalThemeKey;
          if (!clesCategories.includes(cleCompteur)) clesCategories.push(cleCompteur);
          if (label) libellesParCle[cleCompteur] = label;
        }
      }
      totalNiveaux += niveaux;

      buildings.push({
        id: el.id,
        footprint: pts,
        height: Math.min(28, hauteur * 0.48),
        levels: niveaux,
        typology: subLabel || finalCat,
        themeKey: finalThemeKey,
        themeKeys: finalThemeKeys,
        categoryKeys: clesCategories,
        activityLabelsByKey: libellesParCle,
        addrCity: tags['addr:city'] || '',
        label,
        subLabel,
        isPoi
      });
    } else if (tags.highway) {
      idsOsm.add(`w_${el.id}`);
      const rName = tags.name || '';
      const hw = tags.highway;
      const isMain = (rueMinuscule && rName.toLowerCase().includes(rueMinuscule)) || ['trunk', 'primary', 'secondary'].includes(hw);
      const largeurs = { trunk: 4.1, primary: 3.7, secondary: 3.1, tertiary: 2.5, residential: 2.1, pedestrian: 2.0, unclassified: 1.9 };
      const largeur = largeurs[hw] || 2.1;
      const estTunnel = Boolean(tags.tunnel && tags.tunnel !== 'no');
      roads.push({ id: el.id, pts, name: rName, addrCity: tags['addr:city'] || '', isMain, isTunnel: estTunnel, width: largeur });
      if (estTunnel) {
        tunnels.push({ id: el.id, pts, name: rName, kind: 'road', width: largeur });
      }
    } else if (tags.tunnel && tags.tunnel !== 'no') {
      idsOsm.add(`w_${el.id}`);
      tunnels.push({ id: el.id, pts, name: tags.name || '', kind: tags.railway ? 'rail' : 'road', width: tags.railway ? 2.4 : 3.0 });
    } else if (tags.natural === 'ridge' || tags.natural === 'cliff') {
      idsOsm.add(`w_${el.id}`);
      ridges.push({ id: el.id, pts, name: tags.name || '', kind: tags.natural });
    } else if (tags.aeroway === 'runway') {
      idsOsm.add(`w_${el.id}`);
      runways.push({ id: el.id, pts, name: tags.ref || tags.name || 'Piste', width: 5.5 });
    } else if ((tags.aeroway === 'aerodrome' || tags.aeroway === 'terminal') && pts.length >= 2) {
      idsOsm.add(`w_${el.id}`);
      let sx = 0;
      let sz = 0;
      pts.forEach(([px, pz]) => { sx += px; sz += pz; });
      const cx = sx / pts.length;
      const cz = sz / pts.length;
      if (!airports.some(a => Math.hypot(a.x - cx, a.z - cz) < 40)) {
        airports.push({
          id: el.id,
          x: cx,
          z: cz,
          name: tags.name || tags.iata || 'Aéroport',
          iata: tags.iata || '',
          kind: tags.aeroway
        });
      }
    } else if (tags.natural === 'coastline') {
      idsOsm.add(`w_${el.id}`);
      rawCoastlines.push(pts);
    } else if (tags.natural === 'water' && (tags.water === 'sea' || tags.water === 'ocean')) {
      idsOsm.add(`w_${el.id}`);
      if (pts.length >= 3) waterPolygons.push({ pts, isSea: true });
    } else if (estGareFerroviaire(tags)) {
      idsOsm.add(`w_${el.id}`);
      let sx = 0;
      let sz = 0;
      pts.forEach(([px, pz]) => { sx += px; sz += pz; });
      ajouterGareUnique(el.id, sx / pts.length, sz / pts.length, tags.name || 'Gare');
    } else if ((tags.amenity || tags.shop || tags.tourism || tags.office) && tags.name && pts.length >= 3) {
      idsOsm.add(`w_${el.id}`);
      const typo = classerTypologieBatiment(tags, 2, buildings.length);
      if (typo.isMajor) {
        const cCle = obtenirCleBadgeCanonique(typo.icon, typo.category);
        if (cCle && !cCle.includes('undefined')) {
          const libelleComplet = `${typo.icon} ${tags.name}`;
          typologyCounts[cCle] = (typologyCounts[cCle] || 0) + 1;
          typologyThemesMap[cCle] = typo.themeKey;
          buildings.push({
            id: `way_poi_${el.id}`,
            footprint: pts,
            height: 4,
            levels: 1,
            typology: typo.category.toUpperCase(),
            themeKey: typo.themeKey,
            categoryKeys: [cCle],
            activityLabelsByKey: { [cCle]: libelleComplet },
            label: libelleComplet,
            subLabel: typo.category.toUpperCase(),
            isPoi: true,
            isStandalonePoi: true
          });
        }
      }
    }
  });

  // Conserve aussi les POIs OSM non rattachés à un polygone de bâtiment (pour la vue satellite et les badges)
  noeudsNommes.forEach((n, idx) => {
    if (n.assigned) return;
    const cCle = obtenirCleBadgeCanonique(n.icon, n.category);
    if (!cCle || cCle.includes('undefined')) return;
    const r = 0.7;
    typologyCounts[cCle] = (typologyCounts[cCle] || 0) + 1;
    typologyThemesMap[cCle] = n.themeKey;
    buildings.push({
      id: `poi_${idx}_${Math.round(n.x)}_${Math.round(n.z)}`,
      footprint: [
        [n.x - r, n.z - r],
        [n.x + r, n.z - r],
        [n.x + r, n.z + r],
        [n.x - r, n.z + r]
      ],
      height: 4,
      levels: 1,
      typology: n.category.toUpperCase(),
      themeKey: n.themeKey,
      categoryKeys: [cCle],
      activityLabelsByKey: { [cCle]: n.name },
      label: n.name,
      subLabel: n.category.toUpperCase(),
      isPoi: true,
      isStandalonePoi: true
    });
  });

  (data.elements || []).forEach(el => {
    if (el.type !== 'relation' || !Array.isArray(el.members)) return;
    const tags = el.tags || {};
    if (tags.boundary === 'administrative' && String(tags.admin_level) === '8' && tags.name) {
      const relCle = `admin8_${el.id}`;
      const dejaCharge =
        idsOsm.has(relCle) || (dernierQuartier?.communePolygons || []).some(p => p.relId === el.id);
      if (dejaCharge) return;
      idsOsm.add(relCle);

      const voiesExterieures = [];
      el.members.forEach(m => {
        if (m.type === 'way' && m.role !== 'inner' && Array.isArray(m.geometry) && m.geometry.length >= 2) {
          voiesExterieures.push(m.geometry.map(g => projeterGeoVersLocal(g.lat, g.lon, refOrigine)));
        }
      });
      assemblerSegmentsEnAnneaux(voiesExterieures).forEach(ringPts => {
        communePolygons.push({ relId: el.id, name: tags.name.trim(), pts: ringPts });
      });
      return;
    }

    if (idsOsm.has(`r_${el.id}`)) return;
    if (tags.natural === 'water' && (tags.water === 'sea' || tags.water === 'ocean')) {
      idsOsm.add(`r_${el.id}`);
      el.members.forEach(m => {
        if (m.type === 'way' && m.role !== 'inner' && Array.isArray(m.geometry) && m.geometry.length >= 3) {
          waterPolygons.push({ pts: m.geometry.map(g => projeterGeoVersLocal(g.lat, g.lon, refOrigine)), isSea: true });
        }
      });
    }
  });

  const coastlines = [];
  if (rawCoastlines.length > 0) {
    // Points de repère terrestres (bâtiments et routes) pour garantir que la mer reste côté large
    const pointsTerre = [];
    for (let i = 0; i < buildings.length; i++) {
      const fp = buildings[i].footprint;
      if (!fp || fp.length === 0) continue;
      let sx = 0;
      let sz = 0;
      for (let j = 0; j < fp.length; j++) {
        sx += fp[j][0];
        sz += fp[j][1];
      }
      pointsTerre.push([sx / fp.length, sz / fp.length]);
    }
    for (let i = 0; i < roads.length; i++) {
      const rPts = roads[i].pts;
      if (!rPts || rPts.length === 0) continue;
      for (let j = 0; j < rPts.length; j += 2) {
        pointsTerre.push(rPts[j]);
      }
    }

    const restants = rawCoastlines.map(seg => seg.slice());
    while (restants.length > 0) {
      let chaine = restants.shift();
      let fusionne = true;
      while (fusionne) {
        fusionne = false;
        const debut = chaine[0];
        const fin = chaine[chaine.length - 1];
        for (let i = 0; i < restants.length; i++) {
          const cand = restants[i];
          if (Math.hypot(fin[0] - cand[0][0], fin[1] - cand[0][1]) < 1.2) {
            chaine = chaine.concat(cand.slice(1));
          } else if (Math.hypot(debut[0] - cand[cand.length - 1][0], debut[1] - cand[cand.length - 1][1]) < 1.2) {
            chaine = cand.slice(0, -1).concat(chaine);
          } else {
            continue;
          }
          restants.splice(i, 1);
          fusionne = true;
          break;
        }
      }

      if (chaine.length >= 2) {
        // Vérifie si le côté droit (-dz, dx) pointe bien vers la mer et non vers les bâtiments/routes
        if (pointsTerre.length > 0) {
          let scoreDroite = 0;
          let scoreGauche = 0;
          const pasSonde = Math.max(1, Math.floor(chaine.length / 12));
          for (let i = 0; i < chaine.length - 1; i += pasSonde) {
            const dx = chaine[i + 1][0] - chaine[i][0];
            const dz = chaine[i + 1][1] - chaine[i][1];
            const len = Math.hypot(dx, dz);
            if (len < 0.2) continue;
            const ux = -dz / len;
            const uz = dx / len;
            const mx = (chaine[i][0] + chaine[i + 1][0]) * 0.5;
            const mz = (chaine[i][1] + chaine[i + 1][1]) * 0.5;
            for (const distSonde of [14, 34, 65]) {
              const rx = mx + ux * distSonde;
              const rz = mz + uz * distSonde;
              const lx = mx - ux * distSonde;
              const lz = mz - uz * distSonde;
              for (let k = 0; k < pointsTerre.length; k++) {
                const tx = pointsTerre[k][0];
                const tz = pointsTerre[k][1];
                if (Math.hypot(tx - rx, tz - rz) < 18) scoreDroite += 1;
                if (Math.hypot(tx - lx, tz - lz) < 18) scoreGauche += 1;
              }
            }
          }
          if (scoreDroite > scoreGauche) {
            chaine = chaine.slice().reverse();
          }
        }

        coastlines.push(chaine);

        const pointsPropres = [chaine[0]];
        for (let i = 1; i < chaine.length; i++) {
          const prev = pointsPropres[pointsPropres.length - 1];
          if (Math.hypot(chaine[i][0] - prev[0], chaine[i][1] - prev[1]) >= 0.4) {
            pointsPropres.push(chaine[i]);
          }
        }
        if (pointsPropres.length >= 2) {
          const profondeurMer = 240;
          const n = pointsPropres.length;
          const normales = [];
          const distances = [];

          for (let i = 0; i < n; i++) {
            let nx = 0;
            let nz = 0;
            let nxRef = 0;
            let nzRef = 0;
            if (i > 0) {
              const dx = pointsPropres[i][0] - pointsPropres[i - 1][0];
              const dz = pointsPropres[i][1] - pointsPropres[i - 1][1];
              const len = Math.hypot(dx, dz) || 1;
              nxRef = -dz / len;
              nzRef = dx / len;
              nx += nxRef;
              nz += nzRef;
            }
            if (i < n - 1) {
              const dx = pointsPropres[i + 1][0] - pointsPropres[i][0];
              const dz = pointsPropres[i + 1][1] - pointsPropres[i][1];
              const len = Math.hypot(dx, dz) || 1;
              const rx = -dz / len;
              const rz = dx / len;
              if (i === 0) {
                nxRef = rx;
                nzRef = rz;
              }
              nx += rx;
              nz += rz;
            }
            const normLen = Math.hypot(nx, nz) || 1;
            const ux = nx / normLen;
            const uz = nz / normLen;
            const dot = Math.max(0.45, ux * nxRef + uz * nzRef);
            let distMax = Math.min(profondeurMer * 1.6, profondeurMer / dot);

            // Empêche l'extrusion de traverser une presqu'île, un quai ou un bassin jusqu'aux bâtiments
            const px = pointsPropres[i][0];
            const pz = pointsPropres[i][1];
            for (let k = 0; k < pointsTerre.length; k++) {
              const vx = pointsTerre[k][0] - px;
              const vz = pointsTerre[k][1] - pz;
              const proj = vx * ux + vz * uz;
              if (proj > 2 && proj < distMax) {
                const perp = Math.abs(vx * -uz + vz * ux);
                if (perp < 12) {
                  distMax = Math.max(2, proj - 4);
                }
              }
            }
            normales.push([ux, uz]);
            distances.push(distMax);
          }

          // Empêche l'extrusion de traverser un autre trait de côte (bordure blanche)
          const toutesCotes = coastlines;
          for (let i = 0; i < n; i++) {
            const px = pointsPropres[i][0];
            const pz = pointsPropres[i][1];
            const [ux, uz] = normales[i];
            const lx = px + ux * distances[i];
            const lz = pz + uz * distances[i];
            for (let c = 0; c < toutesCotes.length; c++) {
              const cote = toutesCotes[c];
              for (let s = 0; s < cote.length - 1; s++) {
                if (cote === chaine && (s === i || s === i - 1)) continue;
                const [ax, az] = cote[s];
                const [bx, bz] = cote[s + 1];
                if (segmentsSeCroisent2D(px, pz, lx, lz, ax, az, bx, bz)) {
                  const mx = (ax + bx) * 0.5 - px;
                  const mz = (az + bz) * 0.5 - pz;
                  const dCote = mx * ux + mz * uz;
                  if (dCote > 1) {
                    distances[i] = Math.min(distances[i], Math.max(1, dCote - 1));
                  }
                }
              }
            }
          }

          // Évite tout croisement de normales dans les baies concaves serrées
          for (let pass = 0; pass < 3; pass++) {
            for (let i = 0; i < n - 1; i++) {
              const p1 = pointsPropres[i];
              const p2 = pointsPropres[i + 1];
              const l1 = [p1[0] + normales[i][0] * distances[i], p1[1] + normales[i][1] * distances[i]];
              const l2 = [p2[0] + normales[i + 1][0] * distances[i + 1], p2[1] + normales[i + 1][1] * distances[i + 1]];
              const croise =
                segmentsSeCroisent2D(p1[0], p1[1], l1[0], l1[1], p2[0], p2[1], l2[0], l2[1]) ||
                (l2[0] - l1[0]) * (p2[0] - p1[0]) + (l2[1] - l1[1]) * (p2[1] - p1[1]) < 0;
              if (croise) {
                distances[i] *= 0.45;
                distances[i + 1] *= 0.45;
              }
            }
          }

          const pointsLarge = pointsPropres.map((p, i) => [
            p[0] + normales[i][0] * distances[i],
            p[1] + normales[i][1] * distances[i]
          ]);

          // Un quad jointif par segment : impossible pour la triangulation de déborder côté terre
          for (let i = 0; i < n - 1; i++) {
            const p1 = pointsPropres[i];
            const p2 = pointsPropres[i + 1];
            const l1 = pointsLarge[i];
            const l2 = pointsLarge[i + 1];
            const dx = p2[0] - p1[0];
            const dz = p2[1] - p1[1];
            const nx = -dz;
            const nz = dx;
            // Vérifie que l1 et l2 restent strictement du côté mer de [p1, p2]
            if ((l1[0] - p1[0]) * nx + (l1[1] - p1[1]) * nz <= 0) continue;
            if ((l2[0] - p2[0]) * nx + (l2[1] - p2[1]) * nz <= 0) continue;
            waterPolygons.push({
              pts: [p1, p2, l2, l1],
              isSea: true
            });
          }
        }
      } else {
        coastlines.push(chaine);
      }
    }
  }

  if (tramTracks.length > 0 && !tramStops.some(s => s.isTerminus) && tramStops.length > 0) {
    tramStops[0].isTerminus = true;
  }

  const resultat = {
    buildings,
    roads,
    tramTracks,
    tramStops,
    busStops,
    trainStations,
    airports,
    runways,
    trees,
    mountains,
    ridges,
    tunnels,
    waterPolygons,
    coastlines,
    communePolygons,
    typologyCounts,
    typologyThemesMap,
    avgLevels: buildings.length > 0 ? Math.max(1, Math.round(totalNiveaux / buildings.length) - 1) : 5
  };
  synchroniserStatsTypologieQuartier(resultat);
  cacheBlocsOsm.set(cleCache, resultat);
  return resultat;
}

// Convertit un type Google Places (New) vers nos catégories et badges
function classerTypeGooglePlaces(primaryType = '', types = []) {
  const tous = [primaryType, ...(Array.isArray(types) ? types : [])].map(t => String(t || '').toLowerCase());
  const aType = liste => tous.some(t => liste.includes(t));

  if (aType(['train_station', 'transit_station', 'light_rail_station'])) {
    return { icon: '🚉', category: 'Gare', themeKey: 'gare', estGare: true };
  }
  if (aType(['hospital', 'medical_clinic', 'doctor', 'dentist'])) {
    return { icon: '🏥', category: 'Hôpital', themeKey: 'hospital' };
  }
  if (aType(['pharmacy', 'drugstore'])) {
    return { icon: '✚', category: 'Pharmacie', themeKey: 'pharmacy' };
  }
  if (aType(['gas_station', 'electric_vehicle_charging_station'])) {
    return { icon: '⛽', category: 'Station-service', themeKey: 'fuel' };
  }
  if (aType(['bank', 'atm'])) {
    return { icon: '🏦', category: 'Banque', themeKey: 'bank' };
  }
  if (aType(['bakery'])) {
    return { icon: '🥖', category: 'Boulangerie', themeKey: 'bakery' };
  }
  if (aType(['school', 'primary_school', 'secondary_school', 'university', 'preschool'])) {
    return { icon: '🎓', category: 'École', themeKey: 'school' };
  }
  if (aType(['hotel', 'lodging', 'motel', 'hostel', 'resort_hotel'])) {
    return { icon: '🏨', category: 'Hôtel', themeKey: 'hotel' };
  }
  if (aType(['mosque'])) {
    return { icon: '🕌', category: 'Mosquée', themeKey: 'mosque' };
  }
  if (aType(['church', 'place_of_worship'])) {
    return { icon: '⛪', category: 'Église', themeKey: 'church' };
  }
  if (aType(['restaurant', 'cafe', 'bar', 'fast_food_restaurant', 'bistro', 'coffee_shop'])) {
    return { icon: '🍽️', category: 'Brasserie / Café', themeKey: 'food' };
  }
  if (aType(['city_hall', 'library', 'museum', 'post_office', 'police', 'movie_theater', 'performing_arts_theater'])) {
    return { icon: '🏛️', category: 'Équipement Public', themeKey: 'public' };
  }
  if (aType(['corporate_office', 'lawyer', 'accounting', 'insurance_agency', 'real_estate_agency'])) {
    return { icon: '🏢', category: 'Entreprise', themeKey: 'office' };
  }
  return { icon: '🛍️', category: 'Commerce', themeKey: 'shop' };
}

// Récupère les vrais lieux Google Maps (Places API New) autour de (lat, lon) si une clé API est fournie
const cacheGooglePlaces = new Map();
export async function recupererLieuxGooglePlaces(lat, lon, origineGeo, cleGooglePlaces, rayonMetres = 450) {
  const cleApi = (cleGooglePlaces || '').trim();
  if (!cleApi || !origineGeo) return null;

  const cleCache = `${lat.toFixed(3)}_${lon.toFixed(3)}_${rayonMetres}`;
  if (cacheGooglePlaces.has(cleCache)) return cacheGooglePlaces.get(cleCache);

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': cleApi,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.primaryType,places.types,places.location,places.rating,places.userRatingCount'
      },
      body: JSON.stringify({
        maxResultCount: 20,
        languageCode: 'fr',
        locationRestriction: {
          circle: {
            center: { latitude: lat, longitude: lon },
            radius: rayonMetres
          }
        }
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const places = Array.isArray(data.places) ? data.places : [];
    const buildings = [];
    const trainStations = [];

    places.forEach(p => {
      const pLat = p.location?.latitude;
      const pLon = p.location?.longitude;
      const nom = p.displayName?.text;
      if (typeof pLat !== 'number' || typeof pLon !== 'number' || !nom) return;
      const [px, pz] = projeterGeoVersLocal(pLat, pLon, origineGeo);
      const cls = classerTypeGooglePlaces(p.primaryType, p.types);
      const texteNote =
        typeof p.rating === 'number'
          ? ` • ★ ${p.rating.toFixed(1)}${p.userRatingCount ? ` (${p.userRatingCount})` : ''}`
          : '';
      const libelleComplet = `${cls.icon} ${nom}${texteNote}`;

      if (cls.estGare) {
        trainStations.push({ id: `gp_${p.id}`, x: px, z: pz, name: nom });
        return;
      }

      const cCle = obtenirCleBadgeCanonique(cls.icon, cls.category);
      const r = 0.7;
      buildings.push({
        id: `gp_${p.id}`,
        footprint: [
          [px - r, pz - r],
          [px + r, pz - r],
          [px + r, pz + r],
          [px - r, pz + r]
        ],
        height: 4,
        levels: 1,
        typology: cls.category.toUpperCase(),
        themeKey: cls.themeKey,
        categoryKeys: [cCle],
        activityLabelsByKey: { [cCle]: libelleComplet },
        label: libelleComplet,
        subLabel: `${cls.category.toUpperCase()}${texteNote}`,
        isPoi: true,
        isStandalonePoi: true,
        source: 'google'
      });
    });

    const bloc = {
      buildings,
      roads: [],
      tramTracks: [],
      tramStops: [],
      busStops: [],
      trainStations,
      airports: [],
      runways: [],
      trees: [],
      mountains: [],
      ridges: [],
      tunnels: [],
      waterPolygons: [],
      coastlines: [],
      communePolygons: []
    };
    cacheGooglePlaces.set(cleCache, bloc);
    return bloc;
  } catch {
    return null;
  }
}

// Convertit les catégories Geoapify Places v2 vers nos badges
function classerCategoriesGeoapify(categories = []) {
  const liste = Array.isArray(categories) ? categories.map(c => String(c || '').toLowerCase()) : [];
  const contient = prefixe => liste.some(c => c === prefixe || c.startsWith(`${prefixe}.`));

  if (contient('public_transport.train')) return { icon: '🚉', category: 'Gare', themeKey: 'gare', estGare: true };
  if (contient('healthcare.hospital') || contient('healthcare.clinic')) return { icon: '🏥', category: 'Hôpital', themeKey: 'hospital' };
  if (contient('healthcare.pharmacy')) return { icon: '✚', category: 'Pharmacie', themeKey: 'pharmacy' };
  if (contient('service.vehicle.fuel')) return { icon: '⛽', category: 'Station-service', themeKey: 'fuel' };
  if (contient('service.financial')) return { icon: '🏦', category: 'Banque', themeKey: 'bank' };
  if (contient('commercial.food_and_drink.bakery')) return { icon: '🥖', category: 'Boulangerie', themeKey: 'bakery' };
  if (contient('education')) return { icon: '🎓', category: 'École', themeKey: 'school' };
  if (contient('accommodation.hotel') || contient('accommodation.motel') || contient('accommodation.hostel')) {
    return { icon: '🏨', category: 'Hôtel', themeKey: 'hotel' };
  }
  if (contient('religion.place_of_worship.islam')) return { icon: '🕌', category: 'Mosquée', themeKey: 'mosque' };
  if (contient('religion.place_of_worship')) return { icon: '⛪', category: 'Église', themeKey: 'church' };
  if (contient('sport.stadium')) return { icon: '🏟️', category: 'Stade', themeKey: 'stadium' };
  if (contient('catering')) return { icon: '🍽️', category: 'Brasserie / Café', themeKey: 'food' };
  if (contient('entertainment.museum') || contient('entertainment.culture') || contient('service.post') || contient('service.police')) {
    return { icon: '🏛️', category: 'Équipement Public', themeKey: 'public' };
  }
  if (contient('office')) return { icon: '🏢', category: 'Entreprise', themeKey: 'office' };
  return { icon: '🛍️', category: 'Commerce', themeKey: 'shop' };
}

// Récupère les lieux autour de (lat, lon) via Geoapify Places API v2 (3 000 req/jour gratuit sans CB)
const cacheGeoapifyPlaces = new Map();
export async function recupererLieuxGeoapify(lat, lon, origineGeo, cleGeoapify, rayonMetres = 650) {
  const cleApi = (cleGeoapify || '').trim();
  if (!cleApi || !origineGeo) return null;

  const cleCache = `${lat.toFixed(3)}_${lon.toFixed(3)}_${rayonMetres}`;
  if (cacheGeoapifyPlaces.has(cleCache)) return cacheGeoapifyPlaces.get(cleCache);

  const categories = [
    'commercial',
    'catering',
    'accommodation',
    'healthcare',
    'education',
    'service.financial',
    'service.vehicle.fuel',
    'service.post',
    'public_transport.train',
    'sport.stadium',
    'office',
    'religion.place_of_worship'
  ].join(',');

  try {
    const url = `https://api.geoapify.com/v2/places?categories=${encodeURIComponent(categories)}&filter=circle:${lon.toFixed(5)},${lat.toFixed(5)},${rayonMetres}&limit=80&lang=fr&apiKey=${encodeURIComponent(cleApi)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const features = Array.isArray(data.features) ? data.features : [];
    const buildings = [];
    const trainStations = [];

    features.forEach((f, idx) => {
      const props = f.properties || {};
      const pLat = typeof props.lat === 'number' ? props.lat : f.geometry?.coordinates?.[1];
      const pLon = typeof props.lon === 'number' ? props.lon : f.geometry?.coordinates?.[0];
      const nom = (props.name || '').trim();
      if (typeof pLat !== 'number' || typeof pLon !== 'number' || !nom) return;

      const [px, pz] = projeterGeoVersLocal(pLat, pLon, origineGeo);
      const cls = classerCategoriesGeoapify(props.categories);
      const idUnique = `geoapify_${props.place_id || `${idx}_${Math.round(px)}_${Math.round(pz)}`}`;

      if (cls.estGare) {
        trainStations.push({ id: idUnique, x: px, z: pz, name: nom });
        return;
      }

      const cCle = obtenirCleBadgeCanonique(cls.icon, cls.category);
      const libelleComplet = `${cls.icon} ${nom}`;
      const r = 0.7;
      buildings.push({
        id: idUnique,
        footprint: [
          [px - r, pz - r],
          [px + r, pz - r],
          [px + r, pz + r],
          [px - r, pz + r]
        ],
        height: 4,
        levels: 1,
        typology: cls.category.toUpperCase(),
        themeKey: cls.themeKey,
        categoryKeys: [cCle],
        activityLabelsByKey: { [cCle]: libelleComplet },
        label: libelleComplet,
        subLabel: cls.category.toUpperCase(),
        isPoi: true,
        isStandalonePoi: true,
        source: 'geoapify'
      });
    });

    const bloc = {
      buildings,
      roads: [],
      tramTracks: [],
      tramStops: [],
      busStops: [],
      trainStations,
      airports: [],
      runways: [],
      trees: [],
      mountains: [],
      ridges: [],
      tunnels: [],
      waterPolygons: [],
      coastlines: [],
      communePolygons: []
    };
    cacheGeoapifyPlaces.set(cleCache, bloc);
    return bloc;
  } catch {
    return null;
  }
}

// Crée un quartier vide de secours si Overpass est indisponible
export function creerQuartierVideNeutre(libelleRue) {
  return {
    buildings: [],
    roads: libelleRue ? [{ id: 101, pts: [[-30, 0], [30, 0]], name: libelleRue, isMain: true, width: 3.6 }] : [],
    tramTracks: [],
    tramStops: [],
    busStops: [],
    trainStations: [],
    airports: [],
    runways: [],
    trees: [],
    mountains: [],
    ridges: [],
    tunnels: [],
    waterPolygons: [],
    coastlines: [],
    communePolygons: [],
    typologyCounts: {},
    typologyThemesMap: {},
    avgLevels: 4
  };
}
