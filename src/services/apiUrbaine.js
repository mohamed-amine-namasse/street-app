// Géocode une adresse ou une ville (Nominatim -> Photon -> API Adresse)
export async function geocoderAdresse(requete) {
  const texte = String(requete || '').trim();
  if (!texte) {
    console.warn('[Géocodage]2 Requête vide');
    return null;
  }

  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(texte)}`;
    console.log('[Géocodage]2 Nominatim requête :', { requete: texte, url: nomUrl });
    const nomRes = await fetch(nomUrl, { headers: { 'Accept-Language': 'fr' } });
    if (nomRes.ok) {
      const arr = await nomRes.json();
      console.log('[Géocodage]2 Nominatim réponse :', arr);
      if (Array.isArray(arr) && arr.length > 0) {
        const item = arr[0];
        const addr = item.address || {};
        const city = addr.city || addr.town || addr.village || addr.municipality || addr.state || item.name || texte;
        const street = addr.road || addr.pedestrian || addr.square || item.name || texte;
        const country = addr.country || '';
        const shortLabel =
          street && street !== city
            ? `${street}, ${city}${country && country !== 'France' ? ` (${country})` : ''}`
            : `${city}${country && country !== 'France' ? `, ${country}` : ''}`;
        const resultat = {
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon),
          label: shortLabel || item.display_name || texte,
          street,
          city,
          country,
          postcode: addr.postcode || ''
        };
        console.log('[Géocodage]2 Résultat Nominatim :', resultat);
        return resultat;
      }
    } else {
      console.warn('[Géocodage]2 Nominatim HTTP non OK :', nomRes.status, nomRes.statusText);
    }
  } catch (err) {
    console.warn('[Géocodage]2 Nominatim erreur :', err);
    /* repli sur Photon */
  }

  try {
    const phUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(texte)}&limit=1`;
    console.log('[Géocodage]2 Photon requête :', phUrl);
    const phRes = await fetch(phUrl);
    if (phRes.ok) {
      const phData = await phRes.json();
      console.log('[Géocodage]2 Photon réponse :', phData);
      if (phData.features && phData.features.length > 0) {
        const feat = phData.features[0];
        const [lon, lat] = feat.geometry.coordinates;
        const p = feat.properties || {};
        const city = p.city || p.town || p.village || p.name || texte;
        const street = p.street || p.name || texte;
        const country = p.country || '';
        const resultat = {
          lat,
          lon,
          label: street !== city ? `${street}, ${city}` : `${city}${country ? `, ${country}` : ''}`,
          street,
          city,
          country,
          postcode: p.postcode || ''
        };
        console.log('[Géocodage]2 Résultat Photon :', resultat);
        return resultat;
      }
    } else {
      console.warn('[Géocodage]2 Photon HTTP non OK :', phRes.status, phRes.statusText);
    }
  } catch (err) {
    console.warn('[Géocodage]2 Photon erreur :', err);
    /* repli sur API Adresse */
  }

  try {
    const banUrl = `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(texte)}&limit=1`;
    console.log('[Géocodage]2 API Adresse requête :', banUrl);
    const res = await fetch(banUrl);
    if (!res.ok) {
      console.warn('[Géocodage]2 API Adresse HTTP non OK :', res.status, res.statusText);
      return null;
    }
    const data = await res.json();
    console.log('[Géocodage]2 API Adresse réponse :', data);
    if (!data.features || data.features.length === 0) return null;
    const feat = data.features[0];
    const [lon, lat] = feat.geometry.coordinates;

    const resultat = {
      lat,
      lon,
      label: feat.properties.label || texte,
      street: feat.properties.street || feat.properties.name || texte,
      city: feat.properties.city || feat.properties.name || texte,
      country: 'France',
      postcode: feat.properties.postcode || ''
    };
    console.log('[Géocodage]2 Résultat API Adresse :', resultat);
    return resultat;
  } catch (err) {
    console.warn('[Géocodage]2 API Adresse erreur :', err);
    return null;
  }
}

// Géocodage inverse d'un couple (lat, lon) via Nominatim
export async function geocoderInverseCoords(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    const invalide = { lat, lon, label: 'Position inconnue', street: '', city: '' };
    console.warn('[Géocodage inverse] Coordonnées invalides :', { lat, lon });
    return invalide;
  }
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
    console.log('[Géocodage inverse] Requête :', { lat, lon, url });
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'fr' }
    });
    if (res.ok) {
      const data = await res.json();
      console.log('[Géocodage inverse] Réponse Nominatim :', data);
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.village || addr.municipality || '';
      const street = addr.road || addr.pedestrian || data.name || '';
      const countryCode = String(addr.country_code || '').toLowerCase();
      const country = addr.country || '';
      const label = [street, city, country].filter(Boolean).join(', ') || data.display_name;
      if (label) {
        const resultat = { lat, lon, label, street, city, country, countryCode };
        console.log('[Géocodage inverse] Résultat extrait :', resultat);
        return resultat;
      }
    } else {
      console.warn('[Géocodage inverse] Réponse HTTP non OK :', res.status, res.statusText);
    }
  } catch (err) {
    console.warn('[Géocodage inverse] Erreur Nominatim :', err);
    /* repli sur Photon reverse */
  }
  try {
    const phRes = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lon}`);
    if (phRes.ok) {
      const phData = await phRes.json();
      const p = phData?.features?.[0]?.properties || {};
      const city = p.city || p.town || p.village || p.state || '';
      const street = p.street || p.name || '';
      const countryCode = String(p.countrycode || '').toLowerCase();
      const country = p.country || '';
      const label = [street, city, country].filter(Boolean).join(', ');
      if (label || countryCode) {
        return { lat, lon, label: label || `${lat.toFixed(4)}, ${lon.toFixed(4)}`, street, city, country, countryCode };
      }
    }
  } catch {
    /* repli sur coordonnées brutes */
  }
  const repli = { lat, lon, label: `Position (${lat.toFixed(4)}, ${lon.toFixed(4)})`, street: '', city: '', country: '', countryCode: '' };
  console.log('[Géocodage inverse] Repli :', repli);
  return repli;
}

function pointDansAnneauGeo(lon, lat, anneau) {
  let dedans = false;
  for (let i = 0, j = anneau.length - 1; i < anneau.length; j = i++) {
    const [xi, yi] = anneau[i];
    const [xj, yj] = anneau[j];
    const coupe = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (coupe) dedans = !dedans;
  }
  return dedans;
}

// Teste si un point GPS (lat, lon) se trouve à l'intérieur d'un polygone GeoJSON de commune
export function estPointDansContourGeo(lat, lon, geometry) {
  if (!geometry || !Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  if (geometry.type === 'Polygon') {
    const [exterieur, ...trous] = geometry.coordinates || [];
    if (!exterieur || !pointDansAnneauGeo(lon, lat, exterieur)) return false;
    return !trous.some(trou => pointDansAnneauGeo(lon, lat, trou));
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates || []).some(poly => {
      const [exterieur, ...trous] = poly || [];
      if (!exterieur || !pointDansAnneauGeo(lon, lat, exterieur)) return false;
      return !trous.some(trou => pointDansAnneauGeo(lon, lat, trou));
    });
  }
  return false;
}

const cacheContoursCommunes = new Map();

// Récupère le nom et le polygone officiel de la commune contenant (lat, lon) via geo.api.gouv.fr
export async function recupererContourCommune(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const cle = `${lat.toFixed(3)}_${lon.toFixed(3)}`;
  if (cacheContoursCommunes.has(cle)) return cacheContoursCommunes.get(cle);

  try {
    const url = `https://geo.api.gouv.fr/communes?lat=${lat}&lon=${lon}&fields=nom,contour&format=geojson&geometry=contour`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const feat = data?.features?.[0];
    if (!feat?.geometry) return null;
    const resultat = {
      nom: feat.properties?.nom || '',
      geometry: feat.geometry
    };
    cacheContoursCommunes.set(cle, resultat);
    return resultat;
  } catch {
    return null;
  }
}

// Crée un quartier neutre initial sans appel Overpass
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
