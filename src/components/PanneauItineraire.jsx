import { useEffect, useRef, useState } from 'react';
import {
  calculerItineraires,
  formaterDistance,
  formaterDuree,
  suggererAdresses
} from '../services/itineraireApi.js';
import { geocoderInverseCoords } from '../services/apiUrbaine.js';
import { obtenirClassePastilleLigne } from '../services/transportsParis.js';

const MODES_TRANSPORT = [
  { cle: 'transport', icone: '🚇', libelle: 'Transports' },
  { cle: 'marche', icone: '🚶', libelle: 'Marche' },
  { cle: 'velo', icone: '🚲', libelle: 'Vélo' },
  { cle: 'voiture', icone: '🚗', libelle: 'Voiture' }
];

// Panneau d'itinéraire multimodal façon Google Maps (Métro/Train/Bus, Marche, Vélo, Voiture)
export function PanneauItineraire({
  visible,
  origineGeo,
  centreGeo = null,
  paysCode = 'fr',
  positionUtilisateurGeo,
  stations = [],
  demandePointExterne = null,
  itineraireActif,
  onDefinirItineraire,
  onCentrerGeo,
  onFermer,
  onToast
}) {
  const [modeTrajet, setModeTrajet] = useState('transport');
  const [texteDepart, setTexteDepart] = useState('');
  const [texteArrivee, setTexteArrivee] = useState('');
  const [pointDepart, setPointDepart] = useState(null);
  const [pointArrivee, setPointArrivee] = useState(null);
  const [suggestionsDepart, setSuggestionsDepart] = useState([]);
  const [suggestionsArrivee, setSuggestionsArrivee] = useState([]);
  const [champActif, setChampActif] = useState(null);
  const [calculEnCours, setCalculEnCours] = useState(false);
  const [propositions, setPropositions] = useState([]);
  const [indexSuggestion, setIndexSuggestion] = useState(-1);
  const [etapesDepliees, setEtapesDepliees] = useState({});
  const [paysDetecte, setPaysDetecte] = useState('');

  const geoReference = centreGeo || origineGeo;
  const paysActif = paysDetecte || paysCode || 'fr';
  const refLat = geoReference?.lat;
  const refLon = geoReference?.lon;

  useEffect(() => {
    setPaysDetecte('');
  }, [paysCode]);

  // Repli uniquement si paysCode n'est pas encore résolu
  useEffect(() => {
    if (!visible || paysCode || !Number.isFinite(refLat) || !Number.isFinite(refLon)) return;
    let annule = false;
    geocoderInverseCoords(refLat, refLon).then(rev => {
      if (!annule && rev?.countryCode) {
        setPaysDetecte(rev.countryCode);
      }
    });
    return () => {
      annule = true;
    };
  }, [visible, paysCode, refLat, refLon]);

  const minuteurDepartRef = useRef(null);
  const minuteurArriveeRef = useRef(null);
  const refsSuggestionsDepart = useRef([]);
  const refsSuggestionsArrivee = useRef([]);

  const selectionnerDepart = s => {
    setPointDepart(s);
    setTexteDepart(s.libelle);
    setSuggestionsDepart([]);
    setChampActif(null);
    setIndexSuggestion(-1);
    if (pointArrivee) lancerCalcul(s, pointArrivee);
  };

  const selectionnerArrivee = s => {
    setPointArrivee(s);
    setTexteArrivee(s.libelle);
    setSuggestionsArrivee([]);
    setChampActif(null);
    setIndexSuggestion(-1);
    if (pointDepart) lancerCalcul(pointDepart, s);
  };

  const gererClavierSuggestions = (e, liste, refsListe, onChoisir, onEntreeDefaut) => {
    if (e.key === 'ArrowDown' && liste.length > 0) {
      e.preventDefault();
      const suivant = Math.min(indexSuggestion + 1, liste.length - 1);
      setIndexSuggestion(suivant);
      refsListe.current[suivant]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp' && liste.length > 0) {
      e.preventDefault();
      const precedent = Math.max(indexSuggestion - 1, 0);
      setIndexSuggestion(precedent);
      refsListe.current[precedent]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (indexSuggestion >= 0 && liste[indexSuggestion]) {
        onChoisir(liste[indexSuggestion]);
      } else {
        onEntreeDefaut?.();
      }
    } else if (e.key === 'Escape') {
      setChampActif(null);
      setIndexSuggestion(-1);
    }
  };

  const lancerCalcul = async (dep = pointDepart, arr = pointArrivee, modeChoisi = modeTrajet) => {
    let departResolu = dep;
    let arriveeResolue = arr;

    if (!departResolu && texteDepart.trim().length >= 2) {
      const liste = await suggererAdresses(texteDepart.trim(), geoReference, stations, {
        countryCode: pointArrivee?.countryCode || paysActif
      });
      if (liste.length > 0) {
        departResolu = liste[0];
        setPointDepart(departResolu);
        setTexteDepart(departResolu.libelle);
      }
    }
    if (!arriveeResolue && texteArrivee.trim().length >= 2) {
      const liste = await suggererAdresses(texteArrivee.trim(), departResolu || geoReference, stations, {
        countryCode: departResolu?.countryCode || paysActif
      });
      if (liste.length > 0) {
        arriveeResolue = liste[0];
        setPointArrivee(arriveeResolue);
        setTexteArrivee(arriveeResolue.libelle);
      }
    }

    if (!departResolu || !arriveeResolue) {
      onToast?.('Choisissez un point de départ et une destination');
      return;
    }

    setCalculEnCours(true);
    try {
      const liste = await calculerItineraires({
        depart: departResolu,
        arrivee: arriveeResolue,
        mode: modeChoisi,
        stations
      });
      setPropositions(liste);
      onDefinirItineraire?.(liste[0] || null);
    } catch (err) {
      onToast?.(err?.message || "Erreur lors du calcul de l'itinéraire");
    } finally {
      setCalculEnCours(false);
    }
  };

  // Pré-remplit départ ou destination quand l'utilisateur clique « Partir d'ici » ou « Y aller » sur une station
  useEffect(() => {
    if (!demandePointExterne || !demandePointExterne.point) return;
    const pt = demandePointExterne.point;
    if (demandePointExterne.cible === 'depart') {
      setPointDepart(pt);
      setTexteDepart(pt.libelle);
      if (pointArrivee) lancerCalcul(pt, pointArrivee, modeTrajet);
    } else {
      setPointArrivee(pt);
      setTexteArrivee(pt.libelle);
      if (pointDepart) lancerCalcul(pointDepart, pt, modeTrajet);
    }
    // Réagit uniquement à une nouvelle action externe identifiée par horodatage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandePointExterne?.horodatage]);

  // Autocomplétion Départ
  useEffect(() => {
    if (champActif !== 'depart') return;
    clearTimeout(minuteurDepartRef.current);
    const q = texteDepart.trim();
    if (q.length < 2) {
      setSuggestionsDepart([]);
      return;
    }
    minuteurDepartRef.current = setTimeout(async () => {
      const res = await suggererAdresses(q, geoReference, stations, {
        countryCode: pointArrivee?.countryCode || paysActif
      });
      setSuggestionsDepart(res);
    }, 220);
    return () => clearTimeout(minuteurDepartRef.current);
  }, [texteDepart, champActif, geoReference, stations, paysActif, pointArrivee?.countryCode]);

  // Autocomplétion Arrivée
  useEffect(() => {
    if (champActif !== 'arrivee') return;
    clearTimeout(minuteurArriveeRef.current);
    const q = texteArrivee.trim();
    if (q.length < 2) {
      setSuggestionsArrivee([]);
      return;
    }
    minuteurArriveeRef.current = setTimeout(async () => {
      const res = await suggererAdresses(q, pointDepart || geoReference, stations, {
        countryCode: pointDepart?.countryCode || paysActif
      });
      setSuggestionsArrivee(res);
    }, 220);
    return () => clearTimeout(minuteurArriveeRef.current);
  }, [texteArrivee, champActif, geoReference, stations, paysActif, pointDepart]);

  const utiliserMaPosition = async () => {
    if (positionUtilisateurGeo) {
      const rev = await geocoderInverseCoords(positionUtilisateurGeo.lat, positionUtilisateurGeo.lon);
      const point = {
        libelle: rev?.street ? `${rev.street}${rev.city ? `, ${rev.city}` : ''}` : 'Ma position',
        lat: positionUtilisateurGeo.lat,
        lon: positionUtilisateurGeo.lon
      };
      setPointDepart(point);
      setTexteDepart(point.libelle);
      setSuggestionsDepart([]);
      if (pointArrivee) lancerCalcul(point, pointArrivee);
      return;
    }

    if (!navigator.geolocation) {
      onToast?.('Géolocalisation non disponible');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const rev = await geocoderInverseCoords(lat, lon);
        const point = {
          libelle: rev?.street ? `${rev.street}${rev.city ? `, ${rev.city}` : ''}` : 'Ma position',
          lat,
          lon
        };
        setPointDepart(point);
        setTexteDepart(point.libelle);
        setSuggestionsDepart([]);
        if (pointArrivee) lancerCalcul(point, pointArrivee);
      },
      () => onToast?.('Autorisez la localisation GPS dans votre navigateur'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const inverserPoints = () => {
    const ancienDep = pointDepart;
    const ancienTexteDep = texteDepart;
    setPointDepart(pointArrivee);
    setTexteDepart(texteArrivee);
    setPointArrivee(ancienDep);
    setTexteArrivee(ancienTexteDep);
    if (pointArrivee && ancienDep) {
      lancerCalcul(pointArrivee, ancienDep);
    }
  };

  const effacerItineraire = () => {
    setPointDepart(null);
    setPointArrivee(null);
    setTexteDepart('');
    setTexteArrivee('');
    setSuggestionsDepart([]);
    setSuggestionsArrivee([]);
    setPropositions([]);
    onDefinirItineraire?.(null);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Calculateur d'itinéraire"
      tabIndex={0}
      onWheel={e => e.stopPropagation()}
      className="fixed top-[7.25rem] sm:top-28 left-2.5 sm:left-3 z-30 glass-panel rounded-2xl p-3 w-[calc(100vw-1.25rem)] sm:w-84 max-h-[calc(100dvh-13rem)] sm:max-h-[calc(100dvh-12rem)] overflow-y-auto no-scrollbar touch-pan-y flex flex-col gap-2.5 pointer-events-auto shadow-2xl focus:outline-none"
    >
      {/* En-tête */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
          <span className="text-xs font-semibold tracking-wider uppercase text-white">
            Itinéraire Google Maps / IDFM
          </span>
        </div>
        <div className="flex items-center gap-1">
          {itineraireActif && (
            <button
              type="button"
              onClick={effacerItineraire}
              className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] text-zinc-300"
              title="Effacer l'itinéraire"
            >
              Effacer
            </button>
          )}
          <button
            type="button"
            onClick={onFermer}
            aria-label="Fermer le panneau d'itinéraire"
            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs text-zinc-300"
            title="Fermer le panneau"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Sélecteur de modes de déplacement (Transports, Marche, Vélo, Voiture) */}
      <div className="grid grid-cols-4 gap-1 bg-slate-950/75 p-1 rounded-xl border border-white/10" role="tablist" aria-label="Mode de transport">
        {MODES_TRANSPORT.map(m => {
          const actif = modeTrajet === m.cle;
          return (
            <button
              key={m.cle}
              type="button"
              role="tab"
              aria-selected={actif}
              onClick={() => {
                setModeTrajet(m.cle);
                if (pointDepart && pointArrivee) {
                  lancerCalcul(pointDepart, pointArrivee, m.cle);
                }
              }}
              className={`flex flex-col items-center justify-center py-1 px-1 rounded-lg text-[10px] font-medium transition ${actif
                ? 'bg-sky-500 text-slate-950 font-bold shadow'
                : 'text-zinc-300 hover:text-white hover:bg-white/10'
                }`}
            >
              <span className="text-sm leading-none mb-0.5">{m.icone}</span>
              <span>{m.libelle}</span>
            </button>
          );
        })}
      </div>

      {/* Champs Départ / Arrivée */}
      <div className="relative flex items-center gap-1.5">
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          {/* Départ */}
          <div className="relative">
            <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/15 focus-within:border-sky-400 rounded-xl px-2.5 py-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
              <input
                type="text"
                value={texteDepart}
                onFocus={() => {
                  setChampActif('depart');
                  setIndexSuggestion(-1);
                }}
                onChange={e => {
                  setTexteDepart(e.target.value);
                  setPointDepart(null);
                  setIndexSuggestion(-1);
                }}
                onKeyDown={e =>
                  gererClavierSuggestions(e, suggestionsDepart, refsSuggestionsDepart, selectionnerDepart, () => {
                    setChampActif(null);
                    lancerCalcul();
                  })
                }
                placeholder="Départ (station ou adresse)..."
                aria-label="Point de départ"
                className="w-full bg-transparent text-xs text-white placeholder-zinc-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={utiliserMaPosition}
                aria-label="Utiliser ma position GPS"
                className="text-[10px] text-sky-300 hover:text-sky-200 shrink-0 px-1 font-mono-tech"
                title="Utiliser ma position GPS"
              >
                GPS
              </button>
            </div>
            {champActif === 'depart' && suggestionsDepart.length > 0 && (
              <div
                tabIndex={0}
                onWheel={e => e.stopPropagation()}
                className="mt-1 glass-panel rounded-xl overflow-y-scroll overflow-x-hidden ds-scrollbar overscroll-contain touch-pan-y max-h-36 shadow-2xl focus:outline-none"
              >
                {suggestionsDepart.map((s, idx) => (
                  <button
                    key={s.id}
                    ref={el => {
                      refsSuggestionsDepart.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => selectionnerDepart(s)}
                    className={`w-full text-left px-2.5 py-1.5 border-b border-white/5 last:border-none transition ${idx === indexSuggestion ? 'bg-sky-500/30' : 'hover:bg-sky-500/20'
                      }`}
                  >
                    <div className="text-[11px] text-white font-medium truncate">{s.libelle}</div>
                    {s.sousTitre && <div className="text-[10px] text-zinc-400 truncate">{s.sousTitre}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Arrivée */}
          <div className="relative">
            <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/15 focus-within:border-sky-400 rounded-xl px-2.5 py-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
              <input
                type="text"
                value={texteArrivee}
                onFocus={() => {
                  setChampActif('arrivee');
                  setIndexSuggestion(-1);
                }}
                onChange={e => {
                  setTexteArrivee(e.target.value);
                  setPointArrivee(null);
                  setIndexSuggestion(-1);
                }}
                onKeyDown={e =>
                  gererClavierSuggestions(e, suggestionsArrivee, refsSuggestionsArrivee, selectionnerArrivee, () => {
                    setChampActif(null);
                    lancerCalcul();
                  })
                }
                placeholder="Destination (station ou adresse)..."
                aria-label="Destination"
                className="w-full bg-transparent text-xs text-white placeholder-zinc-400 focus:outline-none"
              />
            </div>
            {champActif === 'arrivee' && suggestionsArrivee.length > 0 && (
              <div
                tabIndex={0}
                onWheel={e => e.stopPropagation()}
                className="mt-1 glass-panel rounded-xl overflow-y-scroll overflow-x-hidden ds-scrollbar overscroll-contain touch-pan-y max-h-36 shadow-2xl focus:outline-none"
              >
                {suggestionsArrivee.map((s, idx) => (
                  <button
                    key={s.id}
                    ref={el => {
                      refsSuggestionsArrivee.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => selectionnerArrivee(s)}
                    className={`w-full text-left px-2.5 py-1.5 border-b border-white/5 last:border-none transition ${idx === indexSuggestion ? 'bg-sky-500/30' : 'hover:bg-sky-500/20'
                      }`}
                  >
                    <div className="text-[11px] text-white font-medium truncate">{s.libelle}</div>
                    {s.sousTitre && <div className="text-[10px] text-zinc-400 truncate">{s.sousTitre}</div>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Bouton Inverser */}
        <button
          type="button"
          onClick={inverserPoints}
          aria-label="Inverser départ et destination"
          className="w-7 h-12 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs text-zinc-200 shrink-0"
          title="Inverser départ et destination"
        >
          ⇅
        </button>
      </div>

      {/* Bouton Calculer */}
      <button
        type="button"
        disabled={calculEnCours}
        onClick={() => {
          setChampActif(null);
          lancerCalcul();
        }}
        className="w-full py-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 active:scale-[0.99] transition text-xs font-semibold text-white shadow-lg shadow-sky-500/20 disabled:opacity-60"
      >
        {calculEnCours ? 'Calcul en cours...' : "Rechercher l'itinéraire"}
      </button>

      {/* Résumé + Propositions + Étapes détaillées */}
      {itineraireActif && (
        <div className="flex flex-col gap-2 pt-1 border-t border-white/10 shrink-0">
          {propositions.length > 1 && (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-mono-tech uppercase tracking-wider text-zinc-400">
                Propositions ({propositions.length})
              </span>
              <div className="flex flex-col gap-1">
                {propositions.map((prop, idx) => {
                  const estActif =
                    (itineraireActif.id && prop.id === itineraireActif.id) ||
                    (!itineraireActif.id && idx === 0);
                  return (
                    <button
                      key={prop.id || idx}
                      type="button"
                      onClick={() => onDefinirItineraire?.(prop)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-xl border transition active:scale-[0.99] flex items-center justify-between gap-2 ${estActif
                        ? 'bg-sky-500/20 border-sky-400/60 text-white'
                        : 'bg-white/5 hover:bg-white/10 border-white/10 text-zinc-200'
                        }`}
                    >
                      <div className="min-w-0 flex flex-wrap items-center gap-1">
                        {Array.isArray(prop.lignesApercu) && prop.lignesApercu.length > 0 ? (
                          prop.lignesApercu.map((l, lIdx) => (
                            <span key={`${prop.id}-l-${lIdx}`} className="inline-flex items-center gap-1">
                              {lIdx > 0 && <span className="text-[9px] text-zinc-400">→</span>}
                              <span
                                style={{ backgroundColor: l.couleur }}
                                className={obtenirClassePastilleLigne(l.mode, true)}
                              >
                                {l.libelle}
                              </span>
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] font-medium truncate">
                            {prop.resumeLigne || `Option ${idx + 1}`}
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 text-right font-mono-tech">
                        <span className="text-[11px] font-bold text-white">
                          {formaterDuree(prop.dureeSecondes)}
                        </span>
                        <span className="block text-[9px] text-zinc-400">
                          {formaterDistance(prop.distanceMetres)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 bg-sky-500/15 border border-sky-400/30 rounded-xl px-3 py-2 shrink-0">
            <div>
              <div className="text-base font-bold text-white leading-tight">
                {formaterDuree(itineraireActif.dureeSecondes)}
              </div>
              <div className="text-[11px] text-sky-200 font-mono-tech">
                {formaterDistance(itineraireActif.distanceMetres)}
                {itineraireActif.resumeLigne ? ` • ${itineraireActif.resumeLigne}` : ''}
              </div>
            </div>
            <span className="text-[9px] uppercase font-mono-tech px-2 py-0.5 rounded bg-sky-500/30 text-sky-100 shrink-0">
              {itineraireActif.source}
            </span>
          </div>

          <div className="overflow-y-auto max-h-60 pr-1 flex flex-col gap-1.5 ds-scrollbar">
            {(itineraireActif.etapes || []).map(etape => {
              const estTransit = Boolean(etape.badgeLigne && etape.stationDepart && etape.stationArrivee);
              const arrets = Array.isArray(etape.arrets) ? etape.arrets : [];
              const estDepliee = Boolean(etapesDepliees[etape.id]);
              const couleurLigne = etape.couleurLigne || '#3b82f6';

              if (!estTransit) {
                return (
                  <button
                    key={etape.id}
                    type="button"
                    onClick={() => onCentrerGeo?.(etape.coordonnees)}
                    className="w-full text-left px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex items-start gap-2">
                      <span className="text-sm leading-none pt-0.5 shrink-0">{etape.icone || '•'}</span>
                      <span className="text-[11px] text-zinc-100 leading-snug">{etape.instruction}</span>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono-tech shrink-0 pt-0.5">
                      {etape.dureeSecondes > 0 ? formaterDuree(etape.dureeSecondes) : formaterDistance(etape.distanceMetres)}
                    </span>
                  </button>
                );
              }

              return (
                <div key={etape.id} className="rounded-lg bg-white/5 px-2.5 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm leading-none shrink-0">{etape.icone || '🚇'}</span>
                      <span
                        style={{ backgroundColor: couleurLigne }}
                        className={`${obtenirClassePastilleLigne(etape.icone === '🚇' ? 'Métro' : 'RER / Train', true)} shadow`}
                      >
                        {etape.badgeLigne}
                      </span>
                      <button
                        type="button"
                        onClick={() => onCentrerGeo?.(etape.coordonnees)}
                        className="text-left text-[11px] font-semibold text-white hover:text-sky-300 transition truncate"
                      >
                        {etape.stationDepart}
                      </button>
                    </div>
                    <span className="text-[10px] text-zinc-400 font-mono-tech shrink-0 pt-0.5">
                      {etape.dureeSecondes > 0 ? formaterDuree(etape.dureeSecondes) : formaterDistance(etape.distanceMetres)}
                    </span>
                  </div>

                  {/* Ligne verticale style Google Maps + liste dépliable des arrêts */}
                  <div className="mt-1.5 ml-2 pl-3 border-l-2" style={{ borderColor: couleurLigne }}>
                    <button
                      type="button"
                      onClick={() => setEtapesDepliees(prev => ({ ...prev, [etape.id]: !prev[etape.id] }))}
                      disabled={arrets.length === 0}
                      className="flex items-center gap-1 text-[10px] font-mono-tech text-zinc-300 hover:text-white disabled:opacity-70 py-0.5"
                    >
                      {arrets.length > 0 && <span>{estDepliee ? '▾' : '▸'}</span>}
                      <span>
                        {etape.nbArrets || 1} arrêt{(etape.nbArrets || 1) > 1 ? 's' : ''}
                        {arrets.length > 0 ? ` (${formaterDuree(etape.dureeSecondes)})` : ''}
                      </span>
                    </button>

                    {estDepliee && arrets.length > 0 && (
                      <ul className="my-1 space-y-1">
                        {arrets.map(arret => (
                          <li key={arret.id || arret.nom}>
                            <button
                              type="button"
                              onClick={() => onCentrerGeo?.({ lat: arret.lat, lon: arret.lon })}
                              className="relative w-full text-left text-[10px] text-zinc-300 hover:text-white flex items-center gap-1.5 py-0.5"
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-white border shrink-0 -ml-[16px]"
                                style={{ borderColor: couleurLigne }}
                              />
                              <span className="truncate">{arret.nom}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}

                    <button
                      type="button"
                      onClick={() => onCentrerGeo?.(etape.coordonnees)}
                      className="mt-0.5 text-left text-[11px] font-medium text-sky-200 hover:text-white transition truncate block w-full"
                    >
                      ↳ Descendre à {etape.stationArrivee}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
