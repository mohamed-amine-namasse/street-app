// Géocode une adresse ou une ville (Nominatim -> Photon -> API Adresse)
export async function geocoderAdresse(requete) {
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&viewbox=1.44,49.25,3.56,48.12&bounded=1&q=${encodeURIComponent(requete)}`;
    const nomRes = await fetch(nomUrl, { headers: { 'Accept-Language': 'fr' } });
    if (nomRes.ok) {
      const arr = await nomRes.json();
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
    /* repli sur Photon */
  }

  try {
    const phRes = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(requete)}&limit=1&bbox=1.44,48.12,3.56,49.25`
    );
    if (phRes.ok) {
      const phData = await phRes.json();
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
    /* repli sur API Adresse */
  }

  try {
    const res = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(requete)}&limit=1`);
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
    /* repli sur coordonnées brutes */
  }
  return { lat, lon, label: `Position (${lat.toFixed(4)}, ${lon.toFixed(4)})`, street: '', city: '' };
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
