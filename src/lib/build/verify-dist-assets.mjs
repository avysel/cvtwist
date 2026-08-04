import { access } from 'node:fs/promises';
import { join } from 'node:path';

/** Runtime fetch targets that must exist at these exact paths under dist/. */
export const DIST_RUNTIME_PATHS = [
  'config/site.json',
  'i18n/fr.json',
  'i18n/en.json',
  'i18n/faq-fr.json',
  'i18n/faq-en.json',
  'i18n/terms-fr.json',
  'i18n/terms-en.json',
  'templates/manifest.json',
  'templates/default/template.hbs',
  'templates/default/styles.css',
  'templates/fonts/faces.css',
  'lib/tex/export.tex.hbs',
  'data/example.json',
  'data/example-avatar.svg',
  'images/favicon.svg',
  'images/logo.svg',
  'images/og.png',
  'images/og-en.png',
];

/** Nested copies from wrong viteStaticCopy dest values. */
export const DIST_FORBIDDEN_PATHS = [
  'lib/lib/export.tex.hbs',
  'lib/tex/tex/export.tex.hbs',
  'images/images/favicon.svg',
  'images/images/logo.svg',
  'images/images/og.png',
  'images/images/og-en.png',
  'config/config/site.json',
  'data/data/example.json',
  'data/data/example-avatar.svg',
  'i18n/i18n/fr.json',
  'templates/templates/manifest.json',
];

export async function verifyDistAssets(distDir) {
  const missing = [];
  for (const rel of DIST_RUNTIME_PATHS) {
    try {
      await access(join(distDir, rel));
    } catch {
      missing.push(rel);
    }
  }

  const nested = [];
  for (const rel of DIST_FORBIDDEN_PATHS) {
    try {
      await access(join(distDir, rel));
      nested.push(rel);
    } catch {
      // expected absent
    }
  }

  if (missing.length || nested.length) {
    const parts = [];
    if (missing.length) parts.push(`missing: ${missing.join(', ')}`);
    if (nested.length) parts.push(`nested duplicate: ${nested.join(', ')}`);
    throw new Error(`dist/ asset check failed (${parts.join('; ')})`);
  }
}
