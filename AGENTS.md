# CV Twist — Guide agent

Générateur JSON Resume → HTML → PDF, **100 % client**, sans backend. Stack : Vanilla JS (ES modules), Handlebars (`lib/render.js`), **Vite** MPA (pas de Vue).  
Docs : setup/build/déploiement → [DEVELOPERS.md](DEVELOPERS.md) · nouveau template → [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md) / [CONTRIBUTING.md](CONTRIBUTING.md)

## Conventions code

1. **Scope minimal** — patterns existants (modules ES, imports relatifs).
2. **UI visible** → clé dans `i18n/fr.json` **et** `i18n/en.json` (`tool.*`).
3. **Confirmations destructives** → `client/confirm-dialog.js`, jamais `window.confirm()`.
4. **Nouveau template** → `templates/{id}/` uniquement ; ne pas éditer `templates/manifest.json` (régénéré au build). Print/écran : [CREATE-TEMPLATE.md § Readability and print rules](CREATE-TEMPLATE.md#readability-and-print-rules).
5. **Nouvelle page** → `data-page` sur `<body>` + entrée dans `PAGE_IDS` (`client/shell.js`). Si SEO publique : `<!-- cv-common-head -->` / `<!-- cv-seo-head -->` dans le HTML, entrée dans `SEO_HTML_PAGES` (`lib/seo.mjs`), entrée dans `vite.config.mjs → rollupOptions.input`.
6. **Helpers Handlebars** → `lib/helpers.js` uniquement ; pas de duplication client/Node.
7. **Hero / mode focus** → `client/landing.js` ; plein écran via CTA ou `#app`.
8. **`<head>` commun** → via `lib/vite-page-head-plugin.mjs` (analytics, theme, canonical/hreflang) ; pas de `gtag` en dur dans les HTML. Shell (`client/shell.js`) = chrome `<body>` uniquement.

**localStorage** — ne pas renommer sans migration : `cv-generator-draft`, `cv-generator-editor-mode`, `cv-generator-locale`, `cv-generator-theme`, `cv-generator-pane-split`.

## Git

Commit/push **uniquement sur ordre explicite**. Format : `git commit -S -m "type(scope): description"` (Conventional Commits). Pas de `--force`, `--no-verify`, amend si déjà poussé, ni modification de `git config`.

**Push sur `main`** — demander confirmation explicite avant tout `git push` vers `main` ou `origin/main` (merge FF inclus), même si l'utilisateur a demandé un commit ou un push sur une autre branche. `staging` et les branches feature : push seulement sur ordre explicite, sans confirmation supplémentaire.

**Workflow avant tout commit :** `git add` → proposer le message complet dans le chat (si identifiant/sécurité : remplacer par `[config]`) → **attendre validation explicite** → `git commit` dans un tour séparé. Jamais `git add && git commit` en une commande.

## Avant de terminer

- [ ] i18n fr + en si textes UI
- [ ] `npm run dev` (jamais `file://`) ; `npm run build` si statique touché
- [ ] Aucun JSON perso dans `dist/data/`

## Anti-patterns

- Dépendance npm lourde non justifiée · Envoi de données CV vers un serveur
- Édition manuelle de `dist/` · Données perso ou `BUILD_TARGETS` dans ce repo