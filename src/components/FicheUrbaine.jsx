import { useEffect, useMemo, useRef, useState } from 'react';
import {
  THEMES_TYPOLOGIE,
  filtrerQuartierParCommuneActive,
  normaliserTexteRecherche,
  obtenirCentreBatiment,
  synchroniserStatsTypologieQuartier
} from '../constants/typologies.js';

// Fiche d'inventaire urbain : métriques, villes en cache et typologies cliquables
export function FicheUrbaine({
  visible,
  onFermer,
  titreFiche,
  sousTitreFiche,
  rueActive,
  communeActive,
  styleQuartier,
  quartier,
  villesEnCache,
  onChargerVilleCache,
  onExporterVilles,
  onImporterVilles,
  cleBadgeSelectionnee,
  onSelectionnerBadge,
  onCentrerCamera
}) {
  const [filtreTypo, setFiltreTypo] = useState('');
  const [menuCacheOuvert, setMenuCacheOuvert] = useState(false);
  const listeRef = useRef(null);
  const inputImportRef = useRef(null);
  const menuCacheRef = useRef(null);

  useEffect(() => {
    const fermerSiExterieur = e => {
      if (menuCacheRef.current && !menuCacheRef.current.contains(e.target)) {
        setMenuCacheOuvert(false);
      }
    };
    document.addEventListener('click', fermerSiExterieur);
    return () => document.removeEventListener('click', fermerSiExterieur);
  }, []);

  const quartierFiltre = useMemo(
    () => filtrerQuartierParCommuneActive(quartier, communeActive),
    [quartier, communeActive]
  );

  // Calcul des compteurs de typologies sur le périmètre de la commune active
  const { entreesTypo, themesParCle, nbBatiments, nbTrams, nbTerminus, nbBus, nbMontagnes, nbTunnels, nbGares, nbAeroports } = useMemo(() => {
    if (!quartierFiltre) {
      return { entreesTypo: [], themesParCle: {}, nbBatiments: 0, nbTrams: 0, nbTerminus: 0, nbBus: 0, nbMontagnes: 0, nbTunnels: 0, nbGares: 0, nbAeroports: 0 };
    }
    synchroniserStatsTypologieQuartier(quartierFiltre);
    const counts = quartierFiltre.typologyCounts || {};
    const themes = quartierFiltre.typologyThemesMap || {};
    return {
      entreesTypo: Object.entries(counts).sort((a, b) => b[1] - a[1]),
      themesParCle: themes,
      nbBatiments: (quartierFiltre.buildings || []).length,
      nbTrams: (quartierFiltre.tramStops || []).length,
      nbTerminus: (quartierFiltre.tramStops || []).filter(s => s.isTerminus).length,
      nbBus: (quartierFiltre.busStops || []).length,
      nbMontagnes: (quartierFiltre.mountains || []).length,
      nbTunnels: (quartierFiltre.tunnels || []).length,
      nbGares: (quartierFiltre.trainStations || []).length,
      nbAeroports: (quartierFiltre.airports || []).length
    };
  }, [quartierFiltre]);

  // Liste détaillée des éléments correspondant au badge sélectionné
  const { titreDropdown, elementsDropdown } = useMemo(() => {
    if (!cleBadgeSelectionnee || !quartierFiltre) return { titreDropdown: '', elementsDropdown: [] };
    if (cleBadgeSelectionnee === '__TRAM__') {
      return {
        titreDropdown: `🚊 Stations & Terminus Tramway (${nbTrams})`,
        elementsDropdown: (quartierFiltre.tramStops || []).map((s, idx) => ({
          name: s.name || `Station Tram #${idx + 1}`,
          meta: s.isTerminus ? 'TERMINUS' : 'STATION',
          x: s.renderX ?? s.x,
          z: s.renderZ ?? s.z
        }))
      };
    }
    if (cleBadgeSelectionnee === '__BUS__') {
      return {
        titreDropdown: `🚌 Arrêts de Bus (${nbBus})`,
        elementsDropdown: (quartierFiltre.busStops || []).map((s, idx) => ({
          name: s.name || `Arrêt Bus #${idx + 1}`,
          meta: 'BUS',
          x: s.x,
          z: s.z
        }))
      };
    }
    if (cleBadgeSelectionnee === '__MOUNTAINS__') {
      return {
        titreDropdown: `⛰️ Montagnes & Sommets (${nbMontagnes})`,
        elementsDropdown: (quartierFiltre.mountains || []).map((m, idx) => ({
          name: m.name || `Sommet #${idx + 1}`,
          meta: m.ele > 0 ? `${Math.round(m.ele)} m` : 'SOMMET',
          x: m.x,
          z: m.z
        }))
      };
    }
    if (cleBadgeSelectionnee === '__TUNNELS__') {
      return {
        titreDropdown: `🚇 Tunnels (${nbTunnels})`,
        elementsDropdown: (quartierFiltre.tunnels || []).map((t, idx) => {
          const pts = t.pts || [];
          const mil = pts.length > 0 ? pts[Math.floor(pts.length / 2)] : [0, 0];
          return {
            name: t.name || `Tunnel #${idx + 1}`,
            meta: t.kind === 'rail' ? 'RAIL' : 'ROUTE',
            x: mil[0],
            z: mil[1]
          };
        })
      };
    }
    if (cleBadgeSelectionnee === '__TRAINS__') {
      return {
        titreDropdown: `🚉 Gares ferroviaires (${nbGares})`,
        elementsDropdown: (quartierFiltre.trainStations || []).map((g, idx) => ({
          name: g.name || `Gare #${idx + 1}`,
          meta: 'GARE',
          x: g.x,
          z: g.z
        }))
      };
    }
    if (cleBadgeSelectionnee === '__AIRPORTS__') {
      return {
        titreDropdown: `✈️ Aéroports & Aérodromes (${nbAeroports})`,
        elementsDropdown: (quartierFiltre.airports || []).map((a, idx) => ({
          name: a.iata ? `${a.name} (${a.iata})` : a.name || `Aéroport #${idx + 1}`,
          meta: a.kind === 'helipad' ? 'HÉLIPORT' : 'AÉROPORT',
          x: a.x,
          z: a.z
        }))
      };
    }
    const correspondants = (quartierFiltre.buildings || []).filter(
      b => Array.isArray(b.categoryKeys) && b.categoryKeys.includes(cleBadgeSelectionnee)
    );
    const iconeBadge = cleBadgeSelectionnee.split(' ')[0];
    return {
      titreDropdown: `${cleBadgeSelectionnee} (${correspondants.length})`,
      elementsDropdown: correspondants.map((b, idx) => {
        const centre = obtenirCentreBatiment(b);
        const lignes = (b.label || '').split('\n').map(l => l.trim()).filter(Boolean);
        const ligne =
          (b.activityLabelsByKey && b.activityLabelsByKey[cleBadgeSelectionnee]) ||
          lignes.find(l => l.startsWith(iconeBadge)) ||
          `${cleBadgeSelectionnee} #${idx + 1}`;
        return { name: ligne, meta: `R+${Math.max(1, Math.round(b.levels || 4) - 1)}`, x: centre.x, z: centre.z };
      })
    };
  }, [cleBadgeSelectionnee, quartierFiltre, nbTrams, nbBus, nbMontagnes, nbTunnels, nbGares, nbAeroports]);

  const elementsFiltres = useMemo(() => {
    const norm = normaliserTexteRecherche(filtreTypo);
    if (!norm) return elementsDropdown;
    return elementsDropdown.filter(
      it => normaliserTexteRecherche(it.name).includes(norm) || normaliserTexteRecherche(it.meta).includes(norm)
    );
  }, [elementsDropdown, filtreTypo]);

  const gererClicBadge = cle => {
    if (cleBadgeSelectionnee === cle) {
      onSelectionnerBadge(null);
      setFiltreTypo('');
    } else {
      onSelectionnerBadge(cle);
      setFiltreTypo('');
      setTimeout(() => listeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    }
  };

  if (!visible) return null;

  const materiaux = Array.isArray(styleQuartier?.materials) && styleQuartier.materials.length > 0
    ? styleQuartier.materials
    : ['Pierre de taille', 'Toiture Zinc'];

  return (
    <aside className="panneau-rapport fixed top-28 sm:top-16 left-2.5 sm:left-auto right-2.5 sm:right-3 z-20 sm:w-80 glass-panel rounded-2xl p-3.5 sm:p-4 transition-all duration-300 max-h-[calc(100vh-17rem)] sm:max-h-[65vh] overflow-y-auto no-scrollbar pointer-events-auto">
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono-tech uppercase tracking-widest text-amber-400">Inventaire Urbain</span>
            <span className="text-[10px] font-mono-tech text-zinc-400">• {sousTitreFiche}</span>
          </div>
          <h2 className="text-sm font-semibold text-white mt-0.5">{titreFiche}</h2>
          <p className="text-[10px] font-mono-tech text-sky-300 mt-0.5 flex items-center gap-1">
            <span>🧭 Voie survolée :</span>
            <span className="font-semibold text-white">{rueActive}</span>
          </p>
        </div>

        <div ref={menuCacheRef} className="flex items-center gap-1 relative">
          {villesEnCache.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setMenuCacheOuvert(v => !v)}
                className="bg-slate-900/90 hover:bg-slate-800/90 border border-emerald-400/40 rounded-lg px-2 py-1 text-[10px] font-mono-tech text-emerald-200 flex items-center gap-1 transition"
                title="Charger instantanément une ville déjà enregistrée dans IndexedDB"
              >
                <span>⚡ Cache ({villesEnCache.length})</span>
                <span className="text-[8px] opacity-75">▾</span>
              </button>
              {menuCacheOuvert && (
                <ul className="absolute right-0 top-full mt-1.5 z-30 w-56 max-h-48 overflow-y-auto ds-scrollbar rounded-xl bg-slate-950/95 border border-emerald-400/40 shadow-2xl p-1 space-y-0.5">
                  {villesEnCache.map(m => (
                    <li key={m.key}>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuCacheOuvert(false);
                          onChargerVilleCache(m.key);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition flex items-center justify-between gap-1.5"
                      >
                        <span className="text-[10px] font-mono-tech text-emerald-200 truncate">
                          {m.isWholeCity ? '★ ' : ''}
                          {m.cityName || m.displayName || m.key}
                        </span>
                        <span className="text-[9px] font-mono-tech text-zinc-400 shrink-0">
                          {m.buildingsCount || 0}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          <input
            ref={inputImportRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={e => {
              const fichier = e.target.files?.[0];
              if (fichier) onImporterVilles(fichier);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => inputImportRef.current?.click()}
            className="p-1 text-[11px] font-mono-tech text-sky-300 hover:text-white rounded-lg hover:bg-white/10 transition"
            title="Importer un fichier JSON de villes dans IndexedDB"
          >
            ⬆
          </button>
          {villesEnCache.length > 0 && (
            <button
              type="button"
              onClick={onExporterVilles}
              className="p-1 text-[11px] font-mono-tech text-emerald-300 hover:text-white rounded-lg hover:bg-white/10 transition"
              title="Exporter les villes en cache (JSON)"
            >
              ⬇
            </button>
          )}
          <button
            type="button"
            onClick={onFermer}
            className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 mb-2.5">
        <div className="rounded-xl bg-white/5 border border-white/10 p-2">
          <span className="block text-[9px] font-mono-tech uppercase text-zinc-400">Bâtiments</span>
          <span className="text-xs font-semibold font-mono-tech text-white">{nbBatiments} Immeubles</span>
        </div>
        <div className="rounded-xl bg-white/5 border border-white/10 p-2">
          <span className="block text-[9px] font-mono-tech uppercase text-zinc-400">Gabarit Moyen</span>
          <span className="text-xs font-semibold font-mono-tech text-amber-300">{styleQuartier?.floorsLabel || 'R+5'}</span>
        </div>
        <div className="rounded-xl bg-white/5 border border-white/10 p-2">
          <span className="block text-[9px] font-mono-tech uppercase text-zinc-400">DPE Quartier</span>
          <span className="text-xs font-semibold font-mono-tech text-sky-300">{styleQuartier?.dpeScore || 'Classe D'}</span>
        </div>
      </div>

      <p className="text-xs text-zinc-300 leading-relaxed mb-2.5">
        {styleQuartier?.summary ||
          'Alignement urbain continu en pierre de taille calcaire avec toitures mansardées en zinc, rez-de-chaussée commerciaux vitrés et grands magasins emblématiques.'}
      </p>

      {/* Typologies & pôles détectés */}
      <div className="mb-2.5">
        <span className="block text-[9px] font-mono-tech uppercase text-zinc-400 mb-1.5">
          Typologies Bâties &amp; Pôles Détectés <span className="text-zinc-500">(cliquer pour lister)</span>
        </span>
        <div className="flex flex-wrap gap-1.5">
          {entreesTypo.length === 0 && nbTrams === 0 && nbBus === 0 && nbMontagnes === 0 && nbTunnels === 0 && nbGares === 0 && nbAeroports === 0 && (
            <span className="text-[10px] font-mono-tech text-zinc-400">Îlot résidentiel continu</span>
          )}
          {entreesTypo.map(([libelle, count]) => {
            if (!libelle || String(libelle).includes('undefined')) return null;
            const theme = THEMES_TYPOLOGIE[themesParCle[libelle] || 'res_0'] || THEMES_TYPOLOGIE.res_0;
            const actif = cleBadgeSelectionnee === libelle;
            return (
              <button
                key={libelle}
                type="button"
                onClick={() => gererClicBadge(libelle)}
                className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border ${theme.badgeClass} ${
                  actif ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
                }`}
              >
                {libelle} ({count})
              </button>
            );
          })}
          {nbTrams > 0 && (
            <button
              type="button"
              onClick={() => gererClicBadge('__TRAM__')}
              className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border bg-sky-500/20 border-sky-400/40 text-sky-200 ${
                cleBadgeSelectionnee === '__TRAM__' ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
              }`}
            >
              🚊 Tram ({nbTrams}
              {nbTerminus ? ` dont ${nbTerminus} Terminus` : ''})
            </button>
          )}
          {nbBus > 0 && (
            <button
              type="button"
              onClick={() => gererClicBadge('__BUS__')}
              className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border bg-emerald-500/20 border-emerald-400/40 text-emerald-200 ${
                cleBadgeSelectionnee === '__BUS__' ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
              }`}
            >
              🚌 Bus ({nbBus})
            </button>
          )}
          {nbMontagnes > 0 && (
            <button
              type="button"
              onClick={() => gererClicBadge('__MOUNTAINS__')}
              className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border bg-stone-500/25 border-stone-400/45 text-stone-200 ${
                cleBadgeSelectionnee === '__MOUNTAINS__' ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
              }`}
            >
              ⛰️ Montagnes ({nbMontagnes})
            </button>
          )}
          {nbTunnels > 0 && (
            <button
              type="button"
              onClick={() => gererClicBadge('__TUNNELS__')}
              className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border bg-purple-500/25 border-purple-400/45 text-purple-200 ${
                cleBadgeSelectionnee === '__TUNNELS__' ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
              }`}
            >
              🚇 Tunnels ({nbTunnels})
            </button>
          )}
          {nbGares > 0 && (
            <button
              type="button"
              onClick={() => gererClicBadge('__TRAINS__')}
              className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border bg-orange-500/25 border-orange-400/45 text-orange-200 ${
                cleBadgeSelectionnee === '__TRAINS__' ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
              }`}
            >
              🚉 Gares ({nbGares})
            </button>
          )}
          {nbAeroports > 0 && (
            <button
              type="button"
              onClick={() => gererClicBadge('__AIRPORTS__')}
              className={`cursor-pointer hover:brightness-125 active:scale-95 transition text-[10px] font-mono-tech px-2 py-0.5 rounded border bg-cyan-500/25 border-cyan-400/45 text-cyan-200 ${
                cleBadgeSelectionnee === '__AIRPORTS__' ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
              }`}
            >
              ✈️ Aéroports ({nbAeroports})
            </button>
          )}
        </div>

        {cleBadgeSelectionnee && (
          <div ref={listeRef} className="mt-2 rounded-xl bg-slate-950/90 border border-white/15 p-2 shadow-inner">
            <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-white/10">
              <span className="text-[10px] font-mono-tech font-semibold text-amber-300 truncate">{titreDropdown}</span>
              <button
                type="button"
                onClick={() => {
                  onSelectionnerBadge(null);
                  setFiltreTypo('');
                }}
                className="text-[10px] font-mono-tech text-zinc-400 hover:text-white px-1.5 py-0.5 rounded hover:bg-white/10 transition"
              >
                Fermer
              </button>
            </div>
            <div className="relative mb-1.5">
              <input
                type="text"
                value={filtreTypo}
                onChange={e => setFiltreTypo(e.target.value)}
                placeholder="Filtrer par nom..."
                autoComplete="off"
                className="w-full bg-white/5 border border-white/10 focus:border-amber-400/60 rounded-lg pl-2.5 pr-6 py-1 text-[11px] text-white placeholder-zinc-500 focus:outline-none"
              />
              {filtreTypo && (
                <button
                  type="button"
                  onClick={() => setFiltreTypo('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 hover:text-white px-1"
                  title="Effacer le filtre"
                >
                  ✕
                </button>
              )}
            </div>
            <ul className="max-h-40 overflow-y-auto ds-scrollbar space-y-1 pr-1 text-xs">
              {elementsFiltres.length === 0 ? (
                <li className="text-[11px] font-mono-tech text-zinc-400 py-1.5 px-1.5">
                  {elementsDropdown.length === 0 ? 'Aucun détail nommé sur ce tronçon' : 'Aucun résultat pour cette recherche'}
                </li>
              ) : (
                elementsFiltres.map((item, idx) => (
                  <li key={`${item.name}_${idx}`}>
                    <button
                      type="button"
                      onClick={() => onCentrerCamera(item.x, item.z, item.name)}
                      className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition flex items-center justify-between gap-2 group"
                    >
                      <span className="text-[11px] text-zinc-100 group-hover:text-amber-200 break-words leading-snug">
                        {item.name}
                      </span>
                      <span className="shrink-0 text-[9px] font-mono-tech text-zinc-400 group-hover:text-amber-300">
                        {item.meta} ↗
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {materiaux.map(mat => (
          <span
            key={mat}
            className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-white/5 border border-white/10 text-zinc-300"
          >
            {mat}
          </span>
        ))}
      </div>
    </aside>
  );
}
