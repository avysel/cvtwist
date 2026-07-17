/**
 * Print and provenance utilities injected into every résumé HTML document:
 * hyphenation rules, print baseline, pagination, watermark, generator meta, and data-cv-generator markers.
 */
import { PRINT_BASELINE_CSS } from './print-baseline.mjs';
import { PRINT_PAGINATION_CSS } from './print-pagination.mjs';
function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}

/** Build provenance markers from `config/site.json`. */
export function resolveProvenance(siteConfig = {}) {
  const provenance = siteConfig.provenance || {};
  const siteUrl = (siteConfig.siteUrl || '').trim();
  const id = (provenance.id || 'cv-generator').trim();
  const version = (provenance.version || '1').trim();
  const generatorName = (
    provenance.generatorName || siteConfig.title || 'CV Twist'
  ).trim();
  const watermarkLabel = (
    provenance.watermarkLabel || generatorName
  ).trim();

  return {
    id,
    version,
    marker: `${id}/${version}`,
    generatorName,
    watermarkLabel,
    watermarkEnabled: provenance.watermarkEnabled !== false,
    siteUrl,
  };
}

const NO_WORD_HYPHEN_CSS = `
html, body, .resume, .resume * {
  hyphens: none !important;
  -webkit-hyphens: none !important;
  -ms-hyphens: none !important;
  word-break: normal !important;
  overflow-wrap: break-word;
}
`;

const PRINT_LINK_CSS = `
@media print {
  a[href]::after,
  a[href]::before {
    content: none !important;
  }
}
`;

const WATERMARK_CSS = `
@media print {
  .cv-provenance {
    display: block;
    position: fixed;
    bottom: 2mm;
    right: 3mm;
    z-index: 9999;
    margin: 0;
    padding: 0;
    font-family: system-ui, sans-serif;
    font-size: 6pt;
    font-weight: 400;
    line-height: 1;
    letter-spacing: 0.02em;
    color: #000;
    opacity: 0.15;
    pointer-events: none;
    user-select: none;
  }
}

@media screen {
  .cv-provenance {
    display: none !important;
  }
}
`;

function injectHeadMarkers(html, provenance) {
  const metaContent = provenance.siteUrl
    ? `${provenance.generatorName} (${provenance.siteUrl})`
    : provenance.generatorName;
  const meta = `<meta name="generator" content="${escapeHtmlAttr(metaContent)}">`;
  const watermarkCss = provenance.watermarkEnabled ? WATERMARK_CSS : '';
  const style = `<style id="print-utils">${NO_WORD_HYPHEN_CSS}\n${PRINT_BASELINE_CSS}\n${PRINT_LINK_CSS}\n${watermarkCss}${PRINT_PAGINATION_CSS}</style>`;
  return html.replace('</head>', `${meta}\n${style}\n</head>`);
}

function injectBodyMarkers(html, provenance) {
  const marker = escapeHtmlAttr(provenance.marker);
  let out = html.replace('<body>', `<body data-cv-generator="${marker}">`);
  const label = escapeHtmlAttr(provenance.watermarkLabel);
  const provenanceEl = provenance.watermarkEnabled
    ? `<div class="cv-provenance" aria-hidden="true">${label}</div>\n`
    : '';
  const comment = provenance.siteUrl
    ? `<!-- ${provenance.marker} ${provenance.siteUrl} -->`
    : `<!-- ${provenance.marker} -->`;
  return out.replace('</body>', `${provenanceEl}${comment}\n</body>`);
}

export function injectPrintUtilities(html, siteConfig) {
  const provenance = resolveProvenance(siteConfig);
  return injectBodyMarkers(injectHeadMarkers(html, provenance), provenance);
}
