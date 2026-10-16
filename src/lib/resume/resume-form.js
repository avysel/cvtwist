/**
 * JSON Resume model for the form editor: normalization, pruning empty sections,
 * and entry factories (work, education, skills, etc.).
 */
function str(value) {
  return value == null ? '' : String(value);
}

function linesToArray(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean);
}

function arrayToLines(items) {
  return (items || []).join('\n');
}

function csvToArray(text) {
  return text.split(',').map((s) => s.trim()).filter(Boolean);
}

function arrayToCsv(items) {
  return (items || []).join(', ');
}

function mapHighlights(items) {
  return [...(items || [])].map(str).filter(Boolean);
}

function normalizeLocation(loc) {
  const location = loc || {};
  return {
    address: str(location.address),
    postalCode: str(location.postalCode),
    city: str(location.city),
    countryCode: str(location.countryCode),
    region: str(location.region),
  };
}

function normalizeWorkLocation(loc) {
  if (!loc) return '';
  if (typeof loc === 'string') return str(loc);
  if (typeof loc === 'object') {
    const parts = [];
    if (loc.city) parts.push(str(loc.city));
    if (loc.region) parts.push(str(loc.region));
    if (loc.countryCode) parts.push(str(loc.countryCode));
    return parts.join(', ');
  }
  return '';
}

export function emptyProfile() {
  return { network: '', username: '', url: '' };
}

export function emptyWork() {
  return {
    name: '',
    position: '',
    url: '',
    startDate: '',
    endDate: '',
    description: '',
    summary: '',
    location: '',
    highlights: [],
  };
}

export function emptyVolunteer() {
  return {
    organization: '',
    position: '',
    url: '',
    startDate: '',
    endDate: '',
    summary: '',
    highlights: [],
  };
}

export function emptyEducation() {
  return {
    institution: '',
    url: '',
    area: '',
    studyType: '',
    startDate: '',
    endDate: '',
    score: '',
    courses: [],
  };
}

export function emptyAward() {
  return {
    title: '',
    date: '',
    awarder: '',
    summary: '',
  };
}

export function emptyCertificate() {
  return {
    name: '',
    date: '',
    issuer: '',
    url: '',
  };
}

export function emptyPublication() {
  return {
    name: '',
    publisher: '',
    releaseDate: '',
    url: '',
    summary: '',
  };
}

export function emptySkill() {
  return { name: '', level: '', keywords: [] };
}

export function emptyLanguage() {
  return { language: '', fluency: '' };
}

export function emptyInterest() {
  return { name: '', keywords: [] };
}

export function emptyReference() {
  return { name: '', reference: '' };
}

export function emptyProject() {
  return {
    name: '',
    description: '',
    url: '',
    startDate: '',
    endDate: '',
    entity: '',
    type: '',
    roles: [],
    keywords: [],
    highlights: [],
  };
}

export function normalizeResume(data) {
  const basics = data?.basics || {};
  const location = basics.location || {};

  const resume = {
    basics: {
      name: str(basics.name),
      label: str(basics.label),
      image: str(basics.image),
      email: str(basics.email),
      phone: str(basics.phone),
      url: str(basics.url),
      summary: str(basics.summary),
      location: normalizeLocation(location),
      profiles: (basics.profiles || []).map((p) => ({
        network: str(p.network),
        username: str(p.username),
        url: str(p.url),
      })),
    },
    work: (data?.work || []).map((w) => ({
      name: str(w.name),
      position: str(w.position),
      url: str(w.url),
      startDate: str(w.startDate),
      endDate: str(w.endDate),
      description: str(w.description),
      summary: str(w.summary),
      location: normalizeWorkLocation(w.location),
      highlights: mapHighlights(w.highlights),
    })),
    volunteer: (data?.volunteer || []).map((v) => ({
      organization: str(v.organization),
      position: str(v.position),
      url: str(v.url),
      startDate: str(v.startDate),
      endDate: str(v.endDate),
      summary: str(v.summary),
      highlights: mapHighlights(v.highlights),
    })),
    education: (data?.education || []).map((e) => ({
      institution: str(e.institution),
      url: str(e.url),
      area: str(e.area),
      studyType: str(e.studyType),
      startDate: str(e.startDate),
      endDate: str(e.endDate),
      score: str(e.score),
      courses: mapHighlights(e.courses),
    })),
    awards: (data?.awards || []).map((a) => ({
      title: str(a.title),
      date: str(a.date),
      awarder: str(a.awarder),
      summary: str(a.summary),
    })),
    certificates: (data?.certificates || []).map((c) => ({
      name: str(c.name),
      date: str(c.date),
      issuer: str(c.issuer),
      url: str(c.url),
    })),
    publications: (data?.publications || []).map((p) => ({
      name: str(p.name),
      publisher: str(p.publisher),
      releaseDate: str(p.releaseDate),
      url: str(p.url),
      summary: str(p.summary),
    })),
    skills: (data?.skills || []).map((s) => ({
      name: str(s.name),
      level: str(s.level),
      keywords: mapHighlights(s.keywords),
    })),
    languages: (data?.languages || []).map((l) => ({
      language: str(l.language),
      fluency: str(l.fluency),
    })),
    interests: (data?.interests || []).map((i) => ({
      name: str(i.name),
      keywords: mapHighlights(i.keywords),
    })),
    references: (data?.references || []).map((r) => ({
      name: str(r.name),
      reference: str(r.reference),
    })),
    projects: (data?.projects || []).map((p) => ({
      name: str(p.name),
      description: str(p.description),
      url: str(p.url),
      startDate: str(p.startDate),
      endDate: str(p.endDate),
      entity: str(p.entity),
      type: str(p.type),
      roles: mapHighlights(p.roles),
      keywords: mapHighlights(p.keywords),
      highlights: mapHighlights(p.highlights),
    })),
  };

  if (data?.$schema != null) resume.$schema = str(data.$schema);

  const meta = data?.meta;
  if (meta && typeof meta === 'object') {
    resume.meta = {
      canonical: str(meta.canonical),
      version: str(meta.version),
      lastModified: str(meta.lastModified),
    };
  }

  return resume;
}

export function pruneResume(resume) {
  const { location: _location, profiles: _profiles, ...basics } = resume.basics;
  const out = { basics };

  if (resume.basics.location) {
    const loc = Object.fromEntries(
      Object.entries(resume.basics.location).filter(([, v]) => v)
    );
    if (Object.keys(loc).length) out.basics.location = loc;
  }

  const profiles = resume.basics.profiles?.filter((p) => p.network || p.url);
  if (profiles?.length) out.basics.profiles = profiles;

  const work = resume.work?.filter((w) => w.name || w.position);
  if (work?.length) out.work = work;

  const volunteer = resume.volunteer?.filter((v) => v.organization || v.position);
  if (volunteer?.length) out.volunteer = volunteer;

  const education = resume.education?.filter((e) => e.institution || e.studyType);
  if (education?.length) out.education = education;

  const awards = resume.awards?.filter((a) => a.title || a.awarder);
  if (awards?.length) out.awards = awards;

  const certificates = resume.certificates?.filter((c) => c.name || c.issuer);
  if (certificates?.length) out.certificates = certificates;

  const publications = resume.publications?.filter((p) => p.name || p.publisher);
  if (publications?.length) out.publications = publications;

  const skills = resume.skills?.filter((s) => s.name || s.keywords?.length);
  if (skills?.length) out.skills = skills;

  const languages = resume.languages?.filter((l) => l.language);
  if (languages?.length) out.languages = languages;

  const interests = resume.interests?.filter((i) => i.name || i.keywords?.length);
  if (interests?.length) out.interests = interests;

  const references = resume.references?.filter((r) => r.name || r.reference);
  if (references?.length) out.references = references;

  const projects = resume.projects?.filter((p) => p.name || p.description);
  if (projects?.length) out.projects = projects;

  if (resume.$schema) out.$schema = resume.$schema;

  if (resume.meta) {
    const meta = Object.fromEntries(
      Object.entries(resume.meta).filter(([, v]) => v)
    );
    if (Object.keys(meta).length) out.meta = meta;
  }

  return out;
}

export { linesToArray, arrayToLines, csvToArray, arrayToCsv };
