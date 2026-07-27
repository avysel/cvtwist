/**
 * Site shell: navigation, footer, locale (URL/localStorage/browser),
 * theme toggle, and shared page mounting (mountShell).
 */
import { initTheme, toggleTheme } from './theme.js';
import { setTooltip } from './tooltip.js';
import { loadLocaleLabels } from './i18n.js';
import { LOCALE_IDS, TEMPLATE_URL_PARAM } from '../../lib/templates/templates.js';
import { pickLabel, setAriaLabel, setText } from './labels.js';

/** Injected by Vite from package.json (`vite.config.mjs` → define). */
const APP_VERSION = __APP_VERSION__;

const LOCALE_KEY = 'cv-generator-locale';
const SUPPORTED_LOCALES = new Set(['fr', 'en']);

/** First supported locale from navigator.languages, else fallback. */
export function detectBrowserLocale(fallback = 'fr') {
  const tags = navigator.languages?.length
    ? navigator.languages
    : [navigator.language].filter(Boolean);
  for (const tag of tags) {
    const lower = String(tag).toLowerCase();
    if (lower.startsWith('fr')) return 'fr';
    if (lower.startsWith('en')) return 'en';
  }
  return fallback;
}

export function getLocale(defaultLocale = 'fr') {
  const params = new URLSearchParams(location.search);
  const fromUrl = params.get('lang');
  if (SUPPORTED_LOCALES.has(fromUrl)) return fromUrl;
  const stored = localStorage.getItem(LOCALE_KEY);
  if (SUPPORTED_LOCALES.has(stored)) return stored;
  return detectBrowserLocale(defaultLocale);
}

const PAGE_IDS = {
  'index.html': 'generator',
  'app.html': 'generator',
  'create-template.html': 'guide',
  'faq.html': 'faq',
  'terms.html': 'terms',
};

export function getCurrentPage() {
  const fromBody = document.body?.dataset?.page;
  if (fromBody) return fromBody;

  const segment = location.pathname.split('/').filter(Boolean).pop() || 'index.html';
  if (PAGE_IDS[segment]) return PAGE_IDS[segment];

  const lower = segment.toLowerCase();
  if (lower === 'index.html' || lower === 'index') return 'generator';
  if (lower === 'app.html' || lower === 'app') return 'generator';
  if (lower.includes('create-template')) return 'guide';
  if (lower.includes('faq')) return 'faq';
  if (lower.includes('terms')) return 'terms';
  return 'generator';
}

function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function updateThemeToggle(btn, labels) {
  if (!btn) return;
  const t = labels || {};
  const isDark = getTheme() === 'dark';
  const iconEl = btn.querySelector('.theme-toggle__icon');
  const labelEl = btn.querySelector('.theme-toggle__label');
  if (iconEl) iconEl.textContent = isDark ? '☀' : '☾';
  setText(labelEl, isDark ? t.themeLight : t.themeDark);
  const title = isDark ? t.themeToggleLight : t.themeToggleDark;
  if (title) {
    setTooltip(btn, title);
    btn.setAttribute('aria-label', title);
  }
}

function populateLocaleSelect(select, current, tool = {}) {
  if (!select) return;
  const names = { fr: tool.localeNameFr, en: tool.localeNameEn };
  select.replaceChildren();
  for (const id of LOCALE_IDS) {
    const option = document.createElement('option');
    option.value = id;
    if (names[id]) option.textContent = names[id];
    option.selected = id === current;
    select.appendChild(option);
  }
}

function setActiveNavLink(page) {
  const links = {
    generator: document.getElementById('nav-generator'),
    faq: document.getElementById('nav-faq'),
  };
  for (const [id, el] of Object.entries(links)) {
    if (!el) continue;
    el.removeAttribute('aria-current');
    if (page === id) el.setAttribute('aria-current', 'page');
  }
}

function setActiveFooterLink(page) {
  const links = {
    generator: document.getElementById('footer-generator'),
    faq: document.getElementById('footer-faq'),
    terms: document.getElementById('footer-terms'),
  };
  for (const [id, el] of Object.entries(links)) {
    if (!el) continue;
    el.removeAttribute('aria-current');
    if (page === id) el.setAttribute('aria-current', 'page');
  }
}

function renderHeader() {
  return `
    <nav class="site-nav">
      <div class="site-nav__brand">
        <a href="index.html" class="site-nav__brand-link">
          <img src="/images/logo.svg" alt="" class="site-nav__logo" width="32" height="32" decoding="async">
          <span class="site-nav__brand-text">
            <span class="site-nav__title" id="nav-title"></span>
            <span class="site-nav__tagline" id="nav-tagline"></span>
          </span>
        </a>
      </div>
      <nav class="site-nav__pages">
        <a href="index.html#app" id="nav-generator"></a>
        <a href="faq.html" id="nav-faq"></a>
      </nav>
      <div class="site-nav__controls">
        <label for="locale-select" id="label-locale"></label>
        <select id="locale-select"></select>
        <button type="button" id="theme-toggle" class="theme-toggle secondary">
          <span class="theme-toggle__icon" aria-hidden="true"></span>
          <span class="theme-toggle__label"></span>
        </button>
      </div>
    </nav>
  `;
}

function renderFooter() {
  return `
    <footer class="site-footer">
      <div class="site-footer__meta">
        <p id="footer-tagline"></p>
        <p id="footer-tip" class="site-footer__tip"></p>
      </div>
      <nav class="site-footer__links">
        <a href="index.html#app" id="footer-generator"></a>
        <a href="faq.html" id="footer-faq"></a>
        <a href="terms.html" id="footer-terms"></a>
        <span class="site-footer__version">v${APP_VERSION}</span>
        <a id="product-hunt-badge" class="site-footer__ph" href="https://www.producthunt.com/products/cv-twist?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-cv-twist" target="_blank" rel="noopener noreferrer">
          <img id="product-hunt-badge-img" alt="" width="120" height="26" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1200354&amp;theme=light&amp;t=1785067161244">
        </a>
      </nav>
    </footer>
  `;
}

export function localeHref(path, locale) {
  const hashIndex = path.indexOf('#');
  const base = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : path.slice(hashIndex);
  const params = new URLSearchParams();
  if (locale !== 'fr') params.set('lang', locale);
  const template = new URLSearchParams(location.search).get(TEMPLATE_URL_PARAM);
  if (template) params.set(TEMPLATE_URL_PARAM, template);
  const qs = params.toString();
  return `${base}${qs ? `?${qs}` : ''}${hash}`;
}

function applyShellI18n(tool, siteConfig, locale) {
  const navTitle = document.getElementById('nav-title');
  const navTagline = document.getElementById('nav-tagline');
  const brandLink = document.querySelector('.site-nav__brand-link');
  const labelLocale = document.getElementById('label-locale');
  const footerTagline = document.getElementById('footer-tagline');
  const footerTip = document.getElementById('footer-tip');
  const navGenerator = document.getElementById('nav-generator');
  const navFaq = document.getElementById('nav-faq');
  const footerGenerator = document.getElementById('footer-generator');
  const footerFaq = document.getElementById('footer-faq');
  const footerTerms = document.getElementById('footer-terms');
  const themeToggleBtn = document.getElementById('theme-toggle');

  if (brandLink) brandLink.href = localeHref('index.html', locale);
  setText(navTitle, pickLabel(tool.navTitle, siteConfig.title));
  setText(navTagline, pickLabel(tool.navTagline, siteConfig.tagline));
  setText(labelLocale, tool.locale);
  if (footerTagline) footerTagline.textContent = tool.footerTagline || '';
  if (footerTip) footerTip.innerHTML = tool.footerTipHtml || '';
  if (navGenerator) {
    setText(navGenerator, pickLabel(tool.navGenerator, tool.footerGenerator));
    navGenerator.href = localeHref('index.html#app', locale);
  }
  if (navFaq) {
    setText(navFaq, pickLabel(tool.navFaq, tool.footerFaq));
    navFaq.href = localeHref('faq.html', locale);
  }
  if (footerGenerator) {
    setText(footerGenerator, pickLabel(tool.footerGenerator, tool.navTitle, siteConfig.title));
    footerGenerator.href = localeHref('index.html#app', locale);
  }
  if (footerFaq) {
    setText(footerFaq, tool.footerFaq);
    footerFaq.href = localeHref('faq.html', locale);
  }
  if (footerTerms) {
    setText(footerTerms, tool.footerTerms);
    footerTerms.href = localeHref('terms.html', locale);
  }
  setAriaLabel(document.querySelector('.site-nav'), tool.navMainLabel);
  setAriaLabel(document.querySelector('.site-nav__pages'), tool.navPagesLabel);
  setAriaLabel(document.querySelector('.site-footer__links'), tool.footerNavLabel);
  const phImg = document.getElementById('product-hunt-badge-img');
  if (phImg && tool.productHuntBadgeAlt) phImg.alt = tool.productHuntBadgeAlt;
  updateThemeToggle(themeToggleBtn, tool);
}

export async function mountShell({ siteConfig, onLocaleChange, initialLabels } = {}) {
  initTheme();

  const page = getCurrentPage();
  const locale = getLocale(siteConfig?.defaultLocale);

  const headerMount = document.getElementById('site-header');
  const footerMount = document.getElementById('site-footer');
  if (headerMount) headerMount.innerHTML = renderHeader();
  if (footerMount) footerMount.innerHTML = renderFooter();

  const localeSelect = document.getElementById('locale-select');
  const themeToggleBtn = document.getElementById('theme-toggle');

  populateLocaleSelect(localeSelect, locale);
  setActiveNavLink(page);
  setActiveFooterLink(page);

  let toolLabels = {};

  async function loadShellI18n(newLocale, prefetched) {
    const labels = prefetched ?? await loadLocaleLabels(newLocale);
    toolLabels = labels.tool || {};
    document.documentElement.lang = newLocale;
    localStorage.setItem(LOCALE_KEY, newLocale);
    populateLocaleSelect(localeSelect, newLocale, toolLabels);
    applyShellI18n(toolLabels, siteConfig, newLocale);
    setActiveNavLink(getCurrentPage());
    setActiveFooterLink(getCurrentPage());
    return labels;
  }

  localeSelect?.addEventListener('change', () => {
    const next = localeSelect.value;
    const url = new URL(location.href);
    url.searchParams.set('lang', next);
    history.replaceState(null, '', url);
    loadShellI18n(next)
      .then(() => onLocaleChange?.(next))
      .catch((error) => {
        console.error(error);
      });
  });

  themeToggleBtn?.addEventListener('click', () => {
    toggleTheme();
    updateThemeToggle(themeToggleBtn, toolLabels);
  });

  await loadShellI18n(locale, initialLabels);

  return {
    page,
    locale,
    localeSelect,
    getToolLabels: () => toolLabels,
    loadShellI18n,
  };
}
