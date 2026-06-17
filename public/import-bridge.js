/**
 * postMessage bridge between the Chrome extension and the generator (?import=1):
 * receives JSON Resume data and signals readiness to the content script.
 */
import {
  IMPORT_MESSAGE_TYPE,
  IMPORT_READY_EVENT,
  IMPORT_URL_PARAM,
} from '../lib/import.js';

export function setupImportBridge(generator) {
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin) return;
    if (event.data?.type !== IMPORT_MESSAGE_TYPE) return;
    generator.importResume(event.data.resume);
  });
}

export function signalImportReady() {
  if (new URLSearchParams(location.search).get(IMPORT_URL_PARAM) !== '1') return;
  window.dispatchEvent(new CustomEvent(IMPORT_READY_EVENT));
}
