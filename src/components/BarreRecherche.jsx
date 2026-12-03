import { useEffect, useRef, useState } from 'react';
import { suggererAdresses } from '../services/itineraireApi.js';

// Barre inférieure de déplacement rapide vers un quartier ou une rue à Paris
export function BarreRecherche({
  requeteSaisie,
  onChangerRequete,
  chargementRecherche,
  onRechercherParis,
  origineGeo,
  stations = [],
  onSelectionnerSuggestion
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [champActif, setChampActif] = useState(false);
  const conteneurRef = useRef(null);
  const minuteurRef = useRef(null);

  // Autocomplétion GPS / stations identique au panneau d'itinéraire
  useEffect(() => {
    if (!champActif) return;
    clearTimeout(minuteurRef.current);
    const q = (requeteSaisie || '').trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    minuteurRef.current = setTimeout(async () => {
      const res = await suggererAdresses(q, origineGeo, stations);
      setSuggestions(res);
    }, 220);
    return () => clearTimeout(minuteurRef.current);
  }, [requeteSaisie, champActif, origineGeo, stations]);

  // Ferme la liste au clic à l'extérieur
  useEffect(() => {
    const gererClicExterieur = e => {
      if (conteneurRef.current && !conteneurRef.current.contains(e.target)) {
        setChampActif(false);
      }
    };
    document.addEventListener('mousedown', gererClicExterieur);
    return () => document.removeEventListener('mousedown', gererClicExterieur);
  }, []);

  const gererSoumission = e => {
    e.preventDefault();
    setChampActif(false);
    setSuggestions([]);
    onRechercherParis();
  };

  const choisirSuggestion = suggestion => {
    onChangerRequete(suggestion.libelle);
    setSuggestions([]);
    setChampActif(false);
    onSelectionnerSuggestion?.(suggestion);
  };

  return (
    <footer className="fixed bottom-6 sm:bottom-5 left-3 right-3 z-20 flex flex-col items-center gap-2 pointer-events-none">
      <div ref={conteneurRef} className="relative w-full max-w-xl pointer-events-auto">
        {champActif && suggestions.length > 0 && (
          <div
            onWheel={e => e.stopPropagation()}
            className="absolute left-0 right-0 bottom-full mb-1.5 glass-panel rounded-2xl overflow-y-scroll overflow-x-hidden ds-scrollbar overscroll-contain touch-pan-y z-40 max-h-40 shadow-2xl"
          >
            {suggestions.map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => choisirSuggestion(s)}
                className="w-full text-left px-3 py-2 hover:bg-sky-500/20 active:scale-[0.99] transition border-b border-white/5 last:border-none focus:outline-none"
              >
                <div className="text-xs text-white font-medium truncate">{s.libelle}</div>
                {s.sousTitre && <div className="text-[10px] font-mono-tech text-zinc-400 truncate">{s.sousTitre}</div>}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={gererSoumission}
          className="w-full glass-panel rounded-2xl p-1.5 flex items-center gap-1.5"
        >
          <input
            type="text"
            value={requeteSaisie}
            onFocus={() => setChampActif(true)}
            onChange={e => {
              setChampActif(true);
              onChangerRequete(e.target.value);
            }}
            onKeyDown={e => {
              if (e.key === 'Escape') setChampActif(false);
            }}
            placeholder="Chercher une station, une gare ou une rue (ex: Châtelet, Gare de Lyon, Opéra)..."
            aria-label="Rechercher une station, une gare ou une rue à Paris"
            className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-zinc-400 focus:outline-none px-2.5 py-2"
            autoComplete="off"
          />
          <button
            type="submit"
            disabled={chargementRecherche}
            className={`shrink-0 justify-center bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 active:scale-95 transition text-white font-semibold text-xs sm:text-sm px-4 py-2 sm:py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg shadow-sky-500/20 ${chargementRecherche ? 'ai-loading' : ''
              }`}
          >
            <span>{chargementRecherche ? 'Recherche...' : 'Rechercher'}</span>
          </button>
        </form>
      </div>
    </footer>
  );
}
