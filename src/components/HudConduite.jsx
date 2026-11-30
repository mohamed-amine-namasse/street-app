// HUD affiché lorsque le mode conduite 3D est actif
export function HudConduite({ visible, vitesseKmh, onQuitter, onToucheConduite }) {
  if (!visible) return null;

  const gererAppui = touche => e => {
    e.preventDefault();
    onToucheConduite(touche, true);
  };

  const gererRelache = touche => e => {
    e.preventDefault();
    onToucheConduite(touche, false);
  };

  return (
    <div className="fixed bottom-40 sm:bottom-28 left-3 right-3 z-30 flex flex-col items-center gap-2.5 pointer-events-none">
      <div className="glass-panel rounded-2xl px-4 py-2 flex items-center gap-4 border border-indigo-400/45 pointer-events-auto">
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-bold font-mono-tech text-amber-300">{vitesseKmh}</span>
          <span className="text-[10px] font-mono-tech text-zinc-400">km/h</span>
        </div>
        <div className="h-6 w-px bg-white/15" />
        <div className="text-[10px] font-mono-tech text-zinc-300 hidden sm:block">
          <span className="text-indigo-300 font-semibold">ZQSD / Flèches</span> • Espace : Frein • Échap : Quitter
        </div>
        <button
          type="button"
          onClick={onQuitter}
          className="text-[11px] font-mono-tech px-2.5 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 border border-rose-400/40 text-rose-200 transition"
        >
          Quitter
        </button>
      </div>

      <div className="w-full max-w-md flex items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={gererAppui('left')}
            onMouseUp={gererRelache('left')}
            onMouseLeave={gererRelache('left')}
            onTouchStart={gererAppui('left')}
            onTouchEnd={gererRelache('left')}
            onTouchCancel={gererRelache('left')}
            className="glass-panel active:bg-indigo-500/40 w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold text-white border border-white/15 select-none"
          >
            ◀
          </button>
          <button
            type="button"
            onMouseDown={gererAppui('right')}
            onMouseUp={gererRelache('right')}
            onMouseLeave={gererRelache('right')}
            onTouchStart={gererAppui('right')}
            onTouchEnd={gererRelache('right')}
            onTouchCancel={gererRelache('right')}
            className="glass-panel active:bg-indigo-500/40 w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-bold text-white border border-white/15 select-none"
          >
            ▶
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={gererAppui('down')}
            onMouseUp={gererRelache('down')}
            onMouseLeave={gererRelache('down')}
            onTouchStart={gererAppui('down')}
            onTouchEnd={gererRelache('down')}
            onTouchCancel={gererRelache('down')}
            className="glass-panel bg-rose-500/25 active:bg-rose-500/50 px-4 h-12 rounded-2xl flex items-center justify-center text-xs font-mono-tech font-bold text-rose-200 border border-rose-400/40 select-none"
          >
            FREIN
          </button>
          <button
            type="button"
            onMouseDown={gererAppui('up')}
            onMouseUp={gererRelache('up')}
            onMouseLeave={gererRelache('up')}
            onTouchStart={gererAppui('up')}
            onTouchEnd={gererRelache('up')}
            onTouchCancel={gererRelache('up')}
            className="glass-panel bg-emerald-500/25 active:bg-emerald-500/50 px-5 h-12 rounded-2xl flex items-center justify-center text-xs font-mono-tech font-bold text-emerald-200 border border-emerald-400/40 select-none"
          >
            GAZ
          </button>
        </div>
      </div>
    </div>
  );
}
