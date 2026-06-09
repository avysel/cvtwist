export const TEMPLATE_HBS = 'template.hbs';
export const TEMPLATE_CSS = 'styles.css';

export const LOCALES = [
  { id: 'fr', name: 'Français' },
  { id: 'en', name: 'English' },
];

export async function loadTemplateCatalog() {
  const res = await fetch('templates/manifest.json');
  if (!res.ok) throw new Error('Template catalog not found');
  const data = await res.json();
  return data.templates ?? [];
}

export function getTemplate(templates, id) {
  return templates.find((t) => t.id === id);
}
