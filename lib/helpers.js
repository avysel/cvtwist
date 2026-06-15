export const SCRUM_URL = 'https://www.scrum.org/user/594885';

export function formatDate(dateStr, labels) {
  if (!dateStr) return '';
  if (/^\d{4}$/.test(dateStr)) return dateStr;
  const [year, month] = dateStr.split('-');
  if (!month) return year;
  return `${labels.months[parseInt(month, 10) - 1]} ${year}`;
}

export function formatDateRange(start, end, labels) {
  const startFmt = formatDate(start, labels);
  if (!end) return `${startFmt} - ${labels.present}`;
  return `${startFmt} - ${formatDate(end, labels)}`;
}

export function isLeadershipSkill(name) {
  return Boolean(name && (name.startsWith('Leadership') || name === 'Autres compétences' || name === 'Other Skills'));
}

export function linkifyHighlight(text) {
  return text.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
  );
}

export function formatSkillKeywords(keywords, labels, Handlebars) {
  if (!keywords?.length) return '';
  const html = keywords
    .map((keyword) => {
      if (keyword === 'PSM I') {
        return `PSM I (<a href="${SCRUM_URL}" target="_blank" rel="noopener noreferrer">${labels.scrumCert}</a>)`;
      }
      return Handlebars.escapeExpression(keyword);
    })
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

  Handlebars.registerHelper('locationLine', (location) => {
    if (!location) return '';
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
  });

  Handlebars.registerHelper('educationTitle', function (edu, options) {
    const join = options.data.root.labels.educationJoin;
    return [edu.studyType, edu.area].filter(Boolean).join(join);
  });

  Handlebars.registerHelper('educationSchool', (edu) => {
    const dates = edu.startDate && edu.endDate ? `${edu.startDate}-${edu.endDate}` : '';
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

  function orgMetaHtml(primary, secondary, url) {
    const parts = [];
    const org = typeof primary === 'string' ? primary.trim() : '';
    const context = typeof secondary === 'string' ? secondary.trim() : '';
    const href = typeof url === 'string' ? url.trim() : '';
    if (org) {
      const escapedOrg = Handlebars.escapeExpression(org);
      const orgInner = href
        ? `<a href="${Handlebars.escapeExpression(href)}" target="_blank" rel="noopener noreferrer">${escapedOrg}</a>`
        : escapedOrg;
      parts.push(`<span class="entry-org-name">${orgInner}</span>`);
    }
    if (context && context !== org) {
      if (parts.length) parts.push('<span class="entry-org-sep"> · </span>');
      parts.push(`<span class="entry-context">${Handlebars.escapeExpression(context)}</span>`);
    }
    if (!parts.length) return '';
    return new Handlebars.SafeString(parts.join(''));
  }

  Handlebars.registerHelper('companyMetaHtml', (name, summary, url) => orgMetaHtml(name, summary, url));

  Handlebars.registerHelper('volunteerOrgMetaHtml', (organization, summary, url) => (
    orgMetaHtml(organization, summary, url)
  ));

  Handlebars.registerHelper('skillKeywords', function (keywords, options) {
    return formatSkillKeywords(keywords, options.data.root.labels, Handlebars);
  });

  Handlebars.registerHelper('skillPill', function (keyword, options) {
    const labels = options.data.root.labels;
    if (keyword === 'PSM I') {
      return new Handlebars.SafeString(
        `<span class="pill">PSM I (<a href="${SCRUM_URL}" target="_blank" rel="noopener noreferrer">${labels.scrumCert}</a>)</span>`
      );
    }
    return new Handlebars.SafeString(
      `<span class="pill">${Handlebars.escapeExpression(keyword)}</span>`
    );
  });

  Handlebars.registerHelper('highlightHtml', (text) => {
    if (!text) return '';
    return new Handlebars.SafeString(linkifyHighlight(Handlebars.escapeExpression(text)));
  });

  Handlebars.registerHelper('profileShortUrl', (url) => {
    if (!url) return '';
    try {
      const parsed = new URL(url);
      return parsed.hostname + parsed.pathname.replace(/\/$/, '');
    } catch {
      return url;
    }
  });
}

export function buildRenderContext(resume, locale, labels, styles) {
  return {
    ...resume,
    locale,
    lang: locale,
    labels,
    styles,
  };
}
