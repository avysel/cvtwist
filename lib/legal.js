/**
 * Interpolates {{key}} placeholders in legal page HTML from config/site.json.
 */
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Replace `{{key}}` placeholders in legal page HTML from `config/site.json`. */
export function interpolateLegal(html, siteConfig) {
  const legal = siteConfig?.legal || {};
  const hosting = legal.hosting || {};
  const contactEmail = (legal.contactEmail || '').trim();
  const contactUrl = (legal.contactUrl || siteConfig?.links?.source || '').trim();
  const contactHtml = contactEmail
    ? `<a href="mailto:${escapeHtml(contactEmail)}">${escapeHtml(contactEmail)}</a>`
    : contactUrl
      ? `<a href="${escapeHtml(contactUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(contactUrl)}</a>`
      : '';

  const vars = {
    siteUrl: escapeHtml(siteConfig?.siteUrl || ''),
    siteTitle: escapeHtml(siteConfig?.title || 'CV Generator'),
    publisher: escapeHtml(legal.publisher || siteConfig?.title || 'CV Generator'),
    lastUpdated: escapeHtml(legal.lastUpdated || ''),
    sourceUrl: escapeHtml(siteConfig?.links?.source || ''),
    hostingName: escapeHtml(hosting.name || 'GitHub Pages'),
    hostingCompany: escapeHtml(hosting.company || 'GitHub, Inc.'),
    hostingAddress: escapeHtml(hosting.address || ''),
    contactHtml,
  };

  return html.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '');
}
