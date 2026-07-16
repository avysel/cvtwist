/**
 * Parses and minimally validates user-supplied JSON Resume (root object, basics section).
 */
export function parseResumeJson(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    const err = new Error(error.message);
    err.code = 'INVALID_JSON';
    throw err;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    const err = new Error('Root value must be a JSON object');
    err.code = 'INVALID_JSON';
    throw err;
  }
  if (!data.basics || typeof data.basics !== 'object') {
    const err = new Error('MISSING_BASICS');
    err.code = 'MISSING_BASICS';
    throw err;
  }
  return data;
}
