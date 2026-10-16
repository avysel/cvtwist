/**
 * Shared Handlebars helpers (Node and browser): date/location formatting,
 * registerHandlebarsHelpers, and résumé render context construction.
 */
export function formatDate(dateStr, labels) {
  if (!dateStr) return '';
  if (/^\d{4}$/.test(dateStr)) return dateStr;
  const [year, month] = dateStr.split('-');
  if (!month) return year;
  const monthNum = parseInt(month, 10);
  if (labels.dateFormat === 'numeric') {
    return `${String(monthNum).padStart(2, '0')}/${year}`;
  }
  const monthsFull = labels.monthsFull || labels.months;
  return `${monthsFull[monthNum - 1]} ${year}`;
}

export function formatDateRange(start, end, labels) {
  if (!start) return '';
  const startFmt = formatDate(start, labels);
  if (!end) return `${startFmt} - ${labels.present}`;
  if (start === end) return startFmt;
  return `${startFmt} - ${formatDate(end, labels)}`;
}

function educationDateSuffix(start, end, labels) {
  if (!start || !end) return '';
  if (labels) return formatDateRange(start, end, labels);
  if (start === end) return start;
  return `${start}-${end}`;
}

export function isLeadershipSkill(name) {
  return Boolean(name && (name.startsWith('Leadership') || name === 'Autres compétences' || name === 'Other Skills'));
}

const SAFE_URL_PROTOCOLS = new Set(['http', 'https', 'mailto', 'tel']);

/** Empty string for scripted schemes (`javascript:`, `data:`…); browsers ignore control chars in schemes. */
export function safeHref(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(trimmed.replace(/[\u0000-\u0020\u007f]/g, ''));
  if (scheme && !SAFE_URL_PROTOCOLS.has(scheme[1].toLowerCase())) return '';
  return trimmed;
}

function withSafeUrls(value) {
  if (Array.isArray(value)) return value.map(withSafeUrls);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [
    key,
    key === 'url' && typeof v === 'string' ? safeHref(v) : withSafeUrls(v),
  ]));
}

export function shortHttpUrl(url) {
  if (!url || typeof url !== 'string') return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname + parsed.pathname.replace(/\/$/, '');
  } catch {
    return url;
  }
}

export function highlightHtml(text, escapeExpression) {
  if (!text) return '';
  const parts = [];
  const re = /(https?:\/\/[^\s<]+)/g;
  let last = 0;
  let match;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(escapeExpression(text.slice(last, match.index)));
    }
    const url = match[1];
    const href = escapeExpression(url);
    const display = escapeExpression(shortHttpUrl(url));
    parts.push(`<a href="${href}" target="_blank" rel="noopener noreferrer">${display}</a>`);
    last = re.lastIndex;
  }
  if (last < text.length) {
    parts.push(escapeExpression(text.slice(last)));
  }
  return parts.join('');
}

export function formatLocationLine(location) {
  if (!location || typeof location !== 'object') return '';
  const parts = [];
  if (location.address) parts.push(location.address);
  const locality = [location.postalCode, location.city].filter(Boolean).join(' ');
  if (locality) {
    parts.push(locality);
  } else if (location.city && location.countryCode === 'FR') {
    parts.push(`${location.city}, France`);
  } else if (location.city) {
    parts.push(location.city);
  }
  if (location.region) parts.push(location.region);
  if (parts.length) return parts.join(', ');
  if (location.city && location.countryCode === 'FR') return `${location.city}, France`;
  return location.city || '';
}

/** JSON Resume `work.location` is a string; accept legacy object shapes. */
export function formatWorkLocation(location) {
  if (!location) return '';
  if (typeof location === 'string') return location.trim();
  if (typeof location === 'object') return formatLocationLine(location);
  return '';
}

function buildProjectExtraLine(entity, type, roles, keywords) {
  const segments = [];
  if (entity) {
    segments.push(type ? `${entity} · ${type}` : entity);
  } else if (type) {
    segments.push(type);
  }
  if (roles?.length) segments.push(roles.join(', '));
  if (keywords?.length) segments.push(keywords.join(', '));
  return segments.join(' · ');
}

function httpLinkHtml(href, text, Handlebars) {
  const rawHref = safeHref(href);
  const label = typeof text === 'string' ? text.trim() : '';
  if (!rawHref) return Handlebars.escapeExpression(label);
  const escapedHref = Handlebars.escapeExpression(rawHref);
  const display = label || rawHref;
  const escapedDisplay = Handlebars.escapeExpression(display);
  if (rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
    return new Handlebars.SafeString(`<a href="${escapedHref}">${escapedDisplay}</a>`);
  }
  return new Handlebars.SafeString(
    `<a href="${escapedHref}" target="_blank" rel="noopener noreferrer">${escapedDisplay}</a>`
  );
}

export function formatSkillKeywords(keywords, Handlebars) {
  if (!keywords?.length) return '';
  const html = keywords
    .map((keyword) => Handlebars.escapeExpression(keyword))
    .join(', ');
  return new Handlebars.SafeString(html);
}

export function registerHandlebarsHelpers(Handlebars) {
  Handlebars.registerHelper('formatDate', function (dateStr, options) {
    const labels = options.data.root.labels;
    return formatDate(dateStr, labels);
  });

  Handlebars.registerHelper('formatDateRange', function (start, end, options) {
    const labels = options.data.root.labels;
    return formatDateRange(start, end, labels);
  });

  Handlebars.registerHelper('join', (items, separator) => (items || []).join(separator || ', '));

  Handlebars.registerHelper('eq', (a, b) => a === b);

  Handlebars.registerHelper('initial', (str) => {
    if (!str || typeof str !== 'string') return '?';
    return str.trim().charAt(0).toUpperCase();
  });

  Handlebars.registerHelper('isStackHighlight', (text) => (
    typeof text === 'string' && /^Stack:\s*/i.test(text)
  ));

  Handlebars.registerHelper('stackHighlightHtml', (text) => {
    if (!text || typeof text !== 'string') return '';
    const body = text.replace(/^Stack:\s*/i, '').trim();
    if (!body) return '';
    const html = body
      .split(',')
      .map((part) => `<strong>${Handlebars.escapeExpression(part.trim())}</strong>`)
      .join(', ');
    return new Handlebars.SafeString(html);
  });

  Handlebars.registerHelper('workMissionLine', (summary) => {
    if (!summary || typeof summary !== 'string') return '';
    const [mission] = summary.split(' · ');
    return mission?.trim() || '';
  });

  Handlebars.registerHelper('workClientLine', (summary) => {
    if (!summary || typeof summary !== 'string') return '';
    const parts = summary.split(' · ');
    return parts.length > 1 ? parts.slice(1).join(' · ').trim() : '';
  });

  Handlebars.registerHelper('hasContactInfo', function (options) {
    const basics = options.data.root.basics || {};
    const hasProfiles = Array.isArray(basics.profiles) && basics.profiles.length > 0;
    if (basics.email || basics.phone || basics.url || hasProfiles) {
      return options.fn(this);
    }
    return options.inverse(this);
  });

  Handlebars.registerHelper('isLeadershipSkill', (name) => isLeadershipSkill(name));

  Handlebars.registerHelper('locationLine', (location) => formatLocationLine(location));

  Handlebars.registerHelper('workLocation', (location) => formatWorkLocation(location));

  Handlebars.registerHelper('educationTitle', function (edu, options) {
    const join = options.data.root.labels.educationJoin;
    return [edu.studyType, edu.area].filter(Boolean).join(join);
  });

  Handlebars.registerHelper('educationSchool', function (edu, options) {
    const labels = options?.data?.root?.labels || {};
    const dates = educationDateSuffix(edu?.startDate, edu?.endDate, labels);
    return dates ? `${edu.institution} - ${dates}` : edu.institution;
  });

  Handlebars.registerHelper('companyLine', (name, summary) => {
    if (summary && name && summary !== name) return `${name} · ${summary}`;
    return name || summary || '';
  });

  Handlebars.registerHelper('volunteerOrgLine', (organization, summary) => {
    if (summary && organization && summary !== organization) {
      return `${organization} · ${summary}`;
    }
    return organization || summary || '';
  });

  function orgMetaHtml(primary, secondary, url, location) {
    const parts = [];
    const org = typeof primary === 'string' ? primary.trim() : '';
    const context = typeof secondary === 'string' ? secondary.trim() : '';
    const href = safeHref(url);
    const loc = formatWorkLocation(location);
    if (org) {
      const escapedOrg = Handlebars.escapeExpression(org);
      let orgInner = href
        ? `<a href="${Handlebars.escapeExpression(href)}" target="_blank" rel="noopener noreferrer">${escapedOrg}</a>`
        : escapedOrg;
      if (loc) {
        orgInner += ` (${Handlebars.escapeExpression(loc)})`;
      }
      parts.push(`<span class="entry-org-name">${orgInner}</span>`);
    }
    if (context && context !== org) {
      if (parts.length) parts.push('<span class="entry-org-sep"> · </span>');
      parts.push(`<span class="entry-context">${Handlebars.escapeExpression(context)}</span>`);
    }
    if (!parts.length) return '';
    return new Handlebars.SafeString(parts.join(''));
  }

  Handlebars.registerHelper('companyMetaHtml', (name, description, url, location) => (
    orgMetaHtml(name, description, url, location)
  ));

  Handlebars.registerHelper('volunteerOrgMetaHtml', (organization, url) => (
    orgMetaHtml(organization, '', url)
  ));

  Handlebars.registerHelper('entrySummaryHtml', function (summary, options) {
    if (!summary) return '';
    const cls = options.hash.class || 'entry-meta';
    return new Handlebars.SafeString(
      `<p class="${cls}">${Handlebars.escapeExpression(summary)}</p>`
    );
  });

  Handlebars.registerHelper('projectExtraMetaHtml', function (entity, type, roles, keywords, options) {
    const line = buildProjectExtraLine(entity, type, roles, keywords);
    if (!line) return '';
    const cls = options.hash.class || 'entry-meta';
    return new Handlebars.SafeString(
      `<p class="${cls}">${Handlebars.escapeExpression(line)}</p>`
    );
  });

  Handlebars.registerHelper('profileLinkText', (network, username, url) => {
    if (username) return username;
    if (network) return network;
    return shortHttpUrl(url);
  });

  Handlebars.registerHelper('httpLink', (url, text) => httpLinkHtml(url, text, Handlebars));

  Handlebars.registerHelper('namedHttpLink', (url, name) => httpLinkHtml(url, name, Handlebars));

  Handlebars.registerHelper('profileLinkHtml', function (network, username, url, options) {
    return httpLinkHtml(url, url, Handlebars);
  });

  Handlebars.registerHelper('educationSchoolHtml', function (edu, options) {
    const labels = options?.data?.root?.labels || {};
    const dates = educationDateSuffix(edu?.startDate, edu?.endDate, labels);
    const school = dates ? `${edu.institution} - ${dates}` : (edu?.institution || '');
    return httpLinkHtml(edu?.url, school, Handlebars);
  });

  Handlebars.registerHelper('skillKeywords', function (keywords) {
    return formatSkillKeywords(keywords, Handlebars);
  });

  Handlebars.registerHelper('skillPill', function (keyword) {
    return new Handlebars.SafeString(
      `<span class="pill">${Handlebars.escapeExpression(keyword)}</span>`
    );
  });

  Handlebars.registerHelper('highlightHtml', (text) => {
    if (!text) return '';
    return new Handlebars.SafeString(highlightHtml(text, Handlebars.escapeExpression.bind(Handlebars)));
  });

  Handlebars.registerHelper('profileShortUrl', (url) => shortHttpUrl(url));
}

export function buildRenderContext(resume, locale, labels, styles, templateOptions = {}) {
  const mergedLabels = {
    ...labels,
    dateFormat: templateOptions.dateFormat || labels.dateFormat || 'full',
  };
  return {
    ...withSafeUrls(resume),
    locale,
    lang: locale,
    labels: mergedLabels,
    styles,
  };
}
