# Contributing

Thanks for your interest in this project. Bug fixes, templates, i18n, and docs are welcome.

By contributing, you agree that your contributions will be licensed under the same [Business Source License 1.1](LICENSE) as the project.

## Before you start

- Check [issues](https://github.com/avysel/cv-generator/issues) or open one to discuss larger changes.
- Stay in scope: **client-side generator only** — no backend, no sending CV data to a server.
- Never commit personal JSON (`data/resume-*.json`) or anything under `dist/` (generated folder).

Local setup, scripts, and deployment: [DEVELOPERS.md](DEVELOPERS.md).

## Submitting changes

1. Fork the repo and create a branch from `main`.
2. Develop and test with `npm run preview` (never `file://`).
3. Ensure `npm run build` passes.
4. Open a **pull request** to `main` with a clear description (what / why / how to test).

### Commits

Use [Conventional Commits](https://www.conventionalcommits.org/), e.g.:

- `feat(templates): add Aurora layout`
- `fix(generator): form preview debounce`
- `docs: update create-template guide`

One PR = one coherent topic. Prefer focused diffs.

### PR checklist

- [ ] `npm run build` passes
- [ ] UI copy added or changed → **both** `i18n/fr.json` and `i18n/en.json`
- [ ] No personal data, no manual edits to `dist/`
- [ ] New template → `.webp` thumbnail included (see below)

## Adding a template

Full guide: [CREATE-TEMPLATE.md](CREATE-TEMPLATE.md)

In short:

1. Create `templates/{id}/` (short lowercase id, no spaces).
2. Add `template.hbs` (full Handlebars HTML) and `styles.css`.
3. Required: `manifest.json` — same three-field schema as every other template (see [CREATE-TEMPLATE.md § manifest](CREATE-TEMPLATE.md#4-add-manifestjson)).
4. Start from `templates/default/` or a similar layout.
5. Reuse helpers from [`lib/helpers.js`](lib/helpers.js) (`formatDateRange`, `companyMetaHtml`, `highlightHtml`, …) — do not duplicate logic.
6. Test preview and **Print / PDF** (multi-page if using a sidebar layout).
7. Run `npm run build` (or `npm run thumbnails`) and **commit** `thumbnail-{id}.webp`.

`templates/manifest.json` is regenerated at build time — do not edit it by hand.

## Conventions

- **Vanilla JS** (ES modules), Handlebars — no React/Vue/bundler without prior agreement.
- Shared client/Node logic → `lib/helpers.js`.
- Destructive confirmations → `public/confirm-dialog.js`.
- Minimal scope: follow existing patterns in the files you touch.

## What we usually decline

- Unjustified heavy dependencies
- Collecting or sending CV data to a server
- Templates copied without a clear license or problematic non-original content
- `localStorage` key renames without a migration plan

## Questions

Open an issue or comment on an existing PR.
