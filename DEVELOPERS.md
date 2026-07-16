# Developer guide

**100 % client-side** JSON Resume → HTML → PDF generator. No backend; the published site is the contents of `dist/`.

## Prerequisites

- **Node.js 24** (matches CI)
- **npm**

## Installation

```bash
git clone <repo-url>
cd cv-generator
npm install
```

## Brand assets

Logo, favicon, OG image and PNG export live in [`brand/`](brand/) (`logo.svg`, `favicon.svg`, `logo.png`, `og.svg`). Runtime URLs: `/brand/...`.

## Source layout

**`client/`** (browser)

| Folder | Domain |
|--------|--------|
| `shell/` | Nav, footer, theme, locale labels, confirm dialog |
| `landing/` | Hero / focus mode, client SEO |
| `generator/` | Editor, preview, panes, main entry |
| `pages/` | FAQ, terms, create-template guide |

**`lib/`** (shared + Node)

| Folder | Domain |
|--------|--------|
| `resume/` | Handlebars render, helpers, form model, validate |
| `print/` | Print CSS injection |
| `tex/` | LaTeX export |
| `templates/` | Catalog, manifests, thumbnails, font faces |
| `i18n/` | Node locale loader |
| `import/` | Extension import bridge constants |
| `seo/` | SEO tags, page head, static FR inject |
| `build/` | Vite plugins, manifests, dist verify |

## Local development

**Rule:** no `file://` — ES modules and `fetch` require a server.

| Mode | Command |
|------|---------|
| Dev (HMR) | `npm run dev` |
| Preview (built `dist/`) | `npm run build && npm run preview` |
| Static (no Vite middleware) | `npm run build && npx serve dist -p 3456` |

All modes: [http://localhost:3456/](http://localhost:3456/)

### Typical workflow

1. Edit `client/`, `templates/`, `i18n/`, HTML entries.
2. Test `/`, `/faq.html`, `/terms.html`.
3. UI copy → **both** `i18n/fr.json` and `i18n/en.json` (`tool.*`).
4. Before merge: `npm run build`.

## npm scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Dev server (port **3456**, HMR) |
| `npm run build` | Full build → `dist/` |
| `npm run preview` | Serve `dist/` (port **3456**) |
| `npm run thumbnails` | Regenerate `templates/*/thumbnail-{id}.webp` only |
| `npm run fonts:sync` | Download fonts from [`templates/fonts/sources.json`](templates/fonts/sources.json) → `templates/fonts/faces.css` |
| `npm run release:patch` | Semver patch + signed tag + push — see [Releases](#releases) |
| `npm run release:minor` | Semver minor + signed tag + push |
| `npm run release:major` | Semver major + signed tag + push |

### `npm run build` (`build.mjs`)

Run by `build.mjs`:

1. Regenerates `data/manifest.json`
2. Generates gallery thumbnails (Puppeteer + Sharp) in each `templates/{id}/` folder
3. Regenerates `templates/manifest.json`
4. Runs **Vite build** → `dist/` (HTML, bundled JS/CSS, static copies)
5. Writes `dist/data/manifest.json` (lists **`example.json`** only; no personal JSON)
6. Generates SEO files (`robots.txt`, `sitemap.xml`) via `lib/seo/seo.mjs`

**Deploy `dist/` only**. Never the repo root.

### Thumbnails (Puppeteer)

Gallery thumbnails are screenshots of each template's HTML/CSS render. At build, Puppeteer captures them and Sharp writes `thumbnail-*.webp` into each `templates/{id}/` folder (`npm run thumbnails`, step 2 of `npm run build`); the landing gallery loads those files.

Chrome/Chromium required. Puppeteer controls a headless browser. Local: via `npm install`; CI: install before build ([Deployment](#deployment)).

- Flags: `--no-sandbox`, `--disable-dev-shm-usage`, … (`lib/templates/generate-thumbnails.mjs`). CI/Docker without Chromium: `SKIP_THUMBNAILS=1` (Docker sets this in [`Dockerfile`](Dockerfile)).
- Commit `.webp` files so Docker/CI can skip Puppeteer; regenerate locally after template layout changes.

## Project layout

| Path | Role |
|------|------|
| `client/` | UI (JS, CSS, SVG) — bundled at build, served as modules in dev |
| `lib/` | Shared logic (client imports + Node build scripts) |
| `templates/{id}/` | `template.hbs`, `styles.css`, thumbnail — [manifest schema](CREATE-TEMPLATE.md#4-add-manifestjson) |
| `templates/manifest.json` | Generated catalog (do not edit by hand) |
| `i18n/` | UI + CV section labels (`fr`, `en`) |
| `config/site.json` | Site config — see below |
| `vite.config.mjs` | Vite MPA (dev + build); injects `__APP_VERSION__` from `package.json` |
| `build.mjs` | Prebuild + Vite + postbuild SEO |
| `lib/build/vite-page-head-plugin.mjs` | Dev/build `<head>` + static FR injection |
| `lib/seo/page-head.mjs` | gtag, theme bootstrap, canonical, hreflang |
| `lib/seo/inject-static-fr.mjs` | Build-time FR copy in public HTML |
| `lib/seo/seo.mjs` | `SEO_HTML_PAGES`, OG/Twitter, sitemap |
| `lib/resume/render.js`, `lib/resume/helpers.js` | Handlebars (Node + browser) |
| `Dockerfile`, `deploy/nginx.conf` | Self-hosted — [Deployment](#deployment) |
| `dist/` | **Output** (generated; do not edit) |
| `extension/` | Chrome extension (`/?import=1`) |

**Public pages:** `index.html` (generator), `faq.html`, `terms.html`. Nav/footer: `client/shell/shell.js`. `create-template.html` = archived guide (`noindex`, not linked) — [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md).

### `config/site.json`

| Key | Role |
|-----|------|
| `siteUrl` | Canonical base URL (required for SEO/hreflang) |
| `title`, `tagline` | Brand defaults |
| `defaultLocale`, `defaultTemplate` | Boot defaults |
| `exampleData` | Sample JSON path |
| `googleAnalyticsId` | gtag (empty = disabled) |
| `links.*` | External URLs |
| `provenance.*` | PDF watermark protocol — **not** app semver |

### HTML: build-time vs runtime

**Rule:** no gtag, canonical, hreflang, or OG tags in source HTML.

Public pages keep empty SEO placeholders in repo. `lib/build/vite-page-head-plugin.mjs` fills them at dev and build (same output).

**Build-time pipeline** (order):

1. `processHtmlHead` (`lib/seo/page-head.mjs`) — pages in `SEO_HTML_PAGES` (`lib/seo/seo.mjs`):
   - `<!-- cv-common-head -->` → gtag + theme script
   - `<!-- cv-seo-head -->` → canonical + hreflang (`siteUrl` required)
2. `injectStaticFr` — default locale only (`defaultLocale`, currently **fr**):

| Page | Source | Target |
|------|--------|--------|
| `index.html` | `i18n/fr.json` → `tool.*` | title, description, hero, editor labels |
| `faq.html` | `i18n/faq-fr.json` | title, description, `#faq-content` |
| `terms.html` | `i18n/terms-fr.json` | title, description, `#terms-content` |

3. `socialMetaTags()` — OG + Twitter before `<!-- cv-seo-head -->`; `og:image` → `{siteUrl}/brand/og.svg`.

**Runtime (browser):**

- Static HTML = **FR** (default locale).
- **EN:** JS on `?lang=en` or locale switch (`client/landing/landing.js`, `client/landing/seo.js`).
- Shell: `client/shell/shell.js` (nav, footer, locale, theme).
- JS-only (not build-injected): `#site-header` mount, template gallery, FAQ JSON-LD (`client/landing/seo.js`).

**New public SEO page — checklist:**

- Empty shell in repo + `data-page` on `<body>`
- `PAGE_IDS` in `client/shell/shell.js`
- `SEO_HTML_PAGES` + Vite `rollupOptions.input`
- FR locale file (`pageTitle`, `seoDescription`, body)
- Extend `injectStaticFr` / `staticFrForFile` if shape differs

**Locale** (`getLocale` in `client/shell/shell.js`): `?lang=` → `localStorage` (`cv-generator-locale`) → `navigator.languages` → `defaultLocale`.

**localStorage** (rename = migration): `cv-generator-draft`, `cv-generator-editor-mode`, `cv-generator-locale`, `cv-generator-theme`, `cv-generator-pane-split`.

## Deployment

Static site: **`npm run build` → `dist/`**. One host per domain. Set **`siteUrl`** in `config/site.json` before prod.

### Option A: Netlify

| | |
|-|-|
| Config | [`netlify.toml`](netlify.toml) |
| Build | Node 24; install Puppeteer Chrome; `npm run build` |
| Publish | `dist/` |
| Trigger | Push to linked branch |

### Option B: GitHub Pages

| | |
|-|-|
| Build | GitHub Actions — Node 24 + Chrome (`.github/workflows/pages.yml`) |
| Publish | GitHub Pages CDN |
| Trigger | **Manual only** — Actions → *Deploy to GitHub Pages* → *Run workflow* |
| Setup | Settings → Pages → Source: GitHub Actions |

### Option C: Docker (self-hosted)

| | |
|-|-|
| Build | [`Dockerfile`](Dockerfile) — Node 24 → `dist/` (`SKIP_THUMBNAILS=1`; committed `.webp`) |
| Serve | nginx in container (port **80**) |
| Smoke test | `docker build -t cv-generator . && docker run --rm -p 3456:80 cv-generator` |

Prod serves static files only — no Node runtime in the container.

## Releases

**Flow:** develop on `staging` → FF-merge into `main` → bump → FF-sync `staging`. Agent procedure: [`.cursor/skills/release/SKILL.md`](.cursor/skills/release/SKILL.md). No day-to-day push to `main`.

**Source:** `package.json` `version` (semver). Injected as `__APP_VERSION__` (`vite.config.mjs`). Footer: `v{version}` in nav links (after Legal notice).

**Not** `config/site.json` → `provenance.version` (PDF watermark).

**Rule:** bump via `npm version` only — never hand-edit version or tag alone.

From clean `main` (after FF-merge from `staging`):

```bash
npm run release:patch   # 0.1.0 → 0.1.1
npm run release:minor   # 0.1.0 → 0.2.0
npm run release:major   # 0.1.0 → 1.0.0
```

Each script: `npm version` (package + lockfile, commit `chore(release): X.Y.Z`, signed tag `vX.Y.Z`) → `git push --follow-tags`.

**First release from `0.0.0`:** `npm run release:minor` → `v0.1.0` (not `release:patch` → `0.0.1`).

After push:

- Production host redeploys → footer updated ([Deployment](#deployment)).
- Optional: tag `v*` → [`.github/workflows/release.yml`](.github/workflows/release.yml) (GitHub Release).

## See also

- [README.md](README.md) — overview
- [CONTRIBUTING.md](CONTRIBUTING.md) — contributing, templates
- [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md) — new template
- [AGENTS.md](AGENTS.md) — agent conventions
