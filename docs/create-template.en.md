# Create your own template

A template is an HTML + CSS layout that turns [JSON Resume](https://jsonresume.org/schema) into a printable CV. This guide explains how to add one to the generator.

> Interactive version: [create-template.html](../create-template.html) on the deployed site, or `npm run preview` then `/create-template.html`.

## In brief

Each template is a folder under `templates/`:

| File | Role |
|------|------|
| `templates/my-template/template.hbs` | HTML structure ([Handlebars](https://handlebarsjs.com/) syntax) |
| `templates/my-template/styles.css` | Styles injected into the generated page |
| `templates/my-template/manifest.json` | Display name and author *(optional)* |

The generator loads these files, merges your JSON data with the template, and shows the result in the preview.

**Recommended starting point:** copy `templates/default/` (minimal single column) or the layout closest to your goal, then adjust HTML and CSS.

## Steps

### 1. Create the folder

Add `templates/{id}/` with a short lowercase id (`my-template`, no spaces).

### 2. Add `template.hbs`

Full HTML document. In `<head>`, inject styles:

```html
<style>{{{styles}}}</style>
```

Use shared helpers (`{{formatDateRange}}`, `{{labels.experience}}`, etc.): see below. Follow existing templates for `work`, `skills`, and `education` sections.

### 3. Add `styles.css`

Stylesheet embedded in the page. Include an `@media print` block: `@page` margins, `print-color-adjust: exact`, sensible pagination (avoid `break-after: avoid` on section `h2` if it forces awkward page breaks).

### 4. Display name (optional)

Add `manifest.json` in the same folder:

```json
{
  "name": "My template",
  "author": "Your name"
}
```

Without it, the name is derived from the folder id.

### 5. Test

Run `npm run preview` (never `file://`), open the generator, pick your template, check the preview and **Print / PDF**.

### 6. Publish

`npm run build` copies `templates/` into `dist/` and regenerates `templates/manifest.json`. Deploy `dist/` only.

## Available Handlebars helpers

Registered in [`lib/helpers.js`](../lib/helpers.js): do not duplicate them in the template.

| Helper | Purpose |
|--------|---------|
| `{{labels.*}}` | Section headings (fr/en) |
| `{{formatDateRange start end}}` | Localized date range |
| `{{locationLine basics.location}}` | City, country |
| `{{companyLine name summary}}` | Company · context line |
| `{{educationTitle this}}` / `{{educationSchool this}}` | Education |
| `{{{skillKeywords keywords}}}` | Skill list (HTML) |
| `{{{skillPill this}}}` | Skill pill (`.pill` class) |
| `{{{highlightHtml this}}}` | Bullet with clickable links |
| `{{isTechLine this}}` | Detects a "Tech: …" line |
| `{{profileShortUrl url}}` | Short URL for profiles |
| `{{eq a b}}` | Equality (e.g. GitHub network) |

## Print and links

- [`lib/print-utils.js`](../lib/print-utils.js) automatically appends `http(s)` URLs when printing so links stay readable on paper.
- For a PDF without browser headers (URL, page numbers), uncheck **Headers and footers** in the print dialog.
- Side-column layouts (**Sidebar**, **Nova**) have dedicated print rules: always test multi-page output.

## Conventions

- One folder = one template; do not edit `dist/` by hand.
- Shared logic → `lib/helpers.js`, no client/Node duplication.
- Never send resume data to a server.

---

[← README](../README.md) · [FAQ](../faq.html)
