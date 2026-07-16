import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';
import { generateDataManifest } from './lib/build/manifest.mjs';
import { generateTemplateThumbnails } from './lib/templates/generate-thumbnails.mjs';
import { generateTemplateManifest } from './lib/templates/template-manifest.mjs';
import { generateSeoFiles } from './lib/seo/seo.mjs';
import { verifyDistAssets } from './lib/build/verify-dist-assets.mjs';

const rootDir = dirname(fileURLToPath(import.meta.url));

async function writePublicDataManifest(distDir) {
  const dataDir = join(distDir, 'data');
  await mkdir(dataDir, { recursive: true });
  await writeFile(
    join(dataDir, 'manifest.json'),
    `${JSON.stringify({ files: ['data/example.json'] }, null, 2)}\n`,
    'utf8',
  );
}

async function main() {
  await generateDataManifest(rootDir);
  if (process.env.SKIP_THUMBNAILS === '1') {
    console.log('⊘ thumbnails skipped (SKIP_THUMBNAILS=1; using committed templates/*/thumbnail-*.webp)');
  } else {
    await generateTemplateThumbnails(rootDir);
  }
  await generateTemplateManifest(rootDir);
  await viteBuild({ configFile: join(rootDir, 'vite.config.mjs') });
  const distDir = join(rootDir, 'dist');
  await verifyDistAssets(distDir);
  await writePublicDataManifest(distDir);
  await generateSeoFiles(rootDir, distDir);
  console.log('✓ static site → dist/');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
