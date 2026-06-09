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

export function emptyProfile() {
  return { network: '', username: '', url: '' };
}

export function emptyWork() {
  return {
    name: '',
    position: '',
    startDate: '',
    endDate: '',
    summary: '',
    highlights: [],
  };
}

export function emptyEducation() {
  return {
    institution: '',
    area: '',
    studyType: '',
    startDate: '',
    endDate: '',
  };
}

export function emptySkill() {
  return { name: '', keywords: [] };
}

export function emptyLanguage() {
  return { language: '', fluency: '' };
}

export function emptyProject() {
  return {
    name: '',
    description: '',
    url: '',
    startDate: '',
    endDate: '',
    highlights: [],
  };
}

export function normalizeResume(data) {
  const basics = data?.basics || {};
  const location = basics.location || {};

  return {
    basics: {
      name: str(basics.name),
      label: str(basics.label),
      email: str(basics.email),
      phone: str(basics.phone),
      url: str(basics.url),
      summary: str(basics.summary),
      location: {
        city: str(location.city),
        countryCode: str(location.countryCode),
        region: str(location.region),
      },
      profiles: (basics.profiles || []).map((p) => ({
        network: str(p.network),
        username: str(p.username),
        url: str(p.url),
      })),
    },
    work: (data?.work || []).map((w) => ({
      name: str(w.name),
      position: str(w.position),
      startDate: str(w.startDate),
      endDate: str(w.endDate),
      summary: str(w.summary),
      highlights: [...(w.highlights || [])].map(str).filter(Boolean),
    })),
    education: (data?.education || []).map((e) => ({
      institution: str(e.institution),
      area: str(e.area),
      studyType: str(e.studyType),
      startDate: str(e.startDate),
      endDate: str(e.endDate),
    })),
    skills: (data?.skills || []).map((s) => ({
      name: str(s.name),
      keywords: [...(s.keywords || [])].map(str).filter(Boolean),
    })),
    languages: (data?.languages || []).map((l) => ({
      language: str(l.language),
      fluency: str(l.fluency),
    })),
    projects: (data?.projects || []).map((p) => ({
      name: str(p.name),
      description: str(p.description),
      url: str(p.url),
      startDate: str(p.startDate),
      endDate: str(p.endDate),
      highlights: [...(p.highlights || [])].map(str).filter(Boolean),
    })),
  };
}

export function pruneResume(resume) {
  const out = { basics: { ...resume.basics } };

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

  const education = resume.education?.filter((e) => e.institution || e.studyType);
  if (education?.length) out.education = education;

  const skills = resume.skills?.filter((s) => s.name || s.keywords?.length);
  if (skills?.length) out.skills = skills;

  const languages = resume.languages?.filter((l) => l.language);
  if (languages?.length) out.languages = languages;

  const projects = resume.projects?.filter((p) => p.name || p.description);
  if (projects?.length) out.projects = projects;

  return out;
}

export { linesToArray, arrayToLines, csvToArray, arrayToCsv };
