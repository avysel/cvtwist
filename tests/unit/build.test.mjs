import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  DIST_FORBIDDEN_PATHS,
  DIST_RUNTIME_PATHS,
  verifyDistAssets,
} from '../../src/lib/build/verify-dist-assets.mjs';
import { REPO_ROOT } from '../helpers/fixtures.mjs';

async function touch(root, rel) {
  const path = join(root, rel);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, '');
}

describe('verifyDistAssets', () => {
  let dist;

  before(async () => {
    dist = await mkdtemp(join(tmpdir(), 'cv-dist-'));
  });

  after(async () => {
    await rm(dist, { recursive: true, force: true });
  });

  it('passes when every runtime asset exists', async () => {
    for (const rel of DIST_RUNTIME_PATHS) await touch(dist, rel);
    await verifyDistAssets(dist);
  });

  it('reports missing assets', async () => {
    await rm(join(dist, 'i18n/en.json'));
    await assert.rejects(verifyDistAssets(dist), /missing: i18n\/en\.json/);
    await touch(dist, 'i18n/en.json');
  });

  it('reports nested duplicates from a wrong copy dest', async () => {
    await touch(dist, DIST_FORBIDDEN_PATHS[0]);
    await assert.rejects(verifyDistAssets(dist), /nested duplicate/);
  });
});

describe('built dist/ (skipped when dist/ is absent)', async () => {
  const distDir = join(REPO_ROOT, 'dist');
  const hasDist = await access(join(distDir, 'index.html')).then(() => true, () => false);

  it('ships only example data in dist/data', { skip: !hasDist && 'run npm run build first' }, async () => {
    const files = (await readdir(join(distDir, 'data'))).sort();
    assert.deepEqual(files, ['example-avatar.svg', 'example.json', 'manifest.json']);
  });

  it('pins GA page_title in every built page', { skip: !hasDist && 'run npm run build first' }, async () => {
    for (const file of ['index.html', 'faq.html', 'terms.html', 'create-template.html']) {
      const html = await readFile(join(distDir, file), 'utf8');
      if (!html.includes('googletagmanager')) continue;
      assert.match(html, /gtag\('set', \{ page_title: "[^"]+" \}\);\s*gtag\('config'/, file);
    }
  });
});
