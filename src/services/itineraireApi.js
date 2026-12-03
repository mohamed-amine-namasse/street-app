// Service de calcul d'itinéraire multimodal (Transports IDFM, Marche, Vélo, Voiture) et autocomplétion Paris
import { calculerItineraireTransportCommun, obtenirStationsInitialesParis } from './transportsParis.js';

const CLE_STORAGE_GEOAPIFY = 'urbanscan_geoapify_key';

function obtenirCleGeoapify() {
  const envCle = (import.meta.env.VITE_GEOAPIFY_API_KEY || '').trim();
  if (envCle) return envCle;
  try {
    return (localStorage.getItem(CLE_STORAGE_GEOAPIFY) || '').trim();
  } catch {
    return '';
  }
}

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

// Suggère d'abord les stations de transport parisiennes puis les adresses (Geoapify / Photon / Nominatim)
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

  const cle = obtenirCleGeoapify();
  if (cle) {
    try {
      const biais =
        biaisGeo && typeof biaisGeo.lat === 'number' && typeof biaisGeo.lon === 'number'
          ? `&bias=proximity:${biaisGeo.lon},${biaisGeo.lat}`
          : '&bias=proximity:2.3522,48.8566';
      const url = `https://api.geoapify.com/v1/geocode/autocomplete?text=${encodeURIComponent(texte)}&filter=rect:1.44,48.12,3.56,49.25&lang=fr&limit=5${biais}&apiKey=${encodeURIComponent(cle)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const features = data?.features || [];
        if (features.length > 0) {
          return [...correspondancesStations, ...features.map((f, idx) => {
            const p = f.properties || {};
            const [lon, lat] = f.geometry?.coordinates || [p.lon, p.lat];
            const libelle = p.address_line1 || p.name || p.formatted || texte;
            const sousTitre = p.address_line2 || [p.city, p.country].filter(Boolean).join(', ');
            return {
              id: p.place_id || `geoapify-${idx}`,
              libelle,
              sousTitre,
              lat: Number(lat),
              lon: Number(lon)
            };
          })].slice(0, 6);
        }
      }
    } catch {
      /* repli sur Photon */
    }
  }

  try {
    const biaisPhoton =
      biaisGeo && typeof biaisGeo.lat === 'number' && typeof biaisGeo.lon === 'number'
        ? `&lat=${biaisGeo.lat}&lon=${biaisGeo.lon}`
        : '';
    const res = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(texte)}&limit=5&lang=fr${biaisPhoton}`);
    if (res.ok) {
      const data = await res.json();
      const features = data?.features || [];
      if (features.length > 0) {
        return [...correspondancesStations, ...features.map((f, idx) => {
          const p = f.properties || {};
          const [lon, lat] = f.geometry?.coordinates || [0, 0];
          const rueOuNom = [p.housenumber, p.street].filter(Boolean).join(' ') || p.name || texte;
          const villePays = [p.city || p.town || p.village, p.country].filter(Boolean).join(', ');
          return {
            id: `photon-${p.osm_id || idx}`,
            libelle: rueOuNom,
            sousTitre: villePays,
            lat: Number(lat),
            lon: Number(lon)
          };
        })].slice(0, 6);
      }
    }
  } catch {
    /* repli sur Nominatim */
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(texte)}`,
      { headers: { 'Accept-Language': 'fr' } }
    );
    if (res.ok) {
      const arr = await res.json();
      return [...correspondancesStations, ...(arr || []).map((item, idx) => {
        const addr = item.address || {};
        const rue = addr.road || addr.pedestrian || item.name || texte;
        const ville = addr.city || addr.town || addr.village || addr.municipality || '';
        return {
          id: `nom-${item.place_id || idx}`,
          libelle: rue,
          sousTitre: [ville, addr.country].filter(Boolean).join(', ') || item.display_name,
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon)
        };
      })].slice(0, 6);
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

// Calcule un itinéraire selon le mode choisi : 'transport' (Métro/Train/Bus), 'marche', 'velo' ou 'voiture'
export async function calculerItineraire({ depart, arrivee, mode = 'transport', stations = [] }) {
  if (!depart || !arrivee) {
    throw new Error('Veuillez sélectionner un point de départ et une destination');
  }

  if (mode === 'transport') {
    return calculerItineraireTransportCommun({ depart, arrivee, stations });
  }

  const couleurMode = mode === 'marche' ? '#38bdf8' : mode === 'velo' ? '#10b981' : '#4285F4';
  const iconeMode = mode === 'marche' ? '🚶' : mode === 'velo' ? '🚲' : '🚗';
  const modeGeoapify = mode === 'marche' ? 'walk' : mode === 'velo' ? 'bicycle' : 'drive';
  const profilOsrm = mode === 'marche' ? 'foot' : mode === 'velo' ? 'bike' : 'driving';
  const cle = obtenirCleGeoapify();

  if (cle) {
    try {
      const url = `https://api.geoapify.com/v1/routing?waypoints=${depart.lat},${depart.lon}|${arrivee.lat},${arrivee.lon}&mode=${modeGeoapify}&lang=fr&details=instruction_details&apiKey=${encodeURIComponent(cle)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const feat = data?.features?.[0];
        if (feat && feat.geometry) {
          const props = feat.properties || {};
          const coordsBrutes =
            feat.geometry.type === 'MultiLineString'
              ? feat.geometry.coordinates.flat()
              : feat.geometry.coordinates;

          const etapes = [];
          (props.legs || []).forEach((leg, legIdx) => {
            (leg.steps || []).forEach((step, stepIdx) => {
              const texte = step.instruction?.text || 'Continuer';
              const idxDebut = typeof step.from_index === 'number' ? step.from_index : 0;
              const pointEtape = coordsBrutes[idxDebut] || [depart.lon, depart.lat];
              etapes.push({
                id: `step-${legIdx}-${stepIdx}`,
                icone: iconeMode,
                instruction: texte,
                distanceMetres: Number(step.distance) || 0,
                dureeSecondes: Number(step.time) || 0,
                coordonnees: { lon: pointEtape[0], lat: pointEtape[1] }
              });
            });
          });

          return {
            source: 'Geoapify',
            mode,
            distanceMetres: Number(props.distance) || 0,
            dureeSecondes: Number(props.time) || 0,
            geometrie: {
              type: 'Feature',
              properties: { mode, couleur: couleurMode, pointille: mode === 'marche' },
              geometry: {
                type: 'LineString',
                coordinates: coordsBrutes
              }
            },
            etapes,
            depart,
            arrivee
          };
        }
      }
    } catch {
      /* repli sur OSRM */
    }
  }

  const urlOsrm = `https://router.project-osrm.org/route/v1/${profilOsrm}/${depart.lon},${depart.lat};${arrivee.lon},${arrivee.lat}?overview=full&geometries=geojson&steps=true`;
  const resOsrm = await fetch(urlOsrm);
  if (!resOsrm.ok) {
    throw new Error('Impossible de joindre le service de calcul d’itinéraire');
  }
  const dataOsrm = await resOsrm.json();
  const route = dataOsrm?.routes?.[0];
  if (!route || !route.geometry) {
    throw new Error('Aucun itinéraire trouvé entre ces deux points');
  }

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
        id: `osrm-${legIdx}-${stepIdx}`,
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
    source: 'OSRM',
    mode,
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
}
