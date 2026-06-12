import { initTheme, toggleTheme } from './theme.js';
import { setTooltip } from './tooltip.js';
import { LOCALES } from '../lib/templates.js';

const LOCALE_KEY = 'cv-generator-locale';

export function getLocale(defaultLocale = 'fr') {
  const params = new URLSearchParams(location.search);
  const fromUrl = params.get('lang');
  if (fromUrl === 'fr' || fromUrl === 'en') return fromUrl;
  const stored = localStorage.getItem(LOCALE_KEY);
  if (stored === 'fr' || stored === 'en') return stored;
  return defaultLocale;
}

const PAGE_IDS = {
  'index.html': 'generator',
  'app.html': 'generator',
  'linkedin-import.html': 'linkedin',
  'create-template.html': 'guide',
  'faq.html': 'faq',
};

export function getCurrentPage() {
  const fromBody = document.body?.dataset?.page;
  if (fromBody) return fromBody;

  const segment = location.pathname.split('/').filter(Boolean).pop() || 'index.html';
  if (PAGE_IDS[segment]) return PAGE_IDS[segment];

  const lower = segment.toLowerCase();
  if (lower === 'index.html' || lower === 'index') return 'generator';
  if (lower === 'app.html' || lower === 'app') return 'generator';
  if (lower.includes('linkedin-import')) return 'linkedin';
  if (lower.includes('create-template')) return 'guide';
  if (lower.includes('faq')) return 'faq';
  return 'generator';
}

function getTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function updateThemeToggle(btn, labels) {
  if (!btn) return;
  const isDark = getTheme() === 'dark';
  const iconEl = btn.querySelector('.theme-toggle__icon');
  const labelEl = btn.querySelector('.theme-toggle__label');
  if (iconEl) iconEl.textContent = isDark ? '☀' : '☾';
  if (labelEl) {
    labelEl.textContent = isDark
      ? (labels.themeLight || 'Light')
      : (labels.themeDark || 'Dark');
  }
  const title = isDark
    ? (labels.themeToggleLight || 'Switch to light mode')
    : (labels.themeToggleDark || 'Switch to dark mode');
  setTooltip(btn, title);
  btn.setAttribute('aria-label', title);
}

function populateLocaleSelect(select, current) {
  if (!select) return;
  select.replaceChildren();
  for (const locale of LOCALES) {
    const option = document.createElement('option');
    option.value = locale.id;
    option.textContent = locale.name;
    option.selected = locale.id === current;
    select.appendChild(option);
  }
}

function setActiveNavLink(page) {
  const links = {
    generator: document.getElementById('nav-generator'),
    linkedin: document.getElementById('nav-linkedin'),
    guide: document.getElementById('nav-guide'),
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
    linkedin: document.getElementById('footer-linkedin'),
    guide: document.getElementById('footer-create-template'),
    faq: document.getElementById('footer-faq'),
  };
  for (const [id, el] of Object.entries(links)) {
    if (!el) continue;
    el.removeAttribute('aria-current');
    if (page === id) el.setAttribute('aria-current', 'page');
  }
}

function renderHeader() {
  return `
    <nav class="site-nav" aria-label="Main">
      <div class="site-nav__brand">
        <a href="index.html" class="site-nav__brand-link">
          <img src="public/favicon.svg" alt="" class="site-nav__logo" width="32" height="32" decoding="async">
          <span class="site-nav__brand-text">
            <span class="site-nav__title" id="nav-title"></span>
            <span class="site-nav__tagline" id="nav-tagline"></span>
          </span>
        </a>
      </div>
      <nav class="site-nav__pages" aria-label="Pages">
        <a href="index.html#app" id="nav-generator"></a>
        <a href="linkedin-import.html" id="nav-linkedin"></a>
        <a href="create-template.html" id="nav-guide"></a>
        <a href="faq.html" id="nav-faq"></a>
      </nav>
      <div class="site-nav__controls">
        <label for="locale-select" id="label-locale"></label>
        <select id="locale-select"></select>
        <button type="button" id="theme-toggle" class="theme-toggle secondary" aria-label="Switch theme">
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
      <p id="footer-tagline"></p>
      <nav class="site-footer__links" aria-label="Footer">
        <a href="index.html#app" id="footer-generator"></a>
        <a href="linkedin-import.html" id="footer-linkedin"></a>
        <a href="create-template.html" id="footer-create-template"></a>
        <a href="faq.html" id="footer-faq"></a>
      </nav>
    </footer>
  `;
}

export function localeHref(path, locale) {
  const hashIndex = path.indexOf('#');
  const base = hashIndex === -1 ? path : path.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : path.slice(hashIndex);
  if (locale === 'fr') return `${base}${hash}`;
  return `${base}?lang=${locale}${hash}`;
}

function applyShellI18n(tool, siteConfig, locale) {
  const navTitle = document.getElementById('nav-title');
  const navTagline = document.getElementById('nav-tagline');
  const brandLink = document.querySelector('.site-nav__brand-link');
  const labelLocale = document.getElementById('label-locale');
  const footerTagline = document.getElementById('footer-tagline');
  const navGenerator = document.getElementById('nav-generator');
  const navLinkedin = document.getElementById('nav-linkedin');
  const navGuide = document.getElementById('nav-guide');
  const navFaq = document.getElementById('nav-faq');
  const footerGenerator = document.getElementById('footer-generator');
  const footerLinkedin = document.getElementById('footer-linkedin');
  const footerCreateTemplate = document.getElementById('footer-create-template');
  const footerFaq = document.getElementById('footer-faq');
  const themeToggleBtn = document.getElementById('theme-toggle');

  if (brandLink) brandLink.href = localeHref('index.html', locale);
  if (navTitle) navTitle.textContent = tool.navTitle || siteConfig.title;
  if (navTagline) navTagline.textContent = tool.navTagline || siteConfig.tagline;
  if (labelLocale) labelLocale.textContent = tool.locale || 'Language';
  if (footerTagline) footerTagline.textContent = tool.footerTagline || '';
  if (navGenerator) {
    navGenerator.textContent = tool.navGenerator || tool.footerGenerator || 'Generator';
    navGenerator.href = localeHref('index.html#app', locale);
  }
  if (navLinkedin) {
    navLinkedin.textContent = tool.navLinkedIn || 'LinkedIn';
    navLinkedin.href = localeHref('linkedin-import.html', locale);
  }
  if (navGuide) {
    navGuide.textContent = tool.navCreateTemplate || tool.footerCreateTemplate || 'Create a template';
    navGuide.href = localeHref('create-template.html', locale);
  }
  if (navFaq) {
    navFaq.textContent = tool.navFaq || tool.footerFaq || 'FAQ';
    navFaq.href = localeHref('faq.html', locale);
  }
  if (footerGenerator) {
    footerGenerator.textContent = tool.footerGenerator || tool.navTitle || siteConfig.title;
    footerGenerator.href = localeHref('index.html#app', locale);
  }
  if (footerLinkedin) {
    footerLinkedin.textContent = tool.footerLinkedIn || tool.navLinkedIn || 'LinkedIn';
    footerLinkedin.href = localeHref('linkedin-import.html', locale);
  }
  if (footerCreateTemplate) {
    footerCreateTemplate.textContent = tool.footerCreateTemplate || 'Create a template';
    footerCreateTemplate.href = localeHref('create-template.html', locale);
  }
  if (footerFaq) {
    footerFaq.textContent = tool.footerFaq || 'FAQ';
    footerFaq.href = localeHref('faq.html', locale);
  }
  updateThemeToggle(themeToggleBtn, tool);
}

export async function mountShell({ siteConfig, onLocaleChange }) {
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

  async function loadShellI18n(newLocale) {
    const res = await fetch(`i18n/${newLocale}.json`);
    if (!res.ok) throw new Error(`Locale not found: ${newLocale}`);
    const labels = await res.json();
    toolLabels = labels.tool || {};
    document.documentElement.lang = newLocale;
    localStorage.setItem(LOCALE_KEY, newLocale);
    localeSelect.value = newLocale;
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

  await loadShellI18n(locale);

  return {
    page,
    locale,
    localeSelect,
    getToolLabels: () => toolLabels,
    loadShellI18n,
  };
}
