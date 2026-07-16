/** Collapsible action menus in editor/preview pane headers (mobile burger). */
const MOBILE_MQ = '(max-width: 900px)';

function closeSubmenu(submenu) {
  submenu.classList.remove('is-open');
  const trigger = submenu.querySelector('.pane-menu__submenu-trigger');
  const panel = submenu.querySelector('.pane-menu__submenu-panel');
  trigger?.setAttribute('aria-expanded', 'false');
  panel?.setAttribute('hidden', '');
}

function openSubmenu(submenu) {
  submenu.classList.add('is-open');
  const trigger = submenu.querySelector('.pane-menu__submenu-trigger');
  const panel = submenu.querySelector('.pane-menu__submenu-panel');
  trigger?.setAttribute('aria-expanded', 'true');
  panel?.removeAttribute('hidden');
}

function closeAllSubmenus(root = document) {
  root.querySelectorAll('.pane-menu__submenu.is-open').forEach((submenu) => {
    closeSubmenu(submenu);
  });
}

function isMobileViewport() {
  return window.matchMedia(MOBILE_MQ).matches;
}

function initPaneSubmenus(root = document) {
  const submenus = root.querySelectorAll('.pane-menu__submenu');
  submenus.forEach((submenu) => {
    const trigger = submenu.querySelector('.pane-menu__submenu-trigger');
    const panel = submenu.querySelector('.pane-menu__submenu-panel');
    if (!trigger || !panel) return;

    submenu.addEventListener('mouseenter', () => {
      if (isMobileViewport()) return;
      closeAllSubmenus();
      openSubmenu(submenu);
    });

    submenu.addEventListener('mouseleave', () => {
      if (isMobileViewport()) return;
      closeSubmenu(submenu);
    });

    submenu.addEventListener('focusin', () => {
      if (isMobileViewport()) return;
      openSubmenu(submenu);
    });

    submenu.addEventListener('focusout', (event) => {
      if (isMobileViewport()) return;
      if (event.relatedTarget instanceof Node && submenu.contains(event.relatedTarget)) return;
      closeSubmenu(submenu);
    });

    trigger.addEventListener('click', (event) => {
      if (!isMobileViewport()) return;
      event.preventDefault();
      event.stopPropagation();
      if (submenu.classList.contains('is-open')) closeSubmenu(submenu);
      else {
        closeAllSubmenus();
        openSubmenu(submenu);
      }
    });

    panel.querySelectorAll('button, [role="menuitem"]').forEach((item) => {
      item.addEventListener('click', (event) => {
        event.stopPropagation();
        closeSubmenu(submenu);
      });
    });
  });

  document.addEventListener('click', (event) => {
    if (!isMobileViewport()) return;
    window.requestAnimationFrame(() => {
      submenus.forEach((submenu) => {
        if (submenu.classList.contains('is-open') && !submenu.contains(event.target)) {
          closeSubmenu(submenu);
        }
      });
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeAllSubmenus();
  });
}

function resetMobilePreviewPanel(menu) {
  const panel = menu.querySelector('.pane-menu__panel');
  if (!panel) return;
  panel.classList.remove('pane-menu__panel--overlay');
  panel.style.position = '';
  panel.style.top = '';
  panel.style.bottom = '';
  panel.style.right = '';
  panel.style.left = '';
  panel.style.minWidth = '';
}

function positionMobilePreviewPanel(menu) {
  const panel = menu.querySelector('.pane-menu__panel');
  const trigger = menu.querySelector('.pane-menu__trigger');
  if (!panel || !trigger || !isMobileViewport()) return;

  panel.classList.add('pane-menu__panel--overlay');
  panel.style.position = 'fixed';
  panel.style.left = 'auto';
  panel.style.minWidth = '11rem';
  panel.style.display = 'flex';

  const triggerRect = trigger.getBoundingClientRect();
  panel.style.right = `${Math.max(8, window.innerWidth - triggerRect.right)}px`;

  const panelHeight = panel.offsetHeight;
  const top = Math.max(8, triggerRect.top - panelHeight - 4);
  panel.style.top = `${top}px`;
  panel.style.bottom = 'auto';
}

function closeMenu(menu) {
  closeAllSubmenus(menu);
  if (menu.getAttribute('data-pane-menu') === 'preview') {
    resetMobilePreviewPanel(menu);
  }
  menu.classList.remove('is-open');
  const trigger = menu.querySelector('.pane-menu__trigger');
  const panel = menu.querySelector('.pane-menu__panel');
  trigger?.setAttribute('aria-expanded', 'false');
  if (isMobileViewport()) {
    panel?.setAttribute('hidden', '');
  }
}

function openMenu(menu) {
  menu.classList.add('is-open');
  const trigger = menu.querySelector('.pane-menu__trigger');
  const panel = menu.querySelector('.pane-menu__panel');
  trigger?.setAttribute('aria-expanded', 'true');
  panel?.removeAttribute('hidden');
  if (menu.getAttribute('data-pane-menu') === 'preview' && isMobileViewport()) {
    window.requestAnimationFrame(() => positionMobilePreviewPanel(menu));
  }
}

function syncMenuForViewport(menu) {
  const panel = menu.querySelector('.pane-menu__panel');
  const trigger = menu.querySelector('.pane-menu__trigger');
  if (!isMobileViewport()) {
    if (menu.getAttribute('data-pane-menu') === 'preview') {
      resetMobilePreviewPanel(menu);
    }
    menu.classList.remove('is-open');
    panel?.removeAttribute('hidden');
    trigger?.setAttribute('aria-expanded', 'false');
  } else if (!menu.classList.contains('is-open')) {
    if (menu.getAttribute('data-pane-menu') === 'preview') {
      resetMobilePreviewPanel(menu);
    }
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
        if (!window.matchMedia(MOBILE_MQ).matches) return;
        if (item.classList.contains('pane-menu__submenu-trigger')) return;
        closeMenu(menu);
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

  window.addEventListener('resize', () => {
    menus.forEach((menu) => {
      if (!menu.classList.contains('is-open')) return;
      if (menu.getAttribute('data-pane-menu') === 'preview' && isMobileViewport()) {
        positionMobilePreviewPanel(menu);
      }
    });
  });

  initPaneSubmenus();
}
