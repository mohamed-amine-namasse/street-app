// Palettes visuelles des typologies urbaines (3D, plan 2D et badges UI)
export const THEMES_TYPOLOGIE = {
  hospital: {
    facade: '#fee2e2', accent: '#dc2626', shopfront: '#ef4444', roof: '#991b1b',
    planFill: 'rgba(239, 68, 68, 0.55)', planStroke: '#f87171',
    badgeClass: 'bg-red-500/25 border-red-400/50 text-red-200'
  },
  pharmacy: {
    facade: '#d1fae5', accent: '#16a34a', shopfront: '#22c55e', roof: '#15803d',
    planFill: 'rgba(34, 197, 94, 0.55)', planStroke: '#4ade80',
    badgeClass: 'bg-green-500/25 border-green-400/50 text-green-200'
  },
  bank: {
    facade: '#cbe3dc', accent: '#047857', shopfront: '#059669', roof: '#065f46',
    planFill: 'rgba(16, 185, 129, 0.48)', planStroke: '#34d399',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
  },
  hotel: {
    facade: '#ddd6fe', accent: '#6d28d9', shopfront: '#7c3aed', roof: '#4c1d95',
    planFill: 'rgba(139, 92, 246, 0.48)', planStroke: '#a78bfa',
    badgeClass: 'bg-violet-500/20 border-violet-400/40 text-violet-200'
  },
  bakery: {
    facade: '#fde68a', accent: '#d97706', shopfront: '#f59e0b', roof: '#b45309',
    planFill: 'rgba(251, 191, 36, 0.52)', planStroke: '#fcd34d',
    badgeClass: 'bg-yellow-500/20 border-yellow-400/40 text-yellow-200'
  },
  fuel: {
    facade: '#fed7aa', accent: '#ea580c', shopfront: '#f97316', roof: '#c2410c',
    planFill: 'rgba(249, 115, 22, 0.55)', planStroke: '#fb923c',
    badgeClass: 'bg-orange-500/25 border-orange-400/50 text-orange-200'
  },
  school: {
    facade: '#cffafe', accent: '#0891b2', shopfront: '#06b6d4', roof: '#155e75',
    planFill: 'rgba(6, 182, 212, 0.48)', planStroke: '#22d3ee',
    badgeClass: 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
  },
  food: {
    facade: '#ffe4e6', accent: '#be123c', shopfront: '#e11d48', roof: '#881337',
    planFill: 'rgba(244, 63, 94, 0.48)', planStroke: '#fb7185',
    badgeClass: 'bg-rose-500/20 border-rose-400/40 text-rose-200'
  },
  shop: {
    facade: '#fef3c7', accent: '#b45309', shopfront: '#d97706', roof: '#92400e',
    planFill: 'rgba(245, 158, 11, 0.48)', planStroke: '#fbbf24',
    badgeClass: 'bg-amber-500/20 border-amber-400/40 text-amber-200'
  },
  public: {
    facade: '#e0f2fe', accent: '#0369a1', shopfront: '#0284c7', roof: '#075985',
    planFill: 'rgba(14, 165, 233, 0.48)', planStroke: '#38bdf8',
    badgeClass: 'bg-sky-500/20 border-sky-400/40 text-sky-200'
  },
  gare: {
    facade: '#ffedd5', accent: '#ea580c', shopfront: '#f97316', roof: '#c2410c',
    planFill: 'rgba(234, 88, 12, 0.58)', planStroke: '#fb923c',
    badgeClass: 'bg-orange-500/25 border-orange-400/50 text-orange-200'
  },
  mosque: {
    facade: '#ccfbf1', accent: '#0d9488', shopfront: '#14b8a6', roof: '#115e59',
    planFill: 'rgba(20, 184, 166, 0.52)', planStroke: '#2dd4bf',
    badgeClass: 'bg-teal-500/25 border-teal-400/50 text-teal-200'
  },
  church: {
    facade: '#f3e8ff', accent: '#9333ea', shopfront: '#a855f7', roof: '#6b21a8',
    planFill: 'rgba(168, 85, 247, 0.50)', planStroke: '#c084fc',
    badgeClass: 'bg-purple-500/25 border-purple-400/50 text-purple-200'
  },
  office: {
    facade: '#e0e7ff', accent: '#4338ca', shopfront: '#4f46e5', roof: '#312e81',
    planFill: 'rgba(99, 102, 241, 0.48)', planStroke: '#818cf8',
    badgeClass: 'bg-indigo-500/20 border-indigo-400/40 text-indigo-200'
  },
  res_0: {
    facade: '#d6cfc2', accent: '#475569', shopfront: '#334155', roof: '#334155',
    planFill: 'rgba(148, 163, 184, 0.28)', planStroke: '#94a3b8',
    badgeClass: 'bg-zinc-500/20 border-zinc-400/30 text-zinc-200'
  },
  res_1: {
    facade: '#e2d7c5', accent: '#57534e', shopfront: '#44403c', roof: '#3f3f46',
    planFill: 'rgba(168, 162, 158, 0.28)', planStroke: '#a8a29e',
    badgeClass: 'bg-zinc-500/20 border-zinc-400/30 text-zinc-200'
  },
  res_2: {
    facade: '#cbd5e1', accent: '#334155', shopfront: '#1e293b', roof: '#1e293b',
    planFill: 'rgba(100, 116, 139, 0.30)', planStroke: '#94a3b8',
    badgeClass: 'bg-zinc-500/20 border-zinc-400/30 text-zinc-200'
  }
};

// Suggestions rapides affichées dans la barre de recherche
export const BOUTONS_PREDEFINIS = [
  { requete: 'Boulevard Haussmann, Paris', libelle: 'Bd Haussmann (Paris)', couleur: 'text-zinc-200' },
  { requete: 'Avenue Jean Médecin, Nice', libelle: '🚊 Av. Jean Médecin (Nice)', couleur: 'text-sky-300' },
  { requete: 'La Canebière, Marseille', libelle: '🚊 La Canebière (Marseille)', couleur: 'text-sky-300' },
  { requete: 'Place de la Comédie, Montpellier', libelle: '🚊 Comédie (Montpellier)', couleur: 'text-fuchsia-300' },
  { requete: 'Cours Mirabeau, Aix-en-Provence', libelle: 'Cours Mirabeau (Aix)', couleur: 'text-zinc-200' }
];

// Normalise une chaîne pour la recherche insensible aux accents et à la casse
export function normaliserTexteRecherche(chaine) {
  return String(chaine || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// Nettoie les valeurs nulles ou contenant "undefined"
export function nettoyerTexte(valeur) {
  if (valeur == null) return '';
  return String(valeur).replace(/\bundefined\b/gi, '').replace(/\s{2,}/g, ' ').trim();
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

// Filtre les éléments du quartier selon la commune survolée
export function filtrerQuartierParCommuneActive(quartier, communeActive) {
  if (!quartier) return null;
  const normCommune = normaliserTexteRecherche(communeActive);
  if (!normCommune) return quartier;

  const tousBatiments = quartier.buildings || [];
  if (tousBatiments.filter(b => b && b.commune).length === 0) return quartier;

  const correspondCommune = communeItem => {
    const nc = normaliserTexteRecherche(communeItem);
    if (!nc) return true;
    return nc === normCommune || nc.includes(normCommune) || normCommune.includes(nc);
  };

  return {
    ...quartier,
    buildings: tousBatiments.filter(b => correspondCommune(b.commune)),
    tramStops: (quartier.tramStops || []).filter(s => correspondCommune(s.commune)),
    busStops: (quartier.busStops || []).filter(s => correspondCommune(s.commune))
  };
}
