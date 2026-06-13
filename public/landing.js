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
  const schemaUrl = siteConfig.links?.jsonResume || 'https://jsonresume.org/schema';

  const heroTitle = document.getElementById('hero-title');
  if (heroTitle) heroTitle.textContent = t.heroTitle || 'Free resume generator';

  const heroLead = document.getElementById('hero-lead');
  if (heroLead) {
    heroLead.textContent = t.heroLead
      || 'Enter your career data as JSON Resume or via the form, preview live, and export to HTML or PDF. Your data never leaves your browser.';
  }

  const heroFormatPrefix = document.getElementById('hero-format-prefix');
  if (heroFormatPrefix) heroFormatPrefix.textContent = t.heroFormatPrefix || 'The';

  const heroFormatName = document.getElementById('hero-format-name');
  if (heroFormatName) heroFormatName.textContent = t.heroFormatName || 'JSON Resume';

  const heroFormatSuffix = document.getElementById('hero-format-suffix');
  if (heroFormatSuffix) {
    heroFormatSuffix.textContent = t.heroFormatSuffix || 'standard separates content from layout:';
  }

  const heroFormatStepData = document.getElementById('hero-format-step-data');
  if (heroFormatStepData) heroFormatStepData.textContent = t.heroFormatStepData || 'data';

  const heroFormatTemplate = document.getElementById('hero-format-template');
  if (heroFormatTemplate) heroFormatTemplate.textContent = t.heroFormatTemplate || 'template';

  const heroFormatExport = document.getElementById('hero-format-export');
  if (heroFormatExport) heroFormatExport.textContent = t.heroFormatExport || 'PDF';

  const heroFormatLink = document.getElementById('hero-format-link');
  if (heroFormatLink) {
    heroFormatLink.href = schemaUrl;
    if (t.heroFormatLinkLabel) {
      heroFormatLink.setAttribute('aria-label', t.heroFormatLinkLabel);
    }
  }

  const heroFormatLine = document.getElementById('hero-format-line');
  if (heroFormatLine && t.heroFormatLineLabel) {
    heroFormatLine.setAttribute('aria-label', t.heroFormatLineLabel);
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
    description: t.seoDescription || t.heroLead,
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
