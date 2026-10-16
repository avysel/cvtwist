import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Handlebars from 'handlebars';
import {
  buildRenderContext,
  highlightHtml,
  registerHandlebarsHelpers,
  safeHref,
} from '../../src/lib/resume/helpers.js';
import { XSS_PAYLOAD } from '../helpers/fixtures.mjs';

const hbs = Handlebars.create();
registerHandlebarsHelpers(hbs);
const render = (source, context) => hbs.compile(source)(context);
const escape = hbs.escapeExpression.bind(hbs);

const HOSTILE_URLS = [
  'javascript:alert(1)',
  'JaVaScRiPt:alert(1)',
  '  javascript:alert(1)',
  'java\tscript:alert(1)',
  'java\nscript:alert(1)',
  'vbscript:msgbox(1)',
  'data:text/html,<script>alert(1)</script>',
];

describe('safeHref', () => {
  for (const url of HOSTILE_URLS) {
    it(`blocks ${JSON.stringify(url)}`, () => assert.equal(safeHref(url), ''));
  }

  for (const url of [
    'https://example.com/a?b=c#d',
    'http://example.com',
    'mailto:jane@example.com',
    'tel:+33600000000',
    'example.com/path',
    '/relative/path',
    '#anchor',
  ]) {
    it(`keeps ${url}`, () => assert.equal(safeHref(url), url));
  }

  it('trims and rejects non-strings', () => {
    assert.equal(safeHref('  https://example.com  '), 'https://example.com');
    assert.equal(safeHref(null), '');
    assert.equal(safeHref(42), '');
  });
});

describe('link helpers never emit scripted hrefs', () => {
  for (const url of HOSTILE_URLS) {
    it(`httpLink / companyMetaHtml / educationSchoolHtml with ${JSON.stringify(url)}`, () => {
      const html = render(
        '{{httpLink url "site"}}|{{namedHttpLink url "n"}}|{{companyMetaHtml "Acme" "" url}}|'
          + '{{volunteerOrgMetaHtml "Org" url}}|{{profileLinkHtml "GitHub" "u" url}}|{{educationSchoolHtml edu}}',
        { url, edu: { institution: 'School', url }, labels: {} },
      );
      assert.doesNotMatch(html, /href="\s*(java|vb)script/i);
      assert.doesNotMatch(html, /href="data:/i);
      assert.match(html, /site/, 'label is still rendered as text');
    });
  }

  it('keeps target=_blank links safe with rel=noopener', () => {
    const html = render('{{httpLink "https://example.com" "x"}}', {});
    assert.equal(html, '<a href="https://example.com" target="_blank" rel="noopener noreferrer">x</a>');
  });

  it('mailto / tel links do not open a new tab', () => {
    assert.equal(render('{{httpLink "mailto:a@b.c" "a@b.c"}}', {}), '<a href="mailto:a@b.c">a@b.c</a>');
  });
});

describe('buildRenderContext sanitizes every url field', () => {
  it('covers raw {{url}} interpolations used by templates', () => {
    const resume = {
      basics: {
        name: 'Jane',
        url: 'javascript:alert(1)',
        profiles: [{ network: 'X', url: 'javascript:alert(2)' }],
      },
      work: [{ name: 'Acme', url: 'JAVASCRIPT:alert(3)' }],
      projects: [{ name: 'P', url: 'https://ok.example.com' }],
    };
    const context = buildRenderContext(resume, 'fr', {}, '');
    assert.equal(context.basics.url, '');
    assert.equal(context.basics.profiles[0].url, '');
    assert.equal(context.work[0].url, '');
    assert.equal(context.projects[0].url, 'https://ok.example.com');
    assert.equal(resume.basics.url, 'javascript:alert(1)', 'input is not mutated');

    const html = render('<a href="{{basics.url}}">a</a>{{#each basics.profiles}}<a href="{{url}}">p</a>{{/each}}', context);
    assert.equal(html, '<a href="">a</a><a href="">p</a>');
  });

  it('keeps labels, locale and styles', () => {
    const context = buildRenderContext({ basics: {} }, 'en', { present: 'Present', dateFormat: 'full' }, 'css', { dateFormat: 'numeric' });
    assert.equal(context.locale, 'en');
    assert.equal(context.lang, 'en');
    assert.equal(context.styles, 'css');
    assert.equal(context.labels.dateFormat, 'numeric');
    assert.equal(context.labels.present, 'Present');
  });
});

describe('HTML escaping of resume text', () => {
  it('escapes text around linkified URLs', () => {
    const html = highlightHtml(`${XSS_PAYLOAD} voir https://example.com/x?a=1&b=2 ok`, escape);
    assert.ok(!html.includes('<img'), 'payload is escaped');
    assert.match(html, /^&lt;img src&#x3D;x onerror&#x3D;alert\(1\)&gt; voir /);
    assert.match(html, /<a href="https:\/\/example.com\/x\?a&#x3D;1&amp;b&#x3D;2" target="_blank" rel="noopener noreferrer">example.com\/x<\/a>/);
    assert.match(html, / ok$/);
  });

  it('does not linkify javascript: in highlights', () => {
    const html = highlightHtml('javascript:alert(1)', escape);
    assert.equal(html, 'javascript:alert(1)');
  });

  const helpers = [
    ['companyMetaHtml', '{{companyMetaHtml name name "" ""}}'],
    ['entrySummaryHtml', '{{entrySummaryHtml name}}'],
    ['projectExtraMetaHtml', '{{projectExtraMetaHtml name "" roles roles}}'],
    ['skillKeywords', '{{skillKeywords roles}}'],
    ['skillPill', '{{skillPill name}}'],
    ['stackHighlightHtml', '{{stackHighlightHtml stack}}'],
    ['highlightHtml', '{{highlightHtml name}}'],
    ['httpLink label', '{{httpLink "https://ok.example.com" name}}'],
  ];
  for (const [helper, source] of helpers) {
    it(`${helper} escapes HTML`, () => {
      const html = render(source, { name: XSS_PAYLOAD, roles: [XSS_PAYLOAD], stack: `Stack: ${XSS_PAYLOAD}` });
      assert.ok(!html.includes('<img'), html);
    });
  }
});
