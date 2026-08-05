/**
 * Client-side template catalog: manifest loading, ID resolution,
 * ?template= URL param, and UI locale list.
 */
export const TEMPLATE_HBS = 'template.hbs';
export const TEMPLATE_CSS = 'styles.css';
export const TEMPLATE_FONT_FACES_URL = 'templates/fonts/faces.css';
export const TEMPLATE_URL_PARAM = 'template';

export const LOCALE_IDS = ['fr', 'en'];
/** @deprecated Use LOCALE_IDS; kept for shell locale select iteration. */
export const LOCALES = LOCALE_IDS.map((id) => ({ id }));

let catalogPromise;

export function isTemplateAvailable(template) {
  return template?.available !== false;
}

export function loadTemplateCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch('templates/manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error('Template catalog not found');
        return res.json();
      })
      .then((data) => (data.templates ?? []).filter(isTemplateAvailable));
  }
  return catalogPromise;
}

export function getTemplate(templates, id) {
  return templates.find((t) => t.id === id);
}

export function getTemplateIdFromUrl() {
  const id = new URLSearchParams(location.search).get(TEMPLATE_URL_PARAM);
  return id?.trim() || null;
}

export function resolveTemplateId(templates, preferredId, defaultId) {
  if (preferredId && getTemplate(templates, preferredId)) return preferredId;
  if (defaultId && getTemplate(templates, defaultId)) return defaultId;
  return templates[0]?.id ?? '';
}

export function syncTemplateUrl(templateId) {
  const url = new URL(location.href);
  if (templateId) {
    url.searchParams.set(TEMPLATE_URL_PARAM, templateId);
  } else {
    url.searchParams.delete(TEMPLATE_URL_PARAM);
  }
  history.replaceState(null, '', url);
}
