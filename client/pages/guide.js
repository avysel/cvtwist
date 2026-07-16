/**
 * Entry point for create-template.html: loads the template authoring guide.
 */
import { initContentPage } from './content-page.js';

initContentPage({ i18nKey: 'guide', elementId: 'guide-content' }).catch((error) => {
  const el = document.getElementById('error');
  if (el) {
    el.textContent = error.message || String(error);
    el.classList.add('visible');
  }
});
