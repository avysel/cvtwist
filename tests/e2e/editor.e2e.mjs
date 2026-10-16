import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXAMPLE_NAME,
  openApp,
  previewHtml,
  readJsonInput,
  setJson,
  useBrowser,
  waitForPreview,
} from './harness.mjs';

useBrowser();

describe('editor', () => {
  it('loads the example resume into the editor and the preview', async () => {
    const { context, page, errors } = await openApp();
    try {
      await waitForPreview(page);
      const resume = await readJsonInput(page);
      assert.equal(resume.basics.name, EXAMPLE_NAME);
      assert.ok(await page.locator('#template-select option').count() >= 20);
      assert.equal(await page.inputValue('#template-select'), 'default');
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });

  it('re-renders the preview when the JSON changes', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      const resume = await readJsonInput(page);
      resume.basics.name = 'Marie Curie';
      await setJson(page, resume, 'Marie Curie');
      assert.ok(!(await previewHtml(page)).includes(EXAMPLE_NAME));
    } finally {
      await context.close();
    }
  });

  it('shows translated errors for invalid JSON and missing basics, then recovers', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      const error = page.locator('#error');

      await setJson(page, '{ "basics": ');
      await page.waitForSelector('#error.visible');
      assert.match(await error.textContent(), /^JSON invalide/);

      await setJson(page, '{ "work": [] }');
      await page.waitForFunction(() => document.getElementById('error').textContent.includes('basics'));

      await setJson(page, { basics: { name: 'Back Again' } }, 'Back Again');
      assert.equal(await error.textContent(), '');
    } finally {
      await context.close();
    }
  });

  it('keeps data when switching between form and JSON modes', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      await page.click('#editor-mode-form');
      await page.waitForSelector('#form-editor:not([hidden])');
      const nameInput = page.locator('#form-editor .form-field', { hasText: 'Nom' }).locator('input').first();
      assert.equal(await nameInput.inputValue(), EXAMPLE_NAME);

      await nameInput.fill('Marie Curie');
      await waitForPreview(page, 'Marie Curie');

      await page.click('#editor-mode-json');
      await page.waitForSelector('#json-editor:not([hidden])');
      const resume = await readJsonInput(page);
      assert.equal(resume.basics.name, 'Marie Curie');
      assert.equal(resume.work.length, 4, 'other sections survive the round trip');
    } finally {
      await context.close();
    }
  });

  it('restores the draft, template and editor mode after reload', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      const resume = await readJsonInput(page);
      resume.basics.name = 'Draft Person';
      await setJson(page, resume, 'Draft Person');
      await page.selectOption('#template-select', 'twist');
      await page.waitForFunction(() => localStorage.getItem('cv-generator-template') === 'twist');
      await page.click('#editor-mode-form');
      await page.waitForSelector('#form-editor:not([hidden])');

      await page.goto(page.url().replace(/\?.*?(#|$)/, '$1'));
      await waitForPreview(page, 'Draft Person');
      assert.equal(await page.inputValue('#template-select'), 'twist');
      assert.equal(await page.isHidden('#json-editor'), true, 'form mode restored');
      assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('cv-generator-draft'))).basics.name, 'Draft Person');
    } finally {
      await context.close();
    }
  });

  it('asks for confirmation with the in-app dialog before loading the example', async () => {
    const { context, page } = await openApp();
    try {
      await waitForPreview(page);
      await setJson(page, { basics: { name: 'Keep Me' } }, 'Keep Me');
      const dialog = page.locator('#confirm-dialog');

      await page.click('#load-example');
      await dialog.waitFor({ state: 'visible' });
      assert.match(await page.textContent('#confirm-dialog-message'), /exemple/i);
      await page.click('.confirm-dialog__cancel');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal((await readJsonInput(page)).basics.name, 'Keep Me');

      await page.click('#load-example');
      await dialog.waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      assert.equal((await readJsonInput(page)).basics.name, 'Keep Me');

      await page.click('#load-example');
      await page.click('.confirm-dialog__ok');
      await waitForPreview(page);
      assert.equal((await readJsonInput(page)).basics.name, EXAMPLE_NAME);
      assert.equal(await page.evaluate(() => window.__confirmCalls), 0, 'window.confirm is never used');
    } finally {
      await context.close();
    }
  });

  it('imports a resume posted by the browser extension (?import=1)', async () => {
    const { context, page } = await openApp('/?import=1#app');
    try {
      await page.waitForFunction(() => document.getElementById('template-select').options.length > 0);
      await page.evaluate(() => window.postMessage({
        type: 'cv-generator:import',
        resume: { basics: { name: 'Imported Person' }, work: [{ name: 'LinkedIn Co', position: 'Dev' }] },
      }, location.origin));
      await page.locator('#confirm-dialog').waitFor({ state: 'visible' });
      await page.click('.confirm-dialog__ok');
      await waitForPreview(page, 'Imported Person');
      assert.equal((await readJsonInput(page)).work[0].name, 'LinkedIn Co');
    } finally {
      await context.close();
    }
  });
});
