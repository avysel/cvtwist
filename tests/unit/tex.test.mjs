import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import Handlebars from 'handlebars';
import { buildRenderContext, registerHandlebarsHelpers } from '../../src/lib/resume/helpers.js';
import { latexEscape, registerTexHandlebarsHelpers } from '../../src/lib/tex/tex-helpers.js';
import { normalizeResume } from '../../src/lib/resume/resume-form.js';
import {
  MAXIMAL_RESUME,
  MINIMAL_RESUME,
  SRC_ROOT,
  loadExampleResume,
  loadLabels,
} from '../helpers/fixtures.mjs';

describe('latexEscape', () => {
  const cases = [
    ['\\', '\\textbackslash{}'],
    ['{}', '\\{\\}'],
    ['#', '\\#'],
    ['%', '\\%'],
    ['&', '\\&'],
    ['$', '\\$'],
    ['_', '\\_'],
    ['^', '\\^{}'],
    ['~', '\\~{}'],
    ['C# & 100% {ok}', 'C\\# \\& 100\\% \\{ok\\}'],
    ['a\\b', 'a\\textbackslash{}b'],
    ['Éloïse — 🚀', 'Éloïse — 🚀'],
  ];
  for (const [input, expected] of cases) {
    it(`escapes ${JSON.stringify(input)}`, () => assert.equal(latexEscape(input), expected));
  }

  it('returns empty string for null / undefined and stringifies numbers', () => {
    assert.equal(latexEscape(null), '');
    assert.equal(latexEscape(undefined), '');
    assert.equal(latexEscape(42), '42');
  });
});

describe('LaTeX export template', () => {
  let compile;
  let labels;

  before(async () => {
    const hbs = Handlebars.create();
    registerHandlebarsHelpers(hbs);
    registerTexHandlebarsHelpers(hbs);
    compile = hbs.compile(await readFile(join(SRC_ROOT, 'lib/tex/export.tex.hbs'), 'utf8'));
    labels = await loadLabels('fr');
  });

  const datasets = {
    example: () => loadExampleResume(),
    minimal: () => MINIMAL_RESUME,
    maximal: () => MAXIMAL_RESUME,
  };

  for (const [name, load] of Object.entries(datasets)) {
    it(`renders ${name} resume as a balanced document`, async () => {
      const resume = normalizeResume(await load());
      const tex = compile(buildRenderContext(resume, 'fr', labels, '', { dateFormat: 'full' }));
      assert.match(tex, /\\begin\{document\}/);
      assert.match(tex, /\\end\{document\}/);
      assert.doesNotMatch(tex, /undefined|\[object Object\]|NaN/);
      const unescaped = tex.replace(/\\[{}]/g, '');
      const opens = (unescaped.match(/\{/g) || []).length;
      const closes = (unescaped.match(/\}/g) || []).length;
      assert.equal(opens, closes, 'braces are balanced');
    });
  }

  it('escapes special characters from resume data', () => {
    const resume = normalizeResume(MAXIMAL_RESUME);
    const tex = compile(buildRenderContext(resume, 'fr', labels, '', { dateFormat: 'full' }));
    assert.match(tex, /R\\&D/);
    assert.match(tex, /C\\#/);
    assert.match(tex, /100 \\%/);
    assert.ok(tex.includes('Éloïse Dupont-Ngô'));
  });

  it('skips remote images in \\includegraphics', () => {
    const resume = normalizeResume({ basics: { name: 'A', image: 'https://cdn.example.com/a.png' } });
    const tex = compile(buildRenderContext(resume, 'fr', labels, '', {}));
    assert.doesNotMatch(tex, /includegraphics[^\n]*https?:/);
  });
});
