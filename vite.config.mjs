import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { vitePageHeadPlugin } from './lib/build/vite-page-head-plugin.mjs';
import { viteManifestPlugin } from './lib/build/vite-manifest-plugin.mjs';
import { viteRawStaticPlugin } from './lib/build/vite-raw-static-plugin.mjs';

const rootDir = dirname(fileURLToPath(import.meta.url));
const appVersion = JSON.parse(
  readFileSync(resolve(rootDir, 'package.json'), 'utf8'),
).version;

export default defineConfig({
  root: rootDir,
  publicDir: false,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  server: {
    port: 3456,
    strictPort: true,
  },
  preview: {
    port: 3456,
    strictPort: true,
  },
  plugins: [
    viteRawStaticPlugin(rootDir),
    viteManifestPlugin(),
    vitePageHeadPlugin(),
    viteStaticCopy({
      targets: [
        { src: 'templates/**/*', dest: '.' },
        { src: 'i18n/**/*', dest: '.' },
        { src: 'config/**/*', dest: '.' },
        { src: 'data/example.json', dest: '.' },
        { src: 'lib/tex/export.tex.hbs', dest: '.' },
        { src: 'brand/favicon.svg', dest: '.' },
        { src: 'brand/logo.svg', dest: '.' },
        { src: 'brand/og.svg', dest: '.' },
      ],
    }),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        faq: resolve(rootDir, 'faq.html'),
        terms: resolve(rootDir, 'terms.html'),
        guide: resolve(rootDir, 'create-template.html'),
        app: resolve(rootDir, 'app.html'),
        preview: resolve(rootDir, 'preview.html'),
      },
    },
  },
});
