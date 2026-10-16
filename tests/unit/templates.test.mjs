import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderResume } from '../../src/lib/resume/render.js';
import { normalizeResume } from '../../src/lib/resume/resume-form.js';
import { listTemplateFolders, thumbnailFileName } from '../../src/lib/templates/template-manifest.mjs';
import {
  TEMPLATE_MANIFEST_KEYS,
  normalizeTemplateManifestRecord,
  serializeTemplateManifest,
} from '../../src/lib/templates/template-manifest-schema.mjs';
import { isTemplateAvailable, resolveTemplateId } from '../../src/lib/templates/templates.js';
import {
  MAXIMAL_RESUME,
  MINIMAL_RESUME,
  REPO_ROOT,
  TEMPLATES_ROOT,
  XSS_PAYLOAD,
  loadExampleResume,
  loadLabels,
  loadSiteConfig,
} from '../helpers/fixtures.mjs';

const templateIds = await listTemplateFolders(REPO_ROOT);
const BROKEN_OUTPUT = /\bundefined\b|\[object Object\]|\bNaN\b/;

const HOSTILE_RESUME = {
  basics: {
    name: XSS_PAYLOAD,
    label: `<script>alert(1)</script>`,
    url: 'javascript:alert(1)',
    summary: `"><svg onload=alert(1)>`,
    profiles: [{ network: XSS_PAYLOAD, username: XSS_PAYLOAD, url: 'javascript:alert(2)' }],
  },
  work: [{ name: XSS_PAYLOAD, position: XSS_PAYLOAD, url: 'javascript:alert(3)', highlights: [XSS_PAYLOAD] }],
  education: [{ institution: XSS_PAYLOAD, url: 'javascript:alert(4)', area: XSS_PAYLOAD }],
  skills: [{ name: XSS_PAYLOAD, keywords: [XSS_PAYLOAD] }],
  projects: [{ name: XSS_PAYLOAD, url: 'javascript:alert(5)', highlights: [XSS_PAYLOAD] }],
};

let sources;
let labels;
let siteConfig;
let datasets;

before(async () => {
  siteConfig = await loadSiteConfig();
  labels = { fr: await loadLabels('fr'), en: await loadLabels('en') };
  datasets = {
    example: normalizeResume(await loadExampleResume()),
    minimal: normalizeResume(MINIMAL_RESUME),
    maximal: normalizeResume(MAXIMAL_RESUME),
  };
  sources = Object.fromEntries(await Promise.all(templateIds.map(async (id) => {
    const folder = join(TEMPLATES_ROOT, id);
    const [hbs, css, manifest] = await Promise.all([
      readFile(join(folder, 'template.hbs'), 'utf8'),
      readFile(join(folder, 'styles.css'), 'utf8'),
      readFile(join(folder, 'manifest.json'), 'utf8').then(JSON.parse),
    ]);
    return [id, { hbs, css, manifest }];
  })));
});

function renderTemplate(id, resume, locale) {
  const { hbs, css, manifest } = sources[id];
  return renderResume(hbs, resume, locale, labels[locale], css, {
    dateFormat: manifest.dateFormat || 'full',
    siteConfig,
  });
}

describe('template catalog', () => {
  it('finds templates', () => assert.ok(templateIds.length >= 20, `${templateIds.length} templates`));

  for (const id of templateIds) {
    it(`${id} has a manifest with the shared keys and a thumbnail`, async () => {
      const { manifest } = sources[id];
      assert.deepEqual(Object.keys(manifest).sort(), [...TEMPLATE_MANIFEST_KEYS].sort());
      await access(join(TEMPLATES_ROOT, id, thumbnailFileName(id)));
    });
  }
});

for (const id of templateIds) {
  describe(`template ${id}`, () => {
    for (const locale of ['fr', 'en']) {
      for (const dataset of ['example', 'minimal', 'maximal']) {
        it(`renders the ${dataset} resume in ${locale}`, () => {
          const resume = datasets[dataset];
          const html = renderTemplate(id, resume, locale);
          assert.match(html, /<html[\s>]/i);
          assert.ok(html.includes(resume.basics.name), 'name is rendered');
          const body = html.replace(/<style[\s\S]*?<\/style>/gi, '');
          assert.doesNotMatch(body, BROKEN_OUTPUT);
          assert.match(html, /<!-- cvtwist\.com\/1/, 'provenance marker is injected');
        });
      }
    }

    it('escapes hostile resume content', () => {
      const html = renderTemplate(id, normalizeResume(HOSTILE_RESUME), 'fr');
      const body = html.replace(/<style[\s\S]*?<\/style>/gi, '');
      assert.ok(!body.includes('<img src=x'), 'img payload escaped');
      assert.ok(!body.includes('<script>alert'), 'script payload escaped');
      assert.ok(!body.includes('<svg onload'), 'attribute break-out escaped');
      assert.doesNotMatch(body, /href="\s*javascript:/i);
    });
  });
}

describe('normalizeTemplateManifestRecord', () => {
  it('applies defaults and humanizes the id', () => {
    assert.deepEqual(normalizeTemplateManifestRecord({}, 'my-cool_template'), {
      name: 'My Cool Template',
      author: '',
      dateFormat: '',
      available: true,
    });
  });

  it('keeps valid values, rejects unknown dateFormat and ignores extra keys', () => {
    assert.deepEqual(
      normalizeTemplateManifestRecord({ name: ' Volt ', author: ' A ', dateFormat: 'iso', available: false, extra: 1 }, 'volt'),
      { name: 'Volt', author: 'A', dateFormat: '', available: false },
    );
    assert.equal(normalizeTemplateManifestRecord({ dateFormat: 'numeric' }, 'x').dateFormat, 'numeric');
  });

  it('serializes with a trailing newline and fixed keys', () => {
    const text = serializeTemplateManifest({ name: 'X', extra: 1 });
    assert.ok(text.endsWith('\n'));
    assert.deepEqual(Object.keys(JSON.parse(text)), ['name', 'author', 'dateFormat', 'available']);
  });
});

describe('resolveTemplateId / isTemplateAvailable', () => {
  const templates = [{ id: 'default' }, { id: 'volt' }, { id: 'twist' }];

  it('prefers a known requested id', () => assert.equal(resolveTemplateId(templates, 'volt', 'default'), 'volt'));
  it('falls back to the default for unknown ids', () => assert.equal(resolveTemplateId(templates, 'nope', 'default'), 'default'));
  it('falls back to the first template when default is unknown', () => assert.equal(resolveTemplateId(templates, null, 'nope'), 'default'));
  it('returns empty string without templates', () => assert.equal(resolveTemplateId([], 'volt', 'default'), ''));
  it('treats only available:false as unavailable', () => {
    assert.equal(isTemplateAvailable({ available: false }), false);
    assert.equal(isTemplateAvailable({}), true);
    assert.equal(isTemplateAvailable({ available: true }), true);
  });
});
