import {
  THEMES_TYPOLOGIE,
  classerTypologieBatiment,
  normaliserTexteRecherche,
  obtenirCentreBatiment,
  obtenirCleBadgeCanonique,
  synchroniserStatsTypologieQuartier
} from '../constants/typologies.js';
import {
  batimentChevaucheTram,
  deprojeterLocalVersGeo,
  distanceGeoMetres,
  projeterGeoVersLocal,
  reclasserElementsParCommune
} from '../utils/geometrieGeo.js';

const PREFIXE_STOCKAGE_VILLE = 'urbanscan3d_city_v1_';
const NOM_BDD_IDB = 'urbanscan3d_cities_idb';
const VERSION_BDD_IDB = 1;
const STORE_VILLES = 'cities';
const STORE_META = 'meta';

let promesseBdd = null;
let cacheMetasVilles = [];

// Ouvre la base IndexedDB des villes
export function ouvrirBaseVilles() {
  if (promesseBdd) return promesseBdd;
  promesseBdd = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const req = indexedDB.open(NOM_BDD_IDB, VERSION_BDD_IDB);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_VILLES)) db.createObjectStore(STORE_VILLES, { keyPath: 'key' });
      if (!db.objectStoreNames.contains(STORE_META)) db.createObjectStore(STORE_META, { keyPath: 'key' });
    };
    req.onsuccess = e => resolve(e.target.result);
    req.onerror = () => reject(req.error || new Error('Erreur ouverture IndexedDB'));
  });
  return promesseBdd;
}

// Construit une clé de stockage unique pour une ville
export function construireCleStockageVille(requete, lat, lon) {
  const propreQ = normaliserTexteRecherche(requete || '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const cleCoord = typeof lat === 'number' && typeof lon === 'number' ? `${lat.toFixed(2)}_${lon.toFixed(2)}` : '';
  return PREFIXE_STOCKAGE_VILLE + (propreQ || cleCoord || 'default');
}

// Retourne le nom lisible d'une ville en cache
export function obtenirNomAfficheVille(enreg, cle) {
  return (
    enreg?.cityLabel ||
    enreg?.district?.projectTitle ||
    enreg?.styleData?.projectTitle ||
    enreg?.styleData?.locationStyle ||
    cle.replace(/^urbanscan(?:3d)?_city_(?:v\d+_)?/, '').replace(/_/g, ' ')
  );
}

// Normalise les données d'un quartier restauré depuis IndexedDB
export function normaliserQuartierCache(enreg) {
  if (!enreg || !enreg.district || !Array.isArray(enreg.district.buildings)) return null;
  const d = enreg.district;

  d.roads = (d.roads || [])
    .map((r, i) => ({
      ...r,
      pts: Array.isArray(r.pts) ? r.pts : Array.isArray(r.points) ? r.points : [],
      width: r.width || (r.isMain ? 4.1 : 2.3),
      id: r.id ?? `road_${i}`
    }))
    .filter(r => r.pts.length >= 2);

  d.tramTracks = (d.tramTracks || [])
    .map(tr => (Array.isArray(tr) ? tr : Array.isArray(tr?.pts) ? tr.pts : Array.isArray(tr?.points) ? tr.points : []))
    .filter(tr => tr.length >= 2);

  d.buildings = d.buildings
    .map((b, idx) => {
      const footprint = Array.isArray(b.footprint) ? b.footprint : [];
      const rawTk = b.themeKey || '';
      const themeKey = THEMES_TYPOLOGIE[rawTk] ? rawTk : `res_${idx % 3}`;
      const levels = b.levels || Math.max(1, Math.round((b.height || 12.4) / 3.1));

      let label = b.label || '';
      const subLabel = b.subLabel || '';
      let isPoi = Boolean(b.isPoi);
      let categoryKeys = Array.isArray(b.categoryKeys) ? b.categoryKeys : [];
      const activityLabelsByKey = { ...(b.activityLabelsByKey || {}) };

      if (!label && Array.isArray(b.activities) && b.activities.length > 0) {
        const lignes = [];
        b.activities.forEach(act => {
          const actNom = typeof act === 'string' ? act : act.name || act.label || '';
          const actType = typeof act === 'object' ? act.type || act.category || '' : '';
          const typo = classerTypologieBatiment({ name: actNom, amenity: actType, shop: actType }, levels, idx);
          const cCle = obtenirCleBadgeCanonique(typo.icon, typo.category);
          const ligne = actNom ? `${typo.icon} ${actNom}` : cCle;
          lignes.push(ligne);
          if (!categoryKeys.includes(cCle)) categoryKeys.push(cCle);
          if (!activityLabelsByKey[cCle]) activityLabelsByKey[cCle] = ligne;
        });
        if (lignes.length > 0) {
          label = lignes.join('\n');
          isPoi = true;
        }
      }

      if (categoryKeys.length === 0) {
        categoryKeys = [obtenirCleBadgeCanonique('', b.typology || rawTk || 'Résidentiel')];
      }

      return {
        ...b,
        footprint,
        height: b.height || levels * 3.1,
        levels,
        themeKey,
        categoryKeys,
        activityLabelsByKey,
        label,
        subLabel,
        isPoi
      };
    })
    .filter(b => b.footprint.length >= 3 && !batimentChevaucheTram(b.footprint, d.tramTracks));

  d.tramStops = (d.tramStops || []).filter(s => typeof s.x === 'number' && typeof s.z === 'number');
  d.busStops = (d.busStops || []).filter(s => typeof s.x === 'number' && typeof s.z === 'number');
  d.trainStations = (d.trainStations || []).filter(s => typeof s.x === 'number' && typeof s.z === 'number');
  d.airports = (d.airports || []).filter(a => typeof a.x === 'number' && typeof a.z === 'number');
  d.runways = Array.isArray(d.runways) ? d.runways : [];
  d.trees = Array.isArray(d.trees) ? d.trees : [];
  d.mountains = Array.isArray(d.mountains) ? d.mountains : [];
  d.ridges = Array.isArray(d.ridges) ? d.ridges : [];
  d.tunnels = Array.isArray(d.tunnels) ? d.tunnels : [];
  d.waterPolygons = Array.isArray(d.waterPolygons) ? d.waterPolygons : [];
  d.coastlines = Array.isArray(d.coastlines) ? d.coastlines : [];
  d.communePolygons = Array.isArray(d.communePolygons) ? d.communePolygons : [];

  if (enreg.isComplete && !enreg.isWholeCity) enreg.isWholeCity = true;
  reclasserElementsParCommune(d, enreg.cityName || '');
  synchroniserStatsTypologieQuartier(d);
  return enreg;
}

// Liste les métadonnées de toutes les villes enregistrées dans IndexedDB
export async function obtenirMetadonneesVillesSauvegardees() {
  try {
    const db = await ouvrirBaseVilles();
    let metas = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    if (!metas || metas.length === 0) {
      const enregs = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_VILLES, 'readonly');
        const req = tx.objectStore(STORE_VILLES).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
      if (enregs && enregs.length > 0) {
        metas = enregs.map(rec => ({
          key: rec.key,
          savedAt: rec.savedAt || Date.now(),
          cityName: (rec.cityName || rec.styleData?.locationStyle || obtenirNomAfficheVille(rec, rec.key)).trim(),
          displayName: obtenirNomAfficheVille(rec, rec.key),
          buildingsCount: rec.district?.buildings?.length || 0,
          isWholeCity: Boolean(rec.isWholeCity || rec.isComplete),
          originGeo: rec.originGeo,
          loadedCenters: rec.loadedCenters || [{ x: 0, z: 0 }]
        }));
        const txEcriture = db.transaction(STORE_META, 'readwrite');
        const storeMeta = txEcriture.objectStore(STORE_META);
        metas.forEach(m => storeMeta.put(m));
      }
    }

    metas.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    cacheMetasVilles = metas;
    return metas;
  } catch {
    return cacheMetasVilles;
  }
}

export function obtenirCacheMetasVilles() {
  return cacheMetasVilles;
}

// Sauvegarde une ville complète dans IndexedDB
export async function sauvegarderVilleIndexedDB(cleStockage, donnees) {
  if (!cleStockage || !donnees || !donnees.district) return null;
  try {
    const db = await ouvrirBaseVilles();
    const nomVilleResolu = (
      donnees.cityName ||
      donnees.styleData?.locationStyle ||
      obtenirNomAfficheVille(donnees, cleStockage)
    ).trim();

    const enregistrement = {
      key: cleStockage,
      savedAt: Date.now(),
      cityName: nomVilleResolu,
      originGeo: donnees.originGeo,
      loadedCenters: donnees.loadedCenters || [{ x: 0, z: 0 }],
      loadedOsmIds: Array.from(donnees.loadedOsmIds || []),
      activeStreetName: donnees.activeStreetName || '',
      isWholeCity: Boolean(donnees.isWholeCity),
      styleData: donnees.styleData || {},
      district: {
        buildings: donnees.district.buildings || [],
        roads: donnees.district.roads || [],
        tramTracks: donnees.district.tramTracks || [],
        tramStops: donnees.district.tramStops || [],
        busStops: donnees.district.busStops || [],
        trainStations: donnees.district.trainStations || [],
        airports: donnees.district.airports || [],
        runways: donnees.district.runways || [],
        trees: (donnees.district.trees || []).slice(0, 250),
        mountains: donnees.district.mountains || [],
        ridges: donnees.district.ridges || [],
        tunnels: donnees.district.tunnels || [],
        waterPolygons: donnees.district.waterPolygons || [],
        coastlines: donnees.district.coastlines || [],
        communePolygons: donnees.district.communePolygons || [],
        avgLevels: donnees.district.avgLevels || 4
      }
    };

    const meta = {
      key: cleStockage,
      savedAt: enregistrement.savedAt,
      cityName: nomVilleResolu,
      displayName: obtenirNomAfficheVille(enregistrement, cleStockage),
      buildingsCount: enregistrement.district.buildings.length,
      isWholeCity: enregistrement.isWholeCity,
      originGeo: enregistrement.originGeo,
      loadedCenters: enregistrement.loadedCenters
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_VILLES, STORE_META], 'readwrite');
      tx.objectStore(STORE_VILLES).put(enregistrement);
      tx.objectStore(STORE_META).put(meta);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    return await obtenirMetadonneesVillesSauvegardees();
  } catch {
    return null;
  }
}

// Charge une ville depuis IndexedDB par sa clé
export async function chargerVilleIndexedDB(cleStockage) {
  if (!cleStockage) return null;
  try {
    const db = await ouvrirBaseVilles();
    const enreg = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_VILLES, 'readonly');
      const req = tx.objectStore(STORE_VILLES).get(cleStockage);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    return enreg ? normaliserQuartierCache(enreg) : null;
  } catch {
    return null;
  }
}

// Fusionne une tranche de commune dans IndexedDB
export async function fusionnerTrancheCommuneIndexedDB(nomCommune, tranche, estVilleComplete = false, etatActuel = null) {
  const propreCommune = (nomCommune || '').trim();
  if (!propreCommune) return null;

  const slug = normaliserTexteRecherche(propreCommune).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (!slug) return null;

  const metas = cacheMetasVilles.length > 0 ? cacheMetasVilles : await obtenirMetadonneesVillesSauvegardees();
  const metaExistante = (metas || []).find(
    m =>
      normaliserTexteRecherche(m.cityName || '') === normaliserTexteRecherche(propreCommune) ||
      String(m.key || '').endsWith(`_${slug}`)
  );

  const origineTranche = tranche.originGeo;
  const cleCible = metaExistante ? metaExistante.key : `${PREFIXE_STOCKAGE_VILLE}${slug}`;
  const enregExistant = metaExistante ? await chargerVilleIndexedDB(cleCible) : null;

  if (enregExistant && enregExistant.originGeo && enregExistant.district) {
    const origineDest = enregExistant.originGeo;
    const mapPt = ([px, pz]) => {
      const g = deprojeterLocalVersGeo(px, pz, origineTranche);
      return projeterGeoVersLocal(g.lat, g.lon, origineDest);
    };
    const mapPts = pts => (pts || []).map(mapPt);
    const idsExistants = new Set(Array.isArray(enregExistant.loadedOsmIds) ? enregExistant.loadedOsmIds : []);
    const dest = enregExistant.district;

    (tranche.buildings || []).forEach(b => {
      const idCle = b.id != null ? (String(b.id).startsWith('w') ? String(b.id) : `w_${b.id}`) : null;
      if (idCle && idsExistants.has(idCle)) return;
      if (idCle) idsExistants.add(idCle);
      dest.buildings.push({ ...b, commune: propreCommune, footprint: mapPts(b.footprint) });
    });

    (tranche.roads || []).forEach(r => {
      const idCle = r.id != null ? (String(r.id).startsWith('w') ? String(r.id) : `w_${r.id}`) : null;
      if (idCle && idsExistants.has(idCle)) return;
      if (idCle) idsExistants.add(idCle);
      dest.roads.push({ ...r, commune: propreCommune, pts: mapPts(r.pts) });
    });

    (tranche.tramStops || []).forEach(s => {
      const [nx, nz] = mapPt([s.x, s.z]);
      if (!dest.tramStops.some(es => Math.hypot(es.x - nx, es.z - nz) < 12)) {
        dest.tramStops.push({ ...s, commune: propreCommune, x: nx, z: nz });
      }
    });

    (tranche.busStops || []).forEach(s => {
      const [nx, nz] = mapPt([s.x, s.z]);
      if (!dest.busStops.some(es => Math.hypot(es.x - nx, es.z - nz) < 12)) {
        dest.busStops.push({ ...s, commune: propreCommune, x: nx, z: nz });
      }
    });

    const centresFusionnes = Array.isArray(enregExistant.loadedCenters) ? [...enregExistant.loadedCenters] : [{ x: 0, z: 0 }];
    (tranche.loadedCenters || []).forEach(c => {
      const [cx, cz] = mapPt([c.x, c.z]);
      if (!centresFusionnes.some(ec => Math.hypot(ec.x - cx, ec.z - cz) < 40)) centresFusionnes.push({ x: cx, z: cz });
    });

    return await sauvegarderVilleIndexedDB(cleCible, {
      cityName: propreCommune,
      originGeo: origineDest,
      loadedCenters: centresFusionnes,
      loadedOsmIds: idsExistants,
      activeStreetName: tranche.activeStreetName || enregExistant.activeStreetName || propreCommune,
      isWholeCity: Boolean(enregExistant.isWholeCity || estVilleComplete),
      styleData: { ...(enregExistant.styleData || {}), projectTitle: propreCommune, locationStyle: propreCommune },
      district: dest
    });
  }

  const origineLocale = tranche.localCenter
    ? deprojeterLocalVersGeo(tranche.localCenter.x, tranche.localCenter.z, origineTranche)
    : origineTranche;
  const decalerPt = ([px, pz]) => {
    const g = deprojeterLocalVersGeo(px, pz, origineTranche);
    return projeterGeoVersLocal(g.lat, g.lon, origineLocale);
  };
  const decalerPts = pts => (pts || []).map(decalerPt);

  const batimentsDecales = (tranche.buildings || []).map(b => ({ ...b, commune: propreCommune, footprint: decalerPts(b.footprint) }));
  const routesDecalees = (tranche.roads || []).map(r => ({ ...r, commune: propreCommune, pts: decalerPts(r.pts) }));
  const idsOsm = new Set();
  batimentsDecales.forEach(b => { if (b.id != null) idsOsm.add(`w_${b.id}`); });
  routesDecalees.forEach(r => { if (r.id != null) idsOsm.add(`w_${r.id}`); });

  return await sauvegarderVilleIndexedDB(cleCible, {
    cityName: propreCommune,
    originGeo: origineLocale,
    loadedCenters: [{ x: 0, z: 0 }],
    loadedOsmIds: idsOsm,
    activeStreetName: tranche.activeStreetName || propreCommune,
    isWholeCity: Boolean(estVilleComplete),
    styleData: {
      projectTitle: propreCommune,
      locationStyle: propreCommune,
      floorsLabel: etatActuel?.lastStyleData?.floorsLabel || `R+${etatActuel?.lastDistrict?.avgLevels || 4}`,
      dpeScore: etatActuel?.lastStyleData?.dpeScore || 'Classe D',
      summary: `Maquette urbaine de ${propreCommune} (${batimentsDecales.length} immeubles).`
    },
    district: {
      buildings: batimentsDecales,
      roads: routesDecalees,
      tramTracks: (tranche.tramTracks || []).map(decalerPts),
      tramStops: (tranche.tramStops || []).map(s => {
        const [nx, nz] = decalerPt([s.x, s.z]);
        return { ...s, commune: propreCommune, x: nx, z: nz };
      }),
      busStops: (tranche.busStops || []).map(s => {
        const [nx, nz] = decalerPt([s.x, s.z]);
        return { ...s, commune: propreCommune, x: nx, z: nz };
      }),
      trees: (tranche.trees || []).map(decalerPt),
      waterPolygons: [],
      coastlines: [],
      communePolygons: (tranche.communePolygons || []).map(p => ({ ...p, pts: decalerPts(p.pts) })),
      avgLevels: etatActuel?.lastDistrict?.avgLevels || 4
    }
  });
}

// Recherche une ville sauvegardée correspondant à la requête ou aux coordonnées
export async function trouverVilleSauvegardeeCorrespondante(clePrincipale, requete, lat, lon) {
  const directe = await chargerVilleIndexedDB(clePrincipale);
  if (directe) return { key: clePrincipale, data: directe, exact: true };

  const metas = await obtenirMetadonneesVillesSauvegardees();
  if (!metas || metas.length === 0) return null;

  const partiesRequete = String(requete || '').split(',').map(p => normaliserTexteRecherche(p)).filter(p => p.length >= 3);
  const slugNorm = normaliserTexteRecherche(requete).replace(/[^a-z0-9]+/g, '_');
  const geoCible = typeof lat === 'number' && typeof lon === 'number' ? { lat, lon } : null;

  let meilleureMeta = null;
  let meilleurScore = Infinity;

  for (const m of metas) {
    if (!m || !m.originGeo) continue;
    const villeSauvee = normaliserTexteRecherche(m.cityName || '').split(',')[0].trim();
    const afficheSauvee = normaliserTexteRecherche(m.displayName || '').split(',')[0].trim();
    const cleSlug = String(m.key || '').replace(/^urbanscan(?:3d)?_city_(?:v\d+_)?/, '');

    const correspondNom =
      partiesRequete.some(
        part =>
          (villeSauvee.length >= 3 && (villeSauvee === part || villeSauvee.includes(part) || part.includes(villeSauvee))) ||
          (afficheSauvee.length >= 3 && (afficheSauvee === part || afficheSauvee.includes(part) || part.includes(afficheSauvee)))
      ) ||
      (slugNorm.length >= 4 && cleSlug.includes(slugNorm));

    let distMin = Infinity;
    if (geoCible) {
      distMin = distanceGeoMetres(geoCible, m.originGeo);
      for (const c of Array.isArray(m.loadedCenters) ? m.loadedCenters : []) {
        const d = distanceGeoMetres(geoCible, deprojeterLocalVersGeo(c.x, c.z, m.originGeo));
        if (d < distMin) distMin = d;
      }
    }

    if (correspondNom || distMin <= 2200) {
      const score = correspondNom ? (distMin < Infinity ? distMin * 0.15 : 0) : distMin;
      if (score < meilleurScore) {
        meilleurScore = score;
        meilleureMeta = m;
      }
    }
  }

  if (!meilleureMeta) return null;
  const donneesCompletes = await chargerVilleIndexedDB(meilleureMeta.key);
  return donneesCompletes ? { key: meilleureMeta.key, data: donneesCompletes, exact: true } : null;
}

// Reprojette une ville sauvegardée dans le repère local actuel
export function reprojeterVilleSauvegardee(villeSauvee, origineActuelle, idsOsmCharges) {
  const origineSource = villeSauvee.originGeo;
  const src = villeSauvee.district || {};
  const mapPt = ([px, pz]) => {
    const g = deprojeterLocalVersGeo(px, pz, origineSource);
    return projeterGeoVersLocal(g.lat, g.lon, origineActuelle);
  };
  const mapPts = pts => (pts || []).map(mapPt);

  const buildings = (src.buildings || [])
    .filter(b => {
      if (b.id != null) {
        const idCle = String(b.id).startsWith('w') ? String(b.id) : `w_${b.id}`;
        if (idsOsmCharges.has(idCle)) return false;
        idsOsmCharges.add(idCle);
      }
      return true;
    })
    .map(b => ({ ...b, footprint: mapPts(b.footprint) }));

  const roads = (src.roads || [])
    .filter(r => {
      if (r.id != null) {
        const idCle = String(r.id).startsWith('w') ? String(r.id) : `w_${r.id}`;
        if (idsOsmCharges.has(idCle)) return false;
        idsOsmCharges.add(idCle);
      }
      return true;
    })
    .map(r => ({ ...r, pts: mapPts(r.pts) }));

  return {
    chunk: {
      buildings,
      roads,
      tramTracks: (src.tramTracks || []).map(mapPts),
      tramStops: (src.tramStops || []).map(s => {
        const [nx, nz] = mapPt([s.x, s.z]);
        return { ...s, x: nx, z: nz };
      }),
      busStops: (src.busStops || []).map(s => {
        const [nx, nz] = mapPt([s.x, s.z]);
        return { ...s, x: nx, z: nz };
      }),
      trainStations: (src.trainStations || []).map(g => {
        const [nx, nz] = mapPt([g.x, g.z]);
        return { ...g, x: nx, z: nz };
      }),
      airports: (src.airports || []).map(a => {
        const [nx, nz] = mapPt([a.x, a.z]);
        return { ...a, x: nx, z: nz };
      }),
      runways: (src.runways || []).map(p => ({ ...p, pts: mapPts(p.pts) })),
      trees: mapPts(src.trees || []),
      mountains: (src.mountains || []).map(m => {
        const [nx, nz] = mapPt([m.x, m.z]);
        return { ...m, x: nx, z: nz };
      }),
      ridges: (src.ridges || []).map(r => ({ ...r, pts: mapPts(r.pts) })),
      tunnels: (src.tunnels || []).map(t => ({ ...t, pts: mapPts(t.pts) })),
      waterPolygons: (src.waterPolygons || []).map(p => ({ ...p, pts: mapPts(p.pts) })),
      coastlines: (src.coastlines || []).map(mapPts),
      communePolygons: (src.communePolygons || []).map(p => ({ ...p, pts: mapPts(p.pts) }))
    },
    reprojectedCenters: (villeSauvee.loadedCenters || [{ x: 0, z: 0 }]).map(c => {
      const [cx, cz] = mapPt([c.x, c.z]);
      return { x: cx, z: cz };
    })
  };
}

// Persiste l'état courant découpé par commune dans IndexedDB
export async function persisterEtatVilleCourante(etatUrbain, marquerVilleComplete = false) {
  if (!etatUrbain.currentStorageKey || !etatUrbain.lastDistrict) return null;
  const d = etatUrbain.lastDistrict;
  const communeSecours = (etatUrbain.activeCommuneName || etatUrbain.lastStyleData?.locationStyle || '').trim();
  const parCommune = new Map();

  const assurerSeau = nomBrut => {
    const libelle = (nomBrut || communeSecours || '').trim();
    const norm = normaliserTexteRecherche(libelle);
    if (!norm) return null;
    if (!parCommune.has(norm)) {
      parCommune.set(norm, { name: libelle, buildings: [], roads: [], tramStops: [], busStops: [], sumX: 0, sumZ: 0, ptCount: 0 });
    }
    return parCommune.get(norm);
  };

  (d.buildings || []).forEach(b => {
    const seau = assurerSeau(b.commune);
    if (!seau) return;
    seau.buildings.push(b);
    const c = obtenirCentreBatiment(b);
    seau.sumX += c.x;
    seau.sumZ += c.z;
    seau.ptCount += 1;
  });

  (d.roads || []).forEach(r => {
    const seau = assurerSeau(r.commune);
    if (!seau) return;
    seau.roads.push(r);
    if (Array.isArray(r.pts) && r.pts.length > 0) {
      const mil = r.pts[Math.floor(r.pts.length / 2)];
      seau.sumX += mil[0];
      seau.sumZ += mil[1];
      seau.ptCount += 1;
    }
  });

  (d.tramStops || []).forEach(s => {
    const seau = assurerSeau(s.commune);
    if (seau) seau.tramStops.push(s);
  });

  (d.busStops || []).forEach(s => {
    const seau = assurerSeau(s.commune);
    if (seau) seau.busStops.push(s);
  });

  if (parCommune.size === 0) {
    return await sauvegarderVilleIndexedDB(etatUrbain.currentStorageKey, {
      cityName: communeSecours,
      originGeo: etatUrbain.originGeo,
      loadedCenters: etatUrbain.loadedCenters,
      loadedOsmIds: etatUrbain.loadedOsmIds,
      activeStreetName: etatUrbain.activeStreetName,
      isWholeCity: marquerVilleComplete || etatUrbain.isCurrentCityComplete,
      styleData: etatUrbain.lastStyleData,
      district: d
    });
  }

  let dernieresMetas = null;
  for (const seau of parCommune.values()) {
    if (seau.buildings.length === 0 && seau.roads.length === 0) continue;
    const centreLocal = seau.ptCount > 0 ? { x: seau.sumX / seau.ptCount, z: seau.sumZ / seau.ptCount } : { x: 0, z: 0 };
    const polysCorresp = (d.communePolygons || []).filter(p => normaliserTexteRecherche(p.name) === normaliserTexteRecherche(seau.name));
    const estPrincipale = normaliserTexteRecherche(seau.name) === normaliserTexteRecherche(etatUrbain.lastStyleData?.locationStyle || communeSecours);

    dernieresMetas = await fusionnerTrancheCommuneIndexedDB(
      seau.name,
      {
        originGeo: etatUrbain.originGeo,
        localCenter: centreLocal,
        loadedCenters: etatUrbain.loadedCenters,
        buildings: seau.buildings,
        roads: seau.roads,
        tramTracks: d.tramTracks || [],
        tramStops: seau.tramStops,
        busStops: seau.busStops,
        trees: d.trees || [],
        communePolygons: polysCorresp,
        activeStreetName: estPrincipale ? etatUrbain.activeStreetName : seau.roads[0]?.name || seau.name
      },
      estPrincipale && (marquerVilleComplete || etatUrbain.isCurrentCityComplete),
      etatUrbain
    );
  }
  return dernieresMetas;
}

// Exporte toutes les villes et métadonnées d'IndexedDB en objet JSON
export async function exporterVillesEnJson() {
  try {
    const db = await ouvrirBaseVilles();
    const lireStore = nomStore =>
      new Promise((resolve, reject) => {
        const req = db.transaction(nomStore, 'readonly').objectStore(nomStore).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    const [cities, meta] = await Promise.all([lireStore(STORE_VILLES), lireStore(STORE_META)]);
    return { cities, meta };
  } catch {
    return { cities: [], meta: [] };
  }
}

// Importe un objet JSON { cities, meta } dans IndexedDB
export async function importerVillesDepuisJson(donnees, ignorerExistantes = false) {
  if (!donnees || !Array.isArray(donnees.cities)) return 0;
  try {
    const db = await ouvrirBaseVilles();
    let clesExistantes = new Set();
    if (ignorerExistantes) {
      const metas = await obtenirMetadonneesVillesSauvegardees();
      clesExistantes = new Set((metas || []).map(m => m.key));
    }

    let nbImportees = 0;
    await new Promise((resolve, reject) => {
      const tx = db.transaction([STORE_VILLES, STORE_META], 'readwrite');
      const storeVilles = tx.objectStore(STORE_VILLES);
      const storeMeta = tx.objectStore(STORE_META);

      donnees.cities.forEach(c => {
        if (!c || !c.key) return;
        if (ignorerExistantes && clesExistantes.has(c.key)) return;
        storeVilles.put(c);
        nbImportees += 1;
      });

      (donnees.meta || []).forEach(m => {
        if (!m || !m.key) return;
        if (ignorerExistantes && clesExistantes.has(m.key)) return;
        storeMeta.put(m);
      });

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    await obtenirMetadonneesVillesSauvegardees();
    return nbImportees;
  } catch {
    return 0;
  }
}

// Précharge automatiquement public/villes-locales.json s'il est présent
export async function prechargerVillesLocales() {
  try {
    const res = await fetch('/villes-locales.json', { cache: 'no-store' });
    if (!res.ok) return 0;
    const typeContenu = res.headers.get('content-type') || '';
    if (!typeContenu.includes('json')) return 0;
    const donnees = await res.json();
    return await importerVillesDepuisJson(donnees, true);
  } catch {
    return 0;
  }
}
