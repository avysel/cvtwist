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

## Local development

```bash
npm run dev
```

→ [http://localhost:3456/](http://localhost:3456/)

**Do not open via `file://`**. ES modules and `fetch` are blocked. Always use the dev server.

[Vite](https://vite.dev/) serves the repo with hot reload. Shared `<head>` fragments (analytics, theme bootstrap, SEO) are injected at dev and build time via `lib/vite-page-head-plugin.mjs` (same output as production).

To test the production build locally:

```bash
npm run build
npm run preview
```

→ [http://localhost:3456/](http://localhost:3456/)

For a stricter prod-like check (static files only, no Vite middleware):

```bash
npm run build
npx serve dist -p 3456
```

→ [http://localhost:3456/](http://localhost:3456/). Same port; closer to what GitHub Pages serves.

### Typical workflow

1. Edit `client/`, `templates/`, `i18n/`, `index.html`, etc.
2. Test on the generator (`/`) and other public pages (`/faq.html`, `/terms.html`, …).
3. New or changed UI copy → key in **both** `i18n/fr.json` and `i18n/en.json` (`tool.*`).
4. Before merging: run `npm run build` to verify the build passes.

## npm scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local dev server (port **3456**, HMR) |
| `npm run build` | Full build → `dist/` |
| `npm run preview` | Serve `dist/` after build (port **3456**) |
| `npm run thumbnails` | Regenerate `templates/*/thumbnail-{id}.webp` only |

### `npm run build`

Run by `build.mjs`:

1. Regenerates `data/manifest.json`
2. Generates gallery thumbnails (Puppeteer + Sharp) in each `templates/{id}/` folder
3. Regenerates `templates/manifest.json`
4. Runs **Vite build** → `dist/` (HTML, bundled JS/CSS, static copies)
5. Writes `dist/data/manifest.json` (lists **`example.json`** only; no personal JSON)
6. Generates SEO files (`robots.txt`, `sitemap.xml`) via `lib/seo.mjs`

**Deploy `dist/` only**. Never the repo root.

### Thumbnails (Puppeteer)

The build launches Chrome via Puppeteer. In CI, Chrome is provided by `browser-actions/setup-chrome`; the code passes `--no-sandbox` and `--disable-setuid-sandbox` (`lib/generate-thumbnails.mjs`).

Locally, `npm install` downloads Chromium via Puppeteer. If needed:

```bash
npm run thumbnails
```

Commit the generated `.webp` files for faster `npm run dev` without re-running Puppeteer every time.

## Project layout

| Path | Role |
|------|------|
| `client/` | Site UI: JS, CSS, SVG (bundled by Vite at build; served as-is in dev) |
| `client/generator.js` | Generator logic (client) |
| `client/form-editor.js`, `lib/resume-form.js` | Form editor |
| `client/shell.js`, `client/landing.js` | Nav, footer, locale, theme toggle (runtime `<body>` chrome) |
| `lib/` | Shared logic imported by client code and Node build scripts |
| `lib/page-head.mjs` | `<head>` transform (gtag, theme, SEO tags) |
| `lib/vite-page-head-plugin.mjs` | Vite plugin wrapping `processHtmlHead` |
| `lib/render.js`, `lib/helpers.js` | Handlebars rendering (Node + browser) |
| `templates/{id}/` | `template.hbs`, `styles.css`, `manifest.json` (required; [schema](CREATE-TEMPLATE.md#4-add-manifestjson)) |
| `i18n/` | UI labels + CV section labels (`fr`, `en`) |
| `config/site.json` | Site title, URL, links, default template |
| `vite.config.mjs` | Vite MPA config (dev + build) |
| `build.mjs` | Prebuild (manifests, thumbnails) + Vite + postbuild (SEO) |
| `Dockerfile`, `deploy/nginx.conf` | Self-hosted Docker image; see [Deployment](#deployment) |
| `dist/` | **Deployable output** (generated; do not edit by hand) |
| `extension/` | Chrome extension (`/?import=1`) |

Pages: `index.html` (generator), `faq.html`, `terms.html`. Nav via `client/shell.js`. `create-template.html` is kept in the repo as an archived guide (not linked, `noindex`); see [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md).

### HTML pages: `<head>` vs shell

Source HTML files keep page-specific metadata (title, description, stylesheets) and two markers:

- `<!-- cv-common-head -->`: replaced at dev/build with gtag (from `config/site.json` → `googleAnalyticsId`) and the theme inline script
- `<!-- cv-seo-head -->`: replaced with canonical, hreflang, and `og:url` (requires `siteUrl` in config)

Do **not** duplicate gtag or SEO tags in source HTML. Runtime navigation, footer, and locale switching stay in `client/shell.js`; external links (e.g. GitHub repo) use `config/site.json` → `links.source` with no hardcoded fallback.

**Locale** (`client/shell.js` → `getLocale`): URL `?lang=` → `localStorage` (`cv-generator-locale`) → browser language (`navigator.languages`) → `defaultLocale` in `config/site.json`.

**localStorage** (do not rename without a migration plan): `cv-generator-draft`, `cv-generator-editor-mode`, `cv-generator-locale`, `cv-generator-theme`, `cv-generator-pane-split`.

## Deployment

The site is static: **`npm run build` → `dist/`**. Use **either** Option A **or** Option B per production domain, not both. Before deploy, set **`siteUrl`** in [`config/site.json`](config/site.json).

### Option A: GitHub Pages (CI)

Managed static hosting on GitHub; no server to operate. Build: GitHub Actions (Node 24 + Chrome). Serve: GitHub Pages CDN.

Workflow [`.github/workflows/pages.yml`](.github/workflows/pages.yml):

- **Pull request / push to `main`** → `npm ci` + `npm run build` (build check)
- **Push to `main`** → upload `dist/` + deploy to GitHub Pages

One-time repo setup: **Settings → Pages → Source: GitHub Actions**.

The [`Dockerfile`](Dockerfile) is not used by this workflow.

### Option B: Docker (self-hosted)

Self-hosted VPS, PaaS with Docker, or dedicated client instance. Build: [`Dockerfile`](Dockerfile) (Node 24 + Chromium → `dist/`). Serve: nginx in the container (port **80**) behind your reverse proxy or platform ingress.

**Local smoke test:**

```bash
docker build -t cv-generator .
docker run --rm -p 3456:80 cv-generator
```

→ [http://localhost:3456/](http://localhost:3456/)

**On a Docker host:**

1. Build from the repo root (`docker build` or platform build pack).
2. Run the published image.
3. Route HTTPS to the container via your proxy or ingress.

No Node runtime in production: only static files from the image. The GitHub Pages workflow is not used unless you wire it up yourself.


## See also

- [README.md](README.md): project overview
- [CONTRIBUTING.md](CONTRIBUTING.md): contributing, adding a template
- [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md): create a template
- [AGENTS.md](AGENTS.md): conventions for agents / contributors
