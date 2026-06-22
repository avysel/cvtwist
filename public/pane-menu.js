/** Collapsible action menus in editor/preview pane headers (mobile burger). */
const MOBILE_MQ = '(max-width: 900px)';

function closeMenu(menu) {
  menu.classList.remove('is-open');
  const trigger = menu.querySelector('.pane-menu__trigger');
  const panel = menu.querySelector('.pane-menu__panel');
  trigger?.setAttribute('aria-expanded', 'false');
  if (window.matchMedia(MOBILE_MQ).matches) {
    panel?.setAttribute('hidden', '');
  }
}

function openMenu(menu) {
  menu.classList.add('is-open');
  const trigger = menu.querySelector('.pane-menu__trigger');
  const panel = menu.querySelector('.pane-menu__panel');
  trigger?.setAttribute('aria-expanded', 'true');
  panel?.removeAttribute('hidden');
}

function syncMenuForViewport(menu) {
  const panel = menu.querySelector('.pane-menu__panel');
  const trigger = menu.querySelector('.pane-menu__trigger');
  if (!window.matchMedia(MOBILE_MQ).matches) {
    menu.classList.remove('is-open');
    panel?.removeAttribute('hidden');
    trigger?.setAttribute('aria-expanded', 'false');
  } else if (!menu.classList.contains('is-open')) {
    panel?.setAttribute('hidden', '');
    trigger?.setAttribute('aria-expanded', 'false');
  }
}

/** @param {{ editorMenuLabel?: string, previewMenuLabel?: string }} [labels] */
export function initPaneMenus(labels = {}) {
  const menus = document.querySelectorAll('[data-pane-menu]');
  if (!menus.length) return;

  menus.forEach((menu) => {
    const kind = menu.getAttribute('data-pane-menu');
    const trigger = menu.querySelector('.pane-menu__trigger');
    const panel = menu.querySelector('.pane-menu__panel');
    if (!trigger || !panel) return;

    if (kind === 'editor' && labels.editorMenuLabel) {
      trigger.setAttribute('aria-label', labels.editorMenuLabel);
    }
    if (kind === 'preview' && labels.previewMenuLabel) {
      trigger.setAttribute('aria-label', labels.previewMenuLabel);
    }

    syncMenuForViewport(menu);

    trigger.addEventListener('click', (event) => {
      event.stopPropagation();
      if (!window.matchMedia(MOBILE_MQ).matches) return;
      if (menu.classList.contains('is-open')) closeMenu(menu);
      else {
        menus.forEach((other) => {
          if (other !== menu) closeMenu(other);
        });
        openMenu(menu);
      }
    });

    panel.querySelectorAll('button, [role="menuitem"]').forEach((item) => {
      item.addEventListener('click', () => {
        if (window.matchMedia(MOBILE_MQ).matches) closeMenu(menu);
      });
    });
  });

  document.addEventListener('click', (event) => {
    if (!window.matchMedia(MOBILE_MQ).matches) return;
    menus.forEach((menu) => {
      if (menu.classList.contains('is-open') && !menu.contains(event.target)) {
        closeMenu(menu);
      }
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    menus.forEach((menu) => closeMenu(menu));
  });

  window.matchMedia(MOBILE_MQ).addEventListener('change', () => {
    menus.forEach((menu) => syncMenuForViewport(menu));
  });
}
