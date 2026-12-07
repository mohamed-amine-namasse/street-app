// Réseaux de métro français hors Île-de-France : Lyon, Marseille, Lille, Toulouse et Rennes

const LIGNES_METROS_FRANCE = [
  // --- LYON (TCL) ---
  {
    ville: 'Lyon',
    exploitant: 'TCL Lyon',
    code: 'A',
    couleur: '#E3051C',
    stations: [
      ['Perrache', 45.74969, 4.82679],
      ['Ampère - Victor Hugo', 45.75305, 4.82907],
      ['Bellecour', 45.75736, 4.83301],
      ['Cordeliers', 45.76339, 4.83582],
      ['Hôtel de Ville - Louis Pradel', 45.76786, 4.83602],
      ['Foch', 45.76879, 4.8443],
      ['Masséna', 45.76962, 4.85331],
      ['Charpennes - Charles Hernu', 45.77062, 4.86459],
      ['République - Villeurbanne', 45.77053, 4.87403],
      ['Gratte-Ciel', 45.76905, 4.88227],
      ['Flachet - Alain Gilles', 45.76778, 4.88938],
      ['Cusset', 45.76569, 4.90077]
    ]
  },
  {
    ville: 'Lyon',
    exploitant: 'TCL Lyon',
    code: 'B',
    couleur: '#0064B0',
    stations: [
      ['Charpennes - Charles Hernu', 45.77032, 4.86315],
      ['Brotteaux', 45.76717, 4.85944],
      ['Gare Part-Dieu - Vivier Merle', 45.76155, 4.85722],
      ['Place Guichard - Bourse du Travail', 45.75928, 4.84746],
      ['Saxe - Gambetta', 45.75394, 4.84703],
      ['Jean Macé', 45.74593, 4.84235],
      ['Place Jean Jaurès', 45.73754, 4.83731],
      ['Debourg', 45.73098, 4.8334],
      ['Stade de Gerland—Le LOU', 45.72672, 4.83096]
    ]
  },
  {
    ville: 'Lyon',
    exploitant: 'TCL Lyon',
    code: 'C',
    couleur: '#F28E42',
    stations: [
      ['Hôtel de Ville - Louis Pradel', 45.76786, 4.83602],
      ['Croix-Paquet', 45.77102, 4.83618],
      ['Croix-Rousse', 45.77448, 4.83181],
      ['Hénon', 45.77945, 4.82751],
      ['Cuire', 45.78528, 4.83256]
    ]
  },
  {
    ville: 'Lyon',
    exploitant: 'TCL Lyon',
    code: 'D',
    couleur: '#00814F',
    stations: [
      ['Gare de Vaise - Gérard Collomb', 45.7806, 4.80455],
      ['Valmy', 45.77466, 4.80543],
      ['Gorge de Loup', 45.76638, 4.80541],
      ['Vieux Lyon - Cathédrale Saint-Jean', 45.76017, 4.82596],
      ['Bellecour', 45.75736, 4.83301],
      ['Guillotière - Gabriel Péri', 45.75535, 4.8428],
      ['Saxe - Gambetta', 45.75394, 4.84703],
      ['Garibaldi', 45.75172, 4.85345],
      ['Sans Souci', 45.74756, 4.8651],
      ['Monplaisir - Lumière', 45.74554, 4.87144],
      ['Grange Blanche', 45.74297, 4.87872],
      ['Laennec', 45.73843, 4.8866],
      ['Mermoz - Pinel', 45.73061, 4.88733]
    ]
  },

  // --- MARSEILLE (RTM) ---
  {
    ville: 'Marseille',
    exploitant: 'RTM Marseille',
    code: 'M1',
    couleur: '#0064B0',
    stations: [
      ['La Rose', 43.33365, 5.43005],
      ['Frais Vallon', 43.32549, 5.42321],
      ['Malpassé', 43.32062, 5.41603],
      ['Saint-Just', 43.31544, 5.40598],
      ['Chartreux', 43.30943, 5.40169],
      ['Cinq Avenues Longchamp', 43.30416, 5.39656],
      ['Réformés - Canebière', 43.30024, 5.38586],
      ['Saint-Charles', 43.30241, 5.38009],
      ['Colbert', 43.30041, 5.37441],
      ['Vieux Port', 43.29557, 5.37433],
      ['Estrangin - Préfecture', 43.29015, 5.37801],
      ['Castellane', 43.28586, 5.38402],
      ['Baille', 43.28815, 5.39208],
      ['La Timone', 43.29119, 5.40045],
      ['La Blancarde', 43.29552, 5.40629],
      ['Louis Armand', 43.30004, 5.41363],
      ['Saint-Barnabé', 43.30335, 5.41894],
      ['La Fourragère', 43.30382, 5.4241]
    ]
  },
  {
    ville: 'Marseille',
    exploitant: 'RTM Marseille',
    code: 'M2',
    couleur: '#E3051C',
    stations: [
      ['Capitaine Gèze', 43.32797, 5.36726],
      ['Bougainville', 43.32049, 5.37145],
      ['National', 43.31518, 5.37306],
      ['Désirée Clary', 43.30951, 5.37271],
      ['Joliette', 43.304, 5.36792],
      ['Jules Guesde', 43.30198, 5.37411],
      ['Saint-Charles', 43.30241, 5.38009],
      ['Noailles', 43.29685, 5.38122],
      ['Notre-Dame du Mont Cours Julien', 43.29269, 5.38371],
      ['Castellane', 43.28586, 5.38402],
      ['Périer', 43.27922, 5.38776],
      ['Rond-Point du Prado', 43.27145, 5.3925],
      ['Sainte-Marguerite Dromel', 43.27088, 5.40287]
    ]
  },

  // --- MARSEILLE TRAMWAY (RTM) ---
  {
    ville: 'Marseille',
    exploitant: 'RTM Marseille',
    mode: 'Tram',
    code: 'T1',
    couleur: '#00814F',
    stations: [
      ['Noailles', 43.29716, 5.3812],
      ['Eugène Pierre', 43.29512, 5.38971],
      ['Camas', 43.29546, 5.39312],
      ['George', 43.29558, 5.39744],
      ['Jean Martin', 43.29584, 5.40177],
      ['La Blancarde', 43.29666, 5.40548],
      ['Sainte-Thérèse', 43.29414, 5.40956],
      ['Saint-Pierre', 43.29189, 5.41421],
      ['La Parette', 43.29497, 5.41924],
      ['La Boiseraie', 43.29491, 5.42257],
      ['Air Bel', 43.29426, 5.42905],
      ['La Grognarde', 43.29466, 5.43229],
      ['William Booth', 43.29263, 5.43688],
      ['Les Caillols', 43.29472, 5.44413]
    ]
  },
  {
    ville: 'Marseille',
    exploitant: 'RTM Marseille',
    mode: 'Tram',
    code: 'T2',
    couleur: '#F28E42',
    stations: [
      ['Arenc Le Silo', 43.31331, 5.36821],
      ['Euroméditerranée Gantès', 43.30868, 5.3682],
      ['Joliette', 43.30391, 5.36797],
      ['République Dames', 43.3022, 5.36943],
      ['Sadi Carnot', 43.29987, 5.37121],
      ['Belsunce Alcazar', 43.29849, 5.3766],
      ['Canebière Capucins', 43.29674, 5.37898],
      ['Canebière Garibaldi', 43.29793, 5.38148],
      ['Réformés Canebière', 43.30011, 5.38547],
      ['National', 43.30159, 5.38853],
      ['Longchamp', 43.30323, 5.39246],
      ['Cinq Avenues', 43.30233, 5.39713],
      ['Foch Sakakini', 43.30028, 5.40006],
      ['Foch Boisson', 43.29816, 5.40331],
      ['La Blancarde', 43.29666, 5.40548]
    ]
  },
  {
    ville: 'Marseille',
    exploitant: 'RTM Marseille',
    mode: 'Tram',
    code: 'T3',
    couleur: '#8D5E2A',
    stations: [
      ['Arenc Le Silo', 43.31331, 5.36821],
      ['Euroméditerranée Gantès', 43.30868, 5.3682],
      ['Joliette', 43.30391, 5.36797],
      ['République Dames', 43.3022, 5.36943],
      ['Sadi Carnot', 43.29987, 5.37121],
      ['Belsunce Alcazar', 43.29849, 5.3766],
      ['Cours Saint-Louis', 43.29594, 5.37816],
      ['Rome Davso', 43.29362, 5.37948],
      ['Place de Rome', 43.29144, 5.38062],
      ['Rome Dragon', 43.2891, 5.38192],
      ['Castellane', 43.28655, 5.38351]
    ]
  },

  // --- LILLE (Ilévia) ---
  {
    ville: 'Lille',
    exploitant: 'Ilévia Lille',
    code: 'M1',
    couleur: '#FFCE00',
    stations: [
      ['Quatre Cantons – Stade Pierre Mauroy', 50.60531, 3.13903],
      ['Cité Scientifique – Professeur Gabillard', 50.61153, 3.1424],
      ['Triolo', 50.61691, 3.14066],
      ["Villeneuve d'Ascq – Hôtel de Ville", 50.61911, 3.13085],
      ['Pont de Bois', 50.62427, 3.12801],
      ['Square Flandres', 50.62516, 3.11609],
      ['Hellemmes', 50.62275, 3.11534],
      ["Mairie d'Hellemmes", 50.62707, 3.10905],
      ['Marbrerie', 50.63013, 3.09792],
      ['Fives', 50.63302, 3.09055],
      ['Lille Grand Palais', 50.62961, 3.07497],
      ['Mairie de Lille', 50.63275, 3.07066],
      ['Lille-Flandres', 50.63638, 3.07053],
      ['Rihour', 50.63569, 3.06303],
      ['République - Beaux-Arts', 50.63164, 3.0609],
      ['Gambetta', 50.62694, 3.05275],
      ['Wazemmes', 50.62349, 3.05162],
      ['Porte des Postes', 50.61844, 3.05024],
      ['CHU – Centre Oscar Lambret', 50.6131, 3.03645],
      ['CHU – Eurasanté', 50.60809, 3.03897]
    ]
  },
  {
    ville: 'Lille',
    exploitant: 'Ilévia Lille',
    code: 'M2',
    couleur: '#E3051C',
    stations: [
      ['Bourg', 50.64556, 2.98523],
      ['Maison des Enfants', 50.64627, 2.99493],
      ['Mitterie', 50.64674, 3.00746],
      ['Pont Supérieur', 50.64441, 3.0138],
      ['Lomme – Lambersart – Arthur-Notebart', 50.64083, 3.0186],
      ['Canteleu – Euratechnologies', 50.63711, 3.02469],
      ['Bois Blancs', 50.63433, 3.03054],
      ['Port de Lille', 50.62993, 3.03574],
      ['Cormontaigne', 50.62623, 3.04029],
      ['Montebello', 50.62205, 3.04545],
      ['Porte des Postes', 50.61844, 3.05024],
      ["Porte d'Arras", 50.61759, 3.06232],
      ['Porte de Douai – Jardin des Plantes', 50.61806, 3.07207],
      ['Porte de Valenciennes', 50.62106, 3.07888],
      ['Lille Grand Palais', 50.62961, 3.07497],
      ['Mairie de Lille', 50.63275, 3.07066],
      ['Lille-Flandres', 50.63638, 3.07053],
      ['Lille-Europe', 50.63898, 3.07571],
      ['Saint-Maurice Pellevoisin', 50.64233, 3.08872],
      ['Mons Sarts', 50.64208, 3.09902],
      ['Mairie de Mons', 50.64229, 3.10977],
      ['Fort de Mons', 50.64205, 3.11943],
      ['Les Prés – Edgard Pisani', 50.65013, 3.12647]
    ]
  },

  // --- TOULOUSE (Tisséo) ---
  {
    ville: 'Toulouse',
    exploitant: 'Tisséo Toulouse',
    code: 'A',
    couleur: '#E3051C',
    stations: [
      ['Basso Cambo', 43.56998, 1.39227],
      ['Bellefontaine', 43.56607, 1.39819],
      ['Reynerie', 43.57088, 1.4018],
      ['Mirail-Université', 43.57469, 1.40202],
      ['Bagatelle', 43.58, 1.41225],
      ['Mermoz', 43.58352, 1.41515],
      ['Fontaine Lestang', 43.5875, 1.4184],
      ['Arènes', 43.59345, 1.41855],
      ["Patte d'Oie", 43.59639, 1.42301],
      ['Saint-Cyprien – République', 43.59793, 1.43145],
      ['Esquirol', 43.60007, 1.4439],
      ['Capitole', 43.60435, 1.44525],
      ['Jean Jaurès', 43.60562, 1.44848],
      ['Marengo-SNCF', 43.61086, 1.45519],
      ['Jolimont', 43.61525, 1.46335],
      ['Roseraie', 43.61999, 1.46968],
      ['Argoulets', 43.62432, 1.47674],
      ['Balma-Gramont', 43.62904, 1.48278]
    ]
  },
  {
    ville: 'Toulouse',
    exploitant: 'Tisséo Toulouse',
    code: 'B',
    couleur: '#FFCE00',
    stations: [
      ['Borderouge', 43.6404, 1.45253],
      ['Trois Cocus', 43.63799, 1.44491],
      ['La Vache', 43.6341, 1.43603],
      ['Barrière de Paris', 43.62633, 1.43406],
      ['Minimes - Claude Nougaro', 43.62051, 1.43581],
      ['Canal du Midi', 43.61549, 1.43456],
      ['Compans-Caffarelli', 43.61047, 1.43561],
      ["Jeanne d'Arc", 43.60911, 1.44513],
      ['Jean Jaurès', 43.60562, 1.44848],
      ['François Verdier', 43.60047, 1.45217],
      ['Carmes', 43.59751, 1.44541],
      ['Palais de Justice', 43.59247, 1.44461],
      ['Saint-Michel - Marcel Langer', 43.58633, 1.44708],
      ['Empalot', 43.57975, 1.44206],
      ['Saint-Agne SNCF', 43.58046, 1.45014],
      ['Saouzelong', 43.57971, 1.45907],
      ['Rangueil', 43.57472, 1.46188],
      ['Faculté de Pharmacie', 43.56811, 1.4645],
      ['Université Paul Sabatier', 43.56086, 1.46329],
      ['Ramonville', 43.55577, 1.4764]
    ]
  },

  // --- TOULOUSE TRAMWAY (Tisséo) ---
  {
    ville: 'Toulouse',
    exploitant: 'Tisséo Toulouse',
    mode: 'Tram',
    code: 'T1',
    couleur: '#0064B0',
    stations: [
      ['Palais de Justice', 43.59277, 1.44405],
      ['Île du Ramier', 43.59222, 1.44042],
      ['Fer à Cheval', 43.59264, 1.43546],
      ['Avenue de Muret-Marcel Cavaillé', 43.58937, 1.43179],
      ['Croix de Pierre', 43.58562, 1.42789],
      ['Déodat de Séverac', 43.58965, 1.42168],
      ['Arènes', 43.59284, 1.41793],
      ['Hippodrome', 43.59488, 1.40941],
      ['Zénith', 43.60087, 1.41136],
      ['Cartoucherie', 43.60315, 1.40768],
      ['Purpan', 43.60911, 1.40203],
      ['Arènes Romaines', 43.6141, 1.3983],
      ['Ancely', 43.61823, 1.39693],
      ['Servanty Airbus', 43.62549, 1.39349],
      ['Guyenne - Berry', 43.63087, 1.39174],
      ['Pasteur-Mairie de Blagnac', 43.63404, 1.39134],
      ['Place du Relais', 43.63674, 1.39008],
      ['Odyssud - Ritouret', 43.63616, 1.38533],
      ['Patinoire-Barradels', 43.64007, 1.38276],
      ['Grand Noble', 43.64474, 1.37746],
      ['Place Georges Brassens', 43.64855, 1.37565],
      ['Andromède-Lycée', 43.65484, 1.3736]
    ]
  },
  {
    ville: 'Toulouse',
    exploitant: 'Tisséo Toulouse',
    mode: 'Tram',
    code: 'T2',
    couleur: '#00A88F',
    stations: [
      ['Palais de Justice', 43.59277, 1.44405],
      ['Île du Ramier', 43.59222, 1.44042],
      ['Fer à Cheval', 43.59264, 1.43546],
      ['Avenue de Muret-Marcel Cavaillé', 43.58937, 1.43179],
      ['Croix de Pierre', 43.58562, 1.42789],
      ['Déodat de Séverac', 43.58965, 1.42168],
      ['Arènes', 43.59284, 1.41793],
      ['Hippodrome', 43.59488, 1.40941],
      ['Zénith', 43.60087, 1.41136],
      ['Cartoucherie', 43.60315, 1.40768],
      ['Purpan', 43.60911, 1.40203],
      ['Arènes Romaines', 43.6141, 1.3983],
      ['Ancely', 43.61823, 1.39693],
      ['Nadot', 43.62439, 1.38677],
      ['Daurat', 43.62883, 1.37938],
      ['Aéroport', 43.63133, 1.37439]
    ]
  },

  // --- RENNES (STAR) ---
  {
    ville: 'Rennes',
    exploitant: 'STAR Rennes',
    code: 'a',
    couleur: '#E3051C',
    stations: [
      ['J.F. Kennedy', 48.12131, -1.71125],
      ['Villejean-Université', 48.12124, -1.70392],
      ['Pontchaillou', 48.12157, -1.6934],
      ['Anatole France', 48.11812, -1.68758],
      ['Sainte-Anne', 48.11457, -1.68017],
      ['République', 48.10974, -1.6792],
      ['Charles de Gaulle', 48.10547, -1.67689],
      ['Gares', 48.10402, -1.67222],
      ['Jacques Cartier', 48.09755, -1.67545],
      ['Clemenceau', 48.0935, -1.67442],
      ['Henri Fréville', 48.08768, -1.67482],
      ['Italie', 48.08656, -1.66791],
      ['Triangle', 48.08644, -1.66036],
      ['Le Blosne', 48.08773, -1.65428],
      ['La Poterie', 48.08752, -1.64457]
    ]
  },
  {
    ville: 'Rennes',
    exploitant: 'STAR Rennes',
    code: 'b',
    couleur: '#00814F',
    stations: [
      ['Saint-Jacques - Gaîté', 48.092, -1.70367],
      ['La Courrouze', 48.09658, -1.69848],
      ['Cleunay', 48.10094, -1.70641],
      ['Mabilais', 48.10507, -1.69281],
      ['Colombier', 48.10592, -1.68207],
      ['Gares', 48.10402, -1.67222],
      ['Saint-Germain', 48.11056, -1.67617],
      ['Sainte-Anne', 48.11457, -1.68017],
      ['Jules Ferry', 48.11867, -1.67093],
      ['Gros-Chêne', 48.12518, -1.66443],
      ['Les Gayeulles', 48.12942, -1.65716],
      ['Joliot-Curie - Chateaubriand', 48.12406, -1.65142],
      ['Beaulieu - Université', 48.12213, -1.63911],
      ['Atalante', 48.12715, -1.62804],
      ['Cesson - Viasilva', 48.1315, -1.62004]
    ]
  }
];

function cleStation(ville, nom) {
  return `${ville}_${nom}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

// Retourne toutes les stations et tracés GeoJSON des métros français hors Paris
export function obtenirMetrosFrance() {
  const parCle = new Map();
  const features = [];

  LIGNES_METROS_FRANCE.forEach(ligne => {
    const modeLigne = ligne.mode || 'Métro';
    const ligneObj = {
      mode: modeLigne,
      code: ligne.code,
      libelle: ligne.code,
      couleur: ligne.couleur
    };

    const coords = [];
    ligne.stations.forEach(([nom, lat, lon]) => {
      coords.push([lon, lat]);
      const cle = cleStation(ligne.ville, nom);
      if (!parCle.has(cle)) {
        parCle.set(cle, {
          id: `fr_metro_${cle}`,
          nom,
          lat,
          lon,
          exploitant: ligne.exploitant,
          lignes: []
        });
      }
      const st = parCle.get(cle);
      if (!st.lignes.some(l => l.mode === modeLigne && l.code === ligne.code)) {
        st.lignes.push(ligneObj);
      }
    });

    if (coords.length >= 2) {
      features.push({
        type: 'Feature',
        properties: {
          ligne: ligne.code,
          indice: `${ligne.ville}-${ligne.code}`,
          mode: modeLigne,
          couleur: ligne.couleur
        },
        geometry: {
          type: 'LineString',
          coordinates: coords
        }
      });
    }
  });

  return {
    stations: Array.from(parCle.values()),
    traces: features
  };
}

const COULEURS_TRAM_BORDEAUX = {
  A: '#81197F',
  B: '#DA0F40',
  C: '#DF4894',
  D: '#6D328A',
  E: '#00814F',
  F: '#F28E42'
};

const DECALAGES_TRAM_BORDEAUX = {
  A: 0,
  B: 0,
  C: -2.5,
  D: 2.5,
  E: -4,
  F: 4
};

let cacheBordeauxMemoire = null;

// Charge les tracés et stations officielles du tramway de Bordeaux via Open Data Bordeaux Métropole
export async function chargerTramwaysBordeauxOpenData() {
  if (cacheBordeauxMemoire) return cacheBordeauxMemoire;

  try {
    const base = 'https://opendata.bordeaux-metropole.fr/api/explore/v2.1/catalog/datasets';
    const [resLignes, resChemins, resArrets] = await Promise.all([
      fetch(`${base}/sv_ligne_a/records?where=${encodeURIComponent("bm_vehicule='TRAM'")}&limit=20`),
      fetch(`${base}/sv_chem_l/exports/geojson?where=${encodeURIComponent("vehicule='TRAM'")}`),
      fetch(`${base}/sv_arret_p/exports/geojson?where=${encodeURIComponent("vehicule='TRAM' AND actif=1")}`)
    ]);
    if (!resLignes.ok || !resChemins.ok || !resArrets.ok) return null;

    const [jsonLignes, geoChemins, geoArrets] = await Promise.all([
      resLignes.json(),
      resChemins.json(),
      resArrets.json()
    ]);

    const carteLignes = new Map();
    (jsonLignes?.results || []).forEach(l => {
      const code = String(l.bm_libelle || '')
        .replace(/^tram\s*/i, '')
        .trim();
      if (l.bm_gid && code) {
        carteLignes.set(Number(l.bm_gid), {
          code,
          couleur: COULEURS_TRAM_BORDEAUX[code] || '#14b8a6'
        });
      }
    });

    const traces = [];
    const cheminsParLigne = new Map();
    (geoChemins?.features || []).forEach(feat => {
      if (!feat?.geometry) return;
      const gid = Number(feat.properties?.rs_sv_ligne_a);
      const info = carteLignes.get(gid) || { code: 'T', couleur: '#14b8a6' };
      const libChemin = String(feat.properties?.libelle || '');
      if (info.code === 'A' && /floirac\s*dravemont|mar[eè]gue|la\s*morlette/i.test(libChemin)) {
        return;
      }
      const cle = `Bordeaux-${info.code}`;
      if (!cheminsParLigne.has(cle)) {
        cheminsParLigne.set(cle, { info, coords: [] });
      }
      if (feat.geometry.type === 'LineString' && Array.isArray(feat.geometry.coordinates)) {
        cheminsParLigne.get(cle).coords.push(feat.geometry.coordinates);
      } else if (feat.geometry.type === 'MultiLineString' && Array.isArray(feat.geometry.coordinates)) {
        feat.geometry.coordinates.forEach(c => cheminsParLigne.get(cle).coords.push(c));
      }
    });

    const tracesParLigne = [];
    cheminsParLigne.forEach(({ info, coords }, cle) => {
      if (coords.length === 0) return;
      traces.push({
        type: 'Feature',
        properties: {
          ligne: info.code,
          indice: cle,
          mode: 'Tram',
          couleur: info.couleur,
          decalage: DECALAGES_TRAM_BORDEAUX[info.code] || 0
        },
        geometry: {
          type: 'MultiLineString',
          coordinates: coords
        }
      });
      tracesParLigne.push({ info, coords });
    });

    const estProcheTrace = (lat, lon, polylignes) => {
      const kx = 111320 * Math.cos((lat * Math.PI) / 180);
      const ky = 111132;
      const seuil = 90;
      for (let p = 0; p < polylignes.length; p++) {
        const pts = polylignes[p];
        for (let i = 1; i < pts.length; i++) {
          const ax = (pts[i - 1][0] - lon) * kx;
          const ay = (pts[i - 1][1] - lat) * ky;
          const bx = (pts[i][0] - lon) * kx;
          const by = (pts[i][1] - lat) * ky;
          const vx = bx - ax;
          const vy = by - ay;
          const len2 = vx * vx + vy * vy;
          const t = len2 > 0 ? Math.max(0, Math.min(1, (-ax * vx - ay * vy) / len2)) : 0;
          const d = Math.hypot(ax + t * vx, ay + t * vy);
          if (d <= seuil) return true;
        }
      }
      return false;
    };

    const parNom = new Map();
    (geoArrets?.features || []).forEach(feat => {
      const p = feat.properties || {};
      const coords = feat.geometry?.coordinates;
      const nom = String(p.libelle || '').trim();
      if (!nom || !Array.isArray(coords) || coords.length < 2) return;
      const [lon, lat] = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

      const lignesArret = [];
      tracesParLigne.forEach(({ info, coords: polylignes }) => {
        if (estProcheTrace(lat, lon, polylignes)) {
          if (!lignesArret.some(l => l.code === info.code)) {
            lignesArret.push({
              mode: 'Tram',
              code: info.code,
              libelle: info.code,
              couleur: info.couleur
            });
          }
        }
      });
      if (lignesArret.length === 0) {
        lignesArret.push({ mode: 'Tram', code: 'Tram', libelle: 'Tram', couleur: '#14b8a6' });
      } else {
        lignesArret.sort((a, b) => a.code.localeCompare(b.code));
      }

      const cle = cleStation('Bordeaux', nom);
      if (!parNom.has(cle)) {
        parNom.set(cle, {
          id: `fr_metro_${cle}`,
          nom,
          lat,
          lon,
          exploitant: 'TBM Bordeaux',
          lignes: lignesArret
        });
      } else {
        const existant = parNom.get(cle);
        lignesArret.forEach(l => {
          if (!existant.lignes.some(x => x.code === l.code)) {
            existant.lignes.push(l);
          }
        });
      }
    });

    const resultat = { stations: Array.from(parNom.values()), traces };
    if (traces.length > 0 || resultat.stations.length > 0) {
      cacheBordeauxMemoire = resultat;
    }
    return resultat;
  } catch {
    return null;
  }
}

const COULEURS_TRAM_STRASBOURG = {
  A: '#E3051C',
  B: '#009FE3',
  C: '#F28E42',
  D: '#00814F',
  E: '#81197F',
  F: '#85C441'
};

let cacheStrasbourgMemoire = null;

// Charge les tracés et stations officielles du tramway de Strasbourg via Open Data Eurométropole
export async function chargerTramwaysStrasbourgOpenData() {
  if (cacheStrasbourgMemoire) return cacheStrasbourgMemoire;

  try {
    const base = 'https://data.strasbourg.eu/api/explore/v2.1/catalog/datasets';
    const [resLignes, resStations] = await Promise.all([
      fetch(`${base}/lignes_tram/exports/geojson`),
      fetch(`${base}/stations_tram/exports/geojson`)
    ]);
    if (!resLignes.ok || !resStations.ok) return null;

    const [geoLignes, geoStations] = await Promise.all([resLignes.json(), resStations.json()]);

    const traces = [];
    (geoLignes?.features || []).forEach(feat => {
      if (!feat?.geometry) return;
      const code = String(feat.properties?.nom_ligne || '').trim();
      if (!code) return;
      traces.push({
        type: 'Feature',
        properties: {
          ligne: code,
          indice: `Strasbourg-${code}`,
          mode: 'Tram',
          couleur: COULEURS_TRAM_STRASBOURG[code] || '#14b8a6'
        },
        geometry: feat.geometry
      });
    });

    const parNom = new Map();
    (geoStations?.features || []).forEach(feat => {
      const p = feat.properties || {};
      const coords = feat.geometry?.coordinates;
      const nom = String(p.nom_arret || '').trim();
      if (!nom || !Array.isArray(coords) || coords.length < 2) return;
      const [lon, lat] = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

      const codes = String(p.ligne_s || '')
        .split(/[-,; ]+/)
        .map(s => s.trim())
        .filter(Boolean);
      const lignesArret =
        codes.length > 0
          ? codes.map(code => ({
              mode: 'Tram',
              code,
              libelle: code,
              couleur: COULEURS_TRAM_STRASBOURG[code] || '#14b8a6'
            }))
          : [{ mode: 'Tram', code: 'Tram', libelle: 'Tram', couleur: '#14b8a6' }];

      const cle = cleStation('Strasbourg', nom);
      if (!parNom.has(cle)) {
        parNom.set(cle, {
          id: `fr_metro_${cle}`,
          nom,
          lat,
          lon,
          exploitant: 'CTS Strasbourg',
          lignes: lignesArret
        });
      }
    });

    const resultat = { stations: Array.from(parNom.values()), traces };
    if (traces.length > 0 || resultat.stations.length > 0) {
      cacheStrasbourgMemoire = resultat;
    }
    return resultat;
  } catch {
    return null;
  }
}

const LIGNES_TRAM_GRENOBLE = [
  { code: 'A', couleur: '#3376B8' },
  { code: 'B', couleur: '#479A45' },
  { code: 'C', couleur: '#C20078' },
  { code: 'D', couleur: '#DE9917' },
  { code: 'E', couleur: '#533786' }
];

let cacheGrenobleMemoire = null;

// Charge les tracés et stations officielles du tramway de Grenoble via Open Data M réso
export async function chargerTramwaysGrenobleOpenData() {
  if (cacheGrenobleMemoire) return cacheGrenobleMemoire;

  try {
    const codesParam = LIGNES_TRAM_GRENOBLE.map(l => `SEM_${l.code}`).join(',');
    const [resTraces, ...resStops] = await Promise.all([
      fetch(`https://data.mobilites-m.fr/api/lines/json?types=ligne&codes=${codesParam}`),
      ...LIGNES_TRAM_GRENOBLE.map(l =>
        fetch(`https://data.mobilites-m.fr/api/routers/default/index/routes/SEM:${l.code}/stops`)
      )
    ]);
    if (!resTraces.ok) return null;

    const geoTraces = await resTraces.json();
    const traces = [];
    (geoTraces?.features || []).forEach(feat => {
      if (!feat?.geometry) return;
      const code = String(feat.properties?.CODE || feat.properties?.id || '')
        .replace(/^SEM_/i, '')
        .trim();
      const info = LIGNES_TRAM_GRENOBLE.find(l => l.code === code);
      traces.push({
        type: 'Feature',
        properties: {
          ligne: code || 'Tram',
          indice: `Grenoble-${code}`,
          mode: 'Tram',
          couleur: info?.couleur || '#14b8a6'
        },
        geometry: feat.geometry
      });
    });

    const parNom = new Map();
    const listesStops = await Promise.all(resStops.map(r => (r.ok ? r.json() : [])));
    listesStops.forEach((stops, idx) => {
      const ligneInfo = LIGNES_TRAM_GRENOBLE[idx];
      if (!Array.isArray(stops)) return;
      stops.forEach(st => {
        const nom = String(st?.name || '').trim();
        const lat = Number(st?.lat);
        const lon = Number(st?.lon);
        if (!nom || !Number.isFinite(lat) || !Number.isFinite(lon)) return;
        const cle = cleStation('Grenoble', nom);
        const ligneObj = {
          mode: 'Tram',
          code: ligneInfo.code,
          libelle: ligneInfo.code,
          couleur: ligneInfo.couleur
        };
        if (!parNom.has(cle)) {
          parNom.set(cle, {
            id: `fr_metro_${cle}`,
            nom,
            lat,
            lon,
            exploitant: 'M réso Grenoble',
            lignes: [ligneObj]
          });
        } else {
          const existant = parNom.get(cle);
          if (!existant.lignes.some(l => l.code === ligneObj.code)) {
            existant.lignes.push(ligneObj);
          }
        }
      });
    });

    const resultat = { stations: Array.from(parNom.values()), traces };
    if (traces.length > 0 || resultat.stations.length > 0) {
      cacheGrenobleMemoire = resultat;
    }
    return resultat;
  } catch {
    return null;
  }
}

let cacheMarseilleMemoire = null;

// Charge les arrêts officiels Métro & Tramway de Marseille via Open Data Aix-Marseille Provence
export async function chargerStationsMarseilleOpenData() {
  if (cacheMarseilleMemoire) return cacheMarseilleMemoire;

  try {
    const url =
      'https://data.ampmetropole.fr/api/explore/v2.1/catalog/datasets/ls-stations-de-metro-et-de-tramway-marseille/exports/geojson';
    const res = await fetch(url);
    if (!res.ok) return null;
    const geo = await res.json();

    const parNom = new Map();
    (geo?.features || []).forEach(feat => {
      const p = feat.properties || {};
      const coords = feat.geometry?.coordinates;
      const nom = String(p.arret || '').trim();
      if (!nom || !Array.isArray(coords) || coords.length < 2) return;
      const [lon, lat] = coords;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;

      const estTram = /tram/i.test(String(p.mode_de_transport || ''));
      const mode = estTram ? 'Tram' : 'Métro';
      const code = estTram ? 'Tram' : 'M';
      const couleur = estTram ? '#14b8a6' : '#0064B0';

      const cle = cleStation('Marseille', nom);
      if (!parNom.has(cle)) {
        parNom.set(cle, {
          id: `fr_metro_${cle}`,
          nom,
          lat,
          lon,
          exploitant: p.nom_du_reseau || 'RTM Marseille',
          lignes: [{ mode, code, libelle: code, couleur }]
        });
      }
    });

    const resultat = { stations: Array.from(parNom.values()), traces: [] };
    if (resultat.stations.length > 0) {
      cacheMarseilleMemoire = resultat;
    }
    return resultat;
  } catch {
    return null;
  }
}

// Charge en parallèle les réseaux urbains français disponibles en Open Data hors Île-de-France
export async function chargerReseauxOpenDataFrance() {
  const resultats = await Promise.all([
    chargerTramwaysBordeauxOpenData(),
    chargerTramwaysStrasbourgOpenData(),
    chargerTramwaysGrenobleOpenData(),
    chargerStationsMarseilleOpenData()
  ]);
  const stations = [];
  const traces = [];
  resultats.forEach(res => {
    if (!res) return;
    if (Array.isArray(res.stations)) stations.push(...res.stations);
    if (Array.isArray(res.traces)) traces.push(...res.traces);
  });
  return { stations, traces };
}
