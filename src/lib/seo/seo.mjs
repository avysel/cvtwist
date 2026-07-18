import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const PUBLIC_PAGES = [
  { path: '', changefreq: 'weekly', priority: '1.0' },
  { path: 'faq.html', changefreq: 'monthly', priority: '0.8' },
  { path: 'terms.html', changefreq: 'yearly', priority: '0.5' },
];

export const SEO_HTML_PAGES = [
  { file: 'index.html', path: '' },
  { file: 'faq.html', path: 'faq.html' },
  { file: 'terms.html', path: 'terms.html' },
];

function pageCanonicalUrl(base, pagePath, locale) {
  const href = pagePath ? `${base}/${pagePath}` : `${base}/`;
  const url = new URL(href);
  if (locale === 'en') url.searchParams.set('lang', 'en');
  return url.toString();
}

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function ogImageUrl(base, locale = 'fr') {
  const file = locale === 'en' ? 'og-en.png' : 'og.png';
  return `${base.replace(/\/$/, '')}/images/${file}`;
}

/** Open Graph + Twitter Card tags for static HTML (default locale FR). */
export function socialMetaTags({ title, description, pagePath, siteConfig }) {
  const base = (siteConfig?.siteUrl || '').replace(/\/$/, '');
  if (!base || !title) return '';

  const url = pageCanonicalUrl(base, pagePath || '', 'fr');
  const imageUrl = ogImageUrl(base);
  const siteName = siteConfig?.title || '';

  return [
    `<meta property="og:type" content="website">`,
    siteName ? `<meta property="og:site_name" content="${escapeAttr(siteName)}">` : '',
    `<meta property="og:title" content="${escapeAttr(title)}">`,
    description ? `<meta property="og:description" content="${escapeAttr(description)}">` : '',
    `<meta property="og:url" content="${escapeAttr(url)}">`,
    `<meta property="og:image" content="${escapeAttr(imageUrl)}">`,
    `<meta property="og:image:type" content="image/png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:locale" content="fr_FR">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeAttr(title)}">`,
    description ? `<meta name="twitter:description" content="${escapeAttr(description)}">` : '',
    `<meta name="twitter:image" content="${escapeAttr(imageUrl)}">`,
  ]
    .filter(Boolean)
    .join('\n    ');
}

export function seoLinkTags(base, pagePath) {
  const fr = pageCanonicalUrl(base, pagePath, 'fr');
  const en = pageCanonicalUrl(base, pagePath, 'en');
  return [
    `<link rel="canonical" href="${fr}">`,
    `<link rel="alternate" hreflang="fr" href="${fr}">`,
    `<link rel="alternate" hreflang="en" href="${en}">`,
    `<link rel="alternate" hreflang="x-default" href="${fr}">`,
  ].join('\n    ');
}

export async function generateSeoFiles(rootDir, distDir) {
  const siteConfig = JSON.parse(
    await readFile(join(rootDir, 'config/site.json'), 'utf8'),
  );
  const base = (siteConfig.siteUrl || '').replace(/\/$/, '');

  const robots = `${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}User-agent: *
Allow: /

Disallow: /app.html
Disallow: /preview.html
Disallow: /create-template.html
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
