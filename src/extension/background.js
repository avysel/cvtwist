/**
 * Chrome extension service worker: temporarily stores a LinkedIn import
 * and opens the generator with ?import=1.
 */
importScripts('config.js');

const STORAGE_KEY = 'cvGeneratorPendingImport';
const GENERATOR_BASE = String(GENERATOR_URL).replace(/\/$/, '');

function buildGeneratorImportUrl(locale) {
  const url = new URL(`${GENERATOR_BASE}/`);
  url.searchParams.set('import', '1');
  if (locale === 'en') url.searchParams.set('lang', 'en');
  return url.toString();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'cv-generator:store-import') {
    chrome.storage.session.set({ [STORAGE_KEY]: message.resume }, () => {
      chrome.tabs.create({ url: buildGeneratorImportUrl(message.locale) }, () => {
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
