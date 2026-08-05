/**
 * Per-template manifest.json schema (templates/{id}/manifest.json).
 * Every template folder must use the same keys; leave unused string values as "".
 */
export const TEMPLATE_MANIFEST_KEYS = ['name', 'author', 'dateFormat', 'available'];

export const TEMPLATE_MANIFEST_DEFAULTS = {
  name: '',
  author: '',
  dateFormat: '',
  available: true,
};

export function normalizeTemplateManifestRecord(raw = {}, id = '') {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const author = typeof raw.author === 'string' ? raw.author.trim() : '';
  const dateFormat = raw.dateFormat === 'numeric' || raw.dateFormat === 'full'
    ? raw.dateFormat
    : '';
  return {
    name: name || humanizeId(id),
    author,
    dateFormat,
    available: raw.available !== false,
  };
}

export function serializeTemplateManifest(record) {
  const normalized = {
    name: record.name ?? '',
    author: record.author ?? '',
    dateFormat: record.dateFormat ?? '',
    available: record.available !== false,
  };
  return `${JSON.stringify(normalized, null, 2)}\n`;
}

function humanizeId(id) {
  return id
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
