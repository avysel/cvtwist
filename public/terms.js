/**
 * Entry point for terms.html: loads localized terms of use content.
 */
import { initContentPage } from './content-page.js';

initContentPage({ i18nKey: 'terms', elementId: 'terms-content' }).catch((error) => {
  const el = document.getElementById('error');
  if (el) {
    el.textContent = error.message || String(error);
    el.classList.add('visible');
  }
});
