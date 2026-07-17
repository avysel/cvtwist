import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { processHtmlHead, injectCommonHead, COMMON_HEAD_MARKER } from '../seo/page-head.mjs';
import { injectStaticFr } from '../seo/inject-static-fr.mjs';
import { SEO_HTML_PAGES } from '../seo/seo.mjs';

const rootDir = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

const seoPageByFile = Object.fromEntries(
  SEO_HTML_PAGES.map(({ file, path }) => [file, path]),
);

function loadSiteConfig() {
  return JSON.parse(readFileSync(join(rootDir, 'config/site.json'), 'utf8'));
}

function loadJson(path) {
  return JSON.parse(readFileSync(join(rootDir, path), 'utf8'));
}

function staticFrForFile(file) {
  const siteConfig = loadSiteConfig();
  const locale = loadJson('i18n/fr.json');
  const seoEntry = SEO_HTML_PAGES.find((entry) => entry.file === file);
  const pagePath = seoEntry?.path ?? '';
  if (file === 'index.html') {
    return { page: 'index', pagePath, tool: locale.tool, siteConfig };
  }
  if (file === 'faq.html') {
    return { page: 'faq', pagePath, content: loadJson('i18n/faq-fr.json'), siteConfig };
  }
  if (file === 'terms.html') {
    return { page: 'terms', pagePath, content: loadJson('i18n/terms-fr.json'), siteConfig };
  }
  return null;
}

/** Vite plugin: inject gtag, theme bootstrap, SEO tags, and FR static copy at dev + build. */
export function vitePageHeadPlugin() {
  const siteConfig = loadSiteConfig();

  return {
    name: 'cv-page-head',
    transformIndexHtml(html, ctx) {
      const file = basename(ctx.filename || ctx.path || '');
      const pagePath = seoPageByFile[file];
      let out = html;
      if (pagePath !== undefined) {
        out = processHtmlHead(out, { siteConfig, pagePath });
      } else if (out.includes(COMMON_HEAD_MARKER)) {
        out = injectCommonHead(out, siteConfig);
      }
      const fr = staticFrForFile(file);
      if (fr) {
        out = injectStaticFr(out, fr);
      }
      return out;
    },
  };
}
