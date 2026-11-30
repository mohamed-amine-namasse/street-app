---
name: html-to-react-vite
description: Convertit un ou plusieurs fichiers HTML statiques (avec CSS et JavaScript vanilla) en un projet React + Vite moderne, modulaire et prêt à l'emploi.
---

# Skill : Conversion HTML vers Projet React + Vite

## Objectif
Transformer une page ou un site web statique (HTML/CSS/JS) en une application **React + Vite** propre, maintenable, découpée en composants réutilisables et respectant les bonnes pratiques de l'écosystème React moderne.

---

## Étapes d'exécution

### 1. Analyse du fichier HTML source
Avant de générer du code, analyser l'intégralité du fichier HTML fourni pour identifier :
* **Les métadonnées (`<head>`) :** Titre de la page, balises `<meta>`, favicons, polices Google Fonts.
* **Les dépendances externes :** CDN (Tailwind CSS, Bootstrap, FontAwesome, Lucide, GSAP, Chart.js, etc.) afin de les remplacer par des paquets `npm` natifs.
* **La structure visuelle (`<body>`) :** Repérer les blocs logiques (Navbar, Hero, Sections, Cartes, Modales, Footer) qui deviendront des composants React.
* **Le style (`<style>` et attributs `style=""`) :** Extraire le CSS global, les variables CSS (`:root`), les animations (`@keyframes`) et les media queries.
* **La logique interactive (`<script>` et événements inline) :** Identifier les manipulations du DOM (`document.querySelector`, `addEventListener`, `classList.toggle`, `onclick="..."`).

---

### 2. Génération de l'architecture Vite + React
Initialiser impérativement le projet avec la commande officielle Vite (template React) avant d'ajouter les dépendances :

```bash
npm create vite@latest <nom-projet> -- --template react
# Ou dans un dossier de projet déjà existant :
npm create vite@latest . -- --template react
```

L'arborescence standard générée par Vite est complétée avec le dossier `src/components/` :

```text
mon-projet-react/
├── index.html
├── package.json
├── vite.config.js
├── eslint.config.js
├── public/
│   └── (images et assets statiques)
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    └── components/
        ├── Navbar.jsx
        ├── Hero.jsx
        └── Footer.jsx
```

* **`package.json` :** Conserver les scripts et dépendances générés par le template Vite (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `eslint`), puis installer les bibliothèques détectées via `npm install` (ex: `lucide-react`, `three`, `tailwindcss`, `@tailwindcss/vite`).
* **`index.html` :** Conserver uniquement la structure minimale avec `<div id="root"></div>`, le `<script type="module" src="/src/main.jsx"></script>`, les polices Google Fonts et le `<title>`.

---

### 3. Règles strictes de conversion HTML vers JSX
Appliquer systématiquement les transformations syntaxiques suivantes :
1. **Attributs réservés :**
   * `class="..."` $\rightarrow$ `className="..."`
   * `for="..."` $\rightarrow$ `htmlFor="..."`
   * `tabindex="..."` $\rightarrow$ `tabIndex="..."`
   * `readonly` $\rightarrow$ `readOnly`
   * `maxlength` $\rightarrow$ `maxLength`
2. **Balises auto-fermantes :** Fermer explicitement toutes les balises orphelines (`<img ... />`, `<input ... />`, `<br />`, `<hr />`, `<meta ... />`, `<link ... />`).
3. **Styles inline :** Convertir les chaînes CSS en objets JavaScript camelCase (ex: `style="background-color: red; font-size: 14px;"` $\rightarrow$ `style={{ backgroundColor: 'red', fontSize: '14px' }}`).
4. **Commentaires :** Convertir `<!-- commentaire -->` en `{/* commentaire */}`.
5. **Attributs SVG :** Convertir les attributs en kebab-case vers camelCase (`stroke-width` $\rightarrow$ `strokeWidth`, `fill-rule` $\rightarrow$ `fillRule`, `clip-path` $\rightarrow$ `clipPath`, `viewbox` $\rightarrow$ `viewBox`).

---

### 4. Découpage en composants modulaires
* Éviter un fichier `App.jsx` monolithique.
* Extraire chaque section majeure ou élément répétitif (boutons, cartes, éléments de liste) dans `src/components/`.
* Utiliser des **props** pour rendre les composants dynamiques et éviter la duplication de code (utiliser `.map()` sur des tableaux de données pour les listes ou grilles répétitives).

---

### 5. Migration du CSS et des Assets
* **Si Tailwind CSS (CDN) était utilisé :** Configurer Tailwind proprement (via `@tailwindcss/vite` ou `postcss` selon la version) dans `src/index.css` avec `@import "tailwindcss";`.
* **Si CSS classique :** Migrer le contenu des balises `<style>` dans `src/index.css` (pour les styles globaux/variables) ou dans des fichiers CSS dédiés par composant.
* **Images :** Remplacer les chemins locaux cassés par des imports ES6 (`import heroImg from './assets/hero.png'`) ou des URLs valides.

---

### 6. Migration du JavaScript Vanilla vers React (Hooks)
Ne jamais conserver de manipulation directe du DOM (`document.getElementById`, etc.) :
* **Variables d'état UI** (menu mobile ouvert/fermé, onglet actif, modale, compteur, formulaire) $\rightarrow$ `useState`.
* **Événements** (`onclick`, `onsubmit`, `onchange`) $\rightarrow$ `onClick`, `onSubmit`, `onChange`.
* **Effets de bord & écouteurs globaux** (`window.addEventListener('scroll')`, `setInterval`, animations au chargement) $\rightarrow$ `useEffect` avec fonction de nettoyage (`return () => ...`).
* **Références directes à un élément** (focus d'un input, lecteur vidéo/canvas) $\rightarrow$ `useRef`.

---

## Format de sortie attendu
1. Présenter brièvement l'architecture du projet généré et les dépendances ajoutées.
2. Fournir le code complet et fonctionnel de chaque fichier (`package.json`, `vite.config.js`, `index.html`, `src/index.css`, `src/main.jsx`, `src/App.jsx`, et chaque composant).
3. Terminer par les commandes exactes pour lancer le projet en local :
   ```bash
   npm install
   npm run dev
   ```