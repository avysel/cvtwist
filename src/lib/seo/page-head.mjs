import { seoLinkTags } from './seo.mjs';
import { isLocalAnalyticsHost } from '../analytics/analytics.js';

export const COMMON_HEAD_MARKER = '<!-- cv-common-head -->';
export const SEO_HEAD_MARKER = '<!-- cv-seo-head -->';

export function themeInlineScript() {
  return `<script>
        (function () {
            var theme = localStorage.getItem('cv-generator-theme');
            document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
        })();
    </script>`;
}

/**
 * `page_title` is pinned to a static value so GA never reads `document.title`,
 * which carries the resume owner's name while printing.
 */
export function gtagHeadSnippet(measurementId, pageTitle = '') {
  const id = (measurementId || '').trim();
  if (!id) return '';
  const safeId = id.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const safeTitle = JSON.stringify(String(pageTitle)).replace(/</g, '\\u003c');
  return `<!-- Google tag (gtag.js) -->
    <script>
      (function () {
        if ((${isLocalAnalyticsHost.toString()})(location.hostname)) return;
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        gtag('js', new Date());
        gtag('set', { page_title: ${safeTitle} });
        gtag('config', '${safeId}');
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=${safeId}';
        document.head.appendChild(s);
      })();
    </script>`;
}

function staticPageTitle(html, siteConfig) {
  const match = /<title>([^<]*)<\/title>/i.exec(html);
  return match?.[1].trim() || siteConfig?.title || '';
}

export function commonHeadFragment(siteConfig, pageTitle = siteConfig?.title) {
  const parts = [gtagHeadSnippet(siteConfig?.googleAnalyticsId, pageTitle), themeInlineScript()]
    .filter(Boolean);
  if (!parts.length) return '';
  return parts.map((part) => `    ${part}`).join('\n');
}

function stripGtagSnippet(html) {
  return html.replace(
    /\s*<!-- Google tag \(gtag\.js\) -->\s*<script>[\s\S]*?<\/script>/,
    '\n',
  );
}

function stripThemeInlineScript(html) {
  return html.replace(
    /\s*<script>\s*\(function \(\) \{\s*var theme = localStorage\.getItem\('cv-generator-theme'\);[\s\S]*?\}\)\(\);\s*<\/script>/,
    '\n',
  );
}

function stripSeoLinkTags(html) {
  return html
    .replace(/\s*<link rel="canonical"[^>]*>/g, '')
    .replace(/\s*<link rel="alternate" hreflang="[^"]*"[^>]*>/g, '')
    .replace(/\s*<meta property="og:[^"]*"[^>]*>/g, '')
    .replace(/\s*<meta name="twitter:[^"]*"[^>]*>/g, '');
}

export function injectCommonHead(html, siteConfig) {
  let out = stripGtagSnippet(stripThemeInlineScript(html));
  const fragment = commonHeadFragment(siteConfig, staticPageTitle(out, siteConfig));
  if (out.includes(COMMON_HEAD_MARKER)) {
    out = out.replace(
      COMMON_HEAD_MARKER,
      fragment ? `${fragment}\n    ${COMMON_HEAD_MARKER}` : COMMON_HEAD_MARKER,
    );
    return out;
  }
  if (!fragment) return out;
  return out.replace(/(<meta charset="UTF-8">)/, `$1\n${fragment}`);
}

function injectSeoHead(html, pagePath, siteConfig) {
  let out = stripSeoLinkTags(html);
  const base = (siteConfig?.siteUrl || '').replace(/\/$/, '');
  const seoTags = base ? seoLinkTags(base, pagePath) : '';
  if (out.includes(SEO_HEAD_MARKER)) {
    out = out.replace(
      SEO_HEAD_MARKER,
      seoTags ? `    ${seoTags}\n    ${SEO_HEAD_MARKER}` : SEO_HEAD_MARKER,
    );
    return out;
  }
  if (!seoTags) return out;
  return out.replace(
    /(<link rel="icon" href="\/images\/favicon\.svg"[^>]*>)/,
    `$1\n    ${seoTags}`,
  );
}

export function processHtmlHead(html, { siteConfig, pagePath }) {
  return injectSeoHead(injectCommonHead(html, siteConfig), pagePath, siteConfig);
}
