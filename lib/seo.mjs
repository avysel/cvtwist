import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const PUBLIC_PAGES = [
  { path: '', changefreq: 'weekly', priority: '1.0' },
  { path: 'faq.html', changefreq: 'monthly', priority: '0.8' },
  { path: 'create-template.html', changefreq: 'monthly', priority: '0.7' },
  { path: 'linkedin-import.html', changefreq: 'monthly', priority: '0.7' },
];

export async function generateSeoFiles(rootDir, distDir) {
  const siteConfig = JSON.parse(
    await readFile(join(rootDir, 'config/site.json'), 'utf8'),
  );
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
