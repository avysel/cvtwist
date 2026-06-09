import Handlebars from 'handlebars';
import { registerHandlebarsHelpers, buildRenderContext } from './helpers.js';
import { injectPrintUtilities } from './print-utils.js';

registerHandlebarsHelpers(Handlebars);

export function compileTemplate(source) {
  return Handlebars.compile(source, { noEscape: false });
}

export function renderResume(templateSource, resume, locale, labels, styles) {
  const template = compileTemplate(templateSource);
  const context = buildRenderContext(resume, locale, labels, styles);
  return injectPrintUtilities(template(context));
}
