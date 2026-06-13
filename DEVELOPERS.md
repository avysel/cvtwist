# Guide développeur

Générateur **100 % client** : JSON Resume → HTML → PDF. Aucun backend ; le site publié est le contenu de `dist/`.

## Prérequis

- **Node.js 24** (aligné sur la CI)
- **npm**

## Installation

```bash
git clone https://github.com/avysel/cv-generator.git
cd cv-generator
npm install
```

## Développement local

```bash
npm run preview
```

→ [http://localhost:3456/](http://localhost:3456/)

**Ne pas ouvrir via `file://`** : les modules ES et `fetch` sont bloqués. Utilisez toujours le serveur de preview.

Le script régénère `data/manifest.json` puis sert la racine du repo (pas `dist/`).

### Workflow habituel

1. Modifier `public/`, `templates/`, `i18n/`, `index.html`, etc.
2. Tester sur le générateur (`/`) et les autres pages (`/faq.html`, `/create-template.html`, …).
3. Texte UI visible → clé dans `i18n/fr.json` **et** `i18n/en.json` (`tool.*`).
4. Avant de merger : `npm run build` pour vérifier que la build passe.

## Scripts npm

| Commande | Rôle |
|----------|------|
| `npm run preview` | Dev local (port **3456**) |
| `npm run build` | Build complet → `dist/` |
| `npm run thumbnails` | Régénère uniquement `templates/*/thumbnail-{id}.webp` |

### `npm run build`

Exécuté par `build.mjs` :

1. Régénère `data/manifest.json`
2. Génère les miniatures de galerie (Puppeteer + Sharp) dans chaque dossier `templates/{id}/`
3. Régénère `templates/manifest.json`
4. Copie le statique vers `dist/` (`i18n/`, `templates/`, `public/`, pages HTML, `config/`, …)
5. Ne publie dans `dist/data/` que **`example.json`** (pas de JSON perso)
6. Génère le SEO (`sitemap.xml`, etc.)

**Déployer uniquement `dist/`**, jamais la racine du repo.

### Miniatures (Puppeteer)

Le build lance Chrome via Puppeteer. En CI, Chrome est fourni par `browser-actions/setup-chrome` ; le code passe `--no-sandbox` et `--disable-setuid-sandbox` (`lib/generate-thumbnails.mjs`).

En local, `npm install` télécharge Chromium via Puppeteer. Si besoin :

```bash
npm run thumbnails
```

Commitez les `.webp` générés pour un `npm run preview` rapide sans relancer Puppeteer à chaque fois.

## Structure du projet

| Dossier / fichier | Rôle |
|-------------------|------|
| `public/generator.js` | Logique générateur (client) |
| `public/form-editor.js`, `lib/resume-form.js` | Éditeur formulaire |
| `public/shell.js`, `public/landing.js` | Nav, hero, mode plein écran |
| `lib/render.js`, `lib/helpers.js` | Rendu Handlebars (Node + navigateur) |
| `templates/{id}/` | `template.hbs`, `styles.css`, `manifest.json` optionnel |
| `i18n/` | Labels UI + sections CV (`fr`, `en`) |
| `config/site.json` | Titre, URL du site, liens, template par défaut |
| `build.mjs` | Pipeline de build |
| `dist/` | **Sortie à déployer** (généré, ne pas éditer à la main) |
| `extension/` | Extension Chrome (import LinkedIn → `/?import=1`) |

Pages : `index.html` (générateur), `create-template.html` (guide template), `faq.html`, `linkedin-import.html`. Nav via `public/shell.js`.

**localStorage** (ne pas renommer sans migration) : `cv-generator-draft`, `cv-generator-editor-mode`, `cv-generator-locale`, `cv-generator-theme`.

## Déploiement

### GitHub Pages (CI)

Le workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml) :

- **Pull request / push sur `main`** → `npm ci` + `npm run build` (vérifie la build)
- **Push sur `main`** → upload de `dist/` + déploiement GitHub Pages

Configuration repo (une fois) : **Settings → Pages → Source : GitHub Actions**.

Site de prod configuré dans `config/site.json` → `siteUrl`.

### Déploiement manuel

```bash
npm run build
# Publier le contenu de dist/ (GitHub Pages, Netlify, S3, …)
```

## Hors scope de ce repo

- CV personnels (`data/resume-*.json`) → repo [`avysel.github.io/resume`](https://github.com/avysel/avysel.github.io) (`build-personal.mjs`, dossier sibling)
- Ne pas ajouter de données perso ni modifier `dist/` manuellement

## Voir aussi

- [README.md](README.md) — présentation du projet
- [CONTRIBUTING.md](CONTRIBUTING.md) — contribuer, ajouter un template
- [docs/create-template.md](docs/create-template.md) — créer un template (FR) · [EN](docs/create-template.en.md)
- [AGENTS.md](AGENTS.md) — conventions pour les agents / contributeurs
