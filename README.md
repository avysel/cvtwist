# CV Generator : JSON Resume

Public resume generator: paste your JSON Resume, pick a template, download HTML or print to PDF. Everything runs in the browser.

## Pages

| URL | Role |
|-----|------|
| `/` (`index.html`) | Hero + editor (scroll) ; CTA or `#app` for fullscreen focus mode |
| `/app.html` | Redirects to `/#app` (legacy URL) |
| `/create-template.html` | Guide : create your own Handlebars + CSS template |
| [`docs/create-template.md`](docs/create-template.md) | Same guide in Markdown (FR) for GitHub readers — [EN](docs/create-template.en.md) |
| `/faq.html` | FAQ : usage, privacy, PDF export |
| `/linkedin-import.html` | LinkedIn import : Chrome extension setup |
| `/preview.html` | Redirects to `/` |

## Architecture

| Folder | Role |
|--------|------|
| `data/example.json` | Anonymous sample (only JSON published in `dist/`) |
| `templates/` | One folder per layout (`{id}/template.hbs`, `styles.css`, optional `manifest.json`) |
| `i18n/` | UI labels (`tool.*`) + CV section labels |
| `config/site.json` | Title, footer links, defaults |
| `public/shell.js` | Shared header / footer (locale, theme, nav) |
| `public/generator.js` | Generator logic (client) |
| `dist/` | Output of `npm run build` : deploy this folder |

## Development

```bash
cd cv-generator
npm install
npm run preview
```

→ http://localhost:3456/

Do not open via `file://` (ES modules and fetch are blocked).

## Usage (visitor)

1. Paste JSON Resume (or click **Example**)
2. Choose **Template** and **Language**
3. **Show HTML** (new tab) or **Print / PDF**

Draft is saved in `localStorage`. No data is sent to a server.

## Build & deploy

```bash
npm run build
```

Publish `dist/` to GitHub Pages or Netlify. Only `data/example.json` is included : no personal data.

## Editing workflow

1. Edit `templates/` or `data/example.json`
2. Test on `/`
3. `npm run build` then deploy
