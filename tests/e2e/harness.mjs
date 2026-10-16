import { after, before } from 'node:test';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { REPO_ROOT } from '../helpers/fixtures.mjs';

/** Non-local hostname so analytics behave as in production (see isLocalAnalyticsHost). */
export const HOST = 'cvtwist.test';
export const EXAMPLE_NAME = 'Jane Doe';
const ALLOWED_EXTERNAL_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'www.googletagmanager.com',
  'cvtwist.com',
  'api.producthunt.com',
]);

let server;
let browser;
let origin;

/** Starts one Vite dev server + Chromium for the calling test file. */
export function useBrowser() {
  before(async () => {
    server = await createServer({
      configFile: join(REPO_ROOT, 'vite.config.mjs'),
      logLevel: 'error',
      server: { port: 0, strictPort: false, host: '127.0.0.1', allowedHosts: [HOST], hmr: false },
    });
    await server.listen();
    const { port } = server.httpServer.address();
    origin = `http://${HOST}:${port}`;
    browser = await chromium.launch({ args: [`--host-resolver-rules=MAP ${HOST} 127.0.0.1`] });
  });

  after(async () => {
    await browser?.close();
    await server?.close();
  });
}

export const allowedExternalHosts = ALLOWED_EXTERNAL_HOSTS;

/**
 * Fresh browser context: offline except for the app itself. Every request is recorded
 * in `requests`; external ones are aborted after being recorded.
 */
export async function openApp(path = '/#app', { locale = 'fr-FR' } = {}) {
  const context = await browser.newContext({ acceptDownloads: true, locale, viewport: { width: 1400, height: 900 } });
  const requests = [];
  const errors = [];
  await context.route('**/*', (route) => {
    const request = route.request();
    const url = new URL(request.url());
    requests.push({ url: request.url(), host: url.hostname, method: request.method(), body: request.postData() || '' });
    if (url.hostname === HOST || url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
    return route.abort();
  });
  await context.addInitScript(() => {
    if (window !== window.top) {
      // Preview iframe: record the titles the app sets for the PDF, then fire afterprint.
      window.print = () => {
        window.top.__prints.push({ page: window.top.document.title, frame: document.title });
        setTimeout(() => window.dispatchEvent(new Event('afterprint')), 0);
      };
      return;
    }
    window.__prints = [];
    window.__confirmCalls = 0;
    window.confirm = () => {
      window.__confirmCalls += 1;
      return true;
    };
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${origin}${path}`);
  return { context, page, requests, errors, origin };
}

/** Waits until the preview iframe has been rendered and contains `text`. */
export async function waitForPreview(page, text = EXAMPLE_NAME) {
  await page.waitForFunction(
    (expected) => document.getElementById('preview-frame')?.srcdoc.includes(expected),
    text,
    { timeout: 15_000 },
  );
  await page.waitForFunction(() => document.getElementById('app-loading')?.hidden !== false);
}

export function previewHtml(page) {
  return page.evaluate(() => document.getElementById('preview-frame').srcdoc);
}

export function dataLayer(page) {
  return page.evaluate(() => JSON.parse(JSON.stringify((window.dataLayer || []).map((args) => Array.from(args)))));
}

/** Replaces the JSON editor content and waits for the debounced render. */
export async function setJson(page, resume, expectedText) {
  const text = typeof resume === 'string' ? resume : JSON.stringify(resume, null, 2);
  await page.fill('#json-input', text);
  if (expectedText) await waitForPreview(page, expectedText);
}

export async function readJsonInput(page) {
  return JSON.parse(await page.inputValue('#json-input'));
}
