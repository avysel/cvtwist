export const TEMPLATES = [
  {
    id: 'short',
    name: 'Sidebar',
    hbs: 'short.hbs',
    css: 'short.css',
  },
  {
    id: 'classic',
    name: 'Classic',
    hbs: 'classic.hbs',
    css: 'classic.css',
  },
  {
    id: 'modern',
    name: 'Modern',
    hbs: 'modern.hbs',
    css: 'modern.css',
  },
];

export const LOCALES = [
  { id: 'fr', name: 'Français' },
  { id: 'en', name: 'English' },
];

export function getTemplate(id) {
  return TEMPLATES.find((t) => t.id === id);
}
