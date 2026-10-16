import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeResume, pruneResume } from '../../src/lib/resume/resume-form.js';
import { MAXIMAL_RESUME, loadExampleResume } from '../helpers/fixtures.mjs';

const SECTIONS = [
  'work', 'volunteer', 'education', 'awards', 'certificates', 'publications',
  'skills', 'languages', 'interests', 'references', 'projects',
];

/** Drops empty strings / arrays / objects so a normalized resume can be compared with its source. */
function compact(value) {
  if (Array.isArray(value)) {
    const items = value.map(compact).filter((v) => v !== undefined);
    return items.length ? items : undefined;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
      .map(([k, v]) => [k, compact(v)])
      .filter(([, v]) => v !== undefined);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return value === '' || value == null ? undefined : value;
}

describe('normalizeResume', () => {
  it('fills every section for an empty input', () => {
    for (const input of [undefined, null, {}, { basics: {} }]) {
      const resume = normalizeResume(input);
      assert.equal(resume.basics.name, '');
      assert.deepEqual(resume.basics.profiles, []);
      assert.equal(typeof resume.basics.location, 'object');
      for (const section of SECTIONS) {
        assert.deepEqual(resume[section], [], `${section} is an empty array`);
      }
    }
  });

  it('keeps every supported field of example.json', async () => {
    const example = await loadExampleResume();
    assert.deepEqual(compact(normalizeResume(example)), compact(example));
  });

  it('keeps every supported field of the maximal fixture', () => {
    assert.deepEqual(compact(normalizeResume(MAXIMAL_RESUME)), compact(MAXIMAL_RESUME));
  });

  it('is idempotent', () => {
    const once = normalizeResume(MAXIMAL_RESUME);
    assert.deepEqual(normalizeResume(once), once);
  });

  it('coerces non-string scalars to strings', () => {
    const resume = normalizeResume({ basics: { name: 42, email: null }, work: [{ name: true, startDate: 2020 }] });
    assert.equal(typeof resume.basics.name, 'string');
    assert.equal(resume.basics.email, '');
    assert.equal(typeof resume.work[0].startDate, 'string');
  });

  it('accepts JSON Resume string work.location and legacy object', () => {
    const resume = normalizeResume({
      basics: {},
      work: [{ name: 'A', location: 'Lyon' }, { name: 'B', location: { city: 'Nantes', countryCode: 'FR' } }],
    });
    assert.equal(resume.work[0].location, 'Lyon');
    assert.ok(resume.work[1].location, 'legacy object is kept in some form');
  });

  it('keeps $schema and meta', () => {
    const resume = normalizeResume({ $schema: 'https://x/schema.json', basics: {}, meta: { version: 'v1' } });
    assert.equal(resume.$schema, 'https://x/schema.json');
    assert.equal(resume.meta.version, 'v1');
  });

  // Current behaviour, pinned on purpose: switching to the form editor or using
  // "Format JSON" drops keys outside the JSON Resume schema.
  it('drops fields outside the supported schema', () => {
    const resume = normalizeResume({ basics: { name: 'A', custom: 'x' }, custom: { a: 1 } });
    assert.equal(resume.basics.custom, undefined);
    assert.equal(resume.custom, undefined);
  });
});

describe('pruneResume', () => {
  it('removes empty entries but keeps meaningful ones', () => {
    const resume = normalizeResume({
      basics: { name: 'A', profiles: [{ network: '', url: '' }, { network: 'GitHub', url: '' }] },
      work: [{}, { position: 'Dev' }],
      volunteer: [{}],
      education: [{ studyType: 'Master' }, {}],
    });
    const pruned = pruneResume(resume);
    assert.equal(pruned.basics.profiles.length, 1);
    assert.equal(pruned.work.length, 1);
    assert.equal(pruned.volunteer, undefined);
    assert.equal(pruned.education.length, 1);
  });

  it('removes an empty location and empty profiles', () => {
    const pruned = pruneResume(normalizeResume({ basics: { name: 'A', profiles: [{ network: '', url: '' }] } }));
    assert.equal(pruned.basics.location, undefined);
    assert.equal(pruned.basics.profiles, undefined);
    assert.equal(pruned.basics.name, 'A');
  });

  it('keeps only filled location fields', () => {
    const pruned = pruneResume(normalizeResume({ basics: { location: { city: 'Lyon' } } }));
    assert.deepEqual(pruned.basics.location, { city: 'Lyon' });
  });

  it('keeps the maximal fixture intact', () => {
    const pruned = pruneResume(normalizeResume(MAXIMAL_RESUME));
    for (const section of SECTIONS) {
      assert.equal(pruned[section]?.length, MAXIMAL_RESUME[section].length, section);
    }
  });
});
