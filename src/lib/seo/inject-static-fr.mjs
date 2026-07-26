function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

function setTitle(html, title) {
  if (!title) return html;
  return html.replace(/<title>\s*<\/title>/i, `<title>${escapeHtml(title)}</title>`);
}

function setMetaDescription(html, description) {
  if (!description) return html;
  return html.replace(
    /<meta name="description" content="">/i,
    `<meta name="description" content="${escapeAttr(description)}">`,
  );
}

function setInnerById(html, id, innerHTML) {
  const re = new RegExp(
    `(<([a-zA-Z0-9]+)([^>]*\\sid="${id}"[^>]*)>)([\\s\\S]*?)(</\\2>)`,
    'i',
  );
  if (!re.test(html)) return html;
  return html.replace(re, `$1${innerHTML}$5`);
}

function setTextById(html, id, text) {
  if (!text) return html;
  return setInnerById(html, id, escapeHtml(text));
}

function setAttrById(html, id, attr, value) {
  if (!value) return html;
  const re = new RegExp(`(<([a-zA-Z0-9]+)([^>]*\\sid="${id}"[^>]*)>)`, 'i');
  return html.replace(re, (match, open, tag, attrs) => {
    const withoutAttr = attrs.replace(new RegExp(`\\s${attr}="[^"]*"`, 'i'), '');
    return `<${tag}${withoutAttr} ${attr}="${escapeAttr(value)}">`;
  });
}

function buildHeroLead(t, siteConfig) {
  const jsonResumeHomeUrl = siteConfig.links?.jsonResumeHome || 'https://jsonresume.org/';
  const before = t.heroLeadBefore || '';
  const name = t.heroFormatName || '';
  const after = t.heroLeadAfter || '';
  const linkLabel = t.heroFormatLinkLabel || '';
  const linkAttrs = linkLabel ? ` aria-label="${escapeAttr(linkLabel)}"` : '';
  return `${escapeHtml(before)}<a class="hero-format-name" href="${escapeAttr(jsonResumeHomeUrl)}" target="_blank" rel="noopener noreferrer"${linkAttrs}><strong>${escapeHtml(name)}</strong></a>${escapeHtml(after)}`;
}

function buildHeroBenefits(t) {
  const items = Array.isArray(t.heroBenefits) ? t.heroBenefits : [];
  if (!items.length) return { html: '', attrs: '' };
  const pills = items
    .map((item) => `                    <li class="hero-benefits__pill">${escapeHtml(item)}</li>`)
    .join('\n');
  const aria = t.heroBenefitsLabel
    ? ` aria-label="${escapeAttr(t.heroBenefitsLabel)}"`
    : '';
  return {
    html: `\n${pills}\n                `,
    attrs: aria,
  };
}

function setHeroBenefits(html, t) {
  const { html: pills, attrs } = buildHeroBenefits(t);
  if (!pills.trim()) return html;
  const re = /(<ul class="hero-benefits" id="hero-benefits")([^>]*)>([\s\S]*?)<\/ul>/i;
  return html.replace(re, `$1${attrs}>${pills}</ul>`);
}

import { socialMetaTags } from './seo.mjs';

const SEO_HEAD_MARKER = '<!-- cv-seo-head -->';

function injectSocialMeta(html, meta) {
  const tags = socialMetaTags(meta);
  if (!tags) return html;
  if (html.includes(SEO_HEAD_MARKER)) {
    return html.replace(SEO_HEAD_MARKER, `${tags}\n    ${SEO_HEAD_MARKER}`);
  }
  return html.replace(/<\/head>/i, `    ${tags}\n</head>`);
}

function buildEditorLabel(t, siteConfig) {
  const schemaUrl = siteConfig.links?.jsonResume || 'https://jsonresume.org/schema';
  const linkLabel = t.editorLabelLink || '';
  const link = linkLabel
    ? `<a href="${escapeAttr(schemaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(linkLabel)}</a>`
    : '';
  return `${escapeHtml(t.editorLabelPrefix || '')}${link}${escapeHtml(t.editorLabelSuffix || '')}`;
}

/** Inject default-locale (FR) copy into HTML for crawlers and first paint. */
export function injectStaticFr(html, { page, pagePath = '', tool, content, siteConfig }) {
  if (!tool && !content) return html;

  let out = html;

  if (page === 'index' && tool) {
    const title = tool.homePageTitle || tool.pageTitle || siteConfig?.title;
    const description = tool.seoDescription;
    out = setTitle(out, title);
    out = setMetaDescription(out, description);
    out = injectSocialMeta(out, { title, description, pagePath, siteConfig });
    out = setTextById(out, 'hero-title', tool.heroTitle);
    if (tool.heroLeadBefore || tool.heroFormatName || tool.heroLeadAfter) {
      out = setInnerById(out, 'hero-lead', buildHeroLead(tool, siteConfig));
    }
    out = setHeroBenefits(out, tool);
    out = setAttrById(out, 'product-hunt-badge-img', 'alt', tool.heroProductHuntAlt);
    out = setTextById(out, 'hero-cta', tool.heroCta);
    out = setTextById(out, 'hero-cta-secondary', tool.heroCtaSecondary);
    out = setTextById(out, 'app-loading-label', tool.appLoading || tool.editorLoading);
    out = setInnerById(out, 'editor-label', buildEditorLabel(tool, siteConfig));
    out = setTextById(out, 'editor-mode-form', tool.formModeForm);
    out = setTextById(out, 'editor-mode-json', tool.formModeJson);
    out = setTextById(out, 'load-file', tool.loadFile);
    out = setTextById(out, 'load-example', tool.loadExample);
    out = setTextById(out, 'download-menu-trigger', tool.downloadJson);
    out = setTextById(out, 'download-json', tool.downloadJsonItem);
    out = setTextById(out, 'download-tex', tool.downloadTexItem);
    out = setTextById(out, 'copy-json', tool.copyJson);
    out = setTextById(out, 'format-json', tool.formatJson);
    out = setTextById(out, 'editor-loading-label', tool.editorLoading);
    out = setTextById(out, 'preview-label', tool.previewLabel);
    out = setTextById(out, 'label-template', tool.template);
    out = setTextById(out, 'display-html', tool.displayHtml);
    out = setTextById(out, 'print-pdf', tool.printPdf);
    out = setTextById(out, 'preview-loading-label', tool.templateLoading || tool.editorLoading);
    if (tool.confirmCancel) {
      out = out.replace(
        /(<button type="button" class="confirm-dialog__btn confirm-dialog__btn--secondary confirm-dialog__cancel">)\s*<\/button>/i,
        `$1${escapeHtml(tool.confirmCancel)}</button>`,
      );
    }
    if (tool.confirmOk) {
      out = out.replace(
        /(<button type="button" class="confirm-dialog__btn confirm-dialog__ok">)\s*<\/button>/i,
        `$1${escapeHtml(tool.confirmOk)}</button>`,
      );
    }
    out = setAttrById(out, 'preview-frame', 'title', tool.previewFrameTitle);
    out = setAttrById(out, 'json-input', 'placeholder', tool.jsonPlaceholder);
    if (tool.editorModeGroupLabel) {
      out = out.replace(
        /(<div class="editor-mode-toggle" role="group")>/i,
        `$1 aria-label="${escapeAttr(tool.editorModeGroupLabel)}">`,
      );
    }
    return out;
  }

  if ((page === 'faq' || page === 'terms') && content) {
    const title = content.pageTitle;
    const description = content.seoDescription || content.pageTitle;
    out = setTitle(out, title);
    out = setMetaDescription(out, description);
    out = injectSocialMeta(out, { title, description, pagePath, siteConfig });
    if (content.html) {
      const articleId = page === 'faq' ? 'faq-content' : 'terms-content';
      out = setInnerById(out, articleId, content.html);
    }
    return out;
  }

  return out;
}
