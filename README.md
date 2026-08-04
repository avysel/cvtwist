# CV Twist

[![Netlify Status](https://api.netlify.com/api/v1/badges/c01ee996-da39-45ce-8e25-c5e3869eb8cc/deploy-status)](https://app.netlify.com/projects/cvtwist/deploys)

Free, browser-based resume generator: enter your [JSON Resume](https://jsonresume.org/) data, pick a layout, export HTML or print to PDF. No account, no server: your data stays in the browser.

**Live site:** [cvtwist.com](https://cvtwist.com/)

## What it does

- **Form or JSON editor** with live preview
- **Multiple templates**
- **HTML download** and **Print / PDF** from the browser
- **French and English** UI

Draft is saved in `localStorage`. Only anonymous sample data ships in the public build.

## Create your own template

A template is a folder under `templates/{id}/` with Handlebars HTML (`template.hbs`) and CSS (`styles.css`). The generator merges your JSON Resume with that layout for preview and export.

**Recommended starting point:** copy `templates/default/` and adapt.

| Resource | Description |
|----------|-------------|
| [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md) | Full guide |

Shared Handlebars helpers live in `src/lib/resume/helpers.js`. Reuse them instead of duplicating logic.

## Developers

Run, build, deploy, and project layout: **[DEVELOPERS.md](DEVELOPERS.md)**

Contributing (PRs, templates): **[CONTRIBUTING.md](CONTRIBUTING.md)**
