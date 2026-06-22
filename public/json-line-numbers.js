/**
 * Line-number gutter synced with the JSON editor textarea.
 */
function createMeasureMirror(textarea) {
  const mirror = document.createElement('textarea');
  mirror.setAttribute('aria-hidden', 'true');
  mirror.setAttribute('readonly', 'true');
  mirror.tabIndex = -1;
  Object.assign(mirror.style, {
    position: 'absolute',
    visibility: 'hidden',
    pointerEvents: 'none',
    top: '0',
    left: '-9999px',
    overflow: 'hidden',
    resize: 'none',
    margin: '0',
    border: 'none',
    height: '0',
    minHeight: '0',
  });
  document.body.appendChild(mirror);
  return mirror;
}

function syncMirrorStyles(textarea, mirror) {
  const cs = getComputedStyle(textarea);
  mirror.style.fontFamily = cs.fontFamily;
  mirror.style.fontSize = cs.fontSize;
  mirror.style.fontWeight = cs.fontWeight;
  mirror.style.fontStyle = cs.fontStyle;
  mirror.style.letterSpacing = cs.letterSpacing;
  mirror.style.lineHeight = cs.lineHeight;
  mirror.style.tabSize = cs.tabSize;
  mirror.style.whiteSpace = cs.whiteSpace;
  mirror.style.overflowWrap = cs.overflowWrap;
  mirror.style.wordWrap = cs.wordWrap;
  mirror.style.boxSizing = 'content-box';
  mirror.style.padding = '0';

  const paddingLeft = parseFloat(cs.paddingLeft) || 0;
  const paddingRight = parseFloat(cs.paddingRight) || 0;
  mirror.style.width = `${Math.max(0, textarea.clientWidth - paddingLeft - paddingRight)}px`;
}

function measureLogicalLineHeights(textarea, mirror, logicalLines) {
  syncMirrorStyles(textarea, mirror);
  const heights = [];
  let previousHeight = 0;

  logicalLines.forEach((_, index) => {
    mirror.value = logicalLines.slice(0, index + 1).join('\n');
    const blockHeight = Math.max(mirror.scrollHeight - previousHeight, 1);
    heights.push(blockHeight);
    previousHeight = mirror.scrollHeight;
  });

  return heights;
}

export function attachJsonLineNumbers(textarea, gutter) {
  const mirror = createMeasureMirror(textarea);
  const REFRESH_DEBOUNCE_MS = 160;
  let refreshTimer = null;

  function refreshNow() {
    if (textarea.hidden || textarea.offsetParent === null) return;

    const logicalLines = textarea.value.split('\n');
    const logicalCount = Math.max(1, logicalLines.length);
    const lineHeights = measureLogicalLineHeights(textarea, mirror, logicalLines);

    gutter.replaceChildren();
    lineHeights.forEach((height, index) => {
      const block = document.createElement('div');
      block.className = 'json-editor__gutter-block';
      block.style.height = `${height}px`;
      block.textContent = String(index + 1);
      gutter.appendChild(block);
    });

    gutter.style.minWidth = `${String(logicalCount).length + 1}ch`;
  }

  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshNow, REFRESH_DEBOUNCE_MS);
  }

  /** Immediate refresh (programmatic updates); cancels any pending debounced run. */
  function refreshImmediate() {
    clearTimeout(refreshTimer);
    refreshTimer = null;
    refreshNow();
  }

  function syncScroll() {
    gutter.scrollTop = textarea.scrollTop;
  }

  textarea.addEventListener('input', scheduleRefresh);
  textarea.addEventListener('scroll', syncScroll);

  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => scheduleRefresh());
    resizeObserver.observe(textarea);
  } else {
    window.addEventListener('resize', scheduleRefresh);
  }

  refreshImmediate();

  return refreshImmediate;
}
