import { localeHref } from './shell.js';

const FOCUS_KEY = 'cv-generator-app-focus';

export function applyLandingI18n(labels, locale) {
  const t = labels.tool || {};

  document.title = t.homePageTitle || t.pageTitle || t.navTitle || 'CV Generator';

  const heroTitle = document.getElementById('hero-title');
  if (heroTitle) heroTitle.textContent = t.heroTitle || 'Free resume generator';

  const heroLead = document.getElementById('hero-lead');
  if (heroLead) {
    heroLead.textContent = t.heroLead
      || 'Enter your career data as JSON Resume or via the form, preview live, and export to HTML or PDF. Your data never leaves your browser.';
  }

  const heroFeatures = document.getElementById('hero-features');
  if (heroFeatures) {
    const features = [t.heroFeature1, t.heroFeature2, t.heroFeature3].filter(Boolean);
    heroFeatures.replaceChildren(
      ...features.map((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }),
    );
    if (t.heroFeaturesLabel) {
      heroFeatures.setAttribute('aria-label', t.heroFeaturesLabel);
    }
  }

  const cta = document.getElementById('hero-cta');
  if (cta) cta.textContent = t.heroCta || 'Create my resume';

  const ctaSecondary = document.getElementById('hero-cta-secondary');
  if (ctaSecondary) {
    ctaSecondary.textContent = t.heroCtaSecondary || 'Learn more';
    ctaSecondary.href = localeHref('faq.html', locale);
  }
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

  function enterAppFocus({ scroll = true } = {}) {
    document.body.classList.add('app-focus');
    sessionStorage.setItem(FOCUS_KEY, '1');
    if (intro) intro.setAttribute('aria-hidden', 'true');
    if (footer) footer.hidden = true;
    syncUrlFocus(true);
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
    if (scroll && intro) {
      intro.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  cta?.addEventListener('click', () => enterAppFocus());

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
  }

  return { enterAppFocus, exitAppFocus };
}
