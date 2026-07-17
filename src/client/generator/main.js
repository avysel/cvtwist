/**
 * Entry point for index.html (generator + landing).
 */
import Handlebars from 'handlebars';

if (location.protocol === 'file:') {
  // ES modules blocked on file://
} else {
  const [
    { mountShell, getLocale },
    { loadSiteConfig, createGenerator },
    { setupImportBridge, signalImportReady },
    { applyLandingI18n, initPageChrome },
    { initPaneSplitter },
    { initTemplateGallery },
    { loadTemplateCatalog },
    { loadLocaleLabels },
  ] = await Promise.all([
    import('../shell/shell.js'),
    import('./generator.js'),
    import('./import-bridge.js'),
    import('../landing/landing.js'),
    import('./pane-splitter.js'),
    import('./template-gallery.js'),
    import('../../lib/templates/templates.js'),
    import('../shell/i18n.js'),
  ]);

  const siteConfig = await loadSiteConfig();
  const locale = getLocale(siteConfig.defaultLocale);
  const [labels, templatesCatalog] = await Promise.all([
    loadLocaleLabels(locale),
    loadTemplateCatalog(),
  ]);

  const pageChrome = initPageChrome();

  const generatorMain = document.querySelector('.generator-main');
  const paneSplitter = initPaneSplitter(
    generatorMain,
    document.getElementById('pane-splitter'),
  );

  const generator = createGenerator(Handlebars, {
    confirmDialogEl: document.getElementById('confirm-dialog'),
    templateSelect: document.getElementById('template-select'),
    jsonInput: document.getElementById('json-input'),
    jsonLineGutter: document.getElementById('json-line-gutter'),
    jsonEditorEl: document.getElementById('json-editor'),
    editorViewsEl: document.getElementById('editor-views'),
    editorLoadingEl: document.getElementById('editor-loading'),
    editorLoadingLabel: document.getElementById('editor-loading-label'),
    formEditorEl: document.getElementById('form-editor'),
    editorModeFormBtn: document.getElementById('editor-mode-form'),
    editorModeJsonBtn: document.getElementById('editor-mode-json'),
    previewFrame: document.getElementById('preview-frame'),
    previewScrollEl: document.getElementById('preview-scroll'),
    previewLoadingEl: document.getElementById('preview-loading'),
    previewLoadingLabel: document.getElementById('preview-loading-label'),
    appLoadingEl: document.getElementById('app-loading'),
    appLoadingLabel: document.getElementById('app-loading-label'),
    generatorMainEl: generatorMain,
    errorEl: document.getElementById('error'),
    previewErrorEl: document.getElementById('preview-error'),
    loadFileBtn: document.getElementById('load-file'),
    jsonFileInput: document.getElementById('json-file-input'),
    loadExampleBtn: document.getElementById('load-example'),
    copyJsonBtn: document.getElementById('copy-json'),
    formatJsonBtn: document.getElementById('format-json'),
    downloadMenuTrigger: document.getElementById('download-menu-trigger'),
    downloadJsonBtn: document.getElementById('download-json'),
    displayHtmlBtn: document.getElementById('display-html'),
    downloadTexBtn: document.getElementById('download-tex'),
    printPdfBtn: document.getElementById('print-pdf'),
    pageTitle: document.querySelector('title'),
    ui: {
      labelTemplate: document.getElementById('label-template'),
      editorLabel: document.getElementById('editor-label'),
      previewLabel: document.getElementById('preview-label'),
    },
  }, siteConfig);

  let templateGallery;

  function applyLanding(localeId, localeLabels) {
    applyLandingI18n(localeLabels, localeId, siteConfig);
    paneSplitter?.setLabels(localeLabels.tool || {});
    templateGallery?.updateLocale(localeId, localeLabels);
  }

  const shell = await mountShell({
    siteConfig,
    initialLabels: labels,
    onLocaleChange: async (nextLocale) => {
      const nextLabels = await loadLocaleLabels(nextLocale);
      await generator.setLocale(nextLocale, nextLabels);
      applyLanding(nextLocale, nextLabels);
    },
  });

  setupImportBridge(generator);

  applyLanding(shell.locale, labels);

  templateGallery = initTemplateGallery({
    rootEl: document.getElementById('hero-template-gallery'),
    labels,
    templatesPromise: Promise.resolve(templatesCatalog),
    onSelectTemplate: async (templateId) => {
      const ok = await generator.selectTemplate(templateId);
      if (ok) pageChrome.enterAppFocus();
    },
  });

  try {
    await generator.init(shell.locale, { labels });
    paneSplitter?.refreshLayout();
    signalImportReady();
  } catch (error) {
    document.getElementById('error').textContent = error.message;
    document.getElementById('error').classList.add('visible');
  }
}
