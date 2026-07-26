/**
 * Site light/dark theme: localStorage persistence and data-theme on documentElement.
 */
const THEME_KEY = 'cv-generator-theme';
const THEMES = new Set(['dark', 'light']);

export function getStoredTheme() {
  const stored = localStorage.getItem(THEME_KEY);
  return THEMES.has(stored) ? stored : 'light';
}

function syncProductHuntBadgeTheme(theme) {
  const img = document.getElementById('product-hunt-badge-img');
  if (!img?.src) return;
  try {
    const url = new URL(img.src);
    url.searchParams.set('theme', theme === 'dark' ? 'dark' : 'light');
    img.src = url.toString();
  } catch {
    // ignore malformed badge URL
  }
}

export function applyTheme(theme) {
  const next = THEMES.has(theme) ? theme : 'light';
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  syncProductHuntBadgeTheme(next);
  return next;
}

export function toggleTheme() {
  const current = document.documentElement.dataset.theme || getStoredTheme();
  return applyTheme(current === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  applyTheme(getStoredTheme());
}
