import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { setupImportBridge, signalImportReady } from '../../src/client/generator/import-bridge.js';
import { IMPORT_MESSAGE_TYPE, IMPORT_READY_EVENT } from '../../src/lib/import/import.js';

const ORIGIN = 'https://cvtwist.com';
const previous = { window: globalThis.window, location: globalThis.location };

function installBrowser(search = '') {
  globalThis.window = new EventTarget();
  globalThis.location = { origin: ORIGIN, search };
}

function post(data, origin = ORIGIN) {
  window.dispatchEvent(new MessageEvent('message', { data, origin }));
}

describe('setupImportBridge', () => {
  let imported;

  beforeEach(() => {
    installBrowser();
    imported = [];
    setupImportBridge({ importResume: (resume) => imported.push(resume) });
  });

  afterEach(() => {
    globalThis.window = previous.window;
    globalThis.location = previous.location;
  });

  it('imports a same-origin message of the expected type', () => {
    const resume = { basics: { name: 'Jane' } };
    post({ type: IMPORT_MESSAGE_TYPE, resume });
    assert.deepEqual(imported, [resume]);
  });

  it('ignores messages from another origin', () => {
    post({ type: IMPORT_MESSAGE_TYPE, resume: { basics: { name: 'Evil' } } }, 'https://evil.example.com');
    post({ type: IMPORT_MESSAGE_TYPE, resume: {} }, 'null');
    assert.deepEqual(imported, []);
  });

  it('ignores same-origin messages of another type', () => {
    post({ type: 'other', resume: {} });
    post('cv-generator:import');
    post(null);
    assert.deepEqual(imported, []);
  });
});

describe('signalImportReady', () => {
  afterEach(() => {
    globalThis.window = previous.window;
    globalThis.location = previous.location;
  });

  function readyEvents(search) {
    installBrowser(search);
    let count = 0;
    window.addEventListener(IMPORT_READY_EVENT, () => { count += 1; });
    signalImportReady();
    return count;
  }

  it('fires with ?import=1', () => assert.equal(readyEvents('?import=1'), 1));
  it('does not fire without the param', () => assert.equal(readyEvents(''), 0));
  it('does not fire with another value', () => assert.equal(readyEvents('?import=true'), 0));
});
