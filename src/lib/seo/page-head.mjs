import { seoLinkTags } from './seo.mjs';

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

/** Skip GA on local / LAN hosts (dev, preview, home network, sslip.io). */
function isLocalAnalyticsHostJs() {
  return `var h = location.hostname; if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h === 'sslip.io' || h.endsWith('.sslip.io') || /^192\\.168\\.\\d{1,3}\\.\\d{1,3}$/.test(h)) return;`;
}

export function gtagHeadSnippet(measurementId) {
  const id = (measurementId || '').trim();
  if (!id) return '';
  const safeId = id.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `<!-- Google tag (gtag.js) -->
    <script>
      (function () {
        ${isLocalAnalyticsHostJs()}
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        window.gtag = gtag;
        gtag('js', new Date());
        gtag('config', '${safeId}');
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=${safeId}';
        document.head.appendChild(s);
      })();
    </script>`;
}

export function commonHeadFragment(siteConfig) {
  const parts = [gtagHeadSnippet(siteConfig?.googleAnalyticsId), themeInlineScript()]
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
  const fragment = commonHeadFragment(siteConfig);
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
