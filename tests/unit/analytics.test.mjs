import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  ANALYTICS_EVENTS,
  isLocalAnalyticsHost,
  setAnalyticsPageTitle,
  trackEvent,
  trackTemplateEvent,
} from '../../src/lib/analytics/analytics.js';
import { gtagHeadSnippet } from '../../src/lib/seo/page-head.mjs';

/** Runs the inline gtag snippet in a sandbox and returns the dataLayer commands. */
function runSnippet(snippet, hostname = 'cvtwist.com') {
  const script = /<script>([\s\S]*?)<\/script>/.exec(snippet)?.[1];
  assert.ok(script, 'snippet contains an inline script');
  const appended = [];
  const context = {
    Date,
    location: { hostname },
    document: {
      createElement: () => ({}),
      head: { appendChild: (node) => appended.push(node) },
    },
  };
  context.window = context;
  vm.runInNewContext(script, context);
  const commands = JSON.parse(JSON.stringify(
    (context.dataLayer ?? []).map((args) => Array.from(args).filter((arg) => !(arg instanceof context.Date))),
  ));
  return { commands, appended };
}

describe('isLocalAnalyticsHost', () => {
  for (const host of ['localhost', '127.0.0.1', '[::1]', '::1', '192.168.1.10', 'sslip.io', 'app.10.0.0.1.sslip.io']) {
    it(`treats ${host} as local`, () => assert.equal(isLocalAnalyticsHost(host), true));
  }
  for (const host of ['cvtwist.com', 'www.cvtwist.com', '192.168.1.300.evil.com', 'sslip.io.evil.com', '', undefined]) {
    it(`treats ${String(host)} as public`, () => assert.equal(isLocalAnalyticsHost(host), false));
  }
});

describe('gtagHeadSnippet', () => {
  it('is empty without measurement id', () => {
    assert.equal(gtagHeadSnippet(''), '');
    assert.equal(gtagHeadSnippet('   '), '');
    assert.equal(gtagHeadSnippet(undefined), '');
  });

  it('pins page_title before config so GA never reads document.title', () => {
    const { commands, appended } = runSnippet(gtagHeadSnippet('G-TEST', 'Éditeur · CV Twist'));
    const setIndex = commands.findIndex(([cmd]) => cmd === 'set');
    const configIndex = commands.findIndex(([cmd]) => cmd === 'config');
    assert.ok(setIndex >= 0, 'gtag("set") is called');
    assert.ok(setIndex < configIndex, 'set comes before config');
    assert.deepEqual(commands[setIndex][1], { page_title: 'Éditeur · CV Twist' });
    assert.deepEqual(commands[configIndex], ['config', 'G-TEST']);
    assert.equal(appended.length, 1);
    assert.match(appended[0].src, /gtag\/js\?id=G-TEST$/);
  });

  it('does nothing on local hosts', () => {
    const { commands, appended } = runSnippet(gtagHeadSnippet('G-TEST', 'CV Twist'), 'localhost');
    assert.deepEqual(commands, []);
    assert.equal(appended.length, 0);
  });

  it('escapes hostile titles and ids', () => {
    const title = 'a"b\'c</script><script>alert(1)</script>';
    const snippet = gtagHeadSnippet("G-'X", title);
    assert.equal((snippet.match(/<\/script>/g) || []).length, 1, 'title cannot close the script tag');
    const { commands } = runSnippet(snippet);
    assert.deepEqual(commands.find(([cmd]) => cmd === 'set')[1], { page_title: title });
    assert.deepEqual(commands.find(([cmd]) => cmd === 'config'), ['config', "G-'X"]);
  });
});

describe('trackEvent / trackTemplateEvent / setAnalyticsPageTitle', () => {
  let calls;
  const previousWindow = globalThis.window;

  function installWindow(hostname) {
    calls = [];
    globalThis.window = {
      location: { hostname },
      gtag: (...args) => calls.push(args),
    };
  }

  beforeEach(() => installWindow('cvtwist.com'));
  afterEach(() => {
    globalThis.window = previousWindow;
  });

  it('sends only template_id and locale', () => {
    trackTemplateEvent(ANALYTICS_EVENTS.printCv, { templateId: ' twist ', locale: 'fr', name: 'Jane Doe' });
    assert.deepEqual(calls, [['event', 'print_cv', { template_id: 'twist', locale: 'fr' }]]);
  });

  it('omits locale when absent', () => {
    trackTemplateEvent(ANALYTICS_EVENTS.selectTemplate, { templateId: 'volt' });
    assert.deepEqual(calls, [['event', 'select_template', { template_id: 'volt' }]]);
  });

  it('skips events without template id', () => {
    trackTemplateEvent(ANALYTICS_EVENTS.viewTemplate, { templateId: '  ' });
    trackTemplateEvent(ANALYTICS_EVENTS.viewTemplate);
    assert.deepEqual(calls, []);
  });

  it('skips events without name', () => {
    trackEvent('', { a: 1 });
    assert.deepEqual(calls, []);
  });

  it('is a no-op on local hosts', () => {
    installWindow('localhost');
    trackEvent('print_cv', {});
    setAnalyticsPageTitle('CV Twist');
    assert.deepEqual(calls, []);
  });

  it('is a no-op without gtag', () => {
    globalThis.window = { location: { hostname: 'cvtwist.com' } };
    assert.doesNotThrow(() => trackEvent('print_cv', {}));
  });

  it('setAnalyticsPageTitle uses gtag("set") and ignores empty titles', () => {
    setAnalyticsPageTitle('Editor · CV Twist');
    setAnalyticsPageTitle('');
    assert.deepEqual(calls, [['set', { page_title: 'Editor · CV Twist' }]]);
  });
});
