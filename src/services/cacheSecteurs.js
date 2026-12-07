// Persistance IndexedDB des secteurs, bâtiments, rues et analyses générés à Paris

const NOM_BDD = 'urbanscan_paris_db';
const VERSION_BDD = 1;
const NOM_STORE = 'secteurs';
export const CLE_DERNIER_SECTEUR = '__dernier_secteur__';

function normaliserCle(texte) {
  return String(texte || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'paris_defaut';
}

function ouvrirBdd() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponible'));
      return;
    }
    const req = indexedDB.open(NOM_BDD, VERSION_BDD);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(NOM_STORE)) {
        db.createObjectStore(NOM_STORE, { keyPath: 'cle' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Sauvegarde un secteur (et le mémorise comme dernier secteur actif) dans IndexedDB
export async function sauvegarderSecteurIndexedDB(requete, donnees) {
  try {
    const db = await ouvrirBdd();
    const cle = normaliserCle(requete);
    const enregistrement = {
      cle,
      requete,
      horodatage: Date.now(),
      originGeo: donnees.originGeo,
      district: donnees.district,
      styleData: donnees.styleData,
      loadedCenters: donnees.loadedCenters || [{ x: 0, z: 0 }],
      loadedOsmIds: Array.from(donnees.loadedOsmIds || []),
      communeName: donnees.communeName || 'Paris',
      streetName: donnees.streetName || requete,
      libelleProjet: donnees.libelleProjet || '',
      prixM2OpenData: donnees.prixM2OpenData || null
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction(NOM_STORE, 'readwrite');
      const store = tx.objectStore(NOM_STORE);
      store.put(enregistrement);
      store.put({ ...enregistrement, cle: CLE_DERNIER_SECTEUR });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* ignore si stockage privé / quota plein */
  }
}

// Charge un secteur depuis IndexedDB par requête ou clé exacte
export async function chargerSecteurIndexedDB(requeteOuCle) {
  try {
    const db = await ouvrirBdd();
    const cle = requeteOuCle === CLE_DERNIER_SECTEUR ? CLE_DERNIER_SECTEUR : normaliserCle(requeteOuCle);
    const resultat = await new Promise((resolve, reject) => {
      const tx = db.transaction(NOM_STORE, 'readonly');
      const req = tx.objectStore(NOM_STORE).get(cle);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return resultat;
  } catch {
    return null;
  }
}

function cleZoneRues(lat, lon) {
  return `__rues_${Math.round(lat * 200)}_${Math.round(lon * 200)}`;
}

// Sauvegarde dans IndexedDB les noms de rues visibles autour d'une zone géographique (~500 m)
export async function sauvegarderRuesZoneIndexedDB(lat, lon, rues) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Array.isArray(rues) || rues.length === 0) return;
  try {
    const db = await ouvrirBdd();
    const cle = cleZoneRues(lat, lon);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(NOM_STORE, 'readwrite');
      tx.objectStore(NOM_STORE).put({ cle, rues, horodatage: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* ignore si stockage privé / quota plein */
  }
}

// Charge depuis IndexedDB les rues déjà mémorisées autour d'une zone géographique
export async function chargerRuesZoneIndexedDB(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  try {
    const db = await ouvrirBdd();
    const cle = cleZoneRues(lat, lon);
    const resultat = await new Promise((resolve, reject) => {
      const tx = db.transaction(NOM_STORE, 'readonly');
      const req = tx.objectStore(NOM_STORE).get(cle);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return Array.isArray(resultat?.rues) ? resultat.rues : null;
  } catch {
    return null;
  }
}

function cleZoneTransports(lat, lon) {
  return `__transports_v3_${Math.round(lat * 40)}_${Math.round(lon * 40)}`;
}

// Sauvegarde dans IndexedDB les stations et tracés OSM d'une zone (~2,7 km)
export async function sauvegarderTransportsZoneIndexedDB(lat, lon, donnees) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !donnees) return;
  try {
    const db = await ouvrirBdd();
    const cle = cleZoneTransports(lat, lon);
    await new Promise((resolve, reject) => {
      const tx = db.transaction(NOM_STORE, 'readwrite');
      tx.objectStore(NOM_STORE).put({
        cle,
        stations: donnees.stations || [],
        traces: donnees.traces || [],
        horodatage: Date.now()
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    /* ignore si stockage privé / quota plein */
  }
}

// Charge depuis IndexedDB les stations et tracés OSM déjà mémorisés pour une zone
export async function chargerTransportsZoneIndexedDB(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  try {
    const db = await ouvrirBdd();
    const cle = cleZoneTransports(lat, lon);
    const resultat = await new Promise((resolve, reject) => {
      const tx = db.transaction(NOM_STORE, 'readonly');
      const req = tx.objectStore(NOM_STORE).get(cle);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!resultat) return null;
    return { stations: resultat.stations || [], traces: resultat.traces || [] };
  } catch {
    return null;
  }
}
