import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const PUBLIC_PAGES = [
  { path: '', changefreq: 'weekly', priority: '1.0' },
  { path: 'faq.html', changefreq: 'monthly', priority: '0.8' },
  { path: 'terms.html', changefreq: 'yearly', priority: '0.5' },
  { path: 'create-template.html', changefreq: 'monthly', priority: '0.7' },
  { path: 'linkedin-import.html', changefreq: 'monthly', priority: '0.7' },
];

export const SEO_HTML_PAGES = [
  { file: 'index.html', path: '' },
  { file: 'faq.html', path: 'faq.html' },
  { file: 'terms.html', path: 'terms.html' },
  { file: 'create-template.html', path: 'create-template.html' },
  { file: 'linkedin-import.html', path: 'linkedin-import.html' },
];

function pageCanonicalUrl(base, pagePath, locale) {
  const href = pagePath ? `${base}/${pagePath}` : `${base}/`;
  const url = new URL(href);
  if (locale === 'en') url.searchParams.set('lang', 'en');
  return url.toString();
}

export function seoLinkTags(base, pagePath) {
  const fr = pageCanonicalUrl(base, pagePath, 'fr');
  const en = pageCanonicalUrl(base, pagePath, 'en');
  return [
    `<link rel="canonical" href="${fr}">`,
    `<link rel="alternate" hreflang="fr" href="${fr}">`,
    `<link rel="alternate" hreflang="en" href="${en}">`,
    `<link rel="alternate" hreflang="x-default" href="${fr}">`,
    `<meta property="og:url" content="${fr}">`,
  ].join('\n    ');
}

function stripSeoLinkTags(html) {
  return html
    .replace(/\s*<link rel="canonical"[^>]*>/g, '')
    .replace(/\s*<link rel="alternate" hreflang="[^"]*"[^>]*>/g, '')
    .replace(/\s*<meta property="og:url"[^>]*>/g, '');
}

export async function injectSeoLinksIntoHtml(targetDir, siteConfig) {
  const base = (siteConfig.siteUrl || '').replace(/\/$/, '');
  if (!base) return;

  for (const { file, path } of SEO_HTML_PAGES) {
    const filePath = join(targetDir, file);
    let html = await readFile(filePath, 'utf8');
    html = stripSeoLinkTags(html);
    html = html.replace(
      /(<link rel="icon" href="public\/favicon\.svg"[^>]*>)/,
      `$1\n    ${seoLinkTags(base, path)}`,
    );
    await writeFile(filePath, html, 'utf8');
  }
}

export async function generateSeoFiles(rootDir, distDir) {
  const siteConfig = JSON.parse(
    await readFile(join(rootDir, 'config/site.json'), 'utf8'),
  );
  await injectSeoLinksIntoHtml(distDir, siteConfig);
  const base = (siteConfig.siteUrl || '').replace(/\/$/, '');

  const robots = `${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}User-agent: *
Allow: /

Disallow: /app.html
Disallow: /preview.html
`;

  await writeFile(join(distDir, 'robots.txt'), robots, 'utf8');

  if (!base) {
    await writeFile(
      join(distDir, 'sitemap.xml'),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n',
      'utf8',
    );
    return;
  }

  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = PUBLIC_PAGES.map(({ path, changefreq, priority }) => {
    const loc = path ? `${base}/${path}` : `${base}/`;
    return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  }).join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;

  await writeFile(join(distDir, 'sitemap.xml'), sitemap, 'utf8');
}
