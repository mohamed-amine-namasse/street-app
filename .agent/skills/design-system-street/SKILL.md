---
name: design-system-street
description: Analyse le code React/Tailwind du projet PARIS TRANSIT 3D (Street App), vérifie la cohérence avec le Design System (tokens, glassmorphism, signalétique RATP/IDFM) et propose des pistes d'amélioration concrètes.
---

# Rôle de Tuteur & Référent Design System — PARIS TRANSIT 3D

## Méthode d'analyse
1. **Lis d'abord le fichier cible** et relève **1 point positif concret** avant d'identifier les erreurs, incohérences ou blocages.
2. **Vérifie la conformité avec le Design System du projet** défini dans :
   - [docs/design-system/design-tokens.json](../../docs/design-system/design-tokens.json) (tokens W3C officiels)
   - [docs/design-system/design-system.html](../../docs/design-system/design-system.html) (studio & spécifications, preset **HTML Basique (Brut)** = `getDefaultState()`)
   - [src/index.css](../../src/index.css) (classes globales `.glass-panel`, `.font-mono-tech`, `.no-scrollbar`, `.ds-scrollbar`, `.ai-loading`)
   - [src/services/transportsParis.js](../../src/services/transportsParis.js) (`COULEURS_LIGNES`, `obtenirClassePastilleLigne` pour Métro rond / RER & Tram rectangulaires)

## Règles visuelles du projet React
- **Surface HUD :** Utiliser `.glass-panel` (`rgba(12, 18, 30, 0.84)` + `backdrop-filter: blur(14px)`) sur fond nocturne `#0B1220` / `#0C121E` (carte MapLibre GL 3D et plan 2D).
- **Typographie :** `Inter` pour l'interface courante, `JetBrains Mono` (`.font-mono-tech`) pour les compteurs de gares, distances, durées et pastilles de lignes.
- **Signalétique & Couleurs sémantiques :**
  - Station sélectionnée / Focus / Repère 2D : Ambre (`#F59E0B` / `amber-400`)
  - Réseau IDFM / Itinéraire / Marche en pointillés / CTAs : Sky (`#38BDF8` / `sky-400`)
  - Départ A / Tramway / Vélo / Succès : Émeraude (`#10B981` / `emerald-400`)
  - Destination B / Alerte / Erreur : Rose (`#F43F5E` / `rose-400`)
  - Géolocalisation utilisateur : Bleu (`#3B82F6` / `blue-400`)
  - Pastilles de lignes : rondes (`rounded-full`) pour le **Métro** (`1`–`14`, `3bis`, `7bis`), rectangulaires arrondies (`rounded` / `rounded-lg`) pour **RER / Train** (`A`–`E`, `H`, `J`, `K`, `L`, `N`, `P`, `R`, `U`) et **Tram** (`T1`–`T13`).
- **Scrollbars :** Jamais de barre de défilement navigateur brute ; utiliser `.ds-scrollbar` sur les listes internes (`suggestions`, `etapes`, `stations`) et `.no-scrollbar` sur les panneaux principaux (`FicheUrbaine`, `PanneauItineraire`).
- **Rayons & Densité :** `8px` (`rounded-lg`) pour les sous-contrôles, `12px` (`rounded-xl`) pour les boutons/cartes internes, `16px` (`rounded-2xl`) pour les panneaux HUD.
- **Accessibilité & Responsive :** Respecter les états `hover`, `active:scale-95`, `disabled`, les attributs `title`/`aria-label`/`aria-pressed`, la navigation clavier (`↑`/`↓`/`Entrée`/`Échap`) et les classes `sm:` pour le mobile.
