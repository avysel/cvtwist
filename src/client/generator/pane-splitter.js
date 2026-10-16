/** Draggable split between editor and preview panes (desktop + stacked mobile). */
export const PANE_SPLIT_STORAGE_KEY = 'cv-generator-pane-split';

const MOBILE_MQ = '(max-width: 900px)';
const SPLITTER_PX = 6;
const SPLITTER_STACKED_PX = 12;
const MIN_EDITOR_PX = 280;
const MIN_PREVIEW_PX = 320;
const MIN_EDITOR_ROW_PX = 120;
const MIN_PREVIEW_ROW_PX = 160;
const KEY_STEP_PX = 32;
const KEY_STEP_ROW_PX = 24;
const DEFAULT_FRACTION_DESKTOP = 0.38;
const DEFAULT_FRACTION_MOBILE = 0.4;
const MEASURE_BUFFER_PX = 12;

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

  const editorPane = mainEl.querySelector('.editor-pane');
  const previewPane = mainEl.querySelector('.preview-pane');
  let labels = {};
  let dragging = false;
  let paneMins = { editorMin: MIN_EDITOR_PX, previewMin: MIN_PREVIEW_PX };
  let currentFraction = loadStoredFraction()
    ?? (window.matchMedia(MOBILE_MQ).matches ? DEFAULT_FRACTION_MOBILE : DEFAULT_FRACTION_DESKTOP);

  function isStacked() {
    return window.matchMedia(MOBILE_MQ).matches;
  }

  function availableSize() {
    const rect = mainEl.getBoundingClientRect();
    return isStacked()
      ? Math.max(0, rect.height - SPLITTER_STACKED_PX)
      : Math.max(0, rect.width - SPLITTER_PX);
  }

  function prepareHeaderClone(clone, header, vertical) {
    const cs = getComputedStyle(header);
    const isPreviewGrid = !vertical
      && header.classList.contains('pane-header--preview')
      && window.matchMedia('(min-width: 901px)').matches;

    clone.style.boxSizing = 'border-box';
    clone.style.padding = cs.padding;

    if (isPreviewGrid) {
      clone.style.display = 'grid';
      clone.style.gridTemplateColumns = 'max-content minmax(0, 1fr) max-content';
      clone.style.columnGap = cs.columnGap || '0.75rem';
      clone.style.alignItems = 'center';
      clone.style.width = 'max-content';
      clone.style.height = `${header.offsetHeight}px`;

      const previewStart = clone.querySelector('.pane-header__preview-start');
      if (previewStart) previewStart.style.display = 'contents';

      clone.querySelectorAll('.app-focus-toggle').forEach((el) => {
        el.style.position = 'static';
        el.style.transform = 'none';
      });

      clone.querySelectorAll('.pane-menu__panel').forEach((el) => {
        el.removeAttribute('hidden');
        el.style.display = 'flex';
        el.style.position = 'static';
      });
      return;
    }

    clone.style.display = 'flex';
    clone.style.flexWrap = 'nowrap';
    clone.style.alignItems = 'center';
    clone.style.gap = cs.gap;

    if (vertical) {
      clone.style.width = `${header.offsetWidth}px`;
      clone.style.height = 'max-content';
      clone.style.flexDirection = 'column';
      clone.style.alignItems = 'stretch';
    } else {
      clone.style.width = 'max-content';
      clone.style.height = `${header.offsetHeight}px`;
    }

    clone.querySelectorAll('.pane-header__preview-start, .pane-header__start').forEach((el) => {
      el.style.flex = '0 0 auto';
      el.style.minWidth = '0';
      el.style.overflow = 'visible';
      el.style.position = 'static';
    });

    clone.querySelectorAll('.app-focus-toggle').forEach((el) => {
      el.style.position = 'static';
      el.style.transform = 'none';
      el.style.left = '';
      el.style.top = '';
    });

    clone.querySelectorAll('.pane-header__actions').forEach((el) => {
      el.style.flex = '0 0 auto';
      el.style.flexWrap = 'nowrap';
    });

    clone.querySelectorAll('.pane-menu__panel').forEach((el) => {
      el.removeAttribute('hidden');
      el.style.display = 'flex';
      el.style.position = 'static';
    });
  }

  function measureHeaderIntrinsicSize(header, vertical) {
    if (!header) return 0;
    const clone = header.cloneNode(true);
    Object.assign(clone.style, {
      position: 'absolute',
      visibility: 'hidden',
      pointerEvents: 'none',
      top: '0',
      left: '-9999px',
    });
    prepareHeaderClone(clone, header, vertical);
    document.body.appendChild(clone);

    let size;
    if (vertical) {
      size = clone.offsetHeight;
    } else {
      size = clone.offsetWidth;
    }

    clone.remove();
    return size;
  }

  function measureLiveHeaderMin(header, vertical) {
    if (!header) return 0;
    const intrinsic = measureHeaderIntrinsicSize(header, vertical);
    const overflow = vertical
      ? (header.scrollHeight > header.clientHeight ? header.scrollHeight : 0)
      : (header.scrollWidth > header.clientWidth ? header.scrollWidth : 0);
    return Math.max(intrinsic, overflow) + MEASURE_BUFFER_PX;
  }

  /** Minimum pane size so the splitter never cuts through header controls. */
  function remeasurePaneMins() {
    const editorHeader = editorPane?.querySelector('.pane-header');
    const previewHeader = previewPane?.querySelector('.pane-header');
    const vertical = isStacked();

    paneMins = {
      editorMin: Math.max(
        vertical ? MIN_EDITOR_ROW_PX : MIN_EDITOR_PX,
        measureLiveHeaderMin(editorHeader, vertical),
      ),
      previewMin: Math.max(
        vertical ? MIN_PREVIEW_ROW_PX : MIN_PREVIEW_PX,
        measureLiveHeaderMin(previewHeader, vertical),
      ),
    };
  }

  function clampFraction(fraction) {
    const available = availableSize();
    if (available <= 0) return fraction;

    const { editorMin, previewMin } = paneMins;
    const minF = editorMin / available;
    const maxF = 1 - previewMin / available;

    if (editorMin + previewMin > available) {
      return editorMin / (editorMin + previewMin);
    }

    if (minF >= maxF) return minF;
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
    if (labels.paneSplitterLabel) {
      splitterEl.setAttribute('aria-label', labels.paneSplitterLabel);
    }
  }

  function syncPaneChrome() {
    if (isStacked()) return;

    if (previewPane) {
      const previewHeader = previewPane.querySelector('.pane-header');
      const previewWidth = previewPane.getBoundingClientRect().width;
      const previewCramped = previewWidth < paneMins.previewMin
        || (previewHeader && previewHeader.scrollWidth > previewHeader.clientWidth + 1);
      previewPane.classList.toggle('preview-pane--compact', previewCramped);
    }

    if (editorPane) {
      const editorHeader = editorPane.querySelector('.pane-header');
      const editorWidth = editorPane.getBoundingClientRect().width;
      const editorCramped = editorWidth < paneMins.editorMin
        || (editorHeader && editorHeader.scrollWidth > editorHeader.clientWidth + 1);
      editorPane.classList.toggle('editor-pane--compact', editorCramped);
    }
  }

  function applyFraction(fraction, { persist = false, remeasure = true } = {}) {
    if (remeasure) remeasurePaneMins();
    currentFraction = clampFraction(fraction);

    if (isStacked()) {
      mainEl.style.setProperty('--editor-pane-height', `${currentFraction * 100}%`);
      mainEl.style.removeProperty('--editor-pane-width');
    } else {
      const available = availableSize();
      const editorPx = Math.round(currentFraction * available);
      mainEl.style.setProperty('--editor-pane-width', `${editorPx}px`);
      mainEl.style.removeProperty('--editor-pane-height');
    }

    syncSplitterA11y(currentFraction);
    syncPaneChrome();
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
    applyFraction(fractionFromPointer(event.clientX, event.clientY), { remeasure: true });
  }

  function onPointerMove(event) {
    if (!dragging) return;
    applyFraction(fractionFromPointer(event.clientX, event.clientY), { remeasure: false });
  }

  function onPointerUp(event) {
    if (!dragging) return;
    if (splitterEl.hasPointerCapture(event.pointerId)) {
      splitterEl.releasePointerCapture(event.pointerId);
    }
    setResizing(false);
    applyFraction(currentFraction, { persist: true, remeasure: false });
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
    remeasurePaneMins();
    applyFraction(currentFraction);
  });

  window.addEventListener('resize', () => {
    applyFraction(currentFraction);
  });

  if (typeof ResizeObserver !== 'undefined') {
    const headerObserver = new ResizeObserver(() => {
      applyFraction(currentFraction);
    });
    for (const pane of [editorPane, previewPane]) {
      const header = pane?.querySelector('.pane-header');
      const actions = pane?.querySelector('.pane-header__actions');
      if (header) headerObserver.observe(header);
      if (actions) headerObserver.observe(actions);
    }
  }

  remeasurePaneMins();
  applyFraction(currentFraction);

  return {
    setLabels(toolLabels = {}) {
      labels = toolLabels;
      syncSplitterA11y(currentFraction);
      applyFraction(currentFraction);
    },
    refreshLayout() {
      const stored = loadStoredFraction();
      if (stored != null) currentFraction = stored;
      applyFraction(currentFraction, { remeasure: true });
    },
  };
}
