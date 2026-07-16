import { readdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function generateDataManifest(resumeDir = join(__dirname, '../..')) {
  const dataDir = join(resumeDir, 'data');
  const files = (await readdir(dataDir))
    .filter((name) => name.endsWith('.json') && name !== 'manifest.json')
    .sort();

  const manifest = { files: files.map((name) => `data/${name}`) };
  await writeFile(join(dataDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}
