import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';
import { generateDataManifest } from './src/lib/build/manifest.mjs';
import { generateTemplateThumbnails } from './src/lib/templates/generate-thumbnails.mjs';
import { generateTemplateManifest } from './src/lib/templates/template-manifest.mjs';
import { generateSeoFiles } from './src/lib/seo/seo.mjs';
import { verifyDistAssets } from './src/lib/build/verify-dist-assets.mjs';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const srcRoot = join(repoRoot, 'src');

async function writePublicDataManifest(distDir) {
  const dataDir = join(distDir, 'data');
  await mkdir(dataDir, { recursive: true });
  await writeFile(
    join(dataDir, 'manifest.json'),
    `${JSON.stringify({ files: ['data/example.json', 'data/example-avatar.svg'] }, null, 2)}\n`,
    'utf8',
  );
}

async function main() {
  await generateDataManifest(srcRoot);
  if (process.env.SKIP_THUMBNAILS === '1') {
    console.log('⊘ thumbnails skipped (SKIP_THUMBNAILS=1; using committed templates/*/thumbnail-*.webp)');
  } else {
    await generateTemplateThumbnails(repoRoot);
  }
  await generateTemplateManifest(repoRoot);
  await viteBuild({ configFile: join(repoRoot, 'vite.config.mjs') });
  const distDir = join(repoRoot, 'dist');
  await verifyDistAssets(distDir);
  await writePublicDataManifest(distDir);
  await generateSeoFiles(srcRoot, distDir);
  console.log('✓ static site → dist/');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
