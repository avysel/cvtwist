# CV Generator

Free, browser-based resume generator: enter your [JSON Resume](https://jsonresume.org/) data, pick a layout, export HTML or print to PDF. **No account, no server** — your data stays in the browser.

**Live site:** [avysel.github.io/cv-generator](https://avysel.github.io/cv-generator/)

## What it does

- **Form or JSON editor** with live preview
- **Multiple templates**
- **HTML download** and **Print / PDF** from the browser
- **French and English** UI
- **LinkedIn import** via optional [Chrome extension](extension/)

Draft is saved in `localStorage`. Only anonymous sample data ships in the public build.

## Create your own template

A template is a folder under `templates/{id}/` with Handlebars HTML (`template.hbs`) and CSS (`styles.css`). The generator merges your JSON Resume with that layout for preview and export.

**Recommended starting point:** copy `templates/default/` and adapt.

| Resource | Description |
|----------|-------------|
| [create-template.html](create-template.html) | Interactive guide on the site |
| [docs/create-template.md](docs/create-template.md) | Full guide |

Shared Handlebars helpers live in `lib/helpers.js` — reuse them instead of duplicating logic.

## Developers

Run, build, deploy, and project layout: **[DEVELOPERS.md](DEVELOPERS.md)**

Contributing (PRs, templates): **[CONTRIBUTING.md](CONTRIBUTING.md)**
