/**
 * Rewrite every templates/{id}/manifest.json to the canonical four-field schema.
 * Usage: node src/scripts/normalize-template-manifests.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listTemplateFolders } from '../lib/templates/template-manifest.mjs';
import {
  normalizeTemplateManifestRecord,
  serializeTemplateManifest,
} from '../lib/templates/template-manifest-schema.mjs';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '../..');

async function main() {
  const ids = await listTemplateFolders(projectRoot);
  for (const id of ids) {
    const path = join(projectRoot, 'templates', id, 'manifest.json');
    let raw = {};
    try {
      raw = JSON.parse(await readFile(path, 'utf8'));
    } catch {
      // missing manifest — create from id
    }
    const record = normalizeTemplateManifestRecord(raw, id);
    await writeFile(path, serializeTemplateManifest(record));
    process.stdout.write(`  ✓ templates/${id}/manifest.json\n`);
  }
  console.log(`Done: ${ids.length} manifest(s).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
