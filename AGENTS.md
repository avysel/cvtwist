# CV Twist — Guide agent

Générateur JSON Resume → HTML → PDF, **100 % client**, sans backend. Stack : Vanilla JS (ES modules), Handlebars (`src/lib/resume/render.js`), **Vite** MPA (pas de Vue).  
Docs : setup/build/déploiement → [DEVELOPERS.md](DEVELOPERS.md) · nouveau template → [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md) / [CONTRIBUTING.md](CONTRIBUTING.md)

## Conventions code

1. **Scope minimal** — patterns existants (modules ES, imports relatifs).
2. **UI visible** → clé dans `src/i18n/fr.json` **et** `src/i18n/en.json` (`tool.*`).
3. **Confirmations destructives** → `src/client/shell/confirm-dialog.js`, jamais `window.confirm()`.
4. **Nouveau template** → `templates/{id}/` uniquement ; ne pas éditer `templates/manifest.json` (régénéré au build). Print/écran : [CREATE-TEMPLATE.md § Readability and print rules](CREATE-TEMPLATE.md#readability-and-print-rules).
5. **Nouvelle page** → `data-page` sur `<body>` + entrée dans `PAGE_IDS` (`src/client/shell/shell.js`). Si SEO publique : `<!-- cv-common-head -->` / `<!-- cv-seo-head -->` dans le HTML, entrée dans `SEO_HTML_PAGES` (`src/lib/seo/seo.mjs`), entrée dans `vite.config.mjs → rollupOptions.input`.
6. **Helpers Handlebars** → `src/lib/resume/helpers.js` uniquement ; pas de duplication client/Node.
7. **Hero / mode focus** → `src/client/landing/landing.js` ; plein écran via CTA ou `#app`.
8. **`<head>` commun** → via `src/lib/build/vite-page-head-plugin.mjs` (analytics, theme, canonical/hreflang) ; pas de `gtag` en dur dans les HTML. Shell (`src/client/shell/shell.js`) = chrome `<body>` uniquement.

**localStorage** — ne pas renommer sans migration : `cv-generator-draft`, `cv-generator-template`, `cv-generator-editor-mode`, `cv-generator-locale`, `cv-generator-theme`, `cv-generator-pane-split`.

## Git

Commit/push **uniquement sur ordre explicite**. Format Conventional Commits + `-S`. Pas de `--force`, `--no-verify`, amend si déjà poussé, ni modification de `git config`.

**Messages de commit**
- **Subject** (`-m` 1) : résumé global en peu de mots (le quoi), sans détails d’implémentation.
- **Body** (`-m` suivants) : faits d’implémentation et impacts de *ce* changement, concis.
- Pas d’hypothèses, d’intentions, ni d’explication de mécanismes déjà en place.

**Branches & push**
- Travail quotidien : commits et push **uniquement** sur `staging` (ou branches feature). **Aucun** `git push` vers `main` / `origin/main` hors procédure de release.
- Seule exception : workflow de release (skill [`.cursor/skills/release/`](.cursor/skills/release/SKILL.md)) :
  1. merge **fast-forward** `staging` → `main`, puis push `main` ;
  2. `npm run release:patch|minor|major` sur `main` clean (bump + tag signé + `git push --follow-tags`) ;
  3. merge FF `main` → `staging`, puis push `staging`.
- Même pour une release : confirmation explicite de l’utilisateur avant tout push vers `main`.
- `staging` / features : push seulement sur ordre explicite, sans confirmation supplémentaire.

**Workflow avant tout commit :** `git add` → proposer le message complet dans le chat (si identifiant/sécurité : remplacer par `[config]`) → **attendre validation explicite** → `git commit` dans un tour séparé. Jamais `git add && git commit` en une commande.

## Avant de terminer

- [ ] i18n fr + en si textes UI
- [ ] `npm test` ; `npm run test:e2e` si UI / client touché
- [ ] `npm run dev` (jamais `file://`) ; `npm run build` si statique touché
- [ ] Aucun JSON perso dans `dist/data/`

## Anti-patterns

- Dépendance npm lourde non justifiée · Envoi de données CV vers un serveur
- Édition manuelle de `dist/` · Données perso ou `BUILD_TARGETS` dans ce repo