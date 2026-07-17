/**
 * Loads i18n locale files on the Node side (build and server scripts).
 */
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function loadLocale(locale, baseDir = join(__dirname, '../..')) {
  const path = join(baseDir, 'i18n', `${locale}.json`);
  return JSON.parse(await readFile(path, 'utf8'));
}
