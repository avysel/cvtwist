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

## Images (`src/images/`)

Logo, favicon, OG images and PNG export live in [`src/images/`](src/images/) (`logo.svg`, `favicon.svg`, `logo.png`, `og.svg`, `og-en.svg`, `og.png`, `og-en.png`). Runtime URLs: `/images/...`. OG image is locale-aware and served as **PNG** (social networks don't render SVG OG): `og.png` (FR) / `og-en.png` (EN), selected by `ogImageUrl(base, locale)`. The `.svg` files are the editable sources — after changing them, regenerate the PNG: `rsvg-convert -w 1200 -h 630 src/images/og.svg -o src/images/og.png` (same for `og-en`).

## Source layout

```
.
├── templates/          # CV templates (contrib) — stays at repo root
├── src/                # Application sources
│   ├── client/         # Browser UI
│   ├── lib/            # Shared + Node (render, SEO, Vite plugins)
│   ├── images/         # Logo, favicon, OG, other static images
│   ├── i18n/ config/ data/
│   ├── scripts/        # Thumbnails, fonts, demo video
│   ├── deploy/         # nginx.conf
│   ├── extension/      # Browser extension
│   └── *.html          # MPA entries
├── dist/               # Build output (generated)
├── docs/               # Long-form docs
└── package.json, vite.config.mjs, build.mjs, *.md
```

**`src/client/`** (browser)

| Folder | Domain |
|--------|--------|
| `shell/` | Nav, footer, theme, locale labels, confirm dialog |
| `landing/` | Hero / focus mode, client SEO |
| `generator/` | Editor, preview, panes, main entry |
| `pages/` | FAQ, terms, create-template guide |

**`src/lib/`** (shared + Node)

| Folder | Domain |
|--------|--------|
| `resume/` | Handlebars render, helpers, form model, validate |
| `print/` | Print CSS injection |
| `tex/` | LaTeX export |
| `templates/` | Catalog helpers, thumbnails, font faces (not `templates/` CV packs) |
| `src/i18n/` | Node locale loader |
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

1. Edit `src/client/`, `templates/`, `src/i18n/`, HTML under `src/`.
2. Test `/`, `/faq.html`, `/terms.html`.
3. UI copy → **both** `src/i18n/fr.json` and `src/i18n/en.json` (`tool.*`).
4. Before merge: `npm test`, `npm run test:e2e`, `npm run build`.

### Tests (`tests/`)

Node's built-in runner (`node:test`) — no test framework dependency.

| Folder | Command | Scope |
|--------|---------|-------|
| `tests/unit/` | `npm test` | Pure modules: analytics/GA snippet, HTML & URL escaping, LaTeX, validation, form normalization, formatting, every template × example/minimal/maximal/hostile resume × fr/en, SEO head, i18n key parity, `dist/` checks (skipped without a build) |
| `tests/e2e/` | `npm run test:e2e` | Playwright against the Vite dev server: editor, form ↔ JSON, draft, templates, locale, theme, confirm dialog, extension import, print title, exports, network privacy |
| `tests/helpers/` | — | Shared fixtures (`MAXIMAL_RESUME`, `MINIMAL_RESUME`, loaders) |

- First E2E run: `npm run test:e2e:deps` (Playwright Chromium).
- E2E serves the app on `cvtwist.test` (mapped to `127.0.0.1`) so analytics run as in production; every external request is recorded then aborted — the privacy test fails if resume data appears in any request or in `dataLayer`, or if a new external host is contacted (allow-list in `tests/e2e/harness.mjs`).
- `print()` is stubbed in iframes; no OS dialog opens.
- CI: [`.github/workflows/tests.yml`](.github/workflows/tests.yml) on pushes to `staging` / `main` and on pull requests.

## npm scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Dev server (port **3456**, HMR) |
| `npm run build` | Full build → `dist/` |
| `npm run preview` | Serve `dist/` (port **3456**) |
| `npm test` | Unit tests (`tests/unit/`) |
| `npm run test:e2e` | Browser tests (`tests/e2e/`, Playwright Chromium) |
| `npm run test:e2e:deps` | Install Playwright Chromium for E2E |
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
5. Writes `dist/data/manifest.json` (lists **`example.json`** + **`example-avatar.svg`** only; no personal JSON)
6. Generates SEO files (`robots.txt`, `sitemap.xml`) via `src/lib/seo/seo.mjs`

**Deploy `dist/` only**. Never the repo root.

### Thumbnails (Puppeteer)

Gallery thumbnails are screenshots of each template's HTML/CSS render. At build, Puppeteer captures them and Sharp writes `thumbnail-*.webp` into each `templates/{id}/` folder (`npm run thumbnails`, step 2 of `npm run build`); the landing gallery loads those files.

Chrome/Chromium required. Puppeteer controls a headless browser. Local: via `npm install`; CI: install before build ([Deployment](#deployment)).

- Flags: `--no-sandbox`, `--disable-dev-shm-usage`, … (`src/lib/templates/generate-thumbnails.mjs`). CI/Docker without Chromium: `SKIP_THUMBNAILS=1` (Docker sets this in [`Dockerfile`](Dockerfile)).
- Commit `.webp` files so Docker/CI can skip Puppeteer; regenerate locally after template layout changes.

## Project layout

| Path | Role |
|------|------|
| `client/` | UI (JS, CSS, SVG) — bundled at build, served as modules in dev |
| `lib/` | Shared logic (client imports + Node build scripts) |
| `templates/{id}/` | `template.hbs`, `styles.css`, thumbnail — [manifest schema](CREATE-TEMPLATE.md#4-add-manifestjson) |
| `templates/manifest.json` | Generated catalog (do not edit by hand) |
| `src/i18n/` | UI + CV section labels (`fr`, `en`) |
| `src/config/site.json` | Site config — see below |
| `vite.config.mjs` | Vite MPA (dev + build); injects `__APP_VERSION__` from `package.json` |
| `build.mjs` | Prebuild + Vite + postbuild SEO |
| `src/lib/build/vite-page-head-plugin.mjs` | Dev/build `<head>` + static FR injection |
| `src/lib/seo/page-head.mjs` | gtag, theme bootstrap, canonical, hreflang |
| `src/lib/seo/inject-static-fr.mjs` | Build-time FR copy in public HTML |
| `src/lib/seo/seo.mjs` | `SEO_HTML_PAGES`, OG/Twitter, sitemap |
| `src/lib/resume/render.js`, `src/lib/resume/helpers.js` | Handlebars (Node + browser) |
| `Dockerfile`, `deploy/nginx.conf` | Self-hosted — [Deployment](#deployment) |
| `dist/` | **Output** (generated; do not edit) |
| `extension/` | Chrome extension (`/?import=1`) |

**Public pages:** `index.html` (generator), `faq.html`, `terms.html`. Nav/footer: `src/client/shell/shell.js`. `create-template.html` = archived guide (`noindex`, not linked) — [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md).

### `src/config/site.json`

| Key | Role |
|-----|------|
| `siteUrl` | Canonical base URL (required for SEO/hreflang) |
| `title`, `tagline` | Brand defaults |
| `defaultLocale`, `defaultTemplate` | Boot defaults |
| `exampleData` | Sample JSON path |
| `googleAnalyticsId` | gtag (empty = disabled). Skipped at runtime on `localhost`, `127.0.0.1`, `[::1]`, `192.168.x.x`, and `*.sslip.io`. Template usage events: [docs/analytics.md](docs/analytics.md) |
| `links.*` | External URLs |
| `provenance.*` | PDF watermark protocol — **not** app semver |

### HTML: build-time vs runtime

**Rule:** no gtag, canonical, hreflang, or OG tags in source HTML.

Public pages keep empty SEO placeholders in repo. `src/lib/build/vite-page-head-plugin.mjs` fills them at dev and build (same output).

**Build-time pipeline** (order):

1. `processHtmlHead` (`src/lib/seo/page-head.mjs`) — pages in `SEO_HTML_PAGES` (`src/lib/seo/seo.mjs`):
   - `<!-- cv-common-head -->` → gtag + theme script
   - `<!-- cv-seo-head -->` → canonical + hreflang (`siteUrl` required)
2. `injectStaticFr` — default locale only (`defaultLocale`, currently **fr**):

| Page | Source | Target |
|------|--------|--------|
| `index.html` | `src/i18n/fr.json` → `tool.*` | title, description, hero, editor labels |
| `faq.html` | `src/i18n/faq-fr.json` | title, description, `#faq-content` |
| `terms.html` | `src/i18n/terms-fr.json` | title, description, `#terms-content` |

3. `socialMetaTags()` — OG + Twitter before `<!-- cv-seo-head -->`; `og:image` → `{siteUrl}/images/og.png` (static HTML is FR default; the EN variant `og-en.png` is applied client-side for `?lang=en`).

**Runtime (browser):**

- Static HTML = **FR** (default locale).
- **EN:** JS on `?lang=en` or locale switch (`src/client/landing/landing.js`, `src/client/landing/seo.js`).
- Shell: `src/client/shell/shell.js` (nav, footer, locale, theme).
- JS-only (not build-injected): `#site-header` mount, template gallery, FAQ JSON-LD (`src/client/landing/seo.js`).

**New public SEO page — checklist:**

- Empty shell in repo + `data-page` on `<body>`
- `PAGE_IDS` in `src/client/shell/shell.js`
- `SEO_HTML_PAGES` + Vite `rollupOptions.input`
- FR locale file (`pageTitle`, `seoDescription`, body)
- Extend `injectStaticFr` / `staticFrForFile` if shape differs

**Locale** (`getLocale` in `src/client/shell/shell.js`): `?lang=` → `localStorage` (`cv-generator-locale`) → `navigator.languages` → `defaultLocale`.

**localStorage** (rename = migration): `cv-generator-draft`, `cv-generator-template`, `cv-generator-editor-mode`, `cv-generator-locale`, `cv-generator-theme`, `cv-generator-pane-split`.

## Deployment

Static site: **`npm run build` → `dist/`**. One host per domain. Set **`siteUrl`** in `src/config/site.json` before prod.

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

**Not** `src/config/site.json` → `provenance.version` (PDF watermark).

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
- [docs/analytics.md](docs/analytics.md) — GA4 template events
- [AGENTS.md](AGENTS.md) — agent conventions
