// Service de calcul d'itinéraire multimodal (Transports IDFM, Marche, Vélo, Voiture) et autocomplétion Île-de-France
import {
  BORNES_PARIS,
  CENTRE_PARIS,
  calculerItinerairesTransportCommun,
  estDansParis,
  obtenirStationsInitialesParis
} from './transportsParis.js';

// Formate une distance en mètres ou kilomètres pour l'affichage
export function formaterDistance(metres) {
  const val = Number(metres) || 0;
  if (val < 1000) return `${Math.round(val)} m`;
  if (val < 10000) return `${(val / 1000).toFixed(1).replace('.', ',')} km`;
  return `${Math.round(val / 1000)} km`;
}

// Formate une durée en secondes (ex: "14 min" ou "1 h 25 min")
export function formaterDuree(secondes) {
  const totalMin = Math.max(1, Math.round((Number(secondes) || 0) / 60));
  if (totalMin < 60) return `${totalMin} min`;
  const heures = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins > 0 ? `${heures} h ${mins} min` : `${heures} h`;
}

// Suggère d'abord les stations de transport parisiennes puis les adresses (Photon / Nominatim)
export async function suggererAdresses(requete, biaisGeo = null, stationsConnues = []) {
  const texteBrut = (requete || '').trim();
  if (texteBrut.length < 2) return [];

  const norm = s =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const qNorm = norm(texteBrut);
  const baseStations = stationsConnues.length > 0 ? stationsConnues : obtenirStationsInitialesParis();
  const correspondancesStations = baseStations
    .filter(st => norm(st.nom).includes(qNorm))
    .slice(0, 3)
    .map(st => ({
      id: `station-${st.id}`,
      libelle: st.nom,
      sousTitre: `Station • ${(st.lignes || []).slice(0, 4).map(l => l.libelle).join(' · ')}`,
      lat: st.lat,
      lon: st.lon
    }));

  const texte = texteBrut;
  const [[minLon, minLat], [maxLon, maxLat]] = BORNES_PARIS;
  const biaisValide =
    typeof biaisGeo?.lat === 'number' &&
    typeof biaisGeo?.lon === 'number' &&
    estDansParis(biaisGeo.lat, biaisGeo.lon)
      ? biaisGeo
      : CENTRE_PARIS;
  const biaisCoords = `&lat=${biaisValide.lat}&lon=${biaisValide.lon}`;

  // 1. Photon (Komoot) — limité à l'Île-de-France via bbox
  try {
    const res = await fetch(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(texte)}&limit=6&lang=fr&bbox=${minLon},${minLat},${maxLon},${maxLat}${biaisCoords}`,
      { signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined }
    );
    if (res.ok) {
      const data = await res.json();
      const features = data?.features || [];
      const adressesIdf = features
        .map((f, idx) => {
          const p = f.properties || {};
          const [lon, lat] = f.geometry?.coordinates || [0, 0];
          const rueOuNom = [p.housenumber, p.street].filter(Boolean).join(' ') || p.name || texte;
          const ville = [p.postcode, p.city || p.town || p.village || p.state].filter(Boolean).join(' ');
          return {
            id: `photon-${p.osm_id || idx}`,
            libelle: rueOuNom,
            sousTitre: ville,
            lat: Number(lat),
            lon: Number(lon)
          };
        })
        .filter(s => estDansParis(s.lat, s.lon));
      if (adressesIdf.length > 0) {
        return [...correspondancesStations, ...adressesIdf].slice(0, 8);
      }
    }
  } catch {
    /* repli sur Nominatim */
  }

  // 2. Repli Nominatim (OpenStreetMap) — limité à l'Île-de-France via viewbox + bounded=1
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&viewbox=${minLon},${maxLat},${maxLon},${minLat}&bounded=1&q=${encodeURIComponent(texte)}`,
      {
        headers: { 'Accept-Language': 'fr' },
        signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined
      }
    );
    if (res.ok) {
      const arr = await res.json();
      const adressesNom = (arr || [])
        .map((item, idx) => {
          const addr = item.address || {};
          const rue = addr.road || addr.pedestrian || item.name || texte;
          const ville = addr.city || addr.town || addr.village || addr.municipality || addr.state || '';
          return {
            id: `nom-${item.place_id || idx}`,
            libelle: rue,
            sousTitre: [addr.postcode, ville].filter(Boolean).join(' ') || item.display_name,
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon)
          };
        })
        .filter(s => estDansParis(s.lat, s.lon));
      if (adressesNom.length > 0) {
        return [...correspondancesStations, ...adressesNom].slice(0, 8);
      }
    }
  } catch {
    /* repli sur API Adresse (France) */
  }

  // 3. Repli API Adresse (data.gouv.fr) filtré sur l'Île-de-France
  try {
    const res = await fetch(
      `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(texte)}&limit=8&autocomplete=1${biaisCoords}`,
      { signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined }
    );
    if (res.ok) {
      const data = await res.json();
      const adressesBan = (data?.features || [])
        .map((f, idx) => {
          const p = f.properties || {};
          const [lon, lat] = f.geometry?.coordinates || [0, 0];
          const sousTitre = [p.postcode, p.city || p.municipality].filter(Boolean).join(' ') || p.context || '';
          return {
            id: `ban-${p.id || idx}`,
            libelle: p.name || p.label || texte,
            sousTitre,
            lat: Number(lat),
            lon: Number(lon)
          };
        })
        .filter(s => estDansParis(s.lat, s.lon));
      if (adressesBan.length > 0) {
        return [...correspondancesStations, ...adressesBan].slice(0, 8);
      }
    }
  } catch {
    return correspondancesStations;
  }

  return correspondancesStations;
}

function traduireManoeuvreOsrm(maneuver, nomRue) {
  const type = maneuver?.type || '';
  const mod = maneuver?.modifier || '';
  const voie = nomRue ? ` sur ${nomRue}` : '';

  const directions = {
    left: 'à gauche',
    'slight left': 'légèrement à gauche',
    'sharp left': 'franchement à gauche',
    right: 'à droite',
    'slight right': 'légèrement à droite',
    'sharp right': 'franchement à droite',
    straight: 'tout droit',
    uturn: 'demi-tour'
  };
  const dirTexte = directions[mod] || '';

  if (type === 'depart') return `Départ${voie}`;
  if (type === 'arrive') return `Arrivée à destination${voie}`;
  if (type === 'roundabout' || type === 'rotary') {
    const sortie = maneuver?.exit ? ` (${maneuver.exit}e sortie)` : '';
    return `Prendre le rond-point${sortie}${voie}`;
  }
  if (type === 'merge') return `Rejoindre${voie}`;
  if (type === 'fork') return `Rester ${dirTexte || 'sur la voie'}${voie}`;
  if (type === 'turn' || type === 'end of road' || type === 'new name') {
    if (mod === 'straight') return `Continuer tout droit${voie}`;
    return `Tourner ${dirTexte}${voie}`.trim();
  }
  return `Continuer ${dirTexte}${voie}`.trim();
}

// Calcule jusqu'à 3 propositions d'itinéraires selon le mode choisi : 'transport', 'marche', 'velo' ou 'voiture'
export async function calculerItineraires({ depart, arrivee, mode = 'transport', stations = [] }) {
  if (!depart || !arrivee) {
    throw new Error('Veuillez sélectionner un point de départ et une destination');
  }
  if (mode === 'transport') {
    if (!estDansParis(depart.lat, depart.lon) || !estDansParis(arrivee.lat, arrivee.lon)) {
      throw new Error("Les transports en commun IDFM sont limités à l'Île-de-France");
    }
    return calculerItinerairesTransportCommun({ depart, arrivee, stations });
  }

  const couleurMode = mode === 'marche' ? '#38bdf8' : mode === 'velo' ? '#10b981' : '#4285F4';
  const iconeMode = mode === 'marche' ? '🚶' : mode === 'velo' ? '🚲' : '🚗';
  const profilOsrm = mode === 'marche' ? 'foot' : mode === 'velo' ? 'bike' : 'driving';

  const urlOsrm = `https://router.project-osrm.org/route/v1/${profilOsrm}/${depart.lon},${depart.lat};${arrivee.lon},${arrivee.lat}?overview=full&geometries=geojson&steps=true&alternatives=true`;
  const resOsrm = await fetch(urlOsrm);
  if (!resOsrm.ok) {
    throw new Error('Impossible de joindre le service de calcul d’itinéraire');
  }
  const dataOsrm = await resOsrm.json();
  console.log('[OSRM] URL :', urlOsrm);
  console.log('[OSRM] Réponse JSON (routes reçues) :', dataOsrm?.routes?.length, dataOsrm?.routes?.[0]);
  const routes = (dataOsrm?.routes || []).filter(r => r && r.geometry).slice(0, 3);
  if (routes.length === 0) {
    throw new Error('Aucun itinéraire trouvé entre ces deux points');
  }

  return routes.map((route, routeIdx) => {
    // OSRM public de démo utilise parfois des vitesses autoroutières : ajuste les durées piéton/vélo de façon réaliste
    const facteurDuree =
      mode === 'marche'
        ? Math.round(Number(route.distance) / 1.3)
        : mode === 'velo'
          ? Math.round(Number(route.distance) / 4.2)
          : Number(route.duration) || 0;

    const etapes = [];
    (route.legs || []).forEach((leg, legIdx) => {
      (leg.steps || []).forEach((step, stepIdx) => {
        const loc = step.maneuver?.location || [depart.lon, depart.lat];
        const distStep = Number(step.distance) || 0;
        etapes.push({
          id: `osrm-${routeIdx}-${legIdx}-${stepIdx}`,
          icone: iconeMode,
          instruction: traduireManoeuvreOsrm(step.maneuver, step.name),
          distanceMetres: distStep,
          dureeSecondes:
            mode === 'marche'
              ? Math.round(distStep / 1.3)
              : mode === 'velo'
                ? Math.round(distStep / 4.2)
                : Number(step.duration) || 0,
          coordonnees: { lon: loc[0], lat: loc[1] }
        });
      });
    });

    return {
      id: `osrm-route-${routeIdx}`,
      source: 'OSRM',
      mode,
      resumeLigne: `Option ${routeIdx + 1}`,
      distanceMetres: Number(route.distance) || 0,
      dureeSecondes: facteurDuree,
      geometrie: {
        type: 'Feature',
        properties: { mode, couleur: couleurMode, pointille: mode === 'marche' },
        geometry: route.geometry
      },
      etapes,
      depart,
      arrivee
    };
  });
}

export async function calculerItineraire(params) {
  const liste = await calculerItineraires(params);
  return liste[0];
}
