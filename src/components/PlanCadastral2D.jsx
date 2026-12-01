import { useEffect, useMemo, useRef, useState } from 'react';
import { THEMES_TYPOLOGIE, normaliserTexteRecherche } from '../constants/typologies.js';
import { deprojeterLocalVersGeo, projeterGeoVersLocal } from '../utils/geometrieGeo.js';

// Plan cadastral 2D interactif avec recherche de rues et contrôles de zoom
export function PlanCadastral2D({
  visible = true,
  onFermer,
  quartier,
  origineGeo,
  positionUtilisateurGeo,
  cibleVue,
  rayonSpherique,
  thetaCamera,
  zoomPlan2D,
  onAjusterZoom2D,
  onReinitialiserZoom2D,
  onAjusterToutAfficher,
  onDeplacerVue2D,
  onFinDeplacement2D,
  onSelectionnerRue
}) {
  const [rechercheRue, setRechercheRue] = useState('');
  const [resultatsOuverts, setResultatsOuverts] = useState(false);
  const [pleinEcran, setPleinEcran] = useState(false);
  const [tailleSvg, setTailleSvg] = useState({ w: 200, h: 200 });
  const [decalage2D, setDecalage2D] = useState({ x: 0, z: 0 });

  const svgRef = useRef(null);
  const conteneurRechercheRef = useRef(null);
  const etatPanRef = useRef({ actif: false, aGlisse: false, dernierX: 0, dernierY: 0, distPince: 0 });

  const { vbX, vbY, vbW, vbH } = useMemo(() => {
    if (!pleinEcran || !tailleSvg.w || !tailleSvg.h) {
      return { vbX: 0, vbY: 0, vbW: 200, vbH: 200 };
    }
    const minDim = Math.min(tailleSvg.w, tailleSvg.h);
    const w = 200 * (tailleSvg.w / minDim);
    const h = 200 * (tailleSvg.h / minDim);
    return { vbX: 100 - w / 2, vbY: 100 - h / 2, vbW: w, vbH: h };
  }, [pleinEcran, tailleSvg]);

  useEffect(() => {
    if (!pleinEcran || !svgRef.current) return;
    const majTaille = () => {
      if (!svgRef.current) return;
      const r = svgRef.current.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setTailleSvg({ w: r.width, h: r.height });
    };
    majTaille();
    const obs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(majTaille) : null;
    if (obs) obs.observe(svgRef.current);
    const surEchap = e => {
      if (e.key === 'Escape') setPleinEcran(false);
    };
    window.addEventListener('keydown', surEchap);
    return () => {
      if (obs) obs.disconnect();
      window.removeEventListener('keydown', surEchap);
    };
  }, [pleinEcran]);

  const echelle = useMemo(() => {
    const camZoom = Math.max(0.85, Math.min(2.2, 46 / (rayonSpherique || 46)));
    return 1.85 * camZoom * (zoomPlan2D || 1.0);
  }, [rayonSpherique, zoomPlan2D]);

  const coordsAffichees = useMemo(() => {
    if (!origineGeo) return '48.8730°N';
    const geo = deprojeterLocalVersGeo(cibleVue.x + decalage2D.x, cibleVue.z + decalage2D.z, origineGeo);
    return `${geo.lat.toFixed(3)}°N ${geo.lon.toFixed(3)}°E`;
  }, [cibleVue.x, cibleVue.z, decalage2D.x, decalage2D.z, origineGeo]);

  // Ferme la liste déroulante des rues si clic à l'extérieur
  useEffect(() => {
    const fermerSiExterieur = e => {
      if (conteneurRechercheRef.current && !conteneurRechercheRef.current.contains(e.target)) {
        setResultatsOuverts(false);
      }
    };
    document.addEventListener('click', fermerSiExterieur);
    return () => document.removeEventListener('click', fermerSiExterieur);
  }, []);

  // Liste unique des rues générées pour l'autocomplétion
  const ruesUniques = useMemo(() => {
    if (!quartier || !Array.isArray(quartier.roads)) return [];
    const groupe = new Map();
    quartier.roads.forEach(r => {
      const nomPropre = (r.name || '').trim();
      if (!nomPropre || !Array.isArray(r.pts) || r.pts.length === 0) return;
      let sx = 0;
      let sz = 0;
      r.pts.forEach(([px, pz]) => { sx += px; sz += pz; });
      const midX = sx / r.pts.length;
      const midZ = sz / r.pts.length;
      const cle = nomPropre.toLowerCase();
      if (!groupe.has(cle)) {
        groupe.set(cle, { name: nomPropre, isMain: Boolean(r.isMain), points: [[midX, midZ]] });
      } else {
        const entree = groupe.get(cle);
        if (r.isMain) entree.isMain = true;
        entree.points.push([midX, midZ]);
      }
    });

    return Array.from(groupe.values())
      .map(item => ({
        name: item.name,
        isMain: item.isMain,
        x: item.points.reduce((acc, p) => acc + p[0], 0) / item.points.length,
        z: item.points.reduce((acc, p) => acc + p[1], 0) / item.points.length
      }))
      .sort((a, b) => (a.isMain !== b.isMain ? (a.isMain ? -1 : 1) : a.name.localeCompare(b.name, 'fr')));
  }, [quartier]);

  const ruesFiltrees = useMemo(() => {
    const norm = normaliserTexteRecherche(rechercheRue);
    if (!norm) return [];
    return ruesUniques.filter(r => normaliserTexteRecherche(r.name).includes(norm)).slice(0, 20);
  }, [rechercheRue, ruesUniques]);

  const choisirRue = rue => {
    if (!rue) return;
    setRechercheRue(rue.name);
    setResultatsOuverts(false);
    setDecalage2D({ x: 0, z: 0 });
    onSelectionnerRue(rue);
  };

  // Gestion du glisser/zoom sur la carte 2D (pan indépendant de la caméra 3D)
  useEffect(() => {
    const deplacerSouris = e => {
      const pan = etatPanRef.current;
      if (!pan.actif || !svgRef.current) return;
      const dx = e.clientX - pan.dernierX;
      const dy = e.clientY - pan.dernierY;
      if (Math.hypot(dx, dy) > 2) pan.aGlisse = true;
      pan.dernierX = e.clientX;
      pan.dernierY = e.clientY;
      const rect = svgRef.current.getBoundingClientRect();
      setDecalage2D(prev => ({
        x: prev.x - ((dx / rect.width) * vbW) / echelle,
        z: prev.z - ((dy / rect.height) * vbH) / echelle
      }));
    };
    const relacherSouris = () => {
      if (etatPanRef.current.actif) {
        etatPanRef.current.actif = false;
      }
    };
    window.addEventListener('mousemove', deplacerSouris);
    window.addEventListener('mouseup', relacherSouris);
    return () => {
      window.removeEventListener('mousemove', deplacerSouris);
      window.removeEventListener('mouseup', relacherSouris);
    };
  }, [echelle, vbW, vbH]);

  const centreVueX = cibleVue.x + decalage2D.x;
  const centreVueZ = cibleVue.z + decalage2D.z;
  const versSvg = (x, z) => [100 + (x - centreVueX) * echelle, 100 + (z - centreVueZ) * echelle];

  const gererClicSvg = e => {
    if (etatPanRef.current.aGlisse) {
      etatPanRef.current.aGlisse = false;
      return;
    }
    const rect = svgRef.current.getBoundingClientRect();
    const clickX = vbX + ((e.clientX - rect.left) / rect.width) * vbW;
    const clickY = vbY + ((e.clientY - rect.top) / rect.height) * vbH;
    const dxMonde = (clickX - 100) / echelle + decalage2D.x;
    const dzMonde = (clickY - 100) / echelle + decalage2D.z;
    setDecalage2D({ x: 0, z: 0 });
    onDeplacerVue2D(dxMonde, dzMonde, true);
    onFinDeplacement2D();
  };

  // Cône de vision 3D à la position réelle de la caméra
  const [camSvgX, camSvgY] = versSvg(cibleVue.x, cibleVue.z);
  const dirX = -Math.sin(thetaCamera);
  const dirZ = -Math.cos(thetaCamera);
  const angleRad = Math.atan2(dirZ, dirX);
  const coneLong = 28;
  const ouverture = 0.42;
  const p1x = camSvgX + Math.cos(angleRad - ouverture) * coneLong;
  const p1y = camSvgY + Math.sin(angleRad - ouverture) * coneLong;
  const p2x = camSvgX + Math.cos(angleRad + ouverture) * coneLong;
  const p2y = camSvgY + Math.sin(angleRad + ouverture) * coneLong;

  // Position utilisateur sur le plan 2D
  let pointUserSvg = null;
  if (positionUtilisateurGeo && origineGeo) {
    const [uxLoc, uzLoc] = projeterGeoVersLocal(positionUtilisateurGeo.lat, positionUtilisateurGeo.lon, origineGeo);
    const [ux, uy] = versSvg(uxLoc, uzLoc);
    const dansCadre = ux >= vbX + 4 && ux <= vbX + vbW - 4 && uy >= vbY + 4 && uy <= vbY + vbH - 4;
    pointUserSvg = {
      x: dansCadre ? ux : Math.max(vbX + 8, Math.min(vbX + vbW - 8, ux)),
      y: dansCadre ? uy : Math.max(vbY + 8, Math.min(vbY + vbH - 8, uy)),
      dansCadre
    };
  }

  // Étiquettes de rues visibles sur le plan 2D
  const nomsPlaces = new Set();
  const etiquettesRues = [];
  if (zoomPlan2D >= 0.2 && quartier?.roads) {
    quartier.roads.forEach((r, idx) => {
      if (!r.name || nomsPlaces.has(r.name) || r.pts.length < 2) return;
      const p1 = r.pts[0];
      const p2 = r.pts[r.pts.length - 1];
      const mil = r.pts[Math.floor(r.pts.length / 2)];
      const [mx, my] = versSvg(mil[0], mil[1]);
      if (mx < vbX + 12 || mx > vbX + vbW - 12 || my < vbY + 12 || my > vbY + vbH - 12) return;
      nomsPlaces.add(r.name);
      let deg = (Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) * 180) / Math.PI;
      if (deg > 90) deg -= 180;
      if (deg < -90) deg += 180;
      const nomCourt = r.name.length > 22 ? r.name.slice(0, 21) + '…' : r.name;
      etiquettesRues.push({ key: `${r.id || idx}_${r.name}`, mx, my, deg, nomCourt, isMain: r.isMain });
    });
  }

  if (!visible) return null;

  return (
    <aside
      className={
        pleinEcran
          ? 'fixed inset-2.5 sm:inset-5 z-40 glass-panel rounded-2xl p-3 sm:p-4 flex flex-col pointer-events-auto'
          : 'fixed top-28 sm:top-16 left-2.5 sm:left-3 z-20 glass-panel rounded-2xl p-2 sm:p-2.5 w-48 sm:w-60 pointer-events-auto'
      }
    >
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="text-[10px] font-mono-tech uppercase tracking-wider text-amber-300 font-semibold">
          {pleinEcran ? 'Carte 2D — Plein écran' : 'Plan 2D'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setPleinEcran(v => !v);
            }}
            className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-[10px] text-amber-200"
            title={pleinEcran ? 'Réduire le Plan 2D (Échap)' : 'Afficher le Plan 2D en plein écran'}
          >
            {pleinEcran ? '⤡' : '⛶'}
          </button>
          {(onFermer || pleinEcran) && (
            <button
              type="button"
              onClick={() => {
                if (pleinEcran) setPleinEcran(false);
                else if (onFermer) onFermer();
              }}
              className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] text-zinc-300"
              title={pleinEcran ? 'Quitter le plein écran' : 'Fermer le Plan 2D'}
            >
              ✕
            </button>
          )}
          <button
            type="button"
            onClick={e => { e.stopPropagation(); setDecalage2D({ x: 0, z: 0 }); onAjusterToutAfficher(); }}
            className="w-5 h-5 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/35 active:scale-95 flex items-center justify-center text-[10px] font-mono-tech text-amber-200"
            title="Voir toute la carte générée"
          >
            ⊞
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onAjusterZoom2D(0.75); }}
            className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-xs font-mono-tech text-white"
            title="Dézoomer la carte 2D"
          >
            −
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); setDecalage2D({ x: 0, z: 0 }); onReinitialiserZoom2D(); }}
            className="text-[9px] font-mono-tech text-zinc-300 min-w-[30px] text-center"
            title="Réinitialiser le zoom"
          >
            {zoomPlan2D < 0.2 ? zoomPlan2D.toFixed(2) : zoomPlan2D.toFixed(1)}x
          </button>
          <button
            type="button"
            onClick={e => { e.stopPropagation(); onAjusterZoom2D(1.33); }}
            className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 flex items-center justify-center text-xs font-mono-tech text-white"
            title="Zoomer la carte 2D"
          >
            +
          </button>
        </div>
        <span className="text-[8px] font-mono-tech text-zinc-400 hidden sm:inline">{coordsAffichees}</span>
      </div>

      {/* Barre de recherche des rues & boulevards */}
      <div ref={conteneurRechercheRef} className="relative mb-1.5">
        <input
          type="text"
          value={rechercheRue}
          onChange={e => {
            setRechercheRue(e.target.value);
            setResultatsOuverts(e.target.value.trim().length > 0);
          }}
          onFocus={() => {
            if (rechercheRue.trim()) setResultatsOuverts(true);
          }}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (ruesFiltrees[0]) choisirRue(ruesFiltrees[0]);
            } else if (e.key === 'Escape') {
              setResultatsOuverts(false);
            }
          }}
          placeholder="Chercher rue, boulevard..."
          autoComplete="off"
          className="w-full bg-slate-950/85 border border-white/15 focus:border-amber-400/70 rounded-lg pl-2 pr-6 py-1 text-[10px] font-mono-tech text-white placeholder-zinc-500 focus:outline-none"
        />
        {rechercheRue && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              setRechercheRue('');
              setResultatsOuverts(false);
            }}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] text-zinc-400 hover:text-white px-0.5"
            title="Effacer"
          >
            ✕
          </button>
        )}
        {resultatsOuverts && rechercheRue.trim().length > 0 && (
          <ul className="absolute left-0 right-0 top-full mt-1 z-30 max-h-36 overflow-y-auto ds-scrollbar rounded-xl bg-slate-950/95 border border-amber-400/35 shadow-2xl p-1 space-y-0.5">
            {ruesFiltrees.length === 0 ? (
              <li className="px-2 py-1 text-[10px] font-mono-tech text-zinc-400">Aucune voie trouvée</li>
            ) : (
              ruesFiltrees.map(r => (
                <li key={r.name}>
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); choisirRue(r); }}
                    className="w-full text-left px-2 py-1 rounded-lg hover:bg-white/10 active:bg-white/15 transition flex items-center justify-between gap-1.5"
                  >
                    <span className={`text-[10px] font-mono-tech truncate ${r.isMain ? 'text-amber-300 font-semibold' : 'text-zinc-200'}`}>
                      {r.name}
                    </span>
                    <span className="text-[9px] font-mono-tech text-zinc-400 shrink-0">↗</span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* Canevas SVG 2D style radar GTA */}
      <div
        className={`rounded-xl overflow-hidden border-2 border-white/20 bg-[#0b121e] flex items-center justify-center relative cursor-grab active:cursor-grabbing shadow-inner ${
          pleinEcran ? 'flex-1 min-h-0' : 'h-36 sm:h-auto sm:aspect-square'
        }`}
      >
        <span className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-10 px-1.5 py-0.2 rounded bg-slate-950/90 border border-white/20 text-[8px] font-mono-tech font-bold text-amber-300 tracking-widest">
          N
        </span>
        <svg
          ref={svgRef}
          viewBox={`${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`}
          className="w-full h-full"
          onWheel={e => {
            e.preventDefault();
            e.stopPropagation();
            onAjusterZoom2D(e.deltaY > 0 ? 0.85 : 1.18);
          }}
          onMouseDown={e => {
            if (e.button !== 0) return;
            e.stopPropagation();
            etatPanRef.current = { actif: true, aGlisse: false, dernierX: e.clientX, dernierY: e.clientY, distPince: 0 };
          }}
          onTouchStart={e => {
            e.stopPropagation();
            if (e.touches.length === 1) {
              etatPanRef.current = {
                actif: true, aGlisse: false, dernierX: e.touches[0].clientX, dernierY: e.touches[0].clientY, distPince: 0
              };
            } else if (e.touches.length === 2) {
              etatPanRef.current.actif = false;
              etatPanRef.current.distPince = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
              );
            }
          }}
          onTouchMove={e => {
            e.preventDefault();
            e.stopPropagation();
            const pan = etatPanRef.current;
            if (e.touches.length === 1 && pan.actif) {
              const dx = e.touches[0].clientX - pan.dernierX;
              const dy = e.touches[0].clientY - pan.dernierY;
              if (Math.hypot(dx, dy) > 2) pan.aGlisse = true;
              pan.dernierX = e.touches[0].clientX;
              pan.dernierY = e.touches[0].clientY;
              const rect = svgRef.current.getBoundingClientRect();
              setDecalage2D(prev => ({
                x: prev.x - ((dx / rect.width) * vbW) / echelle,
                z: prev.z - ((dy / rect.height) * vbH) / echelle
              }));
            } else if (e.touches.length === 2) {
              const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
              if (pan.distPince > 0) onAjusterZoom2D(dist / pan.distPince);
              pan.distPince = dist;
            }
          }}
          onTouchEnd={() => {
            etatPanRef.current.actif = false;
            etatPanRef.current.distPince = 0;
          }}
          onClick={gererClicSvg}
        >
          <rect x={vbX} y={vbY} width={vbW} height={vbH} fill="#0b121e" />

          {[50, 100, 150].map(g => (
            <g key={g}>
              <line x1={g} y1={0} x2={g} y2={200} stroke="rgba(148,163,184,0.06)" strokeWidth={0.5} />
              <line x1={0} y1={g} x2={200} y2={g} stroke="rgba(148,163,184,0.06)" strokeWidth={0.5} />
            </g>
          ))}

          {/* Mer & plans d'eau sans bordures internes */}
          {(quartier?.waterPolygons || []).map((poly, idx) =>
            Array.isArray(poly.pts) && poly.pts.length >= 3 ? (
              <polygon
                key={`eau_${idx}`}
                points={poly.pts.map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
                fill="#0a3254"
                stroke="none"
              />
            ) : null
          )}

          {/* Trait de côte & halo peu profond style GTA */}
          {(quartier?.coastlines || []).map((ptsCote, idx) => {
            if (!Array.isArray(ptsCote) || ptsCote.length < 2) return null;
            const dPoints = ptsCote.map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ');
            return (
              <g key={`cote_${idx}`}>
                <polyline
                  points={dPoints}
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.22)"
                  strokeWidth={4.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={dPoints}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={1.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}

          {/* Bâtiments sobres style îlots GTA */}
          {(quartier?.buildings || []).map((b, idx) => {
            const theme = THEMES_TYPOLOGIE[b.themeKey] || THEMES_TYPOLOGIE.res_0;
            const estPoi = b.themeKey && !b.themeKey.startsWith('res_');
            return (
              <polygon
                key={`bat_${b.id || idx}`}
                points={b.footprint.map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
                fill={estPoi ? theme.planFill : '#182235'}
                stroke={estPoi ? theme.planStroke : '#2a3954'}
                strokeWidth={estPoi ? 0.9 : 0.6}
              />
            );
          })}

          {/* Bordure extérieure sombre des routes (casing GTA) */}
          {(quartier?.roads || []).map((r, idx) => (
            <polyline
              key={`route_bord_${r.id || idx}`}
              points={r.pts.map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
              fill="none"
              stroke="#050911"
              strokeWidth={(r.isMain ? 5.8 : r.width && r.width >= 4.2 ? 4.2 : 2.8) + 1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Chaussée claire contrastée par-dessus */}
          {(quartier?.roads || []).map((r, idx) => (
            <polyline
              key={`route_${r.id || idx}`}
              points={r.pts.map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
              fill="none"
              stroke={r.isMain ? '#cbd5e1' : '#52637a'}
              strokeWidth={r.isMain ? 4.8 : r.width && r.width >= 4.2 ? 3.4 : 2.1}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {(quartier?.tramTracks || []).map((pts, idx) => (
            <polyline
              key={`tram_${idx}`}
              points={pts.map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={1.6}
              strokeDasharray="3,2"
            />
          ))}

          {(quartier?.ridges || []).map((ridge, idx) => (
            <polyline
              key={`ridge_${ridge.id || idx}`}
              points={(ridge.pts || []).map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
              fill="none"
              stroke="#a8a29e"
              strokeWidth={2.0}
              strokeDasharray="4,2"
            />
          ))}

          {(quartier?.tunnels || []).map((t, idx) => (
            <polyline
              key={`tunnel_${t.id || idx}`}
              points={(t.pts || []).map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
              fill="none"
              stroke="#a855f7"
              strokeWidth={2.6}
              strokeDasharray="2.5,2.5"
              strokeLinecap="round"
            />
          ))}

          {(quartier?.mountains || []).map((m, idx) => {
            const [mx, my] = versSvg(m.x, m.z);
            return (
              <polygon
                key={`mont_${m.id || idx}`}
                points={`${mx.toFixed(1)},${(my - 4.2).toFixed(1)} ${(mx - 3.6).toFixed(1)},${(my + 2.6).toFixed(1)} ${(mx + 3.6).toFixed(1)},${(my + 2.6).toFixed(1)}`}
                fill="#a8a29e"
                stroke="#f8fafc"
                strokeWidth={0.8}
              />
            );
          })}

          {(quartier?.runways || []).map((piste, idx) => (
            <polyline
              key={`piste_${piste.id || idx}`}
              points={(piste.pts || []).map(([x, z]) => versSvg(x, z).map(v => v.toFixed(1)).join(',')).join(' ')}
              fill="none"
              stroke="#64748b"
              strokeWidth={4.2}
              strokeLinecap="butt"
            />
          ))}

          {(quartier?.trainStations || []).map((g, idx) => {
            const [gx, gy] = versSvg(g.x, g.z);
            return (
              <rect
                key={`gare_${g.id || idx}`}
                x={(gx - 2.8).toFixed(1)}
                y={(gy - 2.8).toFixed(1)}
                width={5.6}
                height={5.6}
                rx={1.2}
                fill="#fb923c"
                stroke="#0f172a"
                strokeWidth={0.9}
              />
            );
          })}

          {(quartier?.airports || []).map((a, idx) => {
            const [ax, ay] = versSvg(a.x, a.z);
            return (
              <circle
                key={`aero_${a.id || idx}`}
                cx={ax.toFixed(1)}
                cy={ay.toFixed(1)}
                r={3.6}
                fill="#22d3ee"
                stroke="#0f172a"
                strokeWidth={1.0}
              />
            );
          })}

          {(quartier?.tramStops || []).map((s, idx) => {
            const [sx, sy] = versSvg(s.renderX ?? s.x, s.renderZ ?? s.z);
            const deg = typeof s.renderAngle === 'number' ? (-s.renderAngle * 180) / Math.PI : 0;
            const w = 3.2;
            const h = s.isTerminus ? 7.6 : 5.8;
            return (
              <rect
                key={`tram_stop_${s.id || idx}`}
                x={(-w / 2).toFixed(1)}
                y={(-h / 2).toFixed(1)}
                width={w}
                height={h}
                rx={1}
                fill={s.isTerminus ? '#e879f9' : '#38bdf8'}
                stroke="#0f172a"
                strokeWidth={0.8}
                transform={`translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${deg.toFixed(1)})`}
              />
            );
          })}

          {(quartier?.busStops || []).map((s, idx) => {
            const [bx, by] = versSvg(s.x, s.z);
            return (
              <circle
                key={`bus_${s.id || idx}`}
                cx={bx.toFixed(1)}
                cy={by.toFixed(1)}
                r={2.2}
                fill="#34d399"
                stroke="#0f172a"
                strokeWidth={0.7}
              />
            );
          })}

          {etiquettesRues.map(lbl => (
            <text
              key={lbl.key}
              x={lbl.mx.toFixed(1)}
              y={(lbl.my - 2.5).toFixed(1)}
              fill={lbl.isMain ? '#fcd34d' : '#cbd5e1'}
              fontSize={lbl.isMain ? '6.2' : '5.2'}
              fontFamily="JetBrains Mono, monospace"
              fontWeight={lbl.isMain ? '700' : '500'}
              textAnchor="middle"
              transform={`rotate(${lbl.deg.toFixed(1)} ${lbl.mx.toFixed(1)} ${lbl.my.toFixed(1)})`}
              style={{ paintOrder: 'stroke', stroke: '#020617', strokeWidth: '2px' }}
            >
              {lbl.nomCourt}
            </text>
          ))}

          <polygon
            points={`${camSvgX.toFixed(1)},${camSvgY.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`}
            fill="rgba(251, 191, 36, 0.20)"
            stroke="rgba(251, 191, 36, 0.45)"
            strokeWidth={0.7}
          />
          <polygon
            points="7,0 -4.5,-4.2 -2,0 -4.5,4.2"
            fill="#f59e0b"
            stroke="#ffffff"
            strokeWidth={1.1}
            transform={`translate(${camSvgX.toFixed(1)} ${camSvgY.toFixed(1)}) rotate(${((angleRad * 180) / Math.PI).toFixed(1)})`}
          />

          {pointUserSvg && (
            <g>
              {pointUserSvg.dansCadre && (
                <circle cx={pointUserSvg.x.toFixed(1)} cy={pointUserSvg.y.toFixed(1)} r={7} fill="rgba(59, 130, 246, 0.28)" />
              )}
              <circle
                cx={pointUserSvg.x.toFixed(1)}
                cy={pointUserSvg.y.toFixed(1)}
                r={pointUserSvg.dansCadre ? 3.8 : 3.4}
                fill="#3b82f6"
                stroke="#ffffff"
                strokeWidth={pointUserSvg.dansCadre ? 1.3 : 1}
              />
            </g>
          )}
        </svg>
      </div>

      <div className="mt-1.5 flex items-center justify-between text-[9px] font-mono-tech text-zinc-400">
        <span className="text-amber-300">▲ Vue 3D</span>
        <span className="text-blue-400">● Moi</span>
        <span className="text-sky-400">■ Tram</span>
        <span className="text-emerald-400">● Bus</span>
      </div>
    </aside>
  );
}
