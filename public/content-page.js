/**
 * Shared init for static content pages (FAQ, guide, terms, LinkedIn import):
 * shell, SEO, locale, and localized HTML rendering.
 */
import { mountShell } from './shell.js';
import { loadSiteConfig } from './generator.js';
import { applySeo, injectFaqJsonLd } from './seo.js';
import { interpolateLegal } from '../lib/legal.js';

const PAGE_BY_BODY = {
  faq: 'faq',
  guide: 'guide',
  linkedin: 'linkedin',
  terms: 'terms',
};

export async function initContentPage({ i18nKey, elementId }) {
  async function loadContent(locale) {
    const res = await fetch(`i18n/${i18nKey}-${locale}.json`);
    if (!res.ok) throw new Error(`Content not found: ${i18nKey}-${locale}`);
    return res.json();
  }

  async function applyContent(locale) {
    const data = await loadContent(locale);
    const el = document.getElementById(elementId);
    if (el) {
      const html = i18nKey === 'terms'
        ? interpolateLegal(data.html, siteConfig)
        : data.html;
      el.innerHTML = html;
    }

    const page = PAGE_BY_BODY[document.body.dataset.page] || i18nKey;
    applySeo({
      siteConfig,
      page,
      locale,
      title: data.pageTitle,
      description: data.seoDescription || data.pageTitle,
    });

    if (i18nKey === 'faq') {
      injectFaqJsonLd(data.faqJsonLd);
    }
  }

  function showError(error) {
    const el = document.getElementById('error');
    if (!el) return;
    el.textContent = error.message || String(error);
    el.classList.add('visible');
  }

  const siteConfig = await loadSiteConfig();
  const shell = await mountShell({
    siteConfig,
    onLocaleChange: (locale) => applyContent(locale).catch(showError),
  });
  await applyContent(shell.locale);
}
