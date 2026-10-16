import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  EXAMPLE_NAME,
  HOST,
  allowedExternalHosts,
  dataLayer,
  openApp,
  readJsonInput,
  setJson,
  useBrowser,
  waitForPreview,
} from './harness.mjs';

useBrowser();

async function download(page, trigger) {
  const [file] = await Promise.all([page.waitForEvent('download'), trigger()]);
  return { name: file.suggestedFilename(), content: await readFile(await file.path(), 'utf8') };
}

describe('print', () => {
  it('names the PDF after the person, restores the title and never sends the name to GA', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      const titleBefore = await page.title();
      await page.click('#print-pdf');
      await page.waitForFunction(() => window.__prints.length === 1);
      const [print] = await page.evaluate(() => window.__prints);
      assert.match(print.page, /^Jane Doe - CV - \d{8} - cvtwist$/);
      assert.equal(print.frame, print.page);

      await page.waitForFunction((title) => document.title === title, titleBefore);

      const commands = await dataLayer(page);
      assert.ok(
        commands.some(([cmd, name, params]) => cmd === 'event' && name === 'print_cv' && params.template_id === 'default'),
        'print_cv is tracked',
      );
      assert.ok(!JSON.stringify(commands).includes(EXAMPLE_NAME), 'no GA command carries the name');
      const titles = commands.filter(([cmd, params]) => cmd === 'set' && params?.page_title).map(([, p]) => p.page_title);
      assert.ok(titles.length > 0, 'page_title is pinned');
      assert.ok(titles.every((title) => !title.includes(EXAMPLE_NAME)));
    } finally {
      await context.close();
    }
  });
});

describe('exports', () => {
  it('downloads the JSON with a slug + timestamp file name', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      await page.hover('#download-menu-trigger');
      const { name, content } = await download(page, () => page.click('#download-json'));
      assert.match(name, /^jane-doe-json-resume-data-\d{14}\.json$/);
      assert.deepEqual(JSON.parse(content), await readJsonInput(page));
    } finally {
      await context.close();
    }
  });

  it('downloads a LaTeX document', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      await page.hover('#download-menu-trigger');
      const { name, content } = await download(page, () => page.click('#download-tex'));
      assert.match(name, /^jane-doe-cv-\d{14}\.tex$/);
      assert.match(content, /\\begin\{document\}[\s\S]*Jane Doe[\s\S]*\\end\{document\}/);
    } finally {
      await context.close();
    }
  });

  it('downloads and opens the standalone HTML', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      const [popup, file] = await Promise.all([
        context.waitForEvent('page'),
        download(page, () => page.click('#display-html')),
      ]);
      assert.match(file.name, /^jane-doe-cv-\d{14}\.html$/);
      assert.match(file.content, /<style id="display-viewport">/);
      assert.match(file.content, /Jane Doe/);
      await popup.waitForLoadState();
      assert.equal(await popup.title(), 'Jane Doe - CV');
      assert.equal(await popup.evaluate(() => window.opener), null);
      const commands = await dataLayer(page);
      assert.ok(commands.some(([cmd, name]) => cmd === 'event' && name === 'download_html'));
    } finally {
      await context.close();
    }
  });
});

describe('privacy', () => {
  it('never sends resume data over the network during a full session', async () => {
    const sentinel = 'Zorglub Quintessence';
    const { context, page, requests } = await openApp();
    try {
      await waitForPreview(page);
      const resume = await readJsonInput(page);
      resume.basics.name = sentinel;
      resume.basics.email = 'zorglub@example.com';
      await setJson(page, resume, sentinel);

      await page.selectOption('#template-select', 'twist');
      await waitForPreview(page, sentinel);
      await page.click('#editor-mode-form');
      await page.waitForSelector('#form-editor:not([hidden])');
      await page.click('#editor-mode-json');
      await page.waitForSelector('#json-editor:not([hidden])');
      await waitForPreview(page, sentinel);
      await page.click('#print-pdf');
      await page.waitForFunction(() => window.__prints.length === 1);
      await page.hover('#download-menu-trigger');
      await download(page, () => page.click('#download-json'));
      await page.selectOption('#locale-select', 'en');
      await waitForPreview(page, sentinel);
      await page.reload();
      await waitForPreview(page, sentinel);

      const external = requests.filter((r) => r.host !== HOST && !r.url.startsWith('data:') && !r.url.startsWith('blob:'));
      const unexpected = [...new Set(external.map((r) => r.host))].filter((host) => !allowedExternalHosts.has(host));
      assert.deepEqual(unexpected, [], 'only fonts, GA, the example avatar and the Product Hunt badge are contacted');

      const needles = [sentinel, encodeURIComponent(sentinel), 'Zorglub', 'zorglub%40', 'zorglub@'];
      const leaks = requests.filter((r) => needles.some((n) => r.url.includes(n) || r.body.includes(n)));
      assert.deepEqual(leaks.map((r) => r.url), [], 'no request carries resume data');
      assert.ok(requests.every((r) => r.host !== HOST || r.method === 'GET'), 'the app only issues GET requests');

      assert.ok(!JSON.stringify(await dataLayer(page)).includes('Zorglub'), 'GA dataLayer is clean');
    } finally {
      await context.close();
    }
  });
});
