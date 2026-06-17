/**
 * Content script injected on the generator: retrieves a pending LinkedIn import
 * from the extension and delivers it via postMessage.
 */
(function cvGeneratorBridge() {
  if (window.__cvGeneratorBridge) return;
  window.__cvGeneratorBridge = true;

  const IMPORT_MESSAGE_TYPE = 'cv-generator:import';
  const IMPORT_READY_EVENT = 'cv-generator:ready';

  function deliverImport(resume) {
    if (!resume) return;
    window.postMessage({ type: IMPORT_MESSAGE_TYPE, resume }, location.origin);
  }

  function requestPendingImport() {
    chrome.runtime.sendMessage({ type: 'cv-generator:get-import' }, (response) => {
      if (chrome.runtime.lastError) return;
      if (response?.resume) {
        deliverImport(response.resume);
        return;
      }
      // Generator may signal ready before session storage is readable : brief retry
      setTimeout(() => {
        chrome.runtime.sendMessage({ type: 'cv-generator:get-import' }, (retry) => {
          if (chrome.runtime.lastError) return;
          deliverImport(retry?.resume);
        });
      }, 400);
    });
  }

  if (new URLSearchParams(location.search).get('import') === '1') {
    window.addEventListener(IMPORT_READY_EVENT, requestPendingImport, { once: true });
  }
})();
