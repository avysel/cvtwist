/**
 * Client generator core: JSON/form editing, iframe preview, template selection,
 * localStorage draft, and HTML / LaTeX download / PDF print export.
 */
import {
  registerHandlebarsHelpers,
  buildRenderContext,
} from '../lib/helpers.js';
import { registerTexHandlebarsHelpers } from '../lib/tex-helpers.js';
import { downloadTexFile } from '../lib/download-tex.js';
import { injectPrintUtilities } from '../lib/print-utils.js';
import { parseResumeJson } from '../lib/validate.js';
import { normalizeResume } from '../lib/resume-form.js';
import { downloadHtmlForDisplay, openHtmlForDisplay } from '../lib/display-html.js';
import { createConfirmDialog } from './confirm-dialog.js';
import { createFormEditor } from './form-editor.js';
import { initPaneMenus } from './pane-menu.js';
import { attachJsonLineNumbers } from './json-line-numbers.js';
import { setTooltip } from './tooltip.js';
import { loadLocaleLabels } from './i18n.js';
import { IMPORT_URL_PARAM } from '../lib/import.js';
import {
  TEMPLATE_CSS,
  TEMPLATE_HBS,
  getTemplate,
  getTemplateIdFromUrl,
  loadTemplateCatalog,
  resolveTemplateId,
  syncTemplateUrl,
} from '../lib/templates.js';

const DRAFT_KEY = 'cv-generator-draft';
const EDITOR_MODE_KEY = 'cv-generator-editor-mode';
const TEX_EXPORT_HBS = 'lib/export.tex.hbs';

export async function loadSiteConfig() {
  const res = await fetch('config/site.json');
  if (!res.ok) throw new Error('Site config not found');
  return res.json();
}

async function loadTemplateAssets(templateId, templates) {
  const def = getTemplate(templates, templateId);
  if (!def) throw new Error(`Unknown template: ${templateId}`);
  const base = `templates/${templateId}`;
  const [hbsRes, cssRes] = await Promise.all([
    fetch(`${base}/${TEMPLATE_HBS}`),
    fetch(`${base}/${TEMPLATE_CSS}`),
  ]);
  if (!hbsRes.ok || !cssRes.ok) throw new Error('Could not load template');
  return {
    source: await hbsRes.text(),
    styles: await cssRes.text(),
  };
}

async function loadTexExportTemplate(Handlebars) {
  const res = await fetch(TEX_EXPORT_HBS);
  if (!res.ok) throw new Error('Could not load LaTeX export template');
  return Handlebars.compile(await res.text());
}

export function createGenerator(Handlebars, elements, siteConfig) {
  registerHandlebarsHelpers(Handlebars);
  registerTexHandlebarsHelpers(Handlebars);

  const confirmDialog = elements.confirmDialogEl
    ? createConfirmDialog(elements.confirmDialogEl)
    : null;

  const {
    templateSelect,
    jsonInput,
    jsonLineGutter,
    jsonEditorEl,
    editorViewsEl,
    editorLoadingEl,
    editorLoadingLabel,
    formEditorEl,
    editorModeFormBtn,
    editorModeJsonBtn,
    previewFrame,
    previewScrollEl,
    previewLoadingEl,
    previewLoadingLabel,
    appLoadingEl,
    appLoadingLabel,
    generatorMainEl,
    errorEl,
    loadFileBtn,
    jsonFileInput,
    loadExampleBtn,
    copyJsonBtn,
    formatJsonBtn,
    downloadJsonBtn,
    downloadMenuTrigger,
    displayHtmlBtn,
    downloadTexBtn,
    printPdfBtn,
    pageTitle,
    ui,
  } = elements;

  let labels = {};
  let locale = siteConfig.defaultLocale;
  let templates = [];
  let templateLoadGen = 0;
  let loadedTemplateId = null;
  let compiledTemplate = null;
  let compiledTexExport = null;
  let styles = '';
  let templateOptions = {};
  let lastHtml = '';
  let debounceTimer = null;
  let editorMode = localStorage.getItem(EDITOR_MODE_KEY) === 'form' ? 'form' : 'json';

  const formEditor = createFormEditor(formEditorEl, {
    onChange: () => scheduleRender(),
    confirmRemove: (message) => confirmAction(message),
  });

  const refreshJsonLineNumbers = jsonInput && jsonLineGutter
    ? attachJsonLineNumbers(jsonInput, jsonLineGutter)
    : () => {};

  function setJsonInput(value, { refreshGutter = editorMode === 'json' } = {}) {
    jsonInput.value = value;
    if (refreshGutter) refreshJsonLineNumbers();
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.classList.add('visible');
  }

  function clearError() {
    errorEl.textContent = '';
    errorEl.classList.remove('visible');
  }

  function translateError(error) {
    if (error.code === 'MISSING_BASICS') {
      return labels.tool?.missingBasics || error.message;
    }
    if (error.code === 'INVALID_JSON') {
      return `${labels.tool?.invalidJson || 'Invalid JSON'}: ${error.message}`;
    }
    return error.message;
  }

  function getResumeData() {
    if (editorMode === 'form') {
      return formEditor.getResume();
    }
    return normalizeResume(parseResumeJson(jsonInput.value));
  }

  function resumeSlug(name) {
    return (name || 'resume')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'resume';
  }

  function resumePrintTitle(name) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    return trimmed ? `${trimmed} - CV` : 'CV';
  }

  function syncTextareaFromForm() {
    setJsonInput(JSON.stringify(formEditor.getResume(), null, 2), { refreshGutter: true });
  }

  function editorLoadingMessage() {
    return labels.tool?.editorLoading || 'Loading…';
  }

  function templateLoadingMessage() {
    return labels.tool?.templateLoading || labels.tool?.editorLoading || 'Loading…';
  }

  function setAppLoading(active) {
    if (!appLoadingEl) return;
    appLoadingEl.hidden = !active;
    appLoadingEl.setAttribute('aria-hidden', active ? 'false' : 'true');
    if (appLoadingLabel) {
      appLoadingLabel.textContent = labels.tool?.appLoading
        || labels.tool?.editorLoading
        || 'Loading…';
    }
    if (generatorMainEl) {
      generatorMainEl.setAttribute('aria-busy', active ? 'true' : 'false');
    }
  }

  function setEditorLoading(active) {
    if (!editorLoadingEl) return;
    editorLoadingEl.hidden = !active;
    editorLoadingEl.setAttribute('aria-hidden', active ? 'false' : 'true');
    if (editorLoadingLabel) {
      editorLoadingLabel.textContent = editorLoadingMessage();
    }
    if (editorViewsEl) {
      editorViewsEl.setAttribute('aria-busy', active ? 'true' : 'false');
    }
    if (editorModeFormBtn) editorModeFormBtn.disabled = active;
    if (editorModeJsonBtn) editorModeJsonBtn.disabled = active;
  }

  function setPreviewLoading(active) {
    if (!previewLoadingEl) return;
    previewLoadingEl.hidden = !active;
    previewLoadingEl.setAttribute('aria-hidden', active ? 'false' : 'true');
    if (previewLoadingLabel) {
      previewLoadingLabel.textContent = templateLoadingMessage();
    }
    if (previewScrollEl) {
      previewScrollEl.setAttribute('aria-busy', active ? 'true' : 'false');
    }
    if (templateSelect) templateSelect.disabled = active;
  }

  function waitForPaint() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  async function runWithEditorLoading(work) {
    setEditorLoading(true);
    await waitForPaint();
    try {
      return work();
    } finally {
      setEditorLoading(false);
    }
  }

  function applyEditorModeView() {
    const isForm = editorMode === 'form';
    if (jsonEditorEl) jsonEditorEl.hidden = isForm;
    formEditorEl.hidden = !isForm;
  }

  function updateModeToggle() {
    const t = labels.tool || {};
    if (editorModeFormBtn) {
      editorModeFormBtn.textContent = t.formModeForm || 'Form';
      editorModeFormBtn.classList.toggle('is-active', editorMode === 'form');
    }
    if (editorModeJsonBtn) {
      editorModeJsonBtn.textContent = t.formModeJson || 'JSON';
      editorModeJsonBtn.classList.toggle('is-active', editorMode === 'json');
    }
  }

  async function setEditorMode(mode, { force, quiet } = {}) {
    if (!force && mode === editorMode) return true;
    const t = labels.tool || {};

    const work = () => {
      if (mode === 'form') {
        try {
          formEditor.setResume(normalizeResume(parseResumeJson(jsonInput.value)));
          formEditor.mount();
        } catch (error) {
          showError(t.formSwitchError || translateError(error));
          return false;
        }
      } else {
        syncTextareaFromForm();
        formEditor.unmount();
      }

      editorMode = mode;
      localStorage.setItem(EDITOR_MODE_KEY, mode);
      applyEditorModeView();
      updateModeToggle();
      clearError();
      render();
      return true;
    };

    return quiet ? work() : runWithEditorLoading(work);
  }

  function applyResumeToEditors(data) {
    const normalized = normalizeResume(data);
    setJsonInput(JSON.stringify(normalized, null, 2));
    if (editorMode === 'form') {
      formEditor.setResume(normalized);
    }
  }

  function applyToolI18n() {
    const t = labels.tool || {};
    if (pageTitle) {
      pageTitle.textContent = t.homePageTitle || t.pageTitle || 'CV Twist';
    }
    if (ui.labelTemplate) ui.labelTemplate.textContent = t.template || 'Template';
    if (loadFileBtn) {
      loadFileBtn.textContent = t.loadFile || 'Open';
      setTooltip(loadFileBtn, t.loadFileTitle || t.loadFile || 'Open JSON file');
    }
    if (loadExampleBtn) {
      loadExampleBtn.textContent = t.loadExample || 'Example';
      setTooltip(loadExampleBtn, t.loadExampleTitle || t.loadExample || 'Load example');
    }
    if (copyJsonBtn) {
      copyJsonBtn.textContent = t.copyJson || 'Copy';
      setTooltip(copyJsonBtn, t.copyJsonTitle || t.copyJson || 'Copy JSON to clipboard');
    }
    if (formatJsonBtn) {
      formatJsonBtn.textContent = t.formatJson || 'Format';
      setTooltip(formatJsonBtn, t.formatJsonTitle || t.formatJson || 'Format JSON');
    }
    if (downloadMenuTrigger) {
      downloadMenuTrigger.textContent = t.downloadJson || 'Download';
    }
    if (downloadJsonBtn) {
      downloadJsonBtn.textContent = t.downloadJsonItem || 'JSON';
      setTooltip(
        downloadJsonBtn,
        t.downloadJsonItemTitle || t.downloadJsonItem || 'Download JSON file',
      );
    }
    if (displayHtmlBtn) {
      displayHtmlBtn.textContent = t.displayHtml || 'Download HTML';
      setTooltip(
        displayHtmlBtn,
        t.displayHtmlTitle || t.displayHtml || 'Download the resume as an HTML file',
      );
    }
    if (downloadTexBtn) {
      downloadTexBtn.textContent = t.downloadTexItem || 'Convert to .tex';
      setTooltip(
        downloadTexBtn,
        t.downloadTexTitle || t.downloadTexItem || 'Download LaTeX source',
      );
    }
    if (printPdfBtn) {
      printPdfBtn.textContent = t.printPdf || 'Print / PDF';
      setTooltip(
        printPdfBtn,
        t.printPdfTitle || t.printPdf || 'Print or save as PDF',
      );
    }
    if (ui.editorLabel) {
      const schemaUrl = siteConfig.links?.jsonResume || 'https://jsonresume.org/schema';
      const linkLabel = t.editorLabelLink || 'JSON Resume';
      const link = `<a href="${schemaUrl}" target="_blank" rel="noopener noreferrer">${linkLabel}</a>`;
      const prefix = t.editorLabelPrefix || 'Data in ';
      const suffix = t.editorLabelSuffix ?? ' format';
      ui.editorLabel.innerHTML = `${prefix}${link}${suffix}`;
    }
    if (ui.previewLabel) ui.previewLabel.textContent = t.previewLabel || 'Preview';
    if (jsonInput) jsonInput.placeholder = t.jsonPlaceholder || '';
    if (confirmDialog) {
      confirmDialog.setLabels({
        confirm: t.confirmOk || 'Continue',
        cancel: t.confirmCancel || 'Cancel',
      });
    }
    formEditor.setLabels(t.form || {});
    updateModeToggle();
    if (previewLoadingEl && !previewLoadingEl.hidden && previewLoadingLabel) {
      previewLoadingLabel.textContent = templateLoadingMessage();
    }
    if (editorLoadingEl && !editorLoadingEl.hidden && editorLoadingLabel) {
      editorLoadingLabel.textContent = editorLoadingMessage();
    }
    if (appLoadingEl && !appLoadingEl.hidden && appLoadingLabel) {
      appLoadingLabel.textContent = labels.tool?.appLoading
        || labels.tool?.editorLoading
        || 'Loading…';
    }
    const editorModeToggle = document.querySelector('.editor-mode-toggle');
    if (editorModeToggle) {
      editorModeToggle.setAttribute('aria-label', t.editorModeGroupLabel || 'Editor mode');
    }
    const editorMenuTrigger = document.querySelector('[data-pane-menu="editor"] .pane-menu__trigger');
    const previewMenuTrigger = document.querySelector('[data-pane-menu="preview"] .pane-menu__trigger');
    if (editorMenuTrigger) {
      editorMenuTrigger.setAttribute('aria-label', t.editorMenuLabel || 'Editor actions');
    }
    if (previewMenuTrigger) {
      previewMenuTrigger.setAttribute('aria-label', t.previewMenuLabel || 'Export actions');
    }
    const fileProtocolEl = document.getElementById('file-protocol-warning');
    if (fileProtocolEl && t.fileProtocolWarningHtml) {
      fileProtocolEl.innerHTML = t.fileProtocolWarningHtml;
    }
  }

  function confirmAction(message, buttonLabels = {}) {
    if (!confirmDialog) return Promise.resolve(window.confirm(message));
    const t = labels.tool || {};
    return confirmDialog.show(message, {
      confirm: buttonLabels.confirm || t.confirmOk || 'Continue',
      cancel: buttonLabels.cancel || t.confirmCancel || 'Cancel',
    });
  }

  async function loadLabels(newLocale, prefetched) {
    locale = newLocale;
    labels = prefetched ?? await loadLocaleLabels(locale);
    applyToolI18n();
    return labels;
  }

  async function setLocale(newLocale, prefetched) {
    await loadLabels(newLocale, prefetched);
    render();
  }

  async function ensureTemplate(templateId) {
    if (loadedTemplateId === templateId && compiledTemplate) return;
    const def = getTemplate(templates, templateId);
    const assets = await loadTemplateAssets(templateId, templates);
    templateOptions = { dateFormat: def?.dateFormat || 'full' };
    styles = assets.styles;
    compiledTemplate = Handlebars.compile(assets.source);
    loadedTemplateId = templateId;
  }

  async function ensureTexExport() {
    if (compiledTexExport) return compiledTexExport;
    compiledTexExport = await loadTexExportTemplate(Handlebars);
    return compiledTexExport;
  }

  let previewResizeGen = 0;
  let previewResizeObserver = null;

  function stopPreviewResizeObserver() {
    previewResizeObserver?.disconnect();
    previewResizeObserver = null;
  }

  function measurePreviewHeight(doc) {
    return Math.max(
      doc.documentElement.scrollHeight,
      doc.body?.scrollHeight || 0,
    );
  }

  function applyPreviewFrameHeight(doc) {
    previewFrame.style.height = `${Math.ceil(measurePreviewHeight(doc))}px`;
  }

  function waitForStylesheets(doc) {
    const links = [...doc.querySelectorAll('link[rel="stylesheet"]')];
    return Promise.all(links.map((link) => {
      if (link.sheet) return Promise.resolve();
      return new Promise((resolve) => {
        link.addEventListener('load', resolve, { once: true });
        link.addEventListener('error', resolve, { once: true });
      });
    }));
  }

  async function waitForFonts(doc) {
    if (!doc.fonts) return;
    await waitForStylesheets(doc);
    await doc.fonts.ready;
    await Promise.all([...doc.fonts].map((face) => face.load().catch(() => undefined)));
    await doc.fonts.ready;
  }

  async function waitForPreviewAssets(doc) {
    await waitForFonts(doc);
    const imageWaits = [];
    for (const img of doc.images) {
      if (!img.complete) {
        imageWaits.push(new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        }));
      }
    }
    await Promise.all(imageWaits);
  }

  function schedulePreviewResizeRetries(gen) {
    for (const delay of [400, 1200]) {
      setTimeout(() => {
        if (gen !== previewResizeGen) return;
        try {
          const doc = previewFrame.contentDocument;
          if (!doc?.documentElement) return;
          applyPreviewFrameHeight(doc);
        } catch {
          // ignore cross-origin edge cases
        }
      }, delay);
    }
  }

  async function resizePreviewFrame() {
    const gen = previewResizeGen;
    try {
      const doc = previewFrame.contentDocument;
      if (!doc?.documentElement) return;

      applyPreviewFrameHeight(doc);

      await waitForPreviewAssets(doc);
      if (gen !== previewResizeGen) return;

      await new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      });
      if (gen !== previewResizeGen) return;

      applyPreviewFrameHeight(doc);
      schedulePreviewResizeRetries(gen);

      stopPreviewResizeObserver();
      if (typeof ResizeObserver !== 'undefined') {
        previewResizeObserver = new ResizeObserver(() => {
          if (gen !== previewResizeGen) return;
          applyPreviewFrameHeight(doc);
        });
        previewResizeObserver.observe(doc.documentElement);
        if (doc.body) previewResizeObserver.observe(doc.body);
      }
    } catch {
      // ignore cross-origin edge cases
    }
  }

  function render() {
    clearError();
    try {
      const resume = getResumeData();
      const draftJson = editorMode === 'form'
        ? JSON.stringify(resume, null, 2)
        : jsonInput.value;
      if (editorMode === 'form') {
        jsonInput.value = draftJson;
      }
      const context = buildRenderContext(resume, locale, labels, styles, templateOptions);
      lastHtml = injectPrintUtilities(compiledTemplate(context), siteConfig);
      stopPreviewResizeObserver();
      previewResizeGen += 1;
      previewFrame.srcdoc = lastHtml;
      localStorage.setItem(DRAFT_KEY, draftJson);
    } catch (error) {
      lastHtml = '';
      stopPreviewResizeObserver();
      previewResizeGen += 1;
      previewFrame.srcdoc = '';
      previewFrame.style.height = '';
      showError(translateError(error));
    }
  }

  function scheduleRender() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(render, 300);
  }

  function populateTemplateSelect(selectedId) {
    templateSelect.replaceChildren();
    for (const t of templates) {
      const option = document.createElement('option');
      option.value = t.id;
      option.textContent = t.name;
      option.selected = t.id === selectedId;
      templateSelect.appendChild(option);
    }
  }

  async function loadExample({ withEditorSpinner = true } = {}) {
    const examplePath = siteConfig.exampleData || 'data/example.json';
    const res = await fetch(examplePath);
    if (!res.ok) throw new Error(`Example not found: ${examplePath}`);
    const resume = await res.json();
    const apply = () => applyResumeToEditors(resume);
    if (withEditorSpinner) {
      await runWithEditorLoading(apply);
    } else {
      apply();
    }
    render();
  }

  async function importResume(data, { skipConfirm = false } = {}) {
    const message = labels.tool?.importConfirm
      || 'Import this data? Your current JSON will be replaced.';
    if (!skipConfirm && !(await confirmAction(message))) return false;
    try {
      if (!data?.basics?.name) {
        throw new Error(labels.tool?.importError || 'Import failed: invalid data.');
      }
      const resume = normalizeResume(data);
      await runWithEditorLoading(() => {
        applyResumeToEditors(resume);
      });
      await ensureTemplate(templateSelect.value);
      if (editorMode === 'form') {
        await setEditorMode('form', { force: true });
      } else {
        render();
      }
      clearError();
      return true;
    } catch (error) {
      showError(error.message || translateError(error));
      return false;
    }
  }

  previewFrame.addEventListener('load', resizePreviewFrame);

  editorModeFormBtn?.addEventListener('click', () => {
    setEditorMode('form').catch((e) => showError(e.message));
  });
  editorModeJsonBtn?.addEventListener('click', () => {
    setEditorMode('json').catch((e) => showError(e.message));
  });

  async function init(initialLocale, { labels: prefetchedLabels } = {}) {
    setAppLoading(true);
    try {
      templates = await loadTemplateCatalog();
      if (!templates.length) throw new Error('No templates found');
      const urlTemplateId = getTemplateIdFromUrl();
      const initialTemplateId = resolveTemplateId(
        templates,
        urlTemplateId,
        siteConfig.defaultTemplate,
      );
      populateTemplateSelect(initialTemplateId);
      templateSelect.value = initialTemplateId;
      if (urlTemplateId && getTemplate(templates, urlTemplateId)) {
        syncTemplateUrl(initialTemplateId);
      } else if (urlTemplateId) {
        syncTemplateUrl(null);
      }
      await loadLabels(initialLocale, prefetchedLabels);
      await ensureTemplate(templateSelect.value);
      applyEditorModeView();

      const pendingImport = new URLSearchParams(location.search).get(IMPORT_URL_PARAM) === '1';
      if (pendingImport) {
        return;
      }

      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) {
        setJsonInput(draft);
        if (editorMode === 'form') {
          if (!(await setEditorMode('form', { force: true, quiet: true }))) {
            await setEditorMode('json', { force: true, quiet: true });
          }
        } else {
          render();
        }
      } else {
        await loadExample({ withEditorSpinner: false });
        if (editorMode === 'form') {
          await setEditorMode('form', { force: true, quiet: true });
        }
      }
    } finally {
      setAppLoading(false);
    }
  }

  templateSelect.addEventListener('change', () => {
    const templateId = templateSelect.value;
    syncTemplateUrl(templateId);
    const gen = ++templateLoadGen;
    setPreviewLoading(true);
    ensureTemplate(templateId)
      .then(() => {
        if (gen !== templateLoadGen) return;
        render();
      })
      .catch((e) => {
        if (gen === templateLoadGen) showError(e.message);
      })
      .finally(() => {
        if (gen !== templateLoadGen) return;
        setPreviewLoading(false);
      });
  });

  jsonInput.addEventListener('input', () => {
    if (editorMode === 'json') scheduleRender();
  });

  loadFileBtn.addEventListener('click', async () => {
    const message = labels.tool?.loadFileConfirm
      || 'Load this file? Your current JSON will be replaced.';
    if (!(await confirmAction(message))) return;
    jsonFileInput.click();
  });

  jsonFileInput.addEventListener('change', () => {
    const file = jsonFileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const resume = parseResumeJson(reader.result);
        await runWithEditorLoading(() => {
          applyResumeToEditors(resume);
        });
        if (editorMode === 'form') {
          await setEditorMode('form', { force: true });
        } else {
          render();
        }
      } catch (error) {
        showError(translateError(error));
      } finally {
        jsonFileInput.value = '';
      }
    };
    reader.onerror = () => {
      showError(labels.tool?.loadFileError || 'Could not read file');
      jsonFileInput.value = '';
    };
    reader.readAsText(file);
  });

  loadExampleBtn.addEventListener('click', async () => {
    const message = labels.tool?.loadExampleConfirm
      || 'Load the example? Your current JSON will be replaced.';
    if (!(await confirmAction(message))) return;
    loadExample().catch((e) => showError(e.message));
  });

  copyJsonBtn?.addEventListener('click', async () => {
    const t = labels.tool || {};
    try {
      const json = editorMode === 'form'
        ? JSON.stringify(getResumeData(), null, 2)
        : jsonInput.value;
      await navigator.clipboard.writeText(json);
      clearError();
      const label = copyJsonBtn.textContent;
      copyJsonBtn.textContent = t.copyJsonCopied || 'Copied!';
      setTimeout(() => {
        copyJsonBtn.textContent = label;
      }, 1500);
    } catch {
      showError(t.copyJsonError || 'Could not copy to clipboard');
    }
  });

  formatJsonBtn.addEventListener('click', () => {
    try {
      const resume = normalizeResume(parseResumeJson(jsonInput.value));
      setJsonInput(JSON.stringify(resume, null, 2));
      clearError();
    } catch (error) {
      showError(translateError(error));
    }
  });

  downloadJsonBtn.addEventListener('click', () => {
    try {
      const resume = getResumeData();
      const content = JSON.stringify(resume, null, 2);
      const slug = resumeSlug(resume.basics?.name);
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${slug}-json-resume-data.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      clearError();
    } catch (error) {
      showError(translateError(error));
    }
  });

  displayHtmlBtn.addEventListener('click', () => {
    if (!lastHtml) return;
    clearError();
    try {
      const resume = getResumeData();
      const slug = resumeSlug(resume.basics?.name);
      downloadHtmlForDisplay(lastHtml, `${slug}-cv.html`);
      if (!openHtmlForDisplay(lastHtml)) {
        showError(
          labels.tool?.displayHtmlPopupBlocked
            || 'Popup blocked. The HTML file was downloaded; allow popups to open it in a tab as well.',
        );
      }
    } catch (error) {
      showError(translateError(error));
    }
  });

  downloadTexBtn?.addEventListener('click', async () => {
    clearError();
    try {
      const compileTex = await ensureTexExport();
      const resume = getResumeData();
      const slug = resumeSlug(resume.basics?.name);
      const context = buildRenderContext(resume, locale, labels, '', { dateFormat: 'full' });
      downloadTexFile(compileTex(context), `${slug}-cv.tex`);
    } catch (error) {
      showError(translateError(error));
    }
  });

  printPdfBtn.addEventListener('click', async () => {
    if (!lastHtml || !previewFrame?.contentWindow) return;
    clearError();

    const printWindow = previewFrame.contentWindow;
    const doc = previewFrame.contentDocument;
    if (!doc) return;

    const resume = getResumeData();
    const printTitle = resumePrintTitle(resume.basics?.name);
    const previousIframeTitle = doc.title;
    const previousPageTitle = document.title;
    doc.title = printTitle;
    if (pageTitle) pageTitle.textContent = printTitle;

    if (doc.fonts?.ready) {
      await doc.fonts.ready;
    }

    const restoreTitle = () => {
      doc.title = previousIframeTitle;
      if (pageTitle) pageTitle.textContent = previousPageTitle;
    };
    printWindow.addEventListener('afterprint', restoreTitle, { once: true });

    printWindow.focus();
    printWindow.print();
  });

  async function selectTemplate(templateId) {
    if (!getTemplate(templates, templateId)) return false;
    templateSelect.value = templateId;
    syncTemplateUrl(templateId);
    const gen = ++templateLoadGen;
    setPreviewLoading(true);
    try {
      await ensureTemplate(templateId);
      if (gen === templateLoadGen) render();
      return gen === templateLoadGen;
    } catch (error) {
      if (gen === templateLoadGen) showError(error.message);
      return false;
    } finally {
      if (gen === templateLoadGen) setPreviewLoading(false);
    }
  }

  initPaneMenus();

  return {
    init,
    setLocale,
    importResume,
    selectTemplate,
    getLastHtml: () => lastHtml,
  };
}
