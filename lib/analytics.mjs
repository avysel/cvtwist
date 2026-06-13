import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SEO_HTML_PAGES } from './seo.mjs';

const GTAG_MARKER = '<!-- Google tag (gtag.js) -->';

export function gtagHeadSnippet(measurementId) {
  const id = (measurementId || '').trim();
  if (!id) return '';
  return `${GTAG_MARKER}
    <script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${id}');
    </script>`;
}

function stripGtagSnippet(html) {
  return html.replace(
    /\s*<!-- Google tag \(gtag\.js\) -->[\s\S]*?<\/script>\s*(?=<meta|<link|<title)/,
    '\n',
  );
}

export async function injectAnalyticsIntoHtml(targetDir, siteConfig) {
  const snippet = gtagHeadSnippet(siteConfig.googleAnalyticsId);
  if (!snippet) return;

  for (const { file } of SEO_HTML_PAGES) {
    const filePath = join(targetDir, file);
    let html = await readFile(filePath, 'utf8');
    html = stripGtagSnippet(html);
    html = html.replace(
      /(<meta charset="UTF-8">)/,
      `$1\n    ${snippet}`,
    );
    await writeFile(filePath, html, 'utf8');
  }
}
