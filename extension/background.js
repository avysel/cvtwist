importScripts('config.js');

const STORAGE_KEY = 'cvGeneratorPendingImport';
const GENERATOR_BASE = String(GENERATOR_URL).replace(/\/$/, '');
const GENERATOR_ORIGIN = new URL(GENERATOR_BASE).origin;

function buildGeneratorImportUrl(locale) {
  const url = new URL(`${GENERATOR_BASE}/`);
  url.searchParams.set('import', '1');
  if (locale === 'en') url.searchParams.set('lang', 'en');
  return url.toString();
}

function injectBridgeWhenReady(tabId) {
  function onUpdated(updatedTabId, info, tab) {
    if (updatedTabId !== tabId || info.status !== 'complete') return;
    if (!tab.url?.startsWith(GENERATOR_ORIGIN)) return;
    chrome.tabs.onUpdated.removeListener(onUpdated);
    chrome.scripting.executeScript({
      target: { tabId },
      files: ['bridge.js'],
    }).catch(() => {
      // bridge may already be registered via content_scripts
    });
  }
  chrome.tabs.onUpdated.addListener(onUpdated);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'cv-generator:store-import') {
    chrome.storage.session.set({ [STORAGE_KEY]: message.resume }, () => {
      chrome.tabs.create({ url: buildGeneratorImportUrl(message.locale) }, (tab) => {
        if (tab?.id) injectBridgeWhenReady(tab.id);
        sendResponse({ ok: true });
      });
    });
    return true;
  }

  if (message.type === 'cv-generator:get-import') {
    chrome.storage.session.get(STORAGE_KEY, (data) => {
      const resume = data[STORAGE_KEY] || null;
      chrome.storage.session.remove(STORAGE_KEY);
      sendResponse({ resume });
    });
    return true;
  }

  return false;
});
