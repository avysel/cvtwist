import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { vitePageHeadPlugin } from './src/lib/build/vite-page-head-plugin.mjs';
import { viteManifestPlugin } from './src/lib/build/vite-manifest-plugin.mjs';
import { viteRawStaticPlugin } from './src/lib/build/vite-raw-static-plugin.mjs';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const srcRoot = resolve(repoRoot, 'src');
const appVersion = JSON.parse(
  readFileSync(resolve(repoRoot, 'package.json'), 'utf8'),
).version;

export default defineConfig({
  root: srcRoot,
  publicDir: false,
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  server: {
    port: 3456,
    strictPort: true,
    fs: {
      // Allow serving templates/ from repo root while Vite root is src/
      allow: [repoRoot],
    },
  },
  preview: {
    port: 3456,
    strictPort: true,
  },
  plugins: [
    viteRawStaticPlugin({ srcRoot, repoRoot }),
    viteManifestPlugin(),
    vitePageHeadPlugin(),
    viteStaticCopy({
      targets: [
        // templates/ stays at repo root; other assets live under src/
        { src: resolve(repoRoot, 'templates/**/*'), dest: '.' },
        { src: resolve(srcRoot, 'i18n/**/*'), dest: '.' },
        { src: resolve(srcRoot, 'config/**/*'), dest: '.' },
        { src: resolve(srcRoot, 'data/example.json'), dest: '.' },
        { src: resolve(srcRoot, 'data/example-avatar.svg'), dest: '.' },
        { src: resolve(srcRoot, 'lib/tex/export.tex.hbs'), dest: '.' },
        { src: resolve(srcRoot, 'images/favicon.svg'), dest: '.' },
        { src: resolve(srcRoot, 'images/logo.svg'), dest: '.' },
        { src: resolve(srcRoot, 'images/og.png'), dest: '.' },
        { src: resolve(srcRoot, 'images/og-en.png'), dest: '.' },
      ],
    }),
  ],
  build: {
    outDir: resolve(repoRoot, 'dist'),
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(srcRoot, 'index.html'),
        faq: resolve(srcRoot, 'faq.html'),
        terms: resolve(srcRoot, 'terms.html'),
        guide: resolve(srcRoot, 'create-template.html'),
        app: resolve(srcRoot, 'app.html'),
        preview: resolve(srcRoot, 'preview.html'),
      },
    },
  },
});
