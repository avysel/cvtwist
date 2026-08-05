import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeTemplateManifestRecord } from './template-manifest-schema.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const TEMPLATE_HBS = 'template.hbs';
export const TEMPLATE_CSS = 'styles.css';
export function thumbnailFileName(templateId) {
  return `thumbnail-${templateId}.webp`;
}
const CATALOG_FILE = 'manifest.json';

function humanizeId(id) {
  return id
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

async function readTemplateManifest(folder, id) {
  const fallback = {
    name: humanizeId(id),
    thumbnail: thumbnailFileName(id),
    available: true,
  };
  try {
    const raw = await readFile(join(folder, CATALOG_FILE), 'utf8');
    const local = normalizeTemplateManifestRecord(JSON.parse(raw), id);
    const meta = {
      name: local.name,
      thumbnail: thumbnailFileName(id),
      available: local.available !== false,
    };
    if (local.author) meta.author = local.author;
    if (local.dateFormat === 'numeric' || local.dateFormat === 'full') {
      meta.dateFormat = local.dateFormat;
    }
    return meta;
  } catch {
    // optional local manifest
  }
  return fallback;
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

/** Repo root (templates/ lives here). Default from src/lib/templates/. */
function defaultRepoRoot() {
  return join(__dirname, '../../..');
}

export async function listTemplateFolders(projectRoot = defaultRepoRoot()) {
  const templatesDir = join(projectRoot, 'templates');
  const entries = await readdir(templatesDir, { withFileTypes: true });
  const ids = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const folder = join(templatesDir, entry.name);
    if (await hasTemplateFiles(folder)) ids.push(entry.name);
  }

  return ids.sort((a, b) => a.localeCompare(b));
}

export async function generateTemplateManifest(projectRoot = defaultRepoRoot()) {
  const templatesDir = join(projectRoot, 'templates');
  const srcRoot = join(projectRoot, 'src');
  const templates = [];

  for (const id of await listTemplateFolders(projectRoot)) {
    const folder = join(templatesDir, id);
    const meta = await readTemplateManifest(folder, id);
    templates.push({ id, ...meta });
  }

  const siteRaw = await readFile(join(srcRoot, 'config/site.json'), 'utf8');
  const defaultTemplate = JSON.parse(siteRaw).defaultTemplate || 'default';
  templates.sort((a, b) => {
    if (a.id === defaultTemplate) return -1;
    if (b.id === defaultTemplate) return 1;
    return a.id.localeCompare(b.id);
  });

  const manifest = { templates };
  await writeFile(
    join(templatesDir, CATALOG_FILE),
    `${JSON.stringify(manifest, null, 2)}\n`,
    'utf8',
  );
  return manifest;
}
