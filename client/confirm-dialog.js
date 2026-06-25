/**
 * Accessible modal confirm dialog (replaces window.confirm for destructive actions).
 */
export function createConfirmDialog(dialogEl) {
  const backdrop = dialogEl.querySelector('.confirm-dialog__backdrop');
  const messageEl = dialogEl.querySelector('.confirm-dialog__message');
  const okBtn = dialogEl.querySelector('.confirm-dialog__ok');
  const cancelBtn = dialogEl.querySelector('.confirm-dialog__cancel');

  let resolvePromise = null;
  let defaultLabels = { confirm: 'Continue', cancel: 'Cancel' };

  function close(result) {
    dialogEl.hidden = true;
    dialogEl.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('confirm-dialog-open');
    if (resolvePromise) {
      resolvePromise(result);
      resolvePromise = null;
    }
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(false);
    }
  }

  okBtn.addEventListener('click', () => close(true));
  cancelBtn.addEventListener('click', () => close(false));
  backdrop.addEventListener('click', () => close(false));
  dialogEl.addEventListener('keydown', onKeyDown);

  return {
    setLabels(labels) {
      defaultLabels = { ...defaultLabels, ...labels };
      okBtn.textContent = defaultLabels.confirm;
      cancelBtn.textContent = defaultLabels.cancel;
    },
    show(message, labels = {}) {
      return new Promise((resolve) => {
        resolvePromise = resolve;
        messageEl.textContent = message;
        okBtn.textContent = labels.confirm || defaultLabels.confirm;
        cancelBtn.textContent = labels.cancel || defaultLabels.cancel;
        dialogEl.hidden = false;
        dialogEl.setAttribute('aria-hidden', 'false');
        document.body.classList.add('confirm-dialog-open');
        cancelBtn.focus();
      });
    },
  };
}
