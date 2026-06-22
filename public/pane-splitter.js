/** Draggable split between editor and preview panes (desktop + stacked mobile). */
export const PANE_SPLIT_STORAGE_KEY = 'cv-generator-pane-split';

const MOBILE_MQ = '(max-width: 900px)';
const SPLITTER_PX = 6;
const MIN_EDITOR_PX = 280;
const MIN_PREVIEW_PX = 320;
const MIN_EDITOR_ROW_PX = 120;
const MIN_PREVIEW_ROW_PX = 160;
const KEY_STEP_PX = 32;
const KEY_STEP_ROW_PX = 24;
const DEFAULT_FRACTION_DESKTOP = 0.38;
const DEFAULT_FRACTION_MOBILE = 0.4;

function loadStoredFraction() {
  try {
    const raw = localStorage.getItem(PANE_SPLIT_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (typeof data?.editorFraction !== 'number' || Number.isNaN(data.editorFraction)) return null;
    return data.editorFraction;
  } catch {
    return null;
  }
}

function saveFraction(fraction) {
  localStorage.setItem(
    PANE_SPLIT_STORAGE_KEY,
    JSON.stringify({ editorFraction: fraction }),
  );
}

/**
 * @param {HTMLElement} mainEl `.generator-main`
 * @param {HTMLElement} splitterEl `.pane-splitter`
 */
export function initPaneSplitter(mainEl, splitterEl) {
  if (!mainEl || !splitterEl) return null;

  let labels = {};
  let dragging = false;
  let currentFraction = loadStoredFraction()
    ?? (window.matchMedia(MOBILE_MQ).matches ? DEFAULT_FRACTION_MOBILE : DEFAULT_FRACTION_DESKTOP);

  function isStacked() {
    return window.matchMedia(MOBILE_MQ).matches;
  }

  function availableSize() {
    const rect = mainEl.getBoundingClientRect();
    return isStacked()
      ? Math.max(0, rect.height - SPLITTER_PX)
      : Math.max(0, rect.width - SPLITTER_PX);
  }

  function clampFraction(fraction) {
    const available = availableSize();
    if (available <= 0) return fraction;

    if (isStacked()) {
      const minF = MIN_EDITOR_ROW_PX / available;
      const maxF = 1 - MIN_PREVIEW_ROW_PX / available;
      return Math.min(Math.max(minF, fraction), maxF);
    }

    const minF = MIN_EDITOR_PX / available;
    const maxF = 1 - MIN_PREVIEW_PX / available;
    return Math.min(Math.max(minF, fraction), maxF);
  }

  function fractionFromPointer(clientX, clientY) {
    const rect = mainEl.getBoundingClientRect();
    if (isStacked()) {
      return (clientY - rect.top) / rect.height;
    }
    return (clientX - rect.left) / rect.width;
  }

  function syncSplitterA11y(fraction) {
    const percent = Math.round(fraction * 100);
    splitterEl.setAttribute('aria-valuenow', String(percent));
    splitterEl.setAttribute('aria-valuemin', '15');
    splitterEl.setAttribute('aria-valuemax', '85');
    splitterEl.setAttribute(
      'aria-orientation',
      isStacked() ? 'horizontal' : 'vertical',
    );
    splitterEl.setAttribute(
      'aria-label',
      labels.paneSplitterLabel || 'Resize editor and preview panes',
    );
  }

  function applyFraction(fraction, { persist = false } = {}) {
    currentFraction = clampFraction(fraction);

    if (isStacked()) {
      mainEl.style.setProperty('--editor-pane-height', `${currentFraction * 100}%`);
      mainEl.style.removeProperty('--editor-pane-width');
    } else {
      mainEl.style.setProperty('--editor-pane-width', `${currentFraction * 100}%`);
      mainEl.style.removeProperty('--editor-pane-height');
    }

    syncSplitterA11y(currentFraction);
    if (persist) saveFraction(currentFraction);
  }

  function setResizing(active) {
    dragging = active;
    document.body.classList.toggle('is-resizing-panes', active);
    document.body.classList.toggle('is-resizing-panes--stacked', active && isStacked());
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    event.preventDefault();
    splitterEl.setPointerCapture(event.pointerId);
    setResizing(true);
    applyFraction(fractionFromPointer(event.clientX, event.clientY));
  }

  function onPointerMove(event) {
    if (!dragging) return;
    applyFraction(fractionFromPointer(event.clientX, event.clientY));
  }

  function onPointerUp(event) {
    if (!dragging) return;
    if (splitterEl.hasPointerCapture(event.pointerId)) {
      splitterEl.releasePointerCapture(event.pointerId);
    }
    setResizing(false);
    applyFraction(currentFraction, { persist: true });
  }

  function onKeyDown(event) {
    const step = isStacked()
      ? KEY_STEP_ROW_PX / Math.max(availableSize(), 1)
      : KEY_STEP_PX / Math.max(availableSize(), 1);

    let delta = 0;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') delta = -step;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') delta = step;
    if (!delta) return;

    event.preventDefault();
    applyFraction(currentFraction + delta, { persist: true });
  }

  splitterEl.addEventListener('pointerdown', onPointerDown);
  splitterEl.addEventListener('pointermove', onPointerMove);
  splitterEl.addEventListener('pointerup', onPointerUp);
  splitterEl.addEventListener('pointercancel', onPointerUp);
  splitterEl.addEventListener('keydown', onKeyDown);

  window.matchMedia(MOBILE_MQ).addEventListener('change', () => {
    applyFraction(currentFraction);
  });

  window.addEventListener('resize', () => {
    applyFraction(currentFraction);
  });

  applyFraction(currentFraction);

  return {
    setLabels(toolLabels = {}) {
      labels = toolLabels;
      syncSplitterA11y(currentFraction);
    },
  };
}
