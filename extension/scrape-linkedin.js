/**
 * LinkedIn content script: scrolls the open profile, extracts experience,
 * education, and skills, and returns a JSON Resume draft.
 */
const MONTHS = {
  jan: '01', janv: '01', feb: '02', fév: '02', fev: '02',
  mar: '03', mars: '03', apr: '04', avr: '04', may: '05', mai: '05',
  jun: '06', juin: '06', jul: '07', juil: '07', aug: '08', août: '08', aout: '08',
  sep: '09', sept: '09', oct: '10', nov: '11', déc: '12', dec: '12',
};

const EMPLOYMENT_TYPES = /^(Permanent|Full-time|Part-time|Contract|Internship|Freelance|CDI|CDD|Self-employed)/i;
const DURATION_SHORT = /^\d+\s+yrs?\s*(\d+\s+mos?)?$/i;
const SECTION_HEADERS = /^(responsabilités clés|missions|key responsibilities|responsibilities)\s*:?\s*$/i;
const WORKISH_TEXT = /\d{4}|·|present|présent|\byrs?\b|\bmos\b|Permanent/i;

function text(el) {
  return el?.textContent?.trim().replace(/\s*…\s*more$/i, '').replace(/&amp;/g, '&') || '';
}

function paragraphs(el) {
  return [...el.querySelectorAll('p')]
    .map((p) => text(p))
    .filter(Boolean);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isSduiProfile() {
  return Boolean(document.querySelector('[componentkey*="Topcard"]'));
}

function parsePartialDate(part) {
  if (!part) return '';
  if (/present|aujourd|current|présent/i.test(part)) return '';
  const match = part.match(/([A-Za-zÀ-ÿ]+)\.?\s+(\d{4})/);
  if (match) {
    const key = match[1].toLowerCase().slice(0, 4);
    const month = MONTHS[key] || MONTHS[match[1].toLowerCase().slice(0, 3)] || '01';
    return `${match[2]}-${month}`;
  }
  const year = part.match(/(\d{4})/);
  return year ? year[1] : '';
}

function parseDateRange(raw) {
  if (!raw) return { startDate: '', endDate: '' };
  const parts = raw.split(/[\u2013\u2014-]/).map((s) => s.trim());
  return {
    startDate: parsePartialDate(parts[0]),
    endDate: parsePartialDate(parts[1]),
  };
}

async function preparePage() {
  const scope = document.querySelector('main') || document;
  scope.querySelectorAll('button, [role="button"]').forEach((btn) => {
    const label = `${btn.getAttribute('aria-label') || ''} ${btn.textContent || ''}`.toLowerCase();
    if (/voir plus|see more|show more|afficher plus|see all|show all/i.test(label)) {
      btn.click();
    }
  });
  scope.querySelectorAll('[data-testid="expandable-text-button"]').forEach((btn) => btn.click());

  const maxScroll = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
  for (let i = 0; i <= 6; i++) {
    window.scrollTo(0, (maxScroll / 6) * i);
    await sleep(400);
  }
  window.scrollTo(0, 0);
  await sleep(300);
}

function findNameFromDom() {
  const topcard = document.querySelector('[componentkey*="Topcard"]');
  if (topcard) {
    const name = text(topcard.querySelector('h2'));
    if (name) return name;
  }

  const selectors = ['main a h1', 'main h1', 'h1.text-heading-xlarge', '[data-view-name="profile-topcard"] h1'];
  for (const selector of selectors) {
    const name = text(document.querySelector(selector));
    if (name.length > 1 && name.length < 100) return name;
  }

  for (const h2 of document.querySelectorAll('main h2, h2')) {
    const name = text(h2);
    if (!name || name.length > 80) continue;
    if (/^(experience|expérience|education|formation|activity|about|infos|skills|compétences|analytics|suggested)/i.test(name)) {
      continue;
    }
    if (name.includes('&') || name.includes('|') || name.split(' ').length >= 2) return name;
  }

  return nameFromTitle();
}

function nameFromTitle() {
  const cleaned = document.title
    .replace(/\s*[|\-\u2013\u2014]\s*LinkedIn.*$/i, '')
    .trim();
  if (!cleaned || /^linkedin$/i.test(cleaned) || cleaned.length > 80) return '';
  return cleaned;
}

async function findProfileHints() {
  for (let i = 0; i < 8; i++) {
    const name = findNameFromDom();
    if (name) return { name };
    await sleep(300);
  }
  return findNameFromDom() ? { name: findNameFromDom() } : null;
}

function sectionCard(suffix) {
  const withKey = [...document.querySelectorAll('section[componentkey]')]
    .find((section) => section.getAttribute('componentkey')?.includes(suffix));
  if (withKey) return withKey;

  const node = [...document.querySelectorAll('[componentkey]')]
    .find((el) => el.getAttribute('componentkey')?.includes(suffix));
  if (!node) return null;

  const section = node.closest('section');
  if (section?.contains(node)) return section;
  return node;
}

function cardBody(section) {
  return section?.querySelector('[data-display-contents="true"]') || section;
}

function looksLikeWorkText(value) {
  return WORKISH_TEXT.test(value || '') || DURATION_SHORT.test(value || '') || EMPLOYMENT_TYPES.test(value || '');
}

function looksLikeEducationTriple(institution, studyType, dates) {
  if (!institution || !studyType || !dates) return false;
  if (looksLikeWorkText(institution) || looksLikeWorkText(studyType)) return false;
  if (!/\d{4}/.test(dates)) return false;
  if (/\b(present|présent|mos|yr)\b/i.test(dates)) return false;
  return true;
}

function looksLikeLanguagePair(language, fluency) {
  if (!language || language.length > 50) return false;
  if (looksLikeWorkText(language) || looksLikeWorkText(fluency)) return false;
  return true;
}

function scrapeTopcardSdui() {
  const topcard = document.querySelector('[componentkey*="Topcard"]');
  if (!topcard) return { label: '' };

  const ps = paragraphs(topcard);
  const label = ps.find((p) => p.length > 8 && !/verify/i.test(p) && !/followers/i.test(p) && (p.includes('|') || p.includes('&'))) || '';

  return { label };
}

function companyFromItem(item, ps) {
  const linkP = item.querySelector('a[href*="/company/"] p');
  if (linkP) return text(linkP);

  const withDot = ps.find((p) => p.includes('·') && !/\d{4}/.test(p));
  if (withDot) return withDot.split('·')[0].trim();

  if (ps[0] && ps[1] && /\d{4}/.test(ps[2] || '')) return ps[1];
  return ps[0] || '';
}

function highlightsFromText(block) {
  const lines = block.split('\n')
    .map((line) => line.replace(/^[-•]\s*/, '').trim())
    .filter((line) => line.length > 2 && !SECTION_HEADERS.test(line));

  const summary = lines.find((line) => /^chez /i.test(line)) || '';
  const highlights = lines.filter((line) => line !== summary);
  return { summary, highlights };
}

function parseWorkItem(item) {
  const ps = paragraphs(item);
  if (!ps.length) return [];

  const company = companyFromItem(item, ps);
  const dateIndices = ps
    .map((p, idx) => (/\d{4}/.test(p) && /[-\u2013]|present|présent|mos|yr/i.test(p) ? idx : -1))
    .filter((idx) => idx >= 0);

  const entries = [];
  for (const dateIdx of dateIndices) {
    const dateLine = ps[dateIdx];
    const { startDate, endDate } = parseDateRange(dateLine.split('·')[0].trim());

    let position = '';
    for (let j = dateIdx - 1; j >= 0; j--) {
      const cand = ps[j];
      if (EMPLOYMENT_TYPES.test(cand) || DURATION_SHORT.test(cand)) continue;
      if (cand === company) continue;
      if (cand.includes('·')) {
        const beforeDot = cand.split('·')[0].trim();
        position = beforeDot === company && ps[0] !== company ? ps[0] : beforeDot;
        break;
      }
      position = cand;
      break;
    }

    if (!position && ps[0] !== company) {
      position = ps[0].includes('·') ? ps[0].split('·')[0].trim() : ps[0];
    }

    let summary = '';
    let highlights = [];
    let city = '';

    for (let j = dateIdx + 1; j < ps.length; j++) {
      if (dateIndices.includes(j)) break;
      if (!city && ps[j].length < 40 && !ps[j].includes('•') && !/\d{4}/.test(ps[j]) && !looksLikeWorkText(ps[j])) {
        city = ps[j];
        continue;
      }
      if (ps[j].includes('\n') || ps[j].includes('•') || ps[j].length > 80) {
        ({ summary, highlights } = highlightsFromText(ps[j]));
        break;
      }
    }

    entries.push({
      name: company,
      position,
      startDate,
      endDate,
      summary,
      highlights,
      city,
    });
  }

  if (!entries.length && ps.length >= 2) {
    const dateLine = ps.find((p) => /\d{4}/.test(p)) || '';
    const { startDate, endDate } = parseDateRange(dateLine);
    const rest = ps.filter((p) => p !== dateLine);
    entries.push({
      name: rest[1] || company,
      position: rest[0] || '',
      startDate,
      endDate,
      summary: '',
      ...(() => {
        const block = rest.find((p) => p.includes('•') || p.includes('\n'));
        return block ? highlightsFromText(block) : { summary: '', highlights: [] };
      })(),
      city: '',
    });
  }

  return entries;
}

function scrapeWorkSdui() {
  const root = sectionCard('ExperienceTopLevelSection');
  if (!root) return [];
  const items = root.querySelectorAll('[componentkey^="entity-collection-item"]');
  return [...items].flatMap((item) => parseWorkItem(item));
}

function inferCityFromWork(work) {
  const city = work.map((entry) => entry.city).find((value) => value && value !== 'Remote');
  return city || '';
}

function stripWorkMeta(work) {
  return work.map(({ city: _city, ...entry }) => entry);
}

function parseEducationItem(item) {
  const ps = paragraphs(item);
  if (ps.length < 2) return null;
  const { startDate, endDate } = parseDateRange(ps[2] || '');
  return {
    institution: ps[0],
    studyType: ps[1],
    area: '',
    startDate,
    endDate,
  };
}

function scrapeEducationSdui() {
  const root = sectionCard('EducationTopLevelSection');
  if (!root) return [];

  const fromItems = [...root.querySelectorAll('[componentkey^="entity-collection-item"]')]
    .map((item) => parseEducationItem(item))
    .filter((item) => item && looksLikeEducationTriple(item.institution, item.studyType, `${item.startDate} ${item.endDate}`));
  if (fromItems.length) return fromItems;

  const ps = paragraphs(cardBody(root)).filter((p) => !/^(education|formation)$/i.test(p));
  const results = [];
  for (let i = 0; i + 2 < ps.length; i += 1) {
    if (!looksLikeEducationTriple(ps[i], ps[i + 1], ps[i + 2])) continue;
    const { startDate, endDate } = parseDateRange(ps[i + 2]);
    results.push({
      institution: ps[i],
      studyType: ps[i + 1],
      area: '',
      startDate,
      endDate,
    });
    i += 2;
  }
  return results;
}

function scrapeLanguagesSdui() {
  const root = sectionCard('LanguageTopLevel');
  if (!root) return [];

  const fromItems = [...root.querySelectorAll('[componentkey^="entity-collection-item"]')]
    .map((item) => {
      const ps = paragraphs(item);
      if (ps.length < 1) return null;
      return { language: ps[0], fluency: ps[1] || '' };
    })
    .filter((row) => row && looksLikeLanguagePair(row.language, row.fluency));

  if (fromItems.length) return fromItems;

  const ps = paragraphs(cardBody(root)).filter((p) => !/^(languages|langues)/i.test(p));
  const results = [];
  for (let i = 0; i < ps.length; i += 2) {
    const language = ps[i];
    const fluency = ps[i + 1] || '';
    if (!looksLikeLanguagePair(language, fluency)) continue;
    results.push({ language, fluency });
  }
  return results;
}

function scrapeSkillsSdui() {
  const root = sectionCard('SkillsTopLevelSection');
  if (!root) return [];
  const keywords = [...root.querySelectorAll('[componentkey^="entity-collection-item"] p')]
    .map((el) => text(el))
    .filter((k) => k.length > 1 && k.length < 80 && !looksLikeWorkText(k));
  if (!keywords.length) return [];
  return [{ name: 'Skills', keywords: [...new Set(keywords)] }];
}

function scrapeProjectsSdui() {
  const root = sectionCard('ProjectsTopLevel');
  if (!root) return [];
  return [...root.querySelectorAll('[componentkey^="entity-collection-item"]')].map((item) => {
    const ps = paragraphs(item);
    if (!ps.length) return null;
    const desc = ps.find((p) => p.length > 40 || p.includes('•')) || '';
    const highlights = desc ? desc.split('\n').map((l) => l.replace(/^•\s*/, '').trim()).filter(Boolean) : [];
    return {
      name: ps[0] || '',
      description: highlights[0] || ps[1] || '',
      url: '',
      startDate: '',
      endDate: '',
      highlights: highlights.slice(1),
    };
  }).filter((p) => p?.name);
}

async function scrapeSduiProfile(hints) {
  const topcard = scrapeTopcardSdui();
  const profileUrl = location.href.split('?')[0];
  const work = scrapeWorkSdui();
  const city = inferCityFromWork(work);

  return {
    basics: {
      name: hints.name,
      label: topcard.label,
      summary: '',
      profiles: [{ network: 'LinkedIn', url: profileUrl }],
      location: city ? { city, countryCode: '', region: '' } : undefined,
    },
    work: stripWorkMeta(work),
    education: scrapeEducationSdui(),
    skills: scrapeSkillsSdui(),
    languages: scrapeLanguagesSdui(),
    projects: scrapeProjectsSdui(),
  };
}

// --- Legacy LinkedIn layout (pre-SDUI) ---

function visibleLines(root) {
  return [...root.querySelectorAll('span[aria-hidden="true"]')]
    .map((el) => text(el))
    .filter(Boolean);
}

function sectionByHeading(key) {
  const keywords = {
    about: ['about', 'à propos', 'infos'],
    experience: ['experience', 'expérience'],
    education: ['education', 'formation'],
    skills: ['skills', 'compétences'],
  }[key] || [key];

  const anchor = document.getElementById(key);
  if (anchor) {
    const section = anchor.closest('section');
    if (section) return section;
  }

  for (const section of document.querySelectorAll('main section')) {
    const heading = text(section.querySelector('h2, h3'));
    if (keywords.some((word) => heading.toLowerCase().includes(word))) return section;
  }
  return null;
}

function scrapeWorkLegacy() {
  const section = sectionByHeading('experience');
  if (!section) return [];
  const items = section.querySelectorAll('li.artdeco-list__item, li.pvs-list__paged-list-item, ul > li');
  const results = [];
  for (const item of items) {
    const lines = visibleLines(item);
    const dateLine = lines.find((l) => /\d{4}/.test(l)) || '';
    const meta = lines.filter((l) => l !== dateLine);
    const position = meta[0] || '';
    const company = meta[1] || '';
    if (!position && !company) continue;
    const { startDate, endDate } = parseDateRange(dateLine);
    results.push({ name: company, position, startDate, endDate, summary: '', highlights: [] });
  }
  return results;
}

function scrapeEducationLegacy() {
  const section = sectionByHeading('education');
  if (!section) return [];
  return [...section.querySelectorAll('li')].map((item) => {
    const lines = visibleLines(item);
    const dateLine = lines.find((l) => /\d{4}/.test(l)) || '';
    const meta = lines.filter((l) => l !== dateLine);
    const { startDate, endDate } = parseDateRange(dateLine);
    return { institution: meta[1] || meta[0] || '', studyType: meta[0] || '', area: '', startDate, endDate };
  }).filter((e) => e.institution || e.studyType);
}

function scrapeLegacyProfile(hints) {
  const main = document.querySelector('main');
  const label = text(main?.querySelector('.text-body-medium'));
  return {
    basics: {
      name: hints.name,
      label,
      summary: text(sectionByHeading('about')),
      profiles: [{ network: 'LinkedIn', url: location.href.split('?')[0] }],
    },
    work: scrapeWorkLegacy(),
    education: scrapeEducationLegacy(),
    skills: [],
    languages: [],
    projects: [],
  };
}

async function scrapeProfile() {
  if (!document.querySelector('main') && !document.querySelector('[componentkey*="Topcard"]')) {
    throw new Error('Profile page not loaded : wait for the page and try again.');
  }

  await preparePage();

  const hints = await findProfileHints();
  if (!hints?.name) {
    throw new Error('Could not read profile name : scroll to the top of the profile and try again.');
  }

  if (isSduiProfile()) {
    return scrapeSduiProfile(hints);
  }
  return scrapeLegacyProfile(hints);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'cv-generator:scrape-profile') {
    scrapeProfile()
      .then((resume) => sendResponse({ ok: true, resume }))
      .catch((error) => sendResponse({ ok: false, error: error.message || String(error) }));
    return true;
  }
  return false;
});
