/**
 * Client-side SEO metadata: canonical, hreflang, Open Graph, page title,
 * and FAQ JSON-LD.
 */
import { setAnalyticsPageTitle } from '../../lib/analytics/analytics.js';

const PAGE_PATHS = {
  generator: '',
  faq: 'faq.html',
  guide: 'create-template.html',
  terms: 'terms.html',
};

function siteBase(siteConfig) {
  const configured = siteConfig?.siteUrl?.replace(/\/$/, '');
  if (configured) return configured;
  if (typeof location === 'undefined') return '';
  return location.origin + location.pathname.replace(/[^/]+$/, '').replace(/\/$/, '');
}

function pageUrl(base, pagePath, locale) {
  const url = pagePath
    ? new URL(pagePath, `${base}/`)
    : new URL(`${base}/`);
  if (locale === 'en') url.searchParams.set('lang', 'en');
  else url.searchParams.delete('lang');
  return url.toString();
}

function upsertMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel, href, hreflang) {
  if (!href) return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/** Update canonical, hreflang and Open Graph tags for the current page. */
export function applySeo({ siteConfig, page, locale, title, description }) {
  const pagePath = PAGE_PATHS[page] || PAGE_PATHS.generator;
  const base = siteBase(siteConfig);
  if (!base) return;

  const canonical = pageUrl(base, pagePath, locale === 'en' ? 'en' : 'fr');
  const frUrl = pageUrl(base, pagePath, 'fr');
  const enUrl = pageUrl(base, pagePath, 'en');
  const ogImageFile = locale === 'en' ? 'og-en.png' : 'og.png';
  const imageUrl = new URL(`/images/${ogImageFile}`, `${base}/`).toString();

  if (title) {
    document.title = title;
    setAnalyticsPageTitle(title);
  }
  if (description) upsertMeta('name', 'description', description);

  upsertLink('canonical', canonical);
  upsertLink('alternate', frUrl, 'fr');
  upsertLink('alternate', enUrl, 'en');
  upsertLink('alternate', frUrl, 'x-default');

  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:site_name', siteConfig?.title ?? '');
  if (title) upsertMeta('property', 'og:title', title);
  if (description) upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonical);
  upsertMeta('property', 'og:image', imageUrl);
  upsertMeta('property', 'og:image:type', 'image/png');
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');
  upsertMeta('property', 'og:locale', locale === 'en' ? 'en_US' : 'fr_FR');

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  if (title) upsertMeta('name', 'twitter:title', title);
  if (description) upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', imageUrl);
}

export function injectFaqJsonLd(items) {
  if (!Array.isArray(items) || !items.length) return;
  const id = 'faq-json-ld';
  document.getElementById(id)?.remove();
  const script = document.createElement('script');
  script.id = id;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer,
      },
    })),
  });
  document.head.appendChild(script);
}
