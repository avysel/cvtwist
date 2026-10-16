import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EXAMPLE_NAME, openApp, previewHtml, useBrowser, waitForPreview } from './harness.mjs';

useBrowser();

describe('templates', () => {
  it('switches template from the select and syncs URL + storage', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      const before = await previewHtml(page);
      await page.selectOption('#template-select', 'harbor');
      await page.waitForFunction((html) => document.getElementById('preview-frame').srcdoc !== html, before);
      await waitForPreview(page);
      assert.equal(new URL(page.url()).searchParams.get('template'), 'harbor');
      assert.equal(await page.evaluate(() => localStorage.getItem('cv-generator-template')), 'harbor');
    } finally {
      await context.close();
    }
  });

  it('selects a template from the landing gallery and enters the editor', async () => {
    const { context, page } = await openApp('/');
    try {
      await waitForPreview(page);
      await page.click('.template-gallery__card[data-template-id="classic"]');
      await page.waitForFunction(() => document.getElementById('template-select').value === 'classic');
      await page.waitForFunction(() => document.body.classList.contains('app-focus'));
      assert.equal(new URL(page.url()).searchParams.get('template'), 'classic');
    } finally {
      await context.close();
    }
  });

  it('loads the template given in ?template=', async () => {
    const { context, page } = await openApp('/?template=nova#app');
    try {
      await waitForPreview(page);
      assert.equal(await page.inputValue('#template-select'), 'nova');
    } finally {
      await context.close();
    }
  });

  for (const id of ['does-not-exist', 'volt']) {
    it(`falls back to the default template for ?template=${id} (unknown or unavailable)`, async () => {
      const { context, page, errors } = await openApp(`/?template=${id}#app`);
      try {
        await waitForPreview(page);
        assert.equal(await page.inputValue('#template-select'), 'default');
        assert.equal(new URL(page.url()).searchParams.get('template'), 'default');
        assert.equal(await page.locator('#template-select option[value="volt"]').count(), 0);
        assert.deepEqual(errors, []);
      } finally {
        await context.close();
      }
    });
  }
});

describe('locale and theme', () => {
  it('renders the UI and the resume in English with ?lang=en', async () => {
    const { context, page } = await openApp('/?lang=en#app');
    try {
      await waitForPreview(page);
      assert.equal(await page.textContent('#editor-mode-form'), 'Form');
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
      const html = await previewHtml(page);
      assert.match(html, /Present/);
      assert.match(html, /March 2021/);
    } finally {
      await context.close();
    }
  });

  it('switches locale from the selector and keeps it after reload', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      assert.match(await previewHtml(page), /Présent/);
      await page.selectOption('#locale-select', 'en');
      await page.waitForFunction(() => document.getElementById('preview-frame').srcdoc.includes('Present'));
      assert.equal(new URL(page.url()).searchParams.get('lang'), 'en');
      assert.equal(await page.evaluate(() => localStorage.getItem('cv-generator-locale')), 'en');

      await page.goto(page.url().replace(/\?[^#]*/, ''));
      await waitForPreview(page, EXAMPLE_NAME);
      assert.equal(await page.textContent('#editor-mode-form'), 'Form');
    } finally {
      await context.close();
    }
  });

  it('toggles the dark theme and keeps it after reload', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'light');
      await page.click('#theme-toggle');
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
      await page.reload();
      await waitForPreview(page);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
    } finally {
      await context.close();
    }
  });
});
