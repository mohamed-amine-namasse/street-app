import {
  estPointProcheOuDansPolygone,
  obtenirCentreBatiment
} from '../constants/typologies.js';

export const ECHELLE_CARTE_GEO = 0.42;

// Convertit des coordonnées GPS (lat, lon) en coordonnées locales 3D (x, z)
export function projeterGeoVersLocal(lat, lon, origine) {
  const ref = origine || { lat: 48.873, lon: 2.332 };
  const metresParDegLat = 111320;
  const metresParDegLon = 111320 * Math.cos((ref.lat * Math.PI) / 180);
  const x = (lon - ref.lon) * metresParDegLon * ECHELLE_CARTE_GEO;
  const z = -(lat - ref.lat) * metresParDegLat * ECHELLE_CARTE_GEO;
  return [x, z];
}

// Convertit des coordonnées locales 3D (x, z) en coordonnées GPS (lat, lon)
export function deprojeterLocalVersGeo(x, z, origine) {
  const ref = origine || { lat: 48.873, lon: 2.332 };
  const metresParDegLat = 111320;
  const metresParDegLon = 111320 * Math.cos((ref.lat * Math.PI) / 180);
  return {
    lat: ref.lat - z / (metresParDegLat * ECHELLE_CARTE_GEO),
    lon: ref.lon + x / (metresParDegLon * ECHELLE_CARTE_GEO)
  };
}

// Calcule la distance approximative en mètres entre deux points GPS
export function distanceGeoMetres(geoA, geoB) {
  if (!geoA || !geoB) return Infinity;
  const dLat = (geoB.lat - geoA.lat) * 111320;
  const latMoyRad = (((geoA.lat + geoB.lat) * 0.5) * Math.PI) / 180;
  const dLon = (geoB.lon - geoA.lon) * 111320 * Math.cos(latMoyRad);
  return Math.hypot(dLat, dLon);
}

// Vérifie l'intersection de deux segments 2D
export function segmentsSeCroisent2D(ax, az, bx, bz, cx, cz, dx, dz) {
  const ccw = (p1x, p1z, p2x, p2z, p3x, p3z) =>
    (p3z - p1z) * (p2x - p1x) > (p2z - p1z) * (p3x - p1x);
  return (
    ccw(ax, az, cx, cz, dx, dz) !== ccw(bx, bz, cx, cz, dx, dz) &&
    ccw(ax, az, bx, bz, cx, cz) !== ccw(ax, az, bx, bz, dx, dz)
  );
}

// Calcule la distance minimale entre un point et un segment 2D
export function distancePointSegment2D(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq)) : 0;
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

// Détecte si l'emprise d'un bâtiment chevauche une voie de tramway
export function batimentChevaucheTram(empreinte, voiesTram, marge = 1.05) {
  if (!Array.isArray(empreinte) || empreinte.length < 3 || !Array.isArray(voiesTram) || voiesTram.length === 0) {
    return false;
  }

  let minBx = Infinity, maxBx = -Infinity, minBz = Infinity, maxBz = -Infinity;
  for (let i = 0; i < empreinte.length; i++) {
    const [fx, fz] = empreinte[i];
    if (fx < minBx) minBx = fx;
    if (fx > maxBx) maxBx = fx;
    if (fz < minBz) minBz = fz;
    if (fz > maxBz) maxBz = fz;
  }
  minBx -= marge;
  maxBx += marge;
  minBz -= marge;
  maxBz += marge;

  for (let tIdx = 0; tIdx < voiesTram.length; tIdx++) {
    const voie = voiesTram[tIdx];
    if (!Array.isArray(voie) || voie.length < 2) continue;

    for (let i = 0; i < voie.length - 1; i++) {
      const [tx1, tz1] = voie[i];
      const [tx2, tz2] = voie[i + 1];
      if (Math.max(tx1, tx2) < minBx || Math.min(tx1, tx2) > maxBx || Math.max(tz1, tz2) < minBz || Math.min(tz1, tz2) > maxBz) {
        continue;
      }

      const pas = Math.max(1, Math.ceil(Math.hypot(tx2 - tx1, tz2 - tz1) / 1.2));
      for (let s = 0; s <= pas; s++) {
        const u = s / pas;
        if (estPointProcheOuDansPolygone(tx1 + (tx2 - tx1) * u, tz1 + (tz2 - tz1) * u, empreinte, marge)) {
          return true;
        }
      }

      for (let f = 0; f < empreinte.length; f++) {
        const [fx1, fz1] = empreinte[f];
        const [fx2, fz2] = empreinte[(f + 1) % empreinte.length];
        if (segmentsSeCroisent2D(tx1, tz1, tx2, tz2, fx1, fz1, fx2, fz2)) return true;
        if (distancePointSegment2D(fx1, fz1, tx1, tz1, tx2, tz2) <= marge) return true;
      }
    }
  }
  return false;
}

// Assemble des segments de frontières OSM en anneaux fermés
export function assemblerSegmentsEnAnneaux(segments) {
  if (!Array.isArray(segments) || segments.length === 0) return [];
  const restants = segments.map(seg => seg.slice()).filter(seg => seg.length >= 2);
  const anneaux = [];

  while (restants.length > 0) {
    let chaine = restants.shift();
    let fusionne = true;
    while (fusionne) {
      fusionne = false;
      const debut = chaine[0];
      const fin = chaine[chaine.length - 1];
      if (chaine.length >= 4 && Math.hypot(debut[0] - fin[0], debut[1] - fin[1]) < 0.8) break;

      for (let i = 0; i < restants.length; i++) {
        const cand = restants[i];
        const cDebut = cand[0];
        const cFin = cand[cand.length - 1];
        if (Math.hypot(fin[0] - cDebut[0], fin[1] - cDebut[1]) < 1.5) {
          chaine = chaine.concat(cand.slice(1));
        } else if (Math.hypot(debut[0] - cFin[0], debut[1] - cFin[1]) < 1.5) {
          chaine = cand.slice(0, -1).concat(chaine);
        } else if (Math.hypot(fin[0] - cFin[0], fin[1] - cFin[1]) < 1.5) {
          chaine = chaine.concat(cand.slice(0, -1).reverse());
        } else if (Math.hypot(debut[0] - cDebut[0], debut[1] - cDebut[1]) < 1.5) {
          chaine = cand.slice(1).reverse().concat(chaine);
        } else {
          continue;
        }
        restants.splice(i, 1);
        fusionne = true;
        break;
      }
    }
    if (chaine.length >= 3) anneaux.push(chaine);
  }
  return anneaux;
}

// Cherche la commune administrative contenant le point (x, z)
export function trouverCommuneDansPolygones(x, z, polygonesCommunes) {
  if (!Array.isArray(polygonesCommunes) || polygonesCommunes.length === 0) return '';
  for (let i = 0; i < polygonesCommunes.length; i++) {
    const poly = polygonesCommunes[i];
    if (poly && poly.name && Array.isArray(poly.pts) && poly.pts.length >= 3) {
      if (estPointProcheOuDansPolygone(x, z, poly.pts, 0)) return poly.name;
    }
  }
  return '';
}

// Associe chaque élément d'un bloc à sa commune réelle
export function etiqueterElementsParCommune(bloc, nomCommune, polygonesSupplementaires = null, polygonesExistants = null) {
  if (!bloc) return;
  const polys = [
    ...(polygonesExistants || []),
    ...(bloc.communePolygons || []),
    ...(polygonesSupplementaires || [])
  ];
  const resoudrePoint = (x, z, villeTag) =>
    trouverCommuneDansPolygones(x, z, polys) || villeTag || nomCommune || '';

  (bloc.buildings || []).forEach(b => {
    const c = obtenirCentreBatiment(b);
    const resolue = resoudrePoint(c.x, c.z, b.addrCity);
    if (resolue) b.commune = resolue;
  });
  (bloc.roads || []).forEach(r => {
    if (!Array.isArray(r.pts) || r.pts.length === 0) return;
    const mil = r.pts[Math.floor(r.pts.length / 2)];
    const resolue = resoudrePoint(mil[0], mil[1], r.addrCity);
    if (resolue) r.commune = resolue;
  });
  (bloc.tramStops || []).forEach(s => {
    const resolue = resoudrePoint(s.x, s.z, '');
    if (resolue) s.commune = resolue;
  });
  (bloc.busStops || []).forEach(s => {
    const resolue = resoudrePoint(s.x, s.z, '');
    if (resolue) s.commune = resolue;
  });
}

// Reclasse les éléments d'un quartier lors de l'ajout de nouveaux polygones communaux
export function reclasserElementsParCommune(quartier, communeSecours = '') {
  if (!quartier) return;
  const polys = quartier.communePolygons || [];
  const resoudrePoint = (x, z, villeTag, existante) =>
    trouverCommuneDansPolygones(x, z, polys) || villeTag || existante || communeSecours || '';

  (quartier.buildings || []).forEach(b => {
    const c = obtenirCentreBatiment(b);
    const resolue = resoudrePoint(c.x, c.z, b.addrCity, b.commune);
    if (resolue) b.commune = resolue;
  });
  (quartier.roads || []).forEach(r => {
    if (!Array.isArray(r.pts) || r.pts.length === 0) return;
    const mil = r.pts[Math.floor(r.pts.length / 2)];
    const resolue = resoudrePoint(mil[0], mil[1], r.addrCity, r.commune);
    if (resolue) r.commune = resolue;
  });
  (quartier.tramStops || []).forEach(s => {
    const resolue = resoudrePoint(s.x, s.z, '', s.commune);
    if (resolue) s.commune = resolue;
  });
  (quartier.busStops || []).forEach(s => {
    const resolue = resoudrePoint(s.x, s.z, '', s.commune);
    if (resolue) s.commune = resolue;
  });
}
