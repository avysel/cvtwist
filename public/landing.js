import { localeHref } from './shell.js';
import { applySeo } from './seo.js';

const FOCUS_KEY = 'cv-generator-app-focus';

let focusLabels = null;

export function updateAppFocusToggle(labels) {
  if (labels) focusLabels = labels;
  const btn = document.getElementById('app-focus-toggle');
  const barLabel = document.getElementById('app-focus-label');
  if (!btn || document.body.dataset.page !== 'generator') return;

  const t = (labels || focusLabels)?.tool || {};
  if (barLabel) {
    barLabel.textContent = t.appFocusBarLabel || 'Editor';
  }
  const inFocus = document.body.classList.contains('app-focus');
  btn.setAttribute('aria-pressed', inFocus ? 'true' : 'false');
  btn.textContent = inFocus
    ? (t.appFocusExit || 'Back to site')
    : (t.appFocusEnter || 'Full screen');
  btn.setAttribute(
    'aria-label',
    inFocus
      ? (t.appFocusExitLabel || t.appFocusExit || 'Leave full screen and return to site')
      : (t.appFocusEnterLabel || t.appFocusEnter || 'Open editor in full screen'),
  );
}

export function applyLandingI18n(labels, locale, siteConfig = {}) {
  const t = labels.tool || {};
  const jsonResumeHomeUrl = siteConfig.links?.jsonResumeHome || 'https://jsonresume.org/';

  const heroTitle = document.getElementById('hero-title');
  if (heroTitle) heroTitle.textContent = t.heroTitle || 'Free resume generator';

  const heroLead = document.getElementById('hero-lead');
  if (heroLead) {
    const before = t.heroLeadBefore
      || 'Enter, preview and export to PDF. Compatible with the ';
    const name = t.heroFormatName || 'JSON Resume';
    const after = t.heroLeadAfter || '';
    const linkLabel = t.heroFormatLinkLabel || '';
    const linkAttrs = linkLabel ? ` aria-label="${linkLabel}"` : '';
    heroLead.innerHTML = `${before}<a class="hero-format-name" href="${jsonResumeHomeUrl}" target="_blank" rel="noopener noreferrer"${linkAttrs}><strong>${name}</strong></a>${after}`;
  }

  const heroBenefits = document.getElementById('hero-benefits');
  if (heroBenefits) {
    const benefits = Array.isArray(t.heroBenefits) ? t.heroBenefits : [];
    const existing = [...heroBenefits.querySelectorAll('li')];
    benefits.forEach((item, index) => {
      const label = typeof item === 'string' ? item : (item.title || '');
      let li = existing[index];
      if (!li) {
        li = document.createElement('li');
        li.className = 'hero-benefits__pill';
        heroBenefits.appendChild(li);
      }
      li.textContent = label;
    });
    while (existing.length > benefits.length) {
      existing.pop()?.remove();
    }
    if (t.heroBenefitsLabel) {
      heroBenefits.setAttribute('aria-label', t.heroBenefitsLabel);
    }
  }

  const cta = document.getElementById('hero-cta');
  if (cta) cta.textContent = t.heroCta || 'Create my resume';

  const ctaSecondary = document.getElementById('hero-cta-secondary');
  if (ctaSecondary) {
    ctaSecondary.textContent = t.heroCtaSecondary || 'Learn more';
    ctaSecondary.href = localeHref('faq.html', locale);
  }

  updateAppFocusToggle(labels);

  applySeo({
    siteConfig,
    page: 'generator',
    locale,
    title: t.homePageTitle || t.pageTitle || t.navTitle || 'CV Generator',
    description: t.seoDescription || t.heroLeadBefore,
  });
}

function syncUrlFocus(inFocus) {
  const url = new URL(location.href);
  if (inFocus) {
    url.hash = 'app';
  } else {
    url.hash = '';
    url.searchParams.delete('focus');
  }
  history.replaceState(null, '', url);
}

export function initPageChrome() {
  const intro = document.getElementById('intro');
  const app = document.getElementById('app');
  const cta = document.getElementById('hero-cta');
  const footer = document.getElementById('site-footer');
  const focusToggle = document.getElementById('app-focus-toggle');

  function enterAppFocus({ scroll = true } = {}) {
    document.body.classList.add('app-focus');
    sessionStorage.setItem(FOCUS_KEY, '1');
    if (intro) intro.setAttribute('aria-hidden', 'true');
    if (footer) footer.hidden = true;
    syncUrlFocus(true);
    updateAppFocusToggle();
    if (scroll && app) {
      app.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function exitAppFocus({ scroll = true } = {}) {
    document.body.classList.remove('app-focus');
    sessionStorage.removeItem(FOCUS_KEY);
    if (intro) intro.removeAttribute('aria-hidden');
    if (footer) footer.hidden = false;
    syncUrlFocus(false);
    updateAppFocusToggle();
    if (scroll && intro) {
      intro.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  cta?.addEventListener('click', () => enterAppFocus());

  focusToggle?.addEventListener('click', () => {
    if (document.body.classList.contains('app-focus')) {
      exitAppFocus();
    } else {
      enterAppFocus();
    }
  });

  document.addEventListener('click', (event) => {
    const brand = event.target.closest('.site-nav__brand-link');
    if (brand && document.body.dataset.page === 'generator') {
      event.preventDefault();
      if (document.body.classList.contains('app-focus')) {
        exitAppFocus();
      } else {
        intro?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const link = event.target.closest('#nav-generator, #footer-generator');
    if (!link || link.tagName !== 'A') return;
    const href = link.getAttribute('href') || '';
    if (!href.includes('#app')) return;
    event.preventDefault();
    enterAppFocus();
  });

  const params = new URLSearchParams(location.search);
  const shouldFocus = params.get('import') === '1'
    || params.get('focus') === '1'
    || sessionStorage.getItem(FOCUS_KEY) === '1'
    || location.hash === '#app';

  if (shouldFocus) {
    requestAnimationFrame(() => {
      enterAppFocus({ scroll: location.hash === '#app' || params.get('import') === '1' });
    });
  } else {
    updateAppFocusToggle();
  }

  return { enterAppFocus, exitAppFocus };
}
