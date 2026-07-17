/**
 * Node-side Handlebars rendering (build, thumbnails): template compilation,
 * JSON Resume context, and print utility injection.
 */
import Handlebars from 'handlebars';
import { registerHandlebarsHelpers, buildRenderContext } from './helpers.js';
import { injectPrintUtilities } from '../print/print-utils.js';
import { withTemplateFontFaces } from '../templates/template-font-faces.mjs';

registerHandlebarsHelpers(Handlebars);

export function compileTemplate(source) {
  return Handlebars.compile(source, { noEscape: false });
}

export function renderResume(templateSource, resume, locale, labels, styles, templateOptions = {}) {
  const template = compileTemplate(templateSource);
  const context = buildRenderContext(resume, locale, labels, withTemplateFontFaces(styles), templateOptions);
  return injectPrintUtilities(template(context), templateOptions.siteConfig);
}
