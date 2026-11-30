import { BOUTONS_PREDEFINIS } from '../constants/typologies.js';

// Barre inférieure de recherche d'adresse et de suggestions rapides
export function BarreRecherche({
  requeteSaisie,
  onChangerRequete,
  chargementScan,
  chargementVille,
  onLancerScan,
  onLancerVilleEntiere,
  onChoisirPredefini
}) {
  const gererSoumission = e => {
    e.preventDefault();
    onLancerScan();
  };

  return (
    <footer className="fixed bottom-3 left-3 right-3 z-20 flex flex-col items-center gap-2 pointer-events-none">
      <div className="w-full max-w-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar pointer-events-auto px-0.5">
        {BOUTONS_PREDEFINIS.map(chip => (
          <button
            key={chip.requete}
            type="button"
            onClick={() => onChoisirPredefini(chip.requete)}
            className={`shrink-0 glass-panel hover:bg-white/15 active:scale-95 transition rounded-full px-3 py-1 text-[11px] font-medium ${chip.couleur}`}
          >
            {chip.libelle}
          </button>
        ))}
      </div>

      <form
        onSubmit={gererSoumission}
        className="w-full max-w-2xl glass-panel rounded-2xl p-1.5 flex items-center gap-1.5 pointer-events-auto"
      >
        <input
          type="text"
          value={requeteSaisie}
          onChange={e => onChangerRequete(e.target.value)}
          placeholder="Saisir une ville ou rue dans le monde (ex: Tokyo, New York, Rome, Lyon)..."
          className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-zinc-400 focus:outline-none px-2.5 py-2"
          autoComplete="off"
        />
        <button
          type="submit"
          disabled={chargementScan || chargementVille}
          className={`shrink-0 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 active:scale-95 transition text-zinc-950 font-semibold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg shadow-amber-500/20 ${
            chargementScan ? 'ai-loading' : ''
          }`}
        >
          <span>{chargementScan ? 'Scan...' : 'Cartographier'}</span>
        </button>
        <button
          type="button"
          disabled={chargementScan || chargementVille}
          onClick={onLancerVilleEntiere}
          className={`shrink-0 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 active:scale-95 transition text-zinc-950 font-semibold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 ${
            chargementVille ? 'ai-loading' : ''
          }`}
          title="Générer en entier toute la ville saisie"
        >
          <span>{chargementVille ? 'Scan ville...' : 'Ville entière'}</span>
        </button>
      </form>
    </footer>
  );
}
