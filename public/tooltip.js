/**
 * Accessible tooltips (role="tooltip") for UI buttons and controls.
 */
const bound = new WeakSet();

let tooltipEl = null;
let activeTarget = null;

function ensureTooltipEl() {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'ui-tooltip';
    tooltipEl.id = 'ui-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.hidden = true;
    document.body.appendChild(tooltipEl);
    window.addEventListener('scroll', hideTooltip, true);
    window.addEventListener('resize', onViewportChange);
  }
  return tooltipEl;
}

function onViewportChange() {
  if (activeTarget) positionTooltip(activeTarget);
}

function positionTooltip(target) {
  const tip = ensureTooltipEl();
  const rect = target.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();

  let top = rect.bottom + 6;
  let left = rect.left + (rect.width - tipRect.width) / 2;

  if (top + tipRect.height > window.innerHeight - 8) {
    top = rect.top - tipRect.height - 6;
  }

  left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
  top = Math.max(8, Math.min(top, window.innerHeight - tipRect.height - 8));

  tip.style.top = `${top}px`;
  tip.style.left = `${left}px`;
}

function showTooltip(target) {
  const text = target.getAttribute('data-tooltip');
  if (!text) return;
  const tip = ensureTooltipEl();
  tip.textContent = text;
  tip.hidden = false;
  activeTarget = target;
  positionTooltip(target);
  target.setAttribute('aria-describedby', tip.id);
}

function hideTooltip() {
  if (tooltipEl) tooltipEl.hidden = true;
  if (activeTarget) {
    activeTarget.removeAttribute('aria-describedby');
    activeTarget = null;
  }
}

function onShow(event) {
  showTooltip(event.currentTarget);
}

function bindTooltip(el) {
  if (bound.has(el)) return;
  bound.add(el);
  el.removeAttribute('title');
  el.addEventListener('mouseenter', onShow);
  el.addEventListener('mouseleave', hideTooltip);
  el.addEventListener('focus', onShow);
  el.addEventListener('blur', hideTooltip);
}

/** Attach an instant tooltip to a button (no native `title` delay). */
export function setTooltip(el, text) {
  if (!el) return;
  if (!text) {
    el.removeAttribute('data-tooltip');
    if (activeTarget === el) hideTooltip();
    return;
  }
  el.removeAttribute('title');
  el.setAttribute('data-tooltip', text);
  bindTooltip(el);
}

/** Bind tooltips on elements that already have `data-tooltip`. */
export function initTooltips(root = document) {
  root.querySelectorAll('[data-tooltip]').forEach(bindTooltip);
}
