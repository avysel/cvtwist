import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import Handlebars from 'handlebars';
import {
  formatDate,
  formatDateRange,
  formatLocationLine,
  formatWorkLocation,
  isLeadershipSkill,
  registerHandlebarsHelpers,
  shortHttpUrl,
} from '../../src/lib/resume/helpers.js';
import { loadLabels } from '../helpers/fixtures.mjs';

let fr;
let en;

before(async () => {
  fr = await loadLabels('fr');
  en = await loadLabels('en');
});

describe('formatDate', () => {
  it('keeps a year alone', () => assert.equal(formatDate('2024', fr), '2024'));
  it('formats year-month in full French', () => assert.equal(formatDate('2024-03', fr), 'Mars 2024'));
  it('formats year-month in full English', () => assert.equal(formatDate('2024-03', en), 'March 2024'));
  it('ignores the day', () => assert.equal(formatDate('2024-03-15', en), 'March 2024'));
  it('formats numeric dates', () => {
    assert.equal(formatDate('2024-03', { ...fr, dateFormat: 'numeric' }), '03/2024');
  });
  it('returns empty string for empty input', () => {
    assert.equal(formatDate('', fr), '');
    assert.equal(formatDate(undefined, fr), '');
  });
  it('falls back to short months when monthsFull is missing', () => {
    assert.equal(formatDate('2024-01', { months: ['Jan'] }), 'Jan 2024');
  });
});

describe('formatDateRange', () => {
  it('uses "present" without end date', () => {
    assert.equal(formatDateRange('2021-03', '', fr), `Mars 2021 - ${fr.present}`);
    assert.equal(formatDateRange('2021-03', undefined, en), 'March 2021 - Present');
  });
  it('collapses identical dates', () => assert.equal(formatDateRange('2020', '2020', fr), '2020'));
  it('formats a full range', () => assert.equal(formatDateRange('2018', '2021-02', en), '2018 - February 2021'));
  it('is empty without start date', () => assert.equal(formatDateRange('', '2021', fr), ''));
});

describe('formatLocationLine', () => {
  it('joins a full address', () => {
    assert.equal(
      formatLocationLine({ address: '1 rue X', postalCode: '75002', city: 'Paris', region: 'IDF' }),
      '1 rue X, 75002 Paris, IDF',
    );
  });
  // The ", France" branches in formatLocationLine are unreachable: a city alone already fills `locality`.
  it('keeps a French city without postal code alone', () => {
    assert.equal(formatLocationLine({ city: 'Paris', countryCode: 'FR' }), 'Paris');
  });
  it('keeps a foreign city alone', () => assert.equal(formatLocationLine({ city: 'Berlin', countryCode: 'DE' }), 'Berlin'));
  it('is empty for empty / invalid input', () => {
    assert.equal(formatLocationLine({}), '');
    assert.equal(formatLocationLine(null), '');
    assert.equal(formatLocationLine('Paris'), '');
  });
});

describe('formatWorkLocation', () => {
  it('trims strings', () => assert.equal(formatWorkLocation('  Lyon '), 'Lyon'));
  it('formats legacy objects', () => assert.equal(formatWorkLocation({ postalCode: '69001', city: 'Lyon' }), '69001 Lyon'));
  it('is empty otherwise', () => {
    assert.equal(formatWorkLocation(undefined), '');
    assert.equal(formatWorkLocation(42), '');
  });
});

describe('shortHttpUrl', () => {
  it('strips protocol and trailing slash', () => assert.equal(shortHttpUrl('https://github.com/jane/'), 'github.com/jane'));
  it('keeps the host for a root URL', () => assert.equal(shortHttpUrl('https://jane.dev/'), 'jane.dev'));
  it('returns invalid URLs unchanged', () => assert.equal(shortHttpUrl('jane.dev'), 'jane.dev'));
  it('is empty for non-strings', () => assert.equal(shortHttpUrl(null), ''));
});

describe('isLeadershipSkill', () => {
  it('detects leadership skills', () => {
    assert.equal(isLeadershipSkill('Leadership & management'), true);
    assert.equal(isLeadershipSkill('Autres compétences'), true);
    assert.equal(isLeadershipSkill('Other Skills'), true);
  });
  it('ignores others', () => {
    assert.equal(isLeadershipSkill('Backend'), false);
    assert.equal(isLeadershipSkill(''), false);
  });
});

describe('Handlebars text helpers', () => {
  const hbs = Handlebars.create();
  registerHandlebarsHelpers(hbs);
  const render = (source, context = {}) => hbs.compile(source)({ labels: fr, ...context });

  it('initial', () => {
    assert.equal(render('{{initial "  jane"}}'), 'J');
    assert.equal(render('{{initial ""}}'), '?');
  });
  it('join', () => assert.equal(render('{{join items " / "}}', { items: ['a', 'b'] }), 'a / b'));
  it('workMissionLine / workClientLine', () => {
    const summary = 'Mission X · Client Y · Lyon';
    assert.equal(render('{{workMissionLine s}}', { s: summary }), 'Mission X');
    assert.equal(render('{{workClientLine s}}', { s: summary }), 'Client Y · Lyon');
    assert.equal(render('{{workClientLine s}}', { s: 'Mission' }), '');
  });
  it('stackHighlightHtml bolds each technology', () => {
    assert.equal(render('{{stackHighlightHtml s}}', { s: 'Stack: Node, Go' }), '<strong>Node</strong>, <strong>Go</strong>');
  });
  it('companyLine avoids duplicates', () => {
    assert.equal(render('{{companyLine "Acme" "Acme"}}'), 'Acme');
    assert.equal(render('{{companyLine "Acme" "SaaS"}}'), 'Acme · SaaS');
  });
  it('hasContactInfo', () => {
    const source = '{{#hasContactInfo}}yes{{else}}no{{/hasContactInfo}}';
    assert.equal(render(source, { basics: {} }), 'no');
    assert.equal(render(source, { basics: { email: 'a@b.c' } }), 'yes');
    assert.equal(render(source, { basics: { profiles: [{ url: 'https://x' }] } }), 'yes');
  });
  it('educationTitle / educationSchool', () => {
    const edu = { studyType: 'Master', area: 'Info', institution: 'Univ', startDate: '2016', endDate: '2018' };
    assert.equal(render('{{educationTitle edu}}', { edu }), `Master${fr.educationJoin}Info`);
    assert.equal(render('{{educationSchool edu}}', { edu }), 'Univ - 2016 - 2018');
  });
  it('profileLinkText prefers username, then network, then short url', () => {
    assert.equal(render('{{profileLinkText "GitHub" "jane" "https://github.com/jane"}}'), 'jane');
    assert.equal(render('{{profileLinkText "GitHub" "" "https://github.com/jane"}}'), 'GitHub');
    assert.equal(render('{{profileLinkText "" "" "https://github.com/jane"}}'), 'github.com/jane');
  });
});
