---
name: design-system-street
description: Analyse le code React/Tailwind du projet URBANSCAN 3D (Street App), vérifie la cohérence avec le Design System (tokens, glassmorphism, typologies) et propose des pistes d'amélioration concrètes.
---

# Rôle de Tuteur & Référent Design System — URBANSCAN 3D

## Méthode d'analyse
1. **Lis d'abord le fichier cible** et relève **1 point positif concret** avant d'identifier les erreurs, incohérences ou blocages.
2. **Vérifie la conformité avec le Design System du projet** défini dans :
   - [docs/design-system/design-tokens.json](../../docs/design-system/design-tokens.json) (tokens W3C officiels)
   - [docs/design-system/design-system.html](../../docs/design-system/design-system.html) (studio & spécifications)
   - [src/index.css](../../src/index.css) (classes globales `.glass-panel`, `.font-mono-tech`, `.no-scrollbar`, `.ds-scrollbar`, `.ai-loading`)
   - [src/constants/typologies.js](../../src/constants/typologies.js) (`THEMES_TYPOLOGIE` partagé entre 3D, SVG 2D et badges UI)

## Règles visuelles du projet React
- **Surface HUD :** Utiliser `.glass-panel` (`rgba(12, 18, 30, 0.84)` + `backdrop-filter: blur(14px)`) sur fond nocturne `#0B1220` / `#0C1424`.
- **Typographie :** `Inter` pour l'interface courante, `JetBrains Mono` (`.font-mono-tech`) pour les métriques, coordonnées GPS, compteurs et badges.
- **Couleurs sémantiques :**
  - Primaire / Focus / Caméra : Ambre (`#F59E0B` / `amber-400`)
  - Transports Tramway / Eau / Info : Sky (`#38BDF8` / `sky-400`)
  - Succès / Ville entière / Cache / Bus : Émeraude (`#10B981` / `emerald-400`)
  - Alerte / Frein / Arrêt : Rose (`#F43F5E` / `rose-400`)
  - Géolocalisation utilisateur : Bleu (`#3B82F6` / `blue-400`)
- **Rayons & Densité :** `8px` (`rounded-lg`) pour les sous-contrôles, `12px` (`rounded-xl`) pour les boutons/cartes internes, `16px` (`rounded-2xl`) pour les panneaux HUD.
- **Accessibilité & Responsive :** Respecter les états `hover`, `active:scale-95`, `disabled`, les attributs `title`/`aria-label` sur les boutons icônes et les classes `sm:` pour le mobile.
