export const TEMPLATE_HBS = 'template.hbs';
export const TEMPLATE_CSS = 'styles.css';

export const LOCALES = [
  { id: 'fr', name: 'Français' },
  { id: 'en', name: 'English' },
];

let catalogPromise;

export function loadTemplateCatalog() {
  if (!catalogPromise) {
    catalogPromise = fetch('templates/manifest.json')
      .then((res) => {
        if (!res.ok) throw new Error('Template catalog not found');
        return res.json();
      })
      .then((data) => data.templates ?? []);
  }
  return catalogPromise;
}

export function getTemplate(templates, id) {
  return templates.find((t) => t.id === id);
}
