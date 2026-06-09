import { initContentPage } from './content-page.js';

initContentPage({ i18nKey: 'linkedin', elementId: 'linkedin-content' }).catch((error) => {
  const el = document.getElementById('error');
  if (el) {
    el.textContent = error.message || String(error);
    el.classList.add('visible');
  }
});
