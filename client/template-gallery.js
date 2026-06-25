/**
 * Template thumbnail carousel on the landing page: lazy rendering, navigation,
 * and template selection in the generator.
 */
import { loadTemplateCatalog } from '../lib/templates.js';

const EAGER_THUMB_COUNT = 4;
const THUMB_WIDTH = 280;
const THUMB_HEIGHT = 396;

function scrollTrack(track, direction) {
  const card = track.querySelector('.template-gallery__card');
  const gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 16;
  const step = (card?.offsetWidth || 220) + gap;
  track.scrollBy({ left: direction * step, behavior: 'smooth' });
}

function thumbnailUrl(template) {
  const file = template.thumbnail || `thumbnail-${template.id}.webp`;
  return `templates/${template.id}/${file}`;
}

export function initTemplateGallery({
  rootEl,
  labels,
  onSelectTemplate,
  templatesPromise = loadTemplateCatalog(),
}) {
  if (!rootEl) return null;

  let currentLabels = labels;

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
    if (subtitleEl) {
      const subtitle = tool.heroGallerySubtitle || '';
      subtitleEl.textContent = subtitle;
      subtitleEl.hidden = !subtitle;
    }
    if (prevBtn) prevBtn.setAttribute('aria-label', tool.heroGalleryPrev || 'Previous templates');
    if (nextBtn) nextBtn.setAttribute('aria-label', tool.heroGalleryNext || 'Next templates');
    trackEl?.querySelectorAll('.template-gallery__card').forEach((card) => {
      const name = card.querySelector('.template-gallery__name')?.textContent || '';
      card.setAttribute('aria-label', (tool.heroGallerySelect || 'Use template {name}').replace('{name}', name));
    });
  }

  function buildCard(template, index) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'template-gallery__card';
    card.dataset.templateId = template.id;
    card.setAttribute('role', 'listitem');
    const eager = index < EAGER_THUMB_COUNT;
    card.innerHTML = `
      <span class="template-gallery__frame">
        <img class="template-gallery__thumb" alt="" width="${THUMB_WIDTH}" height="${THUMB_HEIGHT}"${
          eager ? ' loading="eager" fetchpriority="high"' : ' loading="lazy" decoding="async"'
        }>
      </span>
      <span class="template-gallery__meta">
        <span class="template-gallery__name"></span>
      </span>
    `;
    const img = card.querySelector('.template-gallery__thumb');
    img.src = thumbnailUrl(template);
    img.alt = template.name;
    card.querySelector('.template-gallery__name').textContent = template.name;
    card.addEventListener('click', () => {
      onSelectTemplate?.(template.id);
    });
    return card;
  }

  function updateNavButtons() {
    if (!trackEl || !prevBtn || !nextBtn) return;
    const { scrollLeft, clientWidth, scrollWidth } = trackEl;
    // Skip while hidden (e.g. intro display:none in app-focus) — stale sizes disable nav wrongly.
    if (clientWidth === 0) return;
    const maxScroll = scrollWidth - clientWidth;
    prevBtn.disabled = scrollLeft <= 1;
    nextBtn.disabled = maxScroll <= 1 || scrollLeft >= maxScroll - 1;
  }

  function scheduleNavUpdate() {
    requestAnimationFrame(() => {
      updateNavButtons();
      requestAnimationFrame(updateNavButtons);
    });
  }

  prevBtn?.addEventListener('click', () => {
    scrollTrack(trackEl, -1);
  });
  nextBtn?.addEventListener('click', () => {
    scrollTrack(trackEl, 1);
  });
  trackEl?.addEventListener('scroll', updateNavButtons, { passive: true });
  trackEl?.addEventListener('scrollend', updateNavButtons, { passive: true });
  window.addEventListener('resize', updateNavButtons, { passive: true });

  const resizeObserver = typeof ResizeObserver !== 'undefined'
    ? new ResizeObserver(() => updateNavButtons())
    : null;
  resizeObserver?.observe(trackEl);

  applyI18n();
  templatesPromise
    .then((templates) => {
      trackEl.replaceChildren(...templates.map((template, index) => buildCard(template, index)));
      applyI18n();
      scheduleNavUpdate();
    })
    .catch(() => {
      rootEl.hidden = true;
    });

  return {
    updateLocale(_locale, labels) {
      currentLabels = labels;
      applyI18n();
      trackEl.scrollLeft = 0;
      scheduleNavUpdate();
    },
    refresh() {
      scheduleNavUpdate();
    },
    destroy() {
      resizeObserver?.disconnect();
    },
  };
}
