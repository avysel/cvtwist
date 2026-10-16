import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  COMMON_HEAD_MARKER,
  SEO_HEAD_MARKER,
  injectCommonHead,
  processHtmlHead,
} from '../../src/lib/seo/page-head.mjs';
import { injectStaticFr } from '../../src/lib/seo/inject-static-fr.mjs';
import { seoLinkTags, socialMetaTags } from '../../src/lib/seo/seo.mjs';
import { SRC_ROOT, loadLabels, loadSiteConfig, readJson } from '../helpers/fixtures.mjs';

const count = (text, pattern) => (text.match(pattern) || []).length;

let siteConfig;

before(async () => {
  siteConfig = await loadSiteConfig();
});

describe('processHtmlHead', () => {
  let indexHtml;

  before(async () => {
    indexHtml = await readFile(join(SRC_ROOT, 'index.html'), 'utf8');
  });

  it('injects gtag, theme script and SEO links at the markers', () => {
    const out = processHtmlHead(indexHtml, { siteConfig, pagePath: '' });
    assert.ok(out.includes(COMMON_HEAD_MARKER));
    assert.ok(out.includes(SEO_HEAD_MARKER));
    assert.equal(count(out, /<!-- Google tag \(gtag\.js\) -->/g), 1);
    assert.equal(count(out, /cv-generator-theme/g), 1);
    assert.equal(count(out, /rel="canonical"/g), 1);
    assert.ok(out.indexOf('gtag(') < out.indexOf('<title>'), 'gtag snippet sits before <title>');
  });

  it('is idempotent', () => {
    const once = processHtmlHead(indexHtml, { siteConfig, pagePath: '' });
    const twice = processHtmlHead(once, { siteConfig, pagePath: '' });
    assert.equal(count(twice, /<!-- Google tag \(gtag\.js\) -->/g), 1);
    assert.equal(count(twice, /cv-generator-theme/g), 1);
    assert.equal(count(twice, /rel="canonical"/g), 1);
    assert.equal(count(twice, /hreflang="en"/g), 1);
  });

  it('pins page_title to the static <title>, else to the site title', () => {
    const withTitle = injectCommonHead('<head><title>Guide · CV Twist</title>\n<!-- cv-common-head --></head>', siteConfig);
    assert.match(withTitle, /gtag\('set', \{ page_title: "Guide · CV Twist" \}\)/);
    const empty = injectCommonHead('<head><title></title>\n<!-- cv-common-head --></head>', siteConfig);
    assert.match(empty, /gtag\('set', \{ page_title: "CV Twist" \}\)/);
  });

  it('omits gtag without measurement id', () => {
    const out = injectCommonHead(`<head>${COMMON_HEAD_MARKER}</head>`, { ...siteConfig, googleAnalyticsId: '' });
    assert.ok(!out.includes('gtag'));
    assert.ok(out.includes('cv-generator-theme'));
  });

  it('does not hard-code gtag in source HTML pages', async () => {
    for (const file of ['index.html', 'faq.html', 'terms.html', 'create-template.html', 'app.html', 'preview.html']) {
      const html = await readFile(join(SRC_ROOT, file), 'utf8');
      assert.ok(!html.includes('googletagmanager'), `${file} has no inline gtag`);
    }
  });
});

describe('SEO tags', () => {
  it('builds canonical and hreflang links', () => {
    assert.equal(seoLinkTags('https://cvtwist.com', 'faq.html'), [
      '<link rel="canonical" href="https://cvtwist.com/faq.html">',
      '<link rel="alternate" hreflang="fr" href="https://cvtwist.com/faq.html">',
      '<link rel="alternate" hreflang="en" href="https://cvtwist.com/faq.html?lang=en">',
      '<link rel="alternate" hreflang="x-default" href="https://cvtwist.com/faq.html">',
    ].join('\n    '));
  });

  it('escapes social meta values', () => {
    const tags = socialMetaTags({ title: 'A "B" <C>', description: "it's", pagePath: '', siteConfig });
    assert.ok(tags.includes('content="A &quot;B&quot; &lt;C&gt;"'));
    assert.ok(tags.includes('content="it&#39;s"'));
    assert.ok(tags.includes('og:url" content="https://cvtwist.com/"'));
  });

  it('returns nothing without site URL or title', () => {
    assert.equal(socialMetaTags({ title: 'x', siteConfig: { siteUrl: '' } }), '');
    assert.equal(socialMetaTags({ title: '', siteConfig }), '');
  });
});

describe('injectStaticFr', () => {
  it('fills the index title, description and hero copy', async () => {
    const html = await readFile(join(SRC_ROOT, 'index.html'), 'utf8');
    const { tool } = await loadLabels('fr');
    const out = injectStaticFr(html, { page: 'index', pagePath: '', tool, siteConfig });
    assert.match(out, /<title>[^<]+<\/title>/);
    assert.doesNotMatch(out, /<meta name="description" content="">/);
    assert.match(out, new RegExp(`id="hero-cta"[^>]*>${tool.heroCta}<`));
  });

  it('fills FAQ and terms pages', async () => {
    for (const page of ['faq', 'terms']) {
      const html = await readFile(join(SRC_ROOT, `${page}.html`), 'utf8');
      const content = await readJson(join(SRC_ROOT, `i18n/${page}-fr.json`));
      const out = injectStaticFr(html, { page, pagePath: `${page}.html`, content, siteConfig });
      assert.ok(out.includes(`<title>${content.pageTitle.replace(/&/g, '&amp;')}</title>`), page);
    }
  });

  it('escapes injected text', () => {
    const out = injectStaticFr('<title></title><button id="hero-cta"></button>', {
      page: 'index',
      tool: { pageTitle: '<b>x</b>', heroCta: '<script>' },
      siteConfig: { siteUrl: '' },
    });
    assert.ok(out.includes('<title>&lt;b&gt;x&lt;/b&gt;</title>'));
    assert.ok(out.includes('&lt;script&gt;'));
  });
});
