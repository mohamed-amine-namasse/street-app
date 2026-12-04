import { useMemo, useRef, useState } from 'react';
import { normaliserTexteRecherche } from '../constants/typologies.js';
import { formaterDistance } from '../services/itineraireApi.js';
import { obtenirClassePastilleLigne } from '../services/transportsParis.js';

const FILTRES_RESEAU = ['Tous', 'Métro', 'RER / Train', 'Tram'];

// Panneau latéral du réseau ferré parisien (Métro, RER / Train, Tramway)
export function FicheUrbaine({
  visible,
  onFermer,
  sousTitreFiche,
  rueActive,
  stationsTransport = [],
  stationSelectionneeId = null,
  filtreModeTransport = 'Tous',
  onChangerFiltreMode,
  onSelectionnerStation
}) {
  const [rechercheStation, setRechercheStation] = useState('');
  const listeRef = useRef(null);

  const compteurs = useMemo(() => {
    let nbMetro = 0;
    let nbTrain = 0;
    let nbTram = 0;
    stationsTransport.forEach(s => {
      if (s.modesPresents?.includes('Métro')) nbMetro += 1;
      if (s.modesPresents?.includes('RER / Train')) nbTrain += 1;
      if (s.modesPresents?.includes('Tram')) nbTram += 1;
    });
    return { nbMetro, nbTrain, nbTram };
  }, [stationsTransport]);

  const stationsFiltreesRecherche = useMemo(() => {
    const norm = normaliserTexteRecherche(rechercheStation);
    if (!norm) return stationsTransport;
    return stationsTransport.filter(
      st =>
        normaliserTexteRecherche(st.nom).includes(norm) ||
        normaliserTexteRecherche(st.resumeLignes).includes(norm) ||
        normaliserTexteRecherche(st.modePrincipal).includes(norm)
    );
  }, [stationsTransport, rechercheStation]);

  if (!visible) return null;

  return (
    <aside
      aria-label="Réseau de transports Paris"
      className="panneau-rapport fixed top-[7.25rem] sm:top-16 left-2.5 sm:left-auto right-2.5 sm:right-3 z-20 sm:w-82 glass-panel rounded-2xl p-3 sm:p-4 transition-all duration-300 max-h-[calc(100dvh-13rem)] sm:max-h-[68dvh] overflow-y-auto no-scrollbar pointer-events-auto"
    >
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono-tech uppercase tracking-widest text-sky-400">Réseau IDFM</span>
            <span className="text-[10px] font-mono-tech text-zinc-400">• {sousTitreFiche}</span>
          </div>
          <h2 className="text-sm font-semibold text-white mt-0.5">Métro • RER / Train • Tram</h2>
          <p className="text-[10px] font-mono-tech text-sky-300 mt-0.5 flex items-center gap-1">
            <span>🧭 Secteur :</span>
            <span className="font-semibold text-white">{rueActive}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onFermer}
          aria-label="Fermer le panneau réseau"
          className="p-1 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Compteurs par mode */}
      <div className="grid grid-cols-3 gap-1.5 mb-2.5 text-center">
        <div className="rounded-xl bg-white/5 border border-white/10 p-2">
          <span className="block text-[9px] font-mono-tech uppercase text-zinc-400">🚇 Métro</span>
          <span className="text-xs font-semibold font-mono-tech text-amber-300">{compteurs.nbMetro} stations</span>
        </div>
        <div className="rounded-xl bg-white/5 border border-white/10 p-2">
          <span className="block text-[9px] font-mono-tech uppercase text-zinc-400">🚆 RER / Train</span>
          <span className="text-xs font-semibold font-mono-tech text-sky-300">{compteurs.nbTrain} gares</span>
        </div>
        <div className="rounded-xl bg-white/5 border border-white/10 p-2">
          <span className="block text-[9px] font-mono-tech uppercase text-zinc-400">🚊 Tramway</span>
          <span className="text-xs font-semibold font-mono-tech text-emerald-300">{compteurs.nbTram} arrêts</span>
        </div>
      </div>

      {/* Filtres de mode */}
      <div className="flex flex-wrap items-center gap-1 mb-2">
        {FILTRES_RESEAU.map(mode => (
          <button
            key={mode}
            type="button"
            onClick={() => onChangerFiltreMode?.(mode)}
            className={`px-2 py-0.5 rounded-lg text-[10px] font-mono-tech transition ${filtreModeTransport === mode
              ? 'bg-sky-500 text-slate-950 font-bold shadow'
              : 'bg-white/10 text-zinc-300 hover:bg-white/20'
              }`}
          >
            {mode}
          </button>
        ))}
      </div>

      {/* Recherche d'une station ou ligne */}
  <div className="relative mb-2">
    <input
      type="text"
      value={rechercheStation}
      onChange={e => setRechercheStation(e.target.value)}
      placeholder="Filtrer une station ou ligne (ex: 14, A, Opéra)..."
      aria-label="Filtrer les stations ou lignes"
      autoComplete="off"
      className="w-full bg-slate-950/90 border border-white/15 focus:border-sky-400 rounded-lg pl-2.5 pr-6 py-1.5 text-[11px] text-white placeholder-zinc-500 focus:outline-none"
    />
    {rechercheStation && (
      <button
        type="button"
        onClick={() => setRechercheStation('')}
        aria-label="Effacer la recherche"
        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 hover:text-white px-1"
      >
        ✕
      </button>
    )}
  </div>

  {/* Liste cliquable des stations */ }
  <ul ref={listeRef} className="max-h-56 overflow-y-auto ds-scrollbar space-y-1 pr-1">
    {stationsFiltreesRecherche.length === 0 ? (
      <li className="text-[11px] font-mono-tech text-zinc-400 py-2 px-2">
        Aucune station trouvée pour ce filtre
      </li>
    ) : (
      stationsFiltreesRecherche.map(st => {
        const actif = st.id === stationSelectionneeId;
        return (
          <li key={st.id}>
            <button
              type="button"
              onClick={() => onSelectionnerStation?.(st)}
              className={`w-full text-left px-2.5 py-1.5 rounded-xl transition flex items-start justify-between gap-2 group ${actif ? 'bg-amber-400/20 border border-amber-400/50' : 'bg-white/5 hover:bg-white/10 border border-white/5'
                }`}
            >
              <div className="min-w-0">
                <span className="block text-xs font-medium text-white group-hover:text-sky-200 truncate">
                  {st.icone} {st.nom}
                </span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(st.lignes || []).map(l => (
                    <span
                      key={`${l.mode}-${l.code}`}
                      style={{ backgroundColor: l.couleur }}
                      className={obtenirClassePastilleLigne(l.mode, true)}
                    >
                      {l.libelle}
                    </span>
                  ))}
                </div>
              </div>
              <div className="shrink-0 text-right font-mono-tech pt-0.5">
                {Number.isFinite(st.distanceMetres) && (
                  <span className="block text-[10px] font-semibold text-sky-300">
                    {formaterDistance(st.distanceMetres)}
                  </span>
                )}
                <span className="text-[9px] text-zinc-400 group-hover:text-sky-300">
                  Voir ↗
                </span>
              </div>
            </button>
          </li>
        );
      })
    )}
  </ul>
    </aside>
  );
}
