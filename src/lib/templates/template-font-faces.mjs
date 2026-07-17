/**
 * Local @font-face bundle for CV templates (templates/fonts/faces.css).
 * Node/build only — browser code fetches {@link TEMPLATE_FONT_FACES_URL} from lib/templates/templates.js.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMPLATE_FONT_FACES_URL } from './templates.js';

export { TEMPLATE_FONT_FACES_URL };

const FACES_PATH = join(dirname(fileURLToPath(import.meta.url)), '../../../templates/fonts/faces.css');

let cached;

/** Node/build: read bundled font faces CSS. Returns '' if not generated yet. */
export function getTemplateFontFaceCss() {
  if (cached !== undefined) return cached;
  try {
    cached = readFileSync(FACES_PATH, 'utf8');
  } catch {
    cached = '';
  }
  return cached;
}

/** Prepend local @font-face rules to template stylesheet text. */
export function withTemplateFontFaces(styles) {
  const faces = getTemplateFontFaceCss();
  if (!faces) return styles;
  return `${faces}\n${styles}`;
}
