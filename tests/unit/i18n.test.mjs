import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { SRC_ROOT, readJson } from '../helpers/fixtures.mjs';

/** Dotted key paths; arrays are leaves except arrays of objects (compared by index). */
function keyPaths(value, prefix = '') {
  if (Array.isArray(value)) {
    if (!value.some((item) => item && typeof item === 'object')) return [prefix];
    return value.flatMap((item, index) => keyPaths(item, `${prefix}[${index}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, v]) => keyPaths(v, prefix ? `${prefix}.${key}` : key));
  }
  return [prefix];
}

const PAIRS = [
  ['fr.json', 'en.json'],
  ['faq-fr.json', 'faq-en.json'],
  ['terms-fr.json', 'terms-en.json'],
];

for (const [frFile, enFile] of PAIRS) {
  describe(`${frFile} / ${enFile}`, () => {
    it('have exactly the same keys', async () => {
      const fr = await readJson(join(SRC_ROOT, 'i18n', frFile));
      const en = await readJson(join(SRC_ROOT, 'i18n', enFile));
      const frKeys = new Set(keyPaths(fr));
      const enKeys = new Set(keyPaths(en));
      assert.deepEqual([...frKeys].filter((k) => !enKeys.has(k)), [], `missing in ${enFile}`);
      assert.deepEqual([...enKeys].filter((k) => !frKeys.has(k)), [], `missing in ${frFile}`);
    });
  });
}

describe('date labels', () => {
  for (const locale of ['fr', 'en']) {
    it(`${locale} has 12 months and a "present" label`, async () => {
      const labels = await readJson(join(SRC_ROOT, 'i18n', `${locale}.json`));
      assert.equal(labels.months.length, 12);
      assert.equal(labels.monthsFull.length, 12);
      assert.ok(labels.present);
    });
  }
});
