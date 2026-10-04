/**
 * GA4 events (gtag). No-op when gtag is absent (empty id, blocked) or the
 * host is local / LAN. Never send resume content — template id and locale only.
 */

export const ANALYTICS_EVENTS = {
  viewTemplate: 'view_template',
  selectTemplate: 'select_template',
  printCv: 'print_cv',
  downloadHtml: 'download_html',
};

/** Dev, preview, home LAN, sslip.io — no pageviews, no events. */
export function isLocalAnalyticsHost(hostname) {
  const h = String(hostname ?? '');
  return (
    h === 'localhost'
    || h === '127.0.0.1'
    || h === '[::1]'
    || h === '::1'
    || h === 'sslip.io'
    || h.endsWith('.sslip.io')
    || /^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)
  );
}

/** Only call with i18n / static titles — never with resume data. */
export function setAnalyticsPageTitle(title) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  if (isLocalAnalyticsHost(window.location.hostname)) return;
  if (!title) return;
  window.gtag('set', { page_title: title });
}

export function trackEvent(name, params = {}) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  if (isLocalAnalyticsHost(window.location.hostname)) return;
  if (!name) return;
  window.gtag('event', name, params);
}

export function trackTemplateEvent(name, { templateId, locale } = {}) {
  const id = typeof templateId === 'string' ? templateId.trim() : '';
  if (!id) return;
  const params = { template_id: id };
  if (locale) params.locale = locale;
  trackEvent(name, params);
}
