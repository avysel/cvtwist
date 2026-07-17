/**
 * Site light/dark theme: localStorage persistence and data-theme on documentElement.
 */
const THEME_KEY = 'cv-generator-theme';
const THEMES = new Set(['dark', 'light']);

export function getStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  return THEMES.has(stored) ? stored : 'light';
}

export function applyTheme(theme) {
  const next = THEMES.has(theme) ? theme : 'light';
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  return next;
}

export function toggleTheme() {
  const current = document.documentElement.dataset.theme || getStoredTheme();
  return applyTheme(current === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  applyTheme(getStoredTheme());
}
