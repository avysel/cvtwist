#!/usr/bin/env node
/**
 * Record a silent English CV Twist feature walkthrough → MP4.
 *
 * One command:
 *   npm run demo:video
 *
 * Output:
 *   videos/cvtwist-features-demo.mp4
 *
 * Env:
 *   DEMO_BASE_URL   — default http://localhost:3456
 *   DEMO_HEADLESS   — set "1" for headless recording
 *   DEMO_SLOW_MO    — ms delay per Playwright action (default 40)
 *   DEMO_KEEP_WEBM  — set "1" to keep the intermediate .webm
 *   DEMO_CURSOR     — set "0" to hide the synthetic pointer overlay
 */

import { spawn } from 'node:child_process';
import { mkdir, rename } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import {
  convertWebmToMp4,
  ensurePlaywrightDeps,
  removeFileQuietly,
  resolveFfmpeg,
} from './demo-video-ffmpeg.mjs';
import {
  demoClick,
  demoDrag,
  demoFill,
  demoHover,
  demoSelect,
  glideCursor,
  installDemoCursor,
  syncCursor,
} from './demo-video-cursor.mjs';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = resolve(rootDir, 'videos');
const outWebm = resolve(outDir, 'cvtwist-features-demo.webm');
const outMp4 = resolve(outDir, 'cvtwist-features-demo.mp4');

const BASE_URL = (process.env.DEMO_BASE_URL || 'http://localhost:3456').replace(/\/$/, '');
const HEADLESS = process.env.DEMO_HEADLESS === '1';
const SLOW_MO = Number(process.env.DEMO_SLOW_MO || 40);
const KEEP_WEBM = process.env.DEMO_KEEP_WEBM === '1';
const SHOW_CURSOR = process.env.DEMO_CURSOR !== '0';

const PAUSE = {
  short: 800,
  medium: 1400,
  long: 2200,
};

/** @param {number} ms */
function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** @param {string} url @param {number} timeoutMs */
async function waitForServer(url, timeoutMs = 45_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await wait(400);
  }
  throw new Error(`Server not reachable at ${url}`);
}

/** @param {import('playwright').Page} page */
async function pause(page, ms) {
  await page.waitForTimeout(ms);
}

/** @param {import('playwright').Page} page @param {{ x: number, y: number }} cursor */
async function confirmIfOpen(page, cursor) {
  const dialog = page.locator('#confirm-dialog:not([hidden])');
  if (await dialog.isVisible().catch(() => false)) {
    const next = SHOW_CURSOR
      ? await demoClick(page, cursor, '.confirm-dialog__ok')
      : cursor;
    if (!SHOW_CURSOR) await page.locator('.confirm-dialog__ok').click();
    await pause(page, PAUSE.short);
    return next;
  }
  return cursor;
}

/** @param {import('playwright').Page} page @param {{ x: number, y: number }} cursor @param {string} selector */
async function tap(page, cursor, selector) {
  if (SHOW_CURSOR) {
    return demoClick(page, cursor, selector);
  }
  await page.locator(selector).click();
  return cursor;
}

/** @param {import('playwright').Page} page */
async function runDemo(page) {
  const url = `${BASE_URL}/?lang=en`;
  console.log(`Recording ${url}${SHOW_CURSOR ? ' (cursor overlay on)' : ''}`);

  if (SHOW_CURSOR) {
    await installDemoCursor(page);
  }

  /** @type {{ x: number, y: number }} */
  let cursor = { x: 960, y: 540 };

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('#hero-title').waitFor({ state: 'visible' });
  if (SHOW_CURSOR) await syncCursor(page, cursor.x, cursor.y);
  await pause(page, PAUSE.long);

  const track = page.locator('#hero-gallery-track');
  if (await track.count()) {
    if (SHOW_CURSOR) {
      const galleryBox = await track.boundingBox();
      if (galleryBox) {
        cursor = await glideCursor(
          page,
          cursor,
          galleryBox.x + galleryBox.width * 0.7,
          galleryBox.y + galleryBox.height * 0.5,
          14,
        );
      }
    }
    await track.evaluate((el) => {
      el.scrollTo({ left: 0, behavior: 'instant' });
    });
    for (let i = 0; i < 4; i += 1) {
      await track.evaluate((el) => {
        el.scrollBy({ left: Math.min(el.clientWidth * 0.85, 420), behavior: 'smooth' });
      });
      await pause(page, PAUSE.medium);
    }
  }

  cursor = await tap(page, cursor, '#hero-cta');
  await pause(page, PAUSE.long);
  await page.locator('#json-input').waitFor({ state: 'visible' });

  cursor = await tap(page, cursor, '#load-example');
  cursor = await confirmIfOpen(page, cursor);
  await page.locator('#preview-frame').waitFor({ state: 'visible' });
  await pause(page, PAUSE.long);

  cursor = await tap(page, cursor, '#editor-mode-form');
  await page.locator('#form-editor').waitFor({ state: 'visible' });
  await pause(page, PAUSE.medium);
  const titleInput = page.locator('#form-editor').getByLabel('Title / role', { exact: true });
  if (SHOW_CURSOR) {
    cursor = await demoFill(page, cursor, titleInput, 'Senior Product Designer');
  } else {
    await titleInput.fill('Senior Product Designer');
  }
  await pause(page, PAUSE.long);

  cursor = await tap(page, cursor, '#editor-mode-json');
  await page.locator('#json-input').waitFor({ state: 'visible' });
  await pause(page, PAUSE.medium);

  const templateSelect = page.locator('#template-select');
  const count = await templateSelect.locator('option').count();
  for (const id of ['classic', 'nova', 'twist']) {
    if (await templateSelect.locator(`option[value="${id}"]`).count()) {
      if (SHOW_CURSOR) {
        cursor = await demoSelect(page, cursor, templateSelect, id);
      } else {
        await templateSelect.selectOption(id);
      }
      await pause(page, PAUSE.long);
    }
  }
  if (count > 1) {
    if (SHOW_CURSOR) {
      cursor = await demoClick(page, cursor, templateSelect);
      await templateSelect.selectOption({ index: Math.min(3, count - 1) });
    } else {
      await templateSelect.selectOption({ index: Math.min(3, count - 1) });
    }
    await pause(page, PAUSE.long);
  }

  const splitter = page.locator('#pane-splitter');
  const box = await splitter.boundingBox();
  if (box) {
    if (SHOW_CURSOR) {
      cursor = await demoDrag(page, cursor, box, 80);
    } else {
      const midY = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width / 2, midY);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 80, midY, { steps: 12 });
      await pause(page, PAUSE.medium);
      await page.mouse.move(box.x + box.width / 2 - 40, midY, { steps: 8 });
      await page.mouse.up();
    }
    await pause(page, PAUSE.medium);
  }

  const locale = page.locator('#locale-select');
  if (SHOW_CURSOR) {
    cursor = await demoSelect(page, cursor, locale, 'fr');
    await pause(page, PAUSE.medium);
    cursor = await demoSelect(page, cursor, locale, 'en');
  } else {
    await locale.selectOption('fr');
    await pause(page, PAUSE.medium);
    await locale.selectOption('en');
  }
  await pause(page, PAUSE.medium);

  cursor = await tap(page, cursor, '#theme-toggle');
  await pause(page, PAUSE.long);
  cursor = await tap(page, cursor, '#theme-toggle');
  await pause(page, PAUSE.medium);

  cursor = await tap(page, cursor, '#format-json');
  await pause(page, PAUSE.medium);
  cursor = await tap(page, cursor, '#copy-json');
  await pause(page, PAUSE.short);

  if (SHOW_CURSOR) {
    cursor = await demoHover(page, cursor, '#display-html');
    await pause(page, PAUSE.short);
    cursor = await demoHover(page, cursor, '#print-pdf');
  } else {
    await page.locator('#display-html').hover();
    await pause(page, PAUSE.short);
    await page.locator('#print-pdf').hover();
  }
  await pause(page, PAUSE.long);

  cursor = await tap(page, cursor, '#editor-mode-form');
  await pause(page, PAUSE.medium);
  const formScroll = page.locator('.editor-pane__views');
  await formScroll.evaluate((el) => { el.scrollTop = 0; });
  await pause(page, PAUSE.short);
  for (let i = 0; i < 3; i += 1) {
    await formScroll.evaluate((el) => {
      el.scrollBy({ top: 280, behavior: 'smooth' });
    });
    await pause(page, PAUSE.medium);
  }

  cursor = await tap(page, cursor, '#app-focus-toggle');
  await pause(page, PAUSE.long);
  cursor = await tap(page, cursor, '#app-focus-toggle');
  await pause(page, PAUSE.medium);

  cursor = await tap(page, cursor, '#editor-mode-json');
  await page.locator('#preview-scroll').evaluate((el) => { el.scrollTop = 0; });
  if (SHOW_CURSOR) await syncCursor(page, cursor.x, cursor.y);
  await pause(page, PAUSE.long * 2);
}

/** @returns {Promise<boolean>} */
async function canLaunchChromium() {
  try {
    const browser = await chromium.launch({ headless: true });
    await browser.close();
    return true;
  } catch {
    return false;
  }
}

async function main() {
  let devProc = null;
  let startedServer = false;

  try {
    if (!(await canLaunchChromium())) {
      ensurePlaywrightDeps();
    }

    try {
      await waitForServer(BASE_URL, 3000);
    } catch {
      console.log(`Starting dev server for ${BASE_URL}…`);
      devProc = spawn('npm', ['run', 'dev'], {
        cwd: rootDir,
        stdio: 'ignore',
        detached: true,
      });
      devProc.unref();
      startedServer = true;
      await waitForServer(BASE_URL);
    }

    await mkdir(outDir, { recursive: true });

    const browser = await chromium.launch({
      headless: HEADLESS,
      slowMo: SLOW_MO,
    });

    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      locale: 'en-US',
      recordVideo: {
        dir: outDir,
        size: { width: 1920, height: 1080 },
      },
    });

    const page = await context.newPage();
    await runDemo(page);

    const video = page.video();
    await context.close();
    await browser.close();

    if (!video) {
      throw new Error('No video artifact produced.');
    }

    const tempPath = await video.path();
    await rename(tempPath, outWebm);

    console.log('Converting to MP4…');
    const ffmpeg = await resolveFfmpeg();
    await convertWebmToMp4(ffmpeg, outWebm, outMp4);

    if (!KEEP_WEBM) {
      await removeFileQuietly(outWebm);
    }

    console.log(`\nDone: ${outMp4}`);
    if (KEEP_WEBM) {
      console.log(`WebM kept: ${outWebm}`);
    }
  } finally {
    if (startedServer && devProc?.pid) {
      try {
        process.kill(-devProc.pid, 'SIGTERM');
      } catch {
        /* already stopped */
      }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
