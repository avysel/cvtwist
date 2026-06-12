import { registerHandlebarsHelpers, buildRenderContext } from '../lib/helpers.js';
import { injectPrintUtilities } from '../lib/print-utils.js';
import { normalizeResume } from '../lib/resume-form.js';
import {
  loadTemplateCatalog,
  TEMPLATE_HBS,
  TEMPLATE_CSS,
} from '../lib/templates.js';

const previewCache = new Map();

function cacheKey(templateId, locale) {
  return `${templateId}:${locale}`;
}

async function loadTemplateAssets(templateId) {
  const [hbsRes, cssRes] = await Promise.all([
    fetch(`templates/${templateId}/${TEMPLATE_HBS}`),
    fetch(`templates/${templateId}/${TEMPLATE_CSS}`),
  ]);
  if (!hbsRes.ok || !cssRes.ok) throw new Error('Could not load template');
  return {
    source: await hbsRes.text(),
    styles: await cssRes.text(),
  };
}

async function renderPreviewHtml(Handlebars, templateId, resume, locale, labels) {
  const key = cacheKey(templateId, locale);
  if (previewCache.has(key)) return previewCache.get(key);

  const assets = await loadTemplateAssets(templateId);
  const compiled = Handlebars.compile(assets.source);
  const context = buildRenderContext(resume, locale, labels, assets.styles);
  const html = injectPrintUtilities(compiled(context));
  previewCache.set(key, html);
  return html;
}

function scrollTrack(track, direction) {
  const card = track.querySelector('.template-gallery__card');
  const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
  const step = (card?.offsetWidth || 220) + gap;
  track.scrollBy({ left: direction * step, behavior: 'smooth' });
}

export function initTemplateGallery({
  Handlebars,
  rootEl,
  siteConfig,
  locale,
  labels,
  onSelectTemplate,
}) {
  if (!rootEl) return null;

  registerHandlebarsHelpers(Handlebars);

  let currentLocale = locale;
  let currentLabels = labels;
  let exampleResume = null;
  let templates = [];
  const renderedCards = new Set();
  let observer;

  const t = () => currentLabels?.tool || {};

  rootEl.className = 'template-gallery';
  rootEl.innerHTML = `
    <div class="template-gallery__header">
      <h2 class="template-gallery__title" id="hero-gallery-title"></h2>
      <p class="template-gallery__subtitle" id="hero-gallery-subtitle"></p>
    </div>
    <div class="template-gallery__viewport">
      <button type="button" class="template-gallery__nav-btn" id="hero-gallery-prev" aria-controls="hero-gallery-track">‹</button>
      <div class="template-gallery__track" id="hero-gallery-track" role="list" tabindex="-1"></div>
      <button type="button" class="template-gallery__nav-btn" id="hero-gallery-next" aria-controls="hero-gallery-track">›</button>
    </div>
  `;

  const titleEl = rootEl.querySelector('#hero-gallery-title');
  const subtitleEl = rootEl.querySelector('#hero-gallery-subtitle');
  const trackEl = rootEl.querySelector('#hero-gallery-track');
  const prevBtn = rootEl.querySelector('#hero-gallery-prev');
  const nextBtn = rootEl.querySelector('#hero-gallery-next');

  function applyI18n() {
    const tool = t();
    if (titleEl) titleEl.textContent = tool.heroGalleryTitle || 'Template gallery';
    if (subtitleEl) subtitleEl.textContent = tool.heroGallerySubtitle || 'Click to try one';
    if (prevBtn) prevBtn.setAttribute('aria-label', tool.heroGalleryPrev || 'Previous templates');
    if (nextBtn) nextBtn.setAttribute('aria-label', tool.heroGalleryNext || 'Next templates');
    trackEl?.querySelectorAll('.template-gallery__card').forEach((card) => {
      const name = card.querySelector('.template-gallery__name')?.textContent || '';
      card.setAttribute('aria-label', (tool.heroGallerySelect || 'Use template {name}').replace('{name}', name));
    });
  }

  function buildCard(template) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'template-gallery__card';
    card.dataset.templateId = template.id;
    card.setAttribute('role', 'listitem');
    card.innerHTML = `
      <span class="template-gallery__frame">
        <span class="template-gallery__placeholder" aria-hidden="true"></span>
        <iframe class="template-gallery__iframe" title="" tabindex="-1" hidden></iframe>
      </span>
      <span class="template-gallery__meta">
        <span class="template-gallery__name"></span>
        <span class="template-gallery__author"></span>
      </span>
    `;
    card.querySelector('.template-gallery__name').textContent = template.name;
    const authorEl = card.querySelector('.template-gallery__author');
    if (template.author) {
      authorEl.textContent = template.author;
    } else {
      authorEl.hidden = true;
    }
    card.addEventListener('click', () => {
      onSelectTemplate?.(template.id);
    });
    return card;
  }

  async function ensureExampleResume() {
    if (exampleResume) return exampleResume;
    const res = await fetch(siteConfig.exampleData);
    if (!res.ok) throw new Error('Example not found');
    exampleResume = normalizeResume(await res.json());
    return exampleResume;
  }

  async function loadCardPreview(card) {
    const templateId = card.dataset.templateId;
    if (!templateId || renderedCards.has(templateId)) return;
    renderedCards.add(templateId);

    const iframe = card.querySelector('.template-gallery__iframe');
    const placeholder = card.querySelector('.template-gallery__placeholder');
    const name = card.querySelector('.template-gallery__name')?.textContent || templateId;
    if (iframe) iframe.title = name;

    try {
      const resume = await ensureExampleResume();
      const html = await renderPreviewHtml(
        Handlebars,
        templateId,
        resume,
        currentLocale,
        currentLabels,
      );
      if (iframe) {
        iframe.srcdoc = html;
        iframe.hidden = false;
      }
      if (placeholder) placeholder.hidden = true;
    } catch {
      if (placeholder) {
        placeholder.textContent = t().heroGalleryError || 'Preview unavailable';
        placeholder.classList.add('template-gallery__placeholder--error');
      }
    }
  }

  function observeCards() {
    observer?.disconnect();
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            loadCardPreview(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { root: trackEl, rootMargin: '120px', threshold: 0.1 },
    );
    trackEl.querySelectorAll('.template-gallery__card').forEach((card) => {
      observer.observe(card);
    });
  }

  async function mountCatalog() {
    templates = await loadTemplateCatalog();
    trackEl.replaceChildren(...templates.map(buildCard));
    applyI18n();
    observeCards();
  }

  function updateNavButtons() {
    if (!trackEl || !prevBtn || !nextBtn) return;
    const maxScroll = trackEl.scrollWidth - trackEl.clientWidth;
    prevBtn.disabled = trackEl.scrollLeft <= 1;
    nextBtn.disabled = maxScroll <= 1 || trackEl.scrollLeft >= maxScroll - 1;
  }

  prevBtn?.addEventListener('click', () => {
    scrollTrack(trackEl, -1);
    requestAnimationFrame(updateNavButtons);
  });
  nextBtn?.addEventListener('click', () => {
    scrollTrack(trackEl, 1);
    requestAnimationFrame(updateNavButtons);
  });
  trackEl?.addEventListener('scroll', updateNavButtons, { passive: true });

  applyI18n();
  mountCatalog()
    .then(() => requestAnimationFrame(updateNavButtons))
    .catch(() => {
      rootEl.hidden = true;
    });

  return {
    updateLocale(locale, labels) {
      currentLocale = locale;
      currentLabels = labels;
      previewCache.clear();
      renderedCards.clear();
      trackEl.querySelectorAll('.template-gallery__card').forEach((card) => {
        const iframe = card.querySelector('.template-gallery__iframe');
        const placeholder = card.querySelector('.template-gallery__placeholder');
        if (iframe) {
          iframe.hidden = true;
          iframe.removeAttribute('srcdoc');
        }
        if (placeholder) {
          placeholder.hidden = false;
          placeholder.textContent = '';
          placeholder.classList.remove('template-gallery__placeholder--error');
        }
      });
      applyI18n();
      observeCards();
      trackEl.scrollLeft = 0;
      requestAnimationFrame(updateNavButtons);
    },
    destroy() {
      observer?.disconnect();
    },
  };
}
