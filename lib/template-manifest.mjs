import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const TEMPLATE_HBS = 'template.hbs';
export const TEMPLATE_CSS = 'styles.css';
const CATALOG_FILE = 'manifest.json';

function humanizeId(id) {
  return id
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

async function readTemplateName(folder, id) {
  try {
    const raw = await readFile(join(folder, CATALOG_FILE), 'utf8');
    const local = JSON.parse(raw);
    if (typeof local.name === 'string' && local.name.trim()) {
      return local.name.trim();
    }
  } catch {
    // optional local manifest
  }
  return humanizeId(id);
}

async function hasTemplateFiles(folder) {
  try {
    await Promise.all([
      readFile(join(folder, TEMPLATE_HBS), 'utf8'),
      readFile(join(folder, TEMPLATE_CSS), 'utf8'),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function generateTemplateManifest(projectRoot = join(__dirname, '..')) {
  const templatesDir = join(projectRoot, 'templates');
  const entries = await readdir(templatesDir, { withFileTypes: true });
  const templates = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const id = entry.name;
    const folder = join(templatesDir, id);
    if (!(await hasTemplateFiles(folder))) continue;
    const name = await readTemplateName(folder, id);
    templates.push({ id, name });
  }

  templates.sort((a, b) => a.id.localeCompare(b.id));

  const manifest = { templates };
  await writeFile(
    join(templatesDir, CATALOG_FILE),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  return manifest;
}
