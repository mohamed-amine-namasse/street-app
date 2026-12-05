// Normalise une chaîne pour la recherche insensible aux accents et à la casse
export function normaliserTexteRecherche(chaine) {
  return String(chaine || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Calcule le centre géométrique d'un bâtiment
export function obtenirCentreBatiment(batiment) {
  if (!batiment || !Array.isArray(batiment.footprint) || batiment.footprint.length === 0) {
    return { x: 0, z: 0 };
  }
  let sx = 0;
  let sz = 0;
  batiment.footprint.forEach(([px, pz]) => {
    sx += px;
    sz += pz;
  });
  return { x: sx / batiment.footprint.length, z: sz / batiment.footprint.length };
}

// Vérifie si un point est à l'intérieur ou proche d'un polygone
export function estPointProcheOuDansPolygone(px, pz, empreinte, tolerance = 1.4) {
  if (!Array.isArray(empreinte) || empreinte.length < 3) return false;
  let dedans = false;
  for (let i = 0, j = empreinte.length - 1; i < empreinte.length; j = i++) {
    const xi = empreinte[i][0];
    const zi = empreinte[i][1];
    const xj = empreinte[j][0];
    const zj = empreinte[j][1];
    const croise = (zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi || 1e-9) + xi;
    if (croise) dedans = !dedans;
  }
  if (dedans) return true;

  for (let i = 0; i < empreinte.length; i++) {
    const [x1, z1] = empreinte[i];
    const [x2, z2] = empreinte[(i + 1) % empreinte.length];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq)) : 0;
    if (Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz)) <= tolerance) return true;
  }
  return false;
}

// Classe un bâtiment OSM selon ses tags et son nom
export function classerTypologieBatiment(tags, niveaux, index) {
  const amenity = (tags.amenity || '').toLowerCase();
  const healthcare = (tags.healthcare || '').toLowerCase();
  const shop = (tags.shop || '').toLowerCase();
  const tourism = (tags.tourism || '').toLowerCase();
  const office = (tags.office || '').toLowerCase();
  const craft = (tags.craft || '').toLowerCase();
  const religion = (tags.religion || '').toLowerCase();
  const denomination = (tags.denomination || '').toLowerCase();
  const building = (tags.building || '').toLowerCase();
  const railway = (tags.railway || '').toLowerCase();
  const nom = tags.name || '';
  const texteSncf = `${nom} ${tags.operator || ''} ${tags.brand || ''} ${tags.network || ''}`;
  const estBoutiqueSncf = Boolean(shop) || /\b(boutique|agence|billetterie|magasin|relais|relay)\b/i.test(nom);

  if (
    building === 'train_station' ||
    ((railway === 'station' || railway === 'halt') && tags.station !== 'subway' && tags.station !== 'tram') ||
    (tags.public_transport === 'station' && (tags.train === 'yes' || railway === 'station' || railway === 'halt')) ||
    (/\bsncf\b/i.test(texteSncf) && !estBoutiqueSncf)
  ) {
    return { icon: '🚉', category: 'Gare', themeKey: 'gare', isMajor: true };
  }

  if (amenity === 'place_of_worship' || ['mosque', 'church', 'cathedral', 'chapel'].includes(building)) {
    if (religion === 'muslim' || building === 'mosque' || /mosqu[ée]e|masjid|jamaa/i.test(nom)) {
      return { icon: '🕌', category: 'Mosquée', themeKey: 'mosque', isMajor: true };
    }
    if (
      religion === 'christian' ||
      ['church', 'cathedral', 'chapel'].includes(building) ||
      /cath[ée]drale|chapelle|basilique|parish/i.test(denomination) ||
      /[ée]glise|cath[ée]drale|chapelle|basilique|saint[- ]|sainte[- ]|notre[- ]dame/i.test(nom)
    ) {
      return { icon: '⛪', category: 'Église', themeKey: 'church', isMajor: true };
    }
    return { icon: '🏛️', category: 'Équipement Public', themeKey: 'public', isMajor: true };
  }
  if (/^(mosqu[ée]e|masjid|jamaa)\b/i.test(nom)) return { icon: '🕌', category: 'Mosquée', themeKey: 'mosque', isMajor: true };
  if (/^([ée]glise|cath[ée]drale|chapelle|basilique)\b/i.test(nom)) return { icon: '⛪', category: 'Église', themeKey: 'church', isMajor: true };
  if (['hospital', 'clinic'].includes(amenity) || ['hospital', 'clinic'].includes(healthcare) || building === 'hospital') {
    return { icon: '🏥', category: 'Hôpital', themeKey: 'hospital', isMajor: true };
  }
  if (amenity === 'pharmacy' || healthcare === 'pharmacy') return { icon: '✚', category: 'Pharmacie', themeKey: 'pharmacy', isMajor: true };
  if (amenity === 'fuel' || shop === 'fuel' || building === 'fuel') return { icon: '⛽', category: 'Station-service', themeKey: 'fuel', isMajor: true };
  if (amenity === 'bank' || amenity === 'atm') return { icon: '🏦', category: 'Banque', themeKey: 'bank', isMajor: true };
  if (shop === 'bakery' || shop === 'pastry') return { icon: '🥖', category: 'Boulangerie', themeKey: 'bakery', isMajor: true };
  if (['school', 'kindergarten', 'college', 'university'].includes(amenity) || ['school', 'kindergarten', 'college', 'university'].includes(building)) {
    return { icon: '🎓', category: 'École', themeKey: 'school', isMajor: true };
  }
  if (tourism === 'hotel' || tourism === 'hostel' || building === 'hotel') {
    const etoiles = parseInt(tags.stars, 10);
    const texteEtoiles = !isNaN(etoiles) && etoiles >= 1 && etoiles <= 5 ? ` ${'★'.repeat(etoiles)} (${etoiles}★)` : '';
    return { icon: '🏨', category: `Hôtel${texteEtoiles}`, themeKey: 'hotel', isMajor: true };
  }
  if (['restaurant', 'cafe', 'bar', 'brasserie', 'fast_food', 'pub'].includes(amenity)) {
    return { icon: '🍽️', category: 'Brasserie / Café', themeKey: 'food', isMajor: true };
  }
  if (
    tags.leisure === 'stadium' ||
    building === 'stadium' ||
    tags.leisure === 'sports_centre' ||
    /^(stade|stadium|arena|v[ée]lodrome)\b/i.test(nom)
  ) {
    return { icon: '🏟️', category: 'Stade', themeKey: 'stadium', isMajor: true };
  }
  if (['townhall', 'library', 'theatre', 'cinema', 'museum', 'post_office', 'police'].includes(amenity) || ['public', 'civic'].includes(building)) {
    return { icon: '🏛️', category: 'Équipement Public', themeKey: 'public', isMajor: true };
  }
  if (office || craft || ['office', 'industrial', 'warehouse'].includes(building) || tags.company) {
    return { icon: '🏢', category: 'Entreprise', themeKey: 'office', isMajor: true };
  }
  if (shop || ['retail', 'commercial'].includes(building)) {
    if (/pharmacie/i.test(nom)) return { icon: '✚', category: 'Pharmacie', themeKey: 'pharmacy', isMajor: true };
    if (/boulangerie|pâtisserie|patisserie/i.test(nom)) return { icon: '🥖', category: 'Boulangerie', themeKey: 'bakery', isMajor: true };
    return { icon: '🛍️', category: 'Commerce', themeKey: 'shop', isMajor: true };
  }
  if (/^(hôpital|hopital|clinique|centre hospitalier|chu)\b/i.test(nom)) return { icon: '🏥', category: 'Hôpital', themeKey: 'hospital', isMajor: true };
  if (/^pharmacie\b/i.test(nom)) return { icon: '✚', category: 'Pharmacie', themeKey: 'pharmacy', isMajor: true };
  if (/^(station[- ]service|totalenergies|total|esso|shell|bp|avia|agip|eni)\b/i.test(nom)) return { icon: '⛽', category: 'Station-service', themeKey: 'fuel', isMajor: true };
  if (/^(banque|bnp|société générale|crédit|lcl|caisse d'épargne)\b/i.test(nom)) return { icon: '🏦', category: 'Banque', themeKey: 'bank', isMajor: true };
  if (/^(boulangerie|pâtisserie|patisserie)\b/i.test(nom)) return { icon: '🥖', category: 'Boulangerie', themeKey: 'bakery', isMajor: true };
  if (/^(école|ecole|collège|college|lycée|lycee|maternelle|université)\b/i.test(nom)) return { icon: '🎓', category: 'École', themeKey: 'school', isMajor: true };
  if (/^(hôtel|hotel)\b/i.test(nom)) return { icon: '🏨', category: 'Hôtel', themeKey: 'hotel', isMajor: true };
  if (/\b(sarl|sas|sasu|eurl|sa|sci|scp|cabinet|agence|si[èe]ge|entreprise|soci[ée]t[ée]|consulting|studio|atelier|group|groupe|holding)\b/i.test(nom)) {
    return { icon: '🏢', category: 'Entreprise', themeKey: 'office', isMajor: true };
  }
  if (/galeries|printemps|fnac|magasin/i.test(nom)) return { icon: '🛍️', category: 'Commerce', themeKey: 'shop', isMajor: true };

  return {
    icon: '🏠',
    category: `Résidentiel R+${Math.max(1, Math.round(niveaux) - 1)}`,
    themeKey: `res_${index % 3}`,
    isMajor: false
  };
}

// Retourne la clé canonique de badge typologique
export function obtenirCleBadgeCanonique(icone, categorie) {
  const brut = `${icone || ''} ${categorie || ''}`.trim();
  if (/\bgare\b|🚉/i.test(brut)) return '🚉 Gare';
  if (/mosqu[ée]e|masjid|🕌/i.test(brut)) return '🕌 Mosquée';
  if (/[ée]glise|cath[ée]drale|chapelle|⛪/i.test(brut)) return '⛪ Église';
  if (/hôpital|hopital|clinique|🏥/i.test(brut)) return '🏥 Hôpital';
  if (/pharmacie|✚/i.test(brut)) return '✚ Pharmacie';
  if (/station[- ]service|⛽/i.test(brut)) return '⛽ Station-service';
  if (/banque|🏦/i.test(brut)) return '🏦 Banque';
  if (/boulangerie|🥖/i.test(brut)) return '🥖 Boulangerie';
  if (/école|ecole|🎓/i.test(brut)) return '🎓 École';
  if (/hôtel|hotel|🏨/i.test(brut)) return '🏨 Hôtel';
  if (/brasserie|café|cafe|restaurant|🍽️/i.test(brut)) return '🍽️ Brasserie / Café';
  if (/stade|stadium|🏟️/i.test(brut)) return '🏟️ Stade';
  if (/équipement|equipement|public|🏛️/i.test(brut)) return '🏛️ Équipement Public';
  if (/entreprise|bureau|🏢/i.test(brut)) return '🏢 Entreprise';
  if (/commerce|🛍️/i.test(brut)) return '🛍️ Commerce';
  if (/résidentiel|residentiel|🏠/i.test(brut)) return '🏠 Résidentiel';

  const propre = String(categorie || '').replace(/\sR\+\d+$/, '').replace(/\s★+.*$/, '').trim();
  return `${icone || ''} ${propre}`.replace(/\s{2,}/g, ' ').trim();
}

// Met à jour les compteurs de typologies d'un quartier
export function synchroniserStatsTypologieQuartier(quartier) {
  if (!quartier) return;
  const compteurs = {};
  const themesParCle = {};

  (quartier.buildings || []).forEach(b => {
    if (!Array.isArray(b.categoryKeys) || b.categoryKeys.length === 0) {
      b.categoryKeys = [obtenirCleBadgeCanonique('🏠', b.typology || 'Résidentiel')];
    }
    const clesUniques = [
      ...new Set(b.categoryKeys.map(k => obtenirCleBadgeCanonique('', k)).filter(k => k && !k.includes('undefined')))
    ];
    b.categoryKeys = clesUniques;

    clesUniques.forEach((cle, idx) => {
      compteurs[cle] = (compteurs[cle] || 0) + 1;
      if (!themesParCle[cle]) {
        themesParCle[cle] = (Array.isArray(b.themeKeys) && b.themeKeys[idx]) || b.themeKey || 'res_0';
      }
    });
  });

  quartier.typologyCounts = compteurs;
  quartier.typologyThemesMap = themesParCle;
}
