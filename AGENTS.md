# CV Generator : guide agent

Générateur public JSON Resume → HTML → PDF. **100 % client**, déployé via `dist/`.

## Stack

Vanilla JS (ES modules), Handlebars (CDN navigateur + `lib/render.js` Node). Pas de backend, pas de bundler/React/Vue sans demande explicite. Tester via `npm run preview` (port 3456), jamais `file://`. Seul `data/example.json` est publié dans `dist/`.

```bash
npm install && npm run preview   # dev
npm run build                    # → dist/ (+ thumbnails)
npm run thumbnails               # régénère templates/*/thumbnail-{id}.webp
```

## Fichiers clés

| Zone | Fichiers |
|------|----------|
| App | `public/generator.js`, `public/form-editor.js`, `public/landing.js`, `lib/resume-form.js` |
| Shell | `public/shell.js`, `public/theme.js`, `public/confirm-dialog.js` |
| Rendu | `lib/render.js`, `lib/helpers.js`, `lib/validate.js` |
| Templates | `templates/{id}/` (`template.hbs`, `styles.css`, `manifest.json` optionnel : `name`, `author`, `thumbnail` ; `thumbnail-{id}.webp` généré au build) ; catalogue `templates/manifest.json` généré |
| i18n | `i18n/fr.json`, `en.json`, `faq-*.json`, `guide-*.json` |
| Build | `build.mjs`, `config/site.json` |

Templates : `default` (défaut), `short`, `classic`, `modern`, `formal`, `nova`, `psyche`, `folio`, `swiss`, `mono`, `emerald`, `sapphire`. Locales : `fr`, `en`.

Pages : `index.html` (`generator`, hero + éditeur scrollable ; mode focus plein écran via CTA ou `#app`), `app.html` (redirige vers `index.html#app`), `linkedin-import.html` (`linkedin`), `create-template.html` (`guide`), `faq.html` (`faq`) : nav header + footer via `shell.js`. Hero / focus : `public/landing.js`. Extension Chrome : `extension/` (import → `/?import=1`).

## Conventions

1. Scope minimal, patterns existants (modules ES, imports relatifs).
2. Chaîne UI visible → clé dans `fr.json` **et** `en.json` (`tool.*`).
3. Confirmations destructives → `confirm-dialog.js`, pas `window.confirm()`.
4. Nouveau template → dossier `templates/{id}/` uniquement ; `npm run preview` / `build` régénère `templates/manifest.json`.
5. Nouvelle page → `data-page` sur `<body>`, `PAGE_IDS` dans `shell.js`.
6. Logique Handlebars partagée → `lib/helpers.js`, pas de duplication client/Node.

**localStorage** (ne pas renommer sans migration) : `cv-generator-draft`, `cv-generator-editor-mode` (`json`|`form`), `cv-generator-locale`, `cv-generator-theme`.

## Build & hors scope

`build.mjs` copie le statique, régénère `data/manifest.json` et `templates/manifest.json`, filtre `data/` à `example.json`. Déployer `dist/` uniquement.

CV personnels (`data/resume-*.json`) → repo `avysel.github.io/resume/` (`build-personal.mjs`, sibling `../cv-generator/`). Ne pas ajouter de données perso ni `BUILD_TARGETS` ici.

## Git

Commit/push **uniquement sur ordre explicite**. Quand demandé : `git commit -S -m "type(scope): description"` (Conventional Commits). Pas de `--force`, `--no-verify`, amend si déjà poussé, ni modification de `git config`.

## Avant de terminer

- [ ] i18n fr + en si textes UI
- [ ] `npm run preview` (pas `file://`) ; `npm run build` si statique touché
- [ ] Aucun JSON perso dans `dist/data/`

**Anti-patterns** : dépendance npm lourde inutile, envoi de données CV vers un serveur, édition manuelle de `dist/`.
