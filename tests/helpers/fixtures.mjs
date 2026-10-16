import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const SRC_ROOT = join(REPO_ROOT, 'src');
export const TEMPLATES_ROOT = join(REPO_ROOT, 'templates');

export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

export function loadLabels(locale) {
  return readJson(join(SRC_ROOT, 'i18n', `${locale}.json`));
}

export function loadSiteConfig() {
  return readJson(join(SRC_ROOT, 'config/site.json'));
}

export function loadExampleResume() {
  return readJson(join(SRC_ROOT, 'data/example.json'));
}

export const MINIMAL_RESUME = { basics: { name: 'Ada Lovelace' } };

export const XSS_PAYLOAD = '<img src=x onerror=alert(1)>';

/** Every JSON Resume section filled, with accents, emoji, long text and LaTeX/HTML specials. */
export const MAXIMAL_RESUME = {
  basics: {
    name: 'Éloïse Dupont-Ngô',
    label: 'Ingénieure R&D — C# / C++ (100 % remote) 🚀',
    image: 'data:image/svg+xml;base64,PHN2Zy8+',
    email: 'eloise@example.com',
    phone: '+33 6 00 00 00 00',
    url: 'https://eloise.example.com/',
    summary: `${'Texte très long, avec des accents (é, à, ç) et des caractères spéciaux $ # _ ^ ~ { } \\. '.repeat(8)}Voir https://example.com/portfolio pour plus.`,
    location: {
      address: '12 rue de la Paix',
      postalCode: '75002',
      city: 'Paris',
      countryCode: 'FR',
      region: 'Île-de-France',
    },
    profiles: [
      { network: 'GitHub', username: 'eloise', url: 'https://github.com/eloise' },
      { network: 'LinkedIn', username: '', url: 'https://www.linkedin.com/in/eloise' },
    ],
  },
  work: [
    {
      name: 'Acme & Co',
      position: 'Lead développeuse',
      url: 'https://acme.example.com',
      startDate: '2021-03',
      endDate: '',
      description: 'Éditeur SaaS',
      summary: 'Mission plateforme · Client Banque X',
      location: 'Lyon',
      highlights: ['Stack: Node.js, PostgreSQL', 'Réduction de 40 % des coûts'],
    },
    {
      name: 'Old Corp',
      position: 'Développeuse',
      startDate: '2018',
      endDate: '2021-02',
      highlights: [],
    },
  ],
  volunteer: [{
    organization: 'Code Club',
    position: 'Mentore',
    url: 'https://codeclub.example.org',
    startDate: '2019-09',
    endDate: '2020-06',
    summary: 'Ateliers pour enfants',
    highlights: ['20 ateliers'],
  }],
  education: [{
    institution: 'Université Paris-Saclay',
    url: 'https://universite.example.fr',
    area: 'Informatique',
    studyType: 'Master',
    startDate: '2016-09',
    endDate: '2018-06',
    score: '16/20',
    courses: ['Compilation', 'Systèmes distribués'],
  }],
  awards: [{ title: 'Prix de l’innovation', date: '2022-11', awarder: 'French Tech', summary: '1er prix' }],
  certificates: [{ name: 'AWS Solutions Architect', date: '2023-01', issuer: 'AWS', url: 'https://aws.example.com/cert' }],
  publications: [{
    name: 'Scaling Node.js',
    publisher: 'Blog',
    releaseDate: '2022-05',
    url: 'https://blog.example.com/scaling',
    summary: 'Retour d’expérience',
  }],
  skills: [
    { name: 'Backend', level: 'Expert', keywords: ['Node.js', 'Go', 'C#'] },
    { name: 'Leadership', level: '', keywords: ['Mentorat'] },
  ],
  languages: [{ language: 'Français', fluency: 'Natif' }, { language: 'English', fluency: 'C1' }],
  interests: [{ name: 'Escalade', keywords: ['Bloc'] }],
  references: [{ name: 'Jean Martin', reference: 'Excellente collègue.' }],
  projects: [{
    name: 'cv-twist',
    description: 'Générateur de CV',
    url: 'https://github.com/eloise/cv-twist',
    startDate: '2024-01',
    endDate: '2024-06',
    entity: 'Perso',
    type: 'Open source',
    roles: ['Mainteneuse'],
    keywords: ['Handlebars'],
    highlights: ['1 000 étoiles'],
  }],
};
