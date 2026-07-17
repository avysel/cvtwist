/**
 * Resolve FFmpeg for demo video export (ffmpeg-static → PATH → Playwright bundle).
 */

import { access, readdir, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegStatic from 'ffmpeg-static';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const FFMPEG_BIN = {
  darwin: 'ffmpeg-mac',
  linux: 'ffmpeg-linux',
  win32: 'ffmpeg-win64.exe',
};

/** @returns {Promise<string | null>} */
async function pathExists(filePath) {
  try {
    await access(filePath, constants.X_OK);
    return filePath;
  } catch {
    return null;
  }
}

/** @returns {Promise<string | null>} */
async function resolveSystemFfmpeg() {
  const cmd = process.platform === 'win32' ? 'where' : 'which';
  return new Promise((resolve) => {
    spawn(cmd, ['ffmpeg'], { stdio: ['ignore', 'pipe', 'ignore'] })
      .on('close', (code) => resolve(code === 0 ? 'ffmpeg' : null))
      .on('error', () => resolve(null));
  });
}

/** @returns {Promise<string | null>} */
async function resolvePlaywrightFfmpeg() {
  const cacheRoot =
    process.env.PLAYWRIGHT_BROWSERS_PATH
    || (process.platform === 'win32'
      ? path.join(os.homedir(), 'AppData', 'Local', 'ms-playwright')
      : process.platform === 'darwin'
        ? path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright')
        : path.join(os.homedir(), '.cache', 'ms-playwright'));

  const binName = FFMPEG_BIN[process.platform];
  if (!binName) return null;

  let entries = [];
  try {
    entries = await readdir(cacheRoot);
  } catch {
    return null;
  }

  const ffmpegDirs = entries.filter((e) => e.startsWith('ffmpeg-')).sort().reverse();
  for (const dir of ffmpegDirs) {
    const found = await pathExists(path.join(cacheRoot, dir, binName));
    if (found) return found;
  }
  return null;
}

/** Ensure Chromium + FFmpeg are installed for Playwright. */
export function ensurePlaywrightDeps() {
  console.log('Checking Playwright browsers (Chromium + FFmpeg)…');
  const result = spawnSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['playwright', 'install', 'chromium', 'ffmpeg'],
    { cwd: rootDir, stdio: 'inherit' },
  );
  if (result.status !== 0) {
    throw new Error('playwright install chromium ffmpeg failed');
  }
}

/** @returns {Promise<string>} */
export async function resolveFfmpeg() {
  if (ffmpegStatic) {
    const found = await pathExists(ffmpegStatic);
    if (found) return found;
  }

  const system = await resolveSystemFfmpeg();
  if (system) return system;

  let bundled = await resolvePlaywrightFfmpeg();
  if (bundled) return bundled;

  ensurePlaywrightDeps();
  bundled = await resolvePlaywrightFfmpeg();
  if (bundled) return bundled;

  throw new Error('FFmpeg not found (ffmpeg-static, PATH, or playwright install ffmpeg)');
}

/**
 * @param {string} ffmpeg
 * @param {string} inputWebm
 * @param {string} outputMp4
 */
export function convertWebmToMp4(ffmpeg, inputWebm, outputMp4) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-i', inputWebm,
      '-c:v', 'libx264',
      '-crf', '18',
      '-preset', 'medium',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      '-an',
      outputMp4,
    ];
    const proc = spawn(ffmpeg, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr?.on('data', (chunk) => { stderr += chunk; });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve(undefined);
      else reject(new Error(`ffmpeg exited ${code}\n${stderr.slice(-800)}`));
    });
  });
}

/** @param {string} filePath */
export async function removeFileQuietly(filePath) {
  try {
    await rm(filePath, { force: true });
  } catch {
    /* ignore */
  }
}
