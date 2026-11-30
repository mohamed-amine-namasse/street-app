// Modale de progression lors de la génération complète d'une ville
export function EcranChargementVille({ visible, statut, pourcentage, detail, nbBatiments, onArreter }) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 pointer-events-auto">
      <div className="w-full max-w-md glass-panel rounded-2xl p-4 sm:p-5 border border-emerald-400/50 shadow-2xl">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span className="text-xs sm:text-sm font-mono-tech font-semibold text-emerald-200 truncate">
              {statut}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs sm:text-sm font-mono-tech font-bold text-white">{pourcentage}%</span>
            <button
              type="button"
              onClick={onArreter}
              className="text-[11px] font-mono-tech px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/40 text-rose-200 transition"
            >
              Stop
            </button>
          </div>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden border border-white/10">
          <div
            className="h-full bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400 transition-all duration-300"
            style={{ width: `${pourcentage}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono-tech text-zinc-300 mt-2">
          <span>{detail}</span>
          <span className="text-amber-300 font-semibold">{nbBatiments} bâtiments</span>
        </div>

        <p className="text-[10px] font-mono-tech text-zinc-400 mt-2.5 text-center">
          Construction complète des quartiers en cours • Navigation déverrouillée à 100%
        </p>
      </div>
    </div>
  );
}
