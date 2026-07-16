/**
 * Entry point for faq.html: loads localized FAQ content.
 */
import { initContentPage } from './content-page.js';

initContentPage({ i18nKey: 'faq', elementId: 'faq-content' }).catch((error) => {
  const el = document.getElementById('error');
  if (el) {
    el.textContent = error.message || String(error);
    el.classList.add('visible');
  }
});
