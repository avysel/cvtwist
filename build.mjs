import { writeFile, mkdir, cp, rm, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateDataManifest } from './lib/manifest.mjs';
import { generateTemplateThumbnails } from './lib/generate-thumbnails.mjs';
import { generateTemplateManifest } from './lib/template-manifest.mjs';
import { generateSeoFiles } from './lib/seo.mjs';
import { injectAnalyticsIntoHtml } from './lib/analytics.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

const COPY_DIRS = ['i18n', 'templates', 'lib', 'public', 'config'];
const COPY_FILES = [
  'index.html',
  'app.html',
  'preview.html',
  'create-template.html',
  'faq.html',
  'terms.html',
  'linkedin-import.html',
];

const PUBLIC_DATA_FILES = ['example.json'];

async function copyStaticSite(distDir) {
  for (const dir of COPY_DIRS) {
    await cp(join(__dirname, dir), join(distDir, dir), { recursive: true });
  }
  const publicDataDir = join(distDir, 'data');
  await mkdir(publicDataDir, { recursive: true });
  for (const name of PUBLIC_DATA_FILES) {
    await cp(join(__dirname, 'data', name), join(publicDataDir, name));
  }
  await writeFile(
    join(publicDataDir, 'manifest.json'),
    `${JSON.stringify({ files: PUBLIC_DATA_FILES.map((n) => `data/${n}`) }, null, 2)}\n`,
    'utf8',
  );
  for (const file of COPY_FILES) {
    await cp(join(__dirname, file), join(distDir, file));
  }
}

async function main() {
  await generateDataManifest(__dirname);
  await generateTemplateThumbnails(__dirname);
  await generateTemplateManifest(__dirname);
  const distDir = join(__dirname, 'dist');
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  await copyStaticSite(distDir);
  const siteConfig = JSON.parse(
    await readFile(join(__dirname, 'config/site.json'), 'utf8'),
  );
  await injectAnalyticsIntoHtml(distDir, siteConfig);
  await generateSeoFiles(__dirname, distDir);
  console.log('✓ static site → dist/');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
