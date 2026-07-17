/**
 * Cached locale label loading (i18n/*.json) shared across shell, landing, and generator.
 */
const cache = new Map();

export function loadLocaleLabels(locale) {
  const id = String(locale || '').trim();
  if (!id) return Promise.reject(new Error('Locale required'));
  if (!cache.has(id)) {
    cache.set(
      id,
      fetch(`i18n/${id}.json`).then(async (res) => {
        if (!res.ok) throw new Error(`Locale not found: ${id}`);
        return res.json();
      }),
    );
  }
  return cache.get(id);
}
