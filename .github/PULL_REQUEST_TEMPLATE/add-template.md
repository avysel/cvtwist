---
name: Add a template
about: Propose a new CV layout for the generator
title: 'feat(templates): add {id} layout'
labels: ''
assignees: ''
---

## Summary

<!-- One or two sentences: what layout you are adding and why (e.g. sidebar, minimal, academic). -->

## Template details

| Field | Value |
|-------|-------|
| **Template id** | `templates/{id}/` |
| **Display name** | <!-- from manifest.json, or derived from id --> |
| **Author** | <!-- your name or handle --> |
| **Based on** | <!-- e.g. default, modern, scratch --> |

## Files added

- [ ] `templates/{id}/template.hbs`
- [ ] `templates/{id}/styles.css`
- [ ] `templates/{id}/manifest.json` (required — three fields: `name`, `author`, `dateFormat`; see [CREATE-TEMPLATE.md](../../CREATE-TEMPLATE.md#4-add-manifestjson))
- [ ] `templates/{id}/thumbnail-{id}.webp` *(run `npm run build` or `npm run thumbnails`)*

Do **not** edit `templates/manifest.json` at the repo root — it is regenerated at build time.

## Checklist

- [ ] Template id is lowercase, short, no spaces
- [ ] `template.hbs` is a full HTML document with `<style>{{{styles}}}</style>` in `<head>`
- [ ] Shared helpers from [`lib/helpers.js`](../../lib/helpers.js) are reused (no duplicated date/skill/company logic)
- [ ] `@media print` rules follow [Readability and print rules](../../CREATE-TEMPLATE.md#readability-and-print-rules) (margins, pagination, `print-color-adjust` on colored areas)
- [ ] [Readability checklist](../../CREATE-TEMPLATE.md#readability-checklist) completed (preview + Print / PDF, 2+ pages for sidebars / long CV)
- [ ] `npm run build` passes
- [ ] No personal JSON, no manual edits to `dist/`
- [ ] Layout is original or properly licensed *(no copied proprietary designs without permission)*

## Test plan

1. `npm run preview`
2. Open the generator and select **{Template name}**
3. Verify preview with sample data (`data/example.json`)
4. Export HTML and use **Print / PDF** — check page breaks and typography

## Screenshots *(optional)*

<!-- Preview and/or print PDF screenshot helps reviewers. -->
