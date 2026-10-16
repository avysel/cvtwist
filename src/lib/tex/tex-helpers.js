/**
 * LaTeX escaping and Handlebars helpers for .tex export.
 */
import {
  formatDate,
  formatDateRange,
  formatLocationLine,
  formatWorkLocation,
  shortHttpUrl,
} from '../resume/helpers.js';

function educationDateSuffix(start, end, labels) {
  if (!start || !end) return '';
  return formatDateRange(start, end, labels);
}

const LATEX_ESCAPES = {
  '\\': '\\textbackslash{}',
  '{': '\\{',
  '}': '\\}',
  '#': '\\#',
  '%': '\\%',
  '&': '\\&',
  $: '\\$',
  _: '\\_',
  '^': '\\^{}',
  '~': '\\~{}',
};

/** Single pass: escaping `\` first would otherwise re-escape the braces of `\textbackslash{}`. */
export function latexEscape(text) {
  if (text == null) return '';
  return String(text).replace(/[\\{}#%&$_^~]/g, (char) => LATEX_ESCAPES[char]);
}

function latexUrl(url) {
  if (!url || typeof url !== 'string') return '';
  return url.trim()
    .replace(/\\/g, '/')
    .replace(/#/g, '\\#')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

function texHref(url, label) {
  const rawUrl = typeof url === 'string' ? url.trim() : '';
  const text = label || shortHttpUrl(rawUrl) || rawUrl;
  if (!rawUrl) return latexEscape(text);
  return `\\href{${latexUrl(rawUrl)}}{${latexEscape(text)}}`;
}

function highlightTex(text) {
  if (!text) return '';
  const re = /(https?:\/\/[^\s]+)/g;
  let last = 0;
  let match;
  const parts = [];
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(latexEscape(text.slice(last, match.index)));
    }
    const url = match[1];
    parts.push(texHref(url, shortHttpUrl(url)));
    last = re.lastIndex;
  }
  if (last < text.length) {
    parts.push(latexEscape(text.slice(last)));
  }
  return parts.join('');
}

function orgMetaTex(primary, secondary, url, location) {
  const org = typeof primary === 'string' ? primary.trim() : '';
  const context = typeof secondary === 'string' ? secondary.trim() : '';
  const loc = formatWorkLocation(location);
  const parts = [];
  if (org) {
    let orgPart = url ? `\\textit{${texHref(url, org)}}` : `\\textit{${latexEscape(org)}}`;
    if (loc) orgPart += ` (${latexEscape(loc)})`;
    parts.push(orgPart);
  }
  if (context && context !== org) {
    if (parts.length) parts.push('\\textbullet{}');
    parts.push(latexEscape(context));
  }
  return parts.join(' ');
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

export function registerTexHandlebarsHelpers(Handlebars) {
  Handlebars.registerHelper('or', (...args) => {
    args.pop();
    return args.some(Boolean);
  });

  Handlebars.registerHelper('latexEscape', (text) => (
    new Handlebars.SafeString(latexEscape(text))
  ));

  Handlebars.registerHelper('texHref', (url, label) => (
    new Handlebars.SafeString(texHref(url, label))
  ));

  Handlebars.registerHelper('companyMetaTex', (name, description, url, location) => (
    new Handlebars.SafeString(orgMetaTex(name, description, url, location))
  ));

  Handlebars.registerHelper('volunteerOrgMetaTex', (organization, url) => (
    new Handlebars.SafeString(orgMetaTex(organization, '', url))
  ));

  Handlebars.registerHelper('highlightTex', (text) => (
    new Handlebars.SafeString(highlightTex(text))
  ));

  Handlebars.registerHelper('profileLinkTex', function (network, username, url, options) {
    const labels = options?.data?.root?.labels || {};
    const colon = labels.profileLinkColon ?? ': ';
    const short = shortHttpUrl(url);
    const netLabel = network || short || '';
    const label = network && short ? `${network}${colon}${short}` : (short || netLabel);
    return new Handlebars.SafeString(texHref(url, label));
  });

  Handlebars.registerHelper('educationSchoolTex', function (edu, options) {
    const labels = options?.data?.root?.labels || {};
    const dates = educationDateSuffix(edu?.startDate, edu?.endDate, labels);
    const school = dates ? `${edu.institution} - ${dates}` : (edu?.institution || '');
    return new Handlebars.SafeString(
      edu?.url ? texHref(edu.url, school) : latexEscape(school),
    );
  });

  Handlebars.registerHelper('skillKeywordsTex', (keywords) => {
    if (!keywords?.length) return '';
    return new Handlebars.SafeString(
      keywords.map((keyword) => latexEscape(keyword)).join(',\\allowbreak '),
    );
  });

  Handlebars.registerHelper('projectExtraMetaTex', (entity, type, roles, keywords) => {
    const line = buildProjectExtraLine(entity, type, roles, keywords);
    return line ? new Handlebars.SafeString(latexEscape(line)) : '';
  });

  Handlebars.registerHelper('texImage', (imagePath) => {
    if (!imagePath || typeof imagePath !== 'string') return '';
    if (/^https?:\/\//i.test(imagePath.trim())) return '';
    return new Handlebars.SafeString(
      `\\includegraphics[width=22mm,height=28mm,keepaspectratio]{${latexEscape(imagePath.trim())}}`,
    );
  });

  Handlebars.registerHelper('mailtoTex', (email) => {
    const addr = typeof email === 'string' ? email.trim() : '';
    return new Handlebars.SafeString(addr ? texHref(`mailto:${addr}`, addr) : '');
  });

  Handlebars.registerHelper('telTex', (phone) => {
    const num = typeof phone === 'string' ? phone.trim() : '';
    return new Handlebars.SafeString(num ? texHref(`tel:${num}`, num) : '');
  });

  Handlebars.registerHelper('texSep', () => new Handlebars.SafeString('\\quad\\textbullet\\quad'));
}
