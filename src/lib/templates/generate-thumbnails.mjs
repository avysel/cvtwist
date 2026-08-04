import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { renderResume } from '../resume/render.js';
import { normalizeResume } from '../resume/resume-form.js';
import { loadLocale } from '../i18n/i18n.js';
import {
  TEMPLATE_HBS,
  TEMPLATE_CSS,
  thumbnailFileName,
  listTemplateFolders,
} from './template-manifest.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Headless Chromium flags for Docker/CI builders (Coolify, GitHub Actions, etc.). */
const CHROMIUM_DOCKER_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--disable-software-rasterizer',
  '--disable-extensions',
  '--no-first-run',
];

function resolveChromiumExecutable() {
  return process.env.PUPPETEER_EXECUTABLE_PATH?.trim() || undefined;
}

async function launchThumbnailBrowser() {
  const executablePath = resolveChromiumExecutable();
  return puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: CHROMIUM_DOCKER_ARGS,
  });
}

/** ~210 mm at 96 dpi */
const PAGE_WIDTH = 794;
/** ~297 mm at 96 dpi */
const PAGE_HEIGHT = 1123;
export const THUMB_WIDTH = 280;
export const THUMB_HEIGHT = Math.round((THUMB_WIDTH * 297) / 210);

const CONTENT_TIMEOUT_MS = 30_000;
const FONTS_READY_TIMEOUT_MS = 15_000;
const EXAMPLE_AVATAR_PATH = 'data/example-avatar.svg';

/** Block remote http(s) assets — local fonts/CSS and file:// avatar only. */
function blockRemoteRequests(page) {
  page.on('request', (request) => {
    if (/^https?:\/\//i.test(request.url())) {
      request.abort();
      return;
    }
    request.continue();
  });
}

/**
 * Keep a full https URL in example.json for the product field, but inline the
 * local SVG as a data URI for Puppeteer (no network; reliable under request
 * interception / file opaque origins).
 */
async function withLocalExampleAvatar(resume, srcRoot, site) {
  const image = resume?.basics?.image;
  if (!image || typeof image !== 'string') return resume;

  const siteUrl = (site?.siteUrl || '').replace(/\/$/, '');
  const productionUrl = siteUrl ? `${siteUrl}/${EXAMPLE_AVATAR_PATH}` : '';
  const isExampleAvatar =
    image === productionUrl
    || image.endsWith(`/${EXAMPLE_AVATAR_PATH}`)
    || image.endsWith(EXAMPLE_AVATAR_PATH);

  if (!isExampleAvatar) return resume;

  const svg = await readFile(join(srcRoot, EXAMPLE_AVATAR_PATH));
  const dataUri = `data:image/svg+xml;base64,${svg.toString('base64')}`;

  return {
    ...resume,
    basics: {
      ...resume.basics,
      image: dataUri,
    },
  };
}

async function waitForFonts(page, timeoutMs) {
  await Promise.race([
    page.evaluate(() => document.fonts.ready),
    new Promise((_, reject) => {
      setTimeout(
        () => reject(new Error(`document.fonts.ready timed out after ${timeoutMs}ms`)),
        timeoutMs,
      );
    }),
  ]);
}

async function renderTemplateHtml(projectRoot, templateId, resume, locale, labels, siteConfig) {
  const folder = join(projectRoot, 'templates', templateId);
  const [source, styles, manifestRaw] = await Promise.all([
    readFile(join(folder, TEMPLATE_HBS), 'utf8'),
    readFile(join(folder, TEMPLATE_CSS), 'utf8'),
    readFile(join(folder, 'manifest.json'), 'utf8').catch(() => '{}'),
  ]);
  let dateFormat = 'full';
  try {
    const manifest = JSON.parse(manifestRaw);
    if (manifest.dateFormat === 'numeric') dateFormat = 'numeric';
  } catch {
    // optional
  }
  return renderResume(source, resume, locale, labels, styles, { dateFormat, siteConfig });
}

async function captureThumbnail(browser, html, projectRoot) {
  const page = await browser.newPage();
  try {
    await page.setRequestInterception(true);
    blockRemoteRequests(page);
    await page.setViewport({ width: PAGE_WIDTH, height: PAGE_HEIGHT, deviceScaleFactor: 1 });
    await page.setContent(html, {
      waitUntil: 'load',
      timeout: CONTENT_TIMEOUT_MS,
      baseURL: `${pathToFileURL(projectRoot).href}/`,
    });
    await waitForFonts(page, FONTS_READY_TIMEOUT_MS);
    return await page.screenshot({
      type: 'png',
      clip: { x: 0, y: 0, width: PAGE_WIDTH, height: PAGE_HEIGHT },
    });
  } finally {
    await page.close();
  }
}

async function loadExampleResume(srcRoot, site) {
  const dataPath = site.exampleData || 'data/example.json';
  return normalizeResume(
    JSON.parse(await readFile(join(srcRoot, dataPath), 'utf8')),
  );
}

/** @param {string} [repoRoot] Repo root (templates/ at root, src/ for config/data). */
export async function generateTemplateThumbnails(repoRoot = join(__dirname, '../../..')) {
  const srcRoot = join(repoRoot, 'src');
  const site = JSON.parse(await readFile(join(srcRoot, 'config/site.json'), 'utf8'));
  const locale = site.defaultLocale || 'fr';
  const labels = await loadLocale(locale, srcRoot);

  const templateIds = await listTemplateFolders(repoRoot);
  const browser = await launchThumbnailBrowser();

  try {
    for (const templateId of templateIds) {
      const folder = join(repoRoot, 'templates', templateId);
      const thumbnailName = thumbnailFileName(templateId);
      const resume = await withLocalExampleAvatar(
        await loadExampleResume(srcRoot, site),
        srcRoot,
        site,
      );

      const html = await renderTemplateHtml(repoRoot, templateId, resume, locale, labels, site);
      // baseURL = repo root so templates/fonts/... resolves in Puppeteer
      const png = await captureThumbnail(browser, html, repoRoot);
      const webp = await sharp(png)
        .resize(THUMB_WIDTH, THUMB_HEIGHT, { fit: 'cover', position: 'top' })
        .webp({ quality: 72 })
        .toBuffer();

      await writeFile(join(folder, thumbnailName), webp);
      process.stdout.write(`  ✓ ${templateId}/${thumbnailName}\n`);
    }
  } finally {
    await browser.close();
  }

  return templateIds.length;
}
