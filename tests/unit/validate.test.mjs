import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseResumeJson } from '../../src/lib/resume/validate.js';

function errorCode(text) {
  try {
    parseResumeJson(text);
  } catch (error) {
    return error.code;
  }
  return null;
}

describe('parseResumeJson', () => {
  it('accepts a minimal resume', () => {
    assert.deepEqual(parseResumeJson('{"basics":{}}'), { basics: {} });
  });

  it('returns the parsed object unchanged', () => {
    const data = { basics: { name: 'Jane' }, work: [{ name: 'Acme' }], custom: true };
    assert.deepEqual(parseResumeJson(JSON.stringify(data)), data);
  });

  for (const text of ['', '{', '{"basics":}', "{'basics':{}}", 'undefined']) {
    it(`rejects invalid JSON ${JSON.stringify(text)} with INVALID_JSON`, () => {
      assert.equal(errorCode(text), 'INVALID_JSON');
    });
  }

  for (const text of ['[]', 'null', '42', '"cv"', 'true']) {
    it(`rejects non-object root ${text} with INVALID_JSON`, () => {
      assert.equal(errorCode(text), 'INVALID_JSON');
    });
  }

  for (const text of ['{}', '{"basics":null}', '{"basics":"Jane"}', '{"work":[]}']) {
    it(`rejects ${text} with MISSING_BASICS`, () => {
      assert.equal(errorCode(text), 'MISSING_BASICS');
    });
  }
});
