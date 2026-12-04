// Barre supérieure de l'application Paris Transit 3D (Métro, RER/Train, Tram)
export function BarreSuperieure({
  libelleProjet,
  planVisible,
  ficheVisible,
  itineraireVisible,
  modeRotation = false,
  onBasculerRotation,
  reperesVisibles = true,
  onBasculerReperes,
  apercu3DVisible = true,
  onBasculerApercu3D,
  onLocaliser,
  onBasculerPlan,
  onBasculerFiche,
  onBasculerItineraire
}) {
  return (
    <header className="fixed top-2.5 sm:top-3 left-2.5 sm:left-3 right-2.5 sm:right-3 z-20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-2 pointer-events-none">
      <div className="glass-panel rounded-2xl px-3 sm:px-3.5 py-2 flex items-center justify-between gap-2.5 pointer-events-auto">
        <div className="flex items-center gap-2.5 min-w-0">

          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-semibold tracking-wider uppercase text-white leading-none">
              PARIS TRANSIT <span className="text-sky-400 font-mono-tech">3D</span>
            </h1>
            <p className="text-[10px] font-mono-tech text-zinc-400 tracking-tight truncate max-w-[210px] sm:max-w-[270px] mt-0.5">
              {libelleProjet}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Actions principales" className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pointer-events-auto">
        <button
          type="button"
          onClick={onLocaliser}
          className="shrink-0 glass-panel bg-blue-500/20 hover:bg-blue-500/30 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-blue-200 border border-blue-400/40 flex items-center gap-1.5"
          title="Me localiser dans Paris"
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
          onClick={onBasculerRotation}
          aria-pressed={modeRotation}
          className={`shrink-0 glass-panel active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium border flex items-center gap-1.5 ${
            modeRotation
              ? 'bg-sky-500/35 hover:bg-sky-500/45 text-white border-sky-400/70 ring-1 ring-sky-400/70'
              : 'bg-white/5 hover:bg-white/10 text-zinc-200 border-white/15'
          }`}
          title={
            modeRotation
              ? 'Mode rotation actif : glisser au clic gauche pour pivoter/incliner'
              : 'Passer le clic gauche en mode rotation / inclinaison 3D'
          }
        >
          <span className="text-sm leading-none" aria-hidden="true">
            {modeRotation ? '⟳' : '✥'}
          </span>
          <span>{modeRotation ? 'Pivoter' : 'Déplacer'}</span>
        </button>

        <button
          type="button"
          onClick={onBasculerReperes}
          aria-pressed={reperesVisibles}
          className={`shrink-0 glass-panel active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium border flex items-center gap-1.5 ${
            reperesVisibles
              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border-emerald-400/40'
              : 'bg-white/5 hover:bg-white/10 text-zinc-400 border-white/15'
          }`}
          title={reperesVisibles ? 'Masquer les repères (stations et rues)' : 'Afficher les repères (stations et rues)'}
        >
          <span className="text-sm leading-none" aria-hidden="true">
            {reperesVisibles ? '👁' : '🚫'}
          </span>
          <span>{reperesVisibles ? 'Repères' : 'Masqués'}</span>
        </button>

        <button
          type="button"
          onClick={onBasculerApercu3D}
          aria-pressed={apercu3DVisible}
          className={`shrink-0 glass-panel active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium border flex items-center gap-1.5 ${
            apercu3DVisible
              ? 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border-cyan-400/40'
              : 'bg-white/5 hover:bg-white/10 text-zinc-400 border-white/15'
          }`}
          title={apercu3DVisible ? "Masquer l'aperçu 3D (passer en vue carte plate)" : "Afficher l'aperçu 3D"}
        >
          <span className="text-sm leading-none" aria-hidden="true">
            {apercu3DVisible ? '🏙️' : '🗺️'}
          </span>
          <span>{apercu3DVisible ? '3D' : '2D'}</span>
        </button>

        <button
          type="button"
          onClick={onBasculerItineraire}
          aria-pressed={itineraireVisible}
          className={`shrink-0 glass-panel bg-indigo-500/20 hover:bg-indigo-500/30 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-indigo-200 border border-indigo-400/40 flex items-center gap-1.5 ${itineraireVisible ? 'ring-1 ring-indigo-400/70' : ''
            }`}
          title="Calculer un itinéraire à Paris"
        >
          <svg className="w-3.5 h-3.5 text-indigo-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
            />
          </svg>
          <span>Itinéraire</span>
        </button>

        <button
          type="button"
          onClick={onBasculerPlan}
          aria-pressed={planVisible}
          className={`shrink-0 glass-panel hover:bg-white/10 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-amber-200 border border-amber-400/30 ${planVisible ? 'ring-1 ring-amber-400/60' : ''
            }`}
        >
          Plan Métro 2D
        </button>

        <button
          type="button"
          onClick={onBasculerFiche}
          aria-pressed={ficheVisible}
          className={`shrink-0 glass-panel hover:bg-white/10 active:scale-95 transition rounded-xl px-2.5 py-2 text-xs font-medium text-sky-200 border border-sky-400/30 ${ficheVisible ? 'ring-1 ring-sky-400/60 sm:ring-0' : ''
            }`}
        >
          Réseau
        </button>
      </nav>
    </header>
  );
}
