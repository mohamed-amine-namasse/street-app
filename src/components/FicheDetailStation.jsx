import { useEffect } from 'react';
import { obtenirClassePastilleLigne } from '../services/transportsParis.js';

// Fiche station façon Google Maps : correspondances, prochains passages et actions Partir d'ici / Y aller
export function FicheDetailStation({
  station,
  onFermer,
  onPartirIci,
  onAllerIci
}) {
  useEffect(() => {
    if (!station) return;
    const surEchap = e => {
      if (e.key === 'Escape') onFermer();
    };
    window.addEventListener('keydown', surEchap);
    return () => window.removeEventListener('keydown', surEchap);
  }, [station, onFermer]);

  if (!station) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titre-station-detail"
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-2.5 sm:p-4 bg-slate-950/55 backdrop-blur-sm pointer-events-auto"
      onClick={onFermer}
    >
      <section
        className="w-full max-w-md glass-panel rounded-2xl p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] border border-sky-400/35 shadow-2xl max-h-[85dvh] overflow-y-auto ds-scrollbar text-zinc-100"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="text-[10px] font-mono-tech uppercase px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 font-semibold">
                {station.icone} {station.modePrincipal}
              </span>
              <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                {station.exploitant || 'IDFM / RATP'}
              </span>
            </div>
            <h2 id="titre-station-detail" className="text-base sm:text-lg font-bold text-white leading-snug">
              {station.nom}
            </h2>
            <p className="text-[11px] font-mono-tech text-zinc-400 mt-0.5">
              {station.lat.toFixed(4)}°N, {station.lon.toFixed(4)}°E • Paris
            </p>
          </div>

          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer la fiche station"
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-white/10 transition shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Actions rapides façon Google Maps */}
        <div className="grid grid-cols-2 gap-2 mb-3.5">
          <button
            type="button"
            onClick={() => onPartirIci?.(station)}
            className="py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-semibold text-xs transition active:scale-[0.99]"
          >
            🟢 Partir d&apos;ici
          </button>
          <button
            type="button"
            onClick={() => onAllerIci?.(station)}
            className="py-2 px-3 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold text-xs shadow-lg shadow-sky-500/25 transition active:scale-[0.99]"
          >
            🏁 Y aller
          </button>
        </div>

        {/* Correspondances desservies */}
        <div className="mb-2">
          <h3 className="text-[10px] font-mono-tech uppercase tracking-wider text-zinc-400 mb-1.5">
            Lignes &amp; Correspondances ({station.lignes?.length || 0})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(station.lignes || []).map(l => (
              <span
                key={`${l.mode}-${l.code}`}
                style={{ backgroundColor: l.couleur }}
                className={obtenirClassePastilleLigne(l.mode)}
              >
                {l.libelle}
              </span>
            ))}
          </div>
        </div>

        <p className="text-[9px] font-mono-tech text-zinc-500 text-center mt-2.5 uppercase">
          Données réseau Open Data Île-de-France Mobilités
        </p>
      </section>
    </div>
  );
}
