// Barre supérieure avec titre du projet et boutons d'actions 3D
export function BarreSuperieure({
  libelleProjet,
  modeNavigation,
  conduiteActive,
  planVisible,
  ficheVisible,
  onLocaliser,
  onBasculerNavigation,
  onBasculerReperes,
  onRecentrer,
  onEtendreVille,
  onBasculerConduite,
  onBasculerPlan,
  onBasculerFiche
}) {
  return (
    <header className="fixed top-2.5 sm:top-3 left-2.5 sm:left-3 right-2.5 sm:right-3 z-20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 pointer-events-none">
      <div className="glass-panel rounded-2xl px-3 sm:px-3.5 py-2 flex items-center justify-between gap-2.5 pointer-events-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-white leading-none">
              URBANSCAN <span className="text-amber-400 font-mono-tech">3D</span>
            </h1>
            <p className="text-[10px] font-mono-tech text-zinc-400 tracking-tight truncate max-w-[210px] sm:max-w-[270px] mt-0.5">
              {libelleProjet}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pointer-events-auto">
        <button
          type="button"
          onClick={onLocaliser}
          className="shrink-0 glass-panel bg-blue-500/20 hover:bg-blue-500/30 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-blue-200 border border-blue-400/40 flex items-center gap-1.5"
          title="Me localiser sur la carte 3D"
        >
          <svg className="w-3.5 h-3.5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0013 3.06V1h-2v2.06A8.994 8.994 0 003.06 11H1v2h2.06A8.994 8.994 0 0011 20.94V23h2v-2.06A8.994 8.994 0 0020.94 13H23v-2h-2.06z"
            />
          </svg>
          <span>Ma position</span>
        </button>

        <button
          type="button"
          onClick={onBasculerNavigation}
          className="shrink-0 glass-panel hover:bg-white/10 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-amber-300 border border-amber-400/30 flex items-center gap-1.5"
          title="Clic gauche: Glisser librement | Clic droit: Pivoter 3D"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11"
            />
          </svg>
          <span>{modeNavigation === 'pan' ? 'Glisser' : 'Pivoter'}</span>
        </button>

        <button
          type="button"
          onClick={onBasculerReperes}
          className="shrink-0 glass-panel bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-amber-200 border border-amber-400/40 flex items-center gap-1.5"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Repères</span>
        </button>

        <button
          type="button"
          onClick={onRecentrer}
          className="shrink-0 glass-panel hover:bg-white/10 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-200"
        >
          Recentrer
        </button>

        <button
          type="button"
          onClick={onEtendreVille}
          className="shrink-0 glass-panel bg-emerald-500/20 hover:bg-emerald-500/30 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-emerald-200 border border-emerald-400/40 flex items-center gap-1.5"
          title="Générer automatiquement toute la ville alentour"
        >
          <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4"
            />
          </svg>
          <span>Étendre la ville</span>
        </button>

        <button
          type="button"
          onClick={onBasculerConduite}
          className={`shrink-0 glass-panel bg-indigo-500/25 hover:bg-indigo-500/35 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-indigo-200 border border-indigo-400/40 flex items-center gap-1.5 ${
            conduiteActive ? 'ring-2 ring-amber-400' : ''
          }`}
          title="Conduire sur les routes générées (ZQSD / Flèches)"
        >
          <span>🚗</span>
          <span>{conduiteActive ? 'Conduite ON' : 'Conduire'}</span>
        </button>

        <button
          type="button"
          onClick={onBasculerPlan}
          className={`sm:hidden shrink-0 glass-panel hover:bg-white/10 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-amber-200 border border-amber-400/30 ${
            planVisible ? 'ring-1 ring-amber-400' : ''
          }`}
        >
          Plan 2D
        </button>

        <button
          type="button"
          onClick={onBasculerFiche}
          className={`shrink-0 glass-panel hover:bg-white/10 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-zinc-200 ${
            ficheVisible ? 'ring-1 ring-white/40 sm:ring-0' : ''
          }`}
        >
          Fiche
        </button>
      </div>
    </header>
  );
}
