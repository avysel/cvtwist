import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateDataManifest } from './manifest.mjs';
import { generateTemplateManifest } from '../templates/template-manifest.mjs';

const rootDir = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** Regenerate JSON manifests before Vite dev/build (no Puppeteer). */
export function viteManifestPlugin() {
  return {
    name: 'cv-manifests',
    async buildStart() {
      await generateDataManifest(rootDir);
      await generateTemplateManifest(rootDir);
    },
  };
}
