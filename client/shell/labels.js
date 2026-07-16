/** Set element text or aria-label only when value is non-empty (no hardcoded fallbacks). */
export function setText(el, value) {
  if (el && value) el.textContent = value;
}

export function setAriaLabel(el, value) {
  if (el && value) el.setAttribute('aria-label', value);
}

/** First defined tool label from i18n or config. */
export function pickLabel(...values) {
  return values.find((value) => value) ?? '';
}
