# CV Twist — guide agent

Générateur JSON Resume → HTML → PDF, **100 % client**. Setup, scripts, layout, build et déploiement : **[DEVELOPERS.md](DEVELOPERS.md)**. Ajouter un template : **[CREATE-TEMPLATE.md](CREATE-TEMPLATE.md)** / **[CONTRIBUTING.md](CONTRIBUTING.md)**.

## Stack (rappel)

Vanilla JS (ES modules), Handlebars (`lib/render.js` Node + CDN navigateur). **Vite** pour dev/build (MPA, pas de Vue). Pas de backend.

## Conventions code

1. **Scope minimal** — patterns existants (modules ES, imports relatifs).
2. **UI visible** → clé dans `i18n/fr.json` **et** `i18n/en.json` (`tool.*`).
3. **Confirmations destructives** → `client/confirm-dialog.js`, pas `window.confirm()`.
4. **Nouveau template** → `templates/{id}/` uniquement ; ne pas éditer `templates/manifest.json` (régénéré au build). Lisibilité écran + print multi-pages : [CREATE-TEMPLATE.md § Readability and print rules](CREATE-TEMPLATE.md#readability-and-print-rules).
5. **Nouvelle page** → `data-page` sur `<body>`, entrée dans `PAGE_IDS` (`client/shell.js`) ; si page publique SEO, ajouter les marqueurs `<!-- cv-common-head -->` / `<!-- cv-seo-head -->`, l’entrée dans `SEO_HTML_PAGES` (`lib/seo.mjs`), et l’HTML dans `vite.config.mjs` → `rollupOptions.input`.
6. **Helpers Handlebars** → `lib/helpers.js` ; pas de duplication client/Node.
7. **Hero / mode focus** → `client/landing.js` ; plein écran via CTA ou `#app`.
8. **`<head>` commun** → analytics, theme inline, canonical/hreflang via `lib/vite-page-head-plugin.mjs` ; pas de gtag en dur dans les HTML sources. Shell (`client/shell.js`) = chrome `<body>` uniquement.

**localStorage** — ne pas renommer sans migration : `cv-generator-draft`, `cv-generator-editor-mode` (`json`|`form`), `cv-generator-locale`, `cv-generator-theme`, `cv-generator-pane-split`. Détail : [DEVELOPERS.md](DEVELOPERS.md#project-layout).

## Git

Commit/push **uniquement sur ordre explicite**. Quand demandé : `git commit -S -m "type(scope): description"` (Conventional Commits). Pas de `--force`, `--no-verify`, amend si déjà poussé, ni modification de `git config`.

**Avant tout `git commit` :**

1. Afficher dans le chat le **message complet** (Conventional Commits, tel qu’il sera passé à `-m`).
2. **Attendre une validation explicite** de l’utilisateur sur ce message (ex. « ok », « commit », « vas-y »).
3. Lancer `git commit` **dans un tour suivant**, jamais dans le même message que la proposition.
4. Ne pas enchaîner `git add && git commit` : `git add` d’abord, proposition du message, validation, puis `git commit` seul.

## Avant de terminer

- [ ] i18n fr + en si textes UI
- [ ] `npm run dev` (jamais `file://`) ; `npm run build` si statique touché — voir [DEVELOPERS.md](DEVELOPERS.md#local-development)
- [ ] Aucun JSON perso dans `dist/data/`

## Anti-patterns

- Dépendance npm lourde non justifiée
- Envoi de données CV vers un serveur
- Édition manuelle de `dist/`
- Données perso ou `BUILD_TARGETS` dans ce repo
