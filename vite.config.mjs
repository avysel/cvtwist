import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { vitePageHeadPlugin } from './lib/vite-page-head-plugin.mjs';
import { viteManifestPlugin } from './lib/vite-manifest-plugin.mjs';
import { viteRawStaticPlugin } from './lib/vite-raw-static-plugin.mjs';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: rootDir,
  publicDir: false,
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
        { src: 'data/example.json', dest: 'data' },
        { src: 'lib/export.tex.hbs', dest: 'lib' },
        { src: 'client/favicon.svg', dest: 'client' },
        { src: 'client/logo.svg', dest: 'client' },
        { src: 'client/og.svg', dest: 'client' },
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
