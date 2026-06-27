import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { processHtmlHead, injectCommonHead, COMMON_HEAD_MARKER } from './page-head.mjs';
import { SEO_HTML_PAGES } from './seo.mjs';

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));

const seoPageByFile = Object.fromEntries(
  SEO_HTML_PAGES.map(({ file, path }) => [file, path]),
);

function loadSiteConfig() {
  return JSON.parse(readFileSync(join(rootDir, 'config/site.json'), 'utf8'));
}

/** Vite plugin: inject gtag, theme bootstrap, and SEO tags at dev + build time. */
export function vitePageHeadPlugin() {
  const siteConfig = loadSiteConfig();

  return {
    name: 'cv-page-head',
    transformIndexHtml(html, ctx) {
      const file = basename(ctx.filename || ctx.path || '');
      const pagePath = seoPageByFile[file];
      if (pagePath !== undefined) {
        return processHtmlHead(html, { siteConfig, pagePath });
      }
      if (html.includes(COMMON_HEAD_MARKER)) {
        return injectCommonHead(html, siteConfig);
      }
      return html;
    },
  };
}
