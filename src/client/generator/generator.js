/**
 * Client generator core: JSON/form editing, iframe preview, template selection,
 * localStorage draft, and HTML / LaTeX download / PDF print export.
 */
import {
  registerHandlebarsHelpers,
  buildRenderContext,
} from '../../lib/resume/helpers.js';
import { registerTexHandlebarsHelpers } from '../../lib/tex/tex-helpers.js';
import { downloadTexFile } from '../../lib/tex/download-tex.js';
import { injectPrintUtilities } from '../../lib/print/print-utils.js';
import { parseResumeJson } from '../../lib/resume/validate.js';
import { normalizeResume } from '../../lib/resume/resume-form.js';
import { downloadHtmlForDisplay, openHtmlForDisplay } from '../../lib/resume/display-html.js';
import { createConfirmDialog } from '../shell/confirm-dialog.js';
import { createFormEditor } from './form-editor.js';
import { initPaneMenus } from './pane-menu.js';
import { attachJsonLineNumbers } from './json-line-numbers.js';
import { setTooltip } from '../shell/tooltip.js';
import { loadLocaleLabels } from '../shell/i18n.js';
import { pickLabel, setAriaLabel, setText } from '../shell/labels.js';
import { IMPORT_URL_PARAM } from '../../lib/import/import.js';
import {
  TEMPLATE_CSS,
  TEMPLATE_FONT_FACES_URL,
  TEMPLATE_HBS,
  getTemplate,
  getTemplateIdFromUrl,
  loadTemplateCatalog,
  resolveTemplateId,
  syncTemplateUrl,
} from '../../lib/templates/templates.js';
import { ANALYTICS_EVENTS, trackTemplateEvent } from '../../lib/analytics/analytics.js';

const DRAFT_KEY = 'cv-generator-draft';
const EDITOR_MODE_KEY = 'cv-generator-editor-mode';
const TEMPLATE_STORAGE_KEY = 'cv-generator-template';
const TEX_EXPORT_HBS = 'lib/tex/export.tex.hbs';

export async function loadSiteConfig() {
  const res = await fetch('config/site.json');
  if (!res.ok) throw new Error('Site config not found');
  return res.json();
}

async function loadTemplateAssets(templateId, templates) {
  const def = getTemplate(templates, templateId);
  if (!def) throw new Error(`Unknown template: ${templateId}`);
  const base = `templates/${templateId}`;
  const [hbsRes, cssRes, facesRes] = await Promise.all([
    fetch(`${base}/${TEMPLATE_HBS}`),
    fetch(`${base}/${TEMPLATE_CSS}`),
    fetch(TEMPLATE_FONT_FACES_URL),
  ]);
  if (!hbsRes.ok || !cssRes.ok) throw new Error('Could not load template');
  const facesCss = facesRes.ok ? await facesRes.text() : '';
  return {
    source: await hbsRes.text(),
    styles: `${facesCss}\n${await cssRes.text()}`,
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
    previewErrorEl,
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

  function setErrorBanner(el, message) {
    if (!el) return;
    if (message) {
      el.textContent = message;
      el.classList.add('visible');
    } else {
      el.textContent = '';
      el.classList.remove('visible');
    }
  }

  function showEditorError(message) {
    setErrorBanner(errorEl, message);
  }

  function clearEditorError() {
    setErrorBanner(errorEl, '');
  }

  function showPreviewError(message) {
    setErrorBanner(previewErrorEl, message);
  }

  function clearPreviewError() {
    setErrorBanner(previewErrorEl, '');
  }

  function translateError(error) {
    if (error.code === 'MISSING_BASICS') {
      return labels.tool?.missingBasics || error.message;
    }
    if (error.code === 'INVALID_JSON') {
      const prefix = labels.tool?.invalidJson;
      return prefix ? `${prefix}: ${error.message}` : error.message;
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

  function resumeTimestamp() {
    const now = new Date();
    const yyyymmdd = now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0');
    const hhmmss = String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0') +
      String(now.getSeconds()).padStart(2, '0');
    return yyyymmdd + hhmmss;
  }

  function resumePrintTitle(name) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    const t = labels.tool || {};
    const now = new Date();
    const yyyymmdd = now.getFullYear() +
      String(now.getMonth() + 1).padStart(2, '0') +
      String(now.getDate()).padStart(2, '0');
    if (trimmed && t.printDocumentTitleNamed) {
      return t.printDocumentTitleNamed
        .replace('{name}', trimmed)
        .replace('{date}', yyyymmdd);
    }
    return t.printDocumentTitle ?? '';
  }

  function syncTextareaFromForm() {
    setJsonInput(JSON.stringify(formEditor.getResume(), null, 2), { refreshGutter: true });
  }

  function editorLoadingMessage() {
    return labels.tool?.editorLoading ?? '';
  }

  function templateLoadingMessage() {
    return labels.tool?.templateLoading ?? labels.tool?.editorLoading ?? '';
  }

  function setAppLoading(active) {
    if (!appLoadingEl) return;
    appLoadingEl.hidden = !active;
    appLoadingEl.setAttribute('aria-hidden', active ? 'false' : 'true');
    if (appLoadingLabel) {
      appLoadingLabel.textContent = pickLabel(
        labels.tool?.appLoading,
        labels.tool?.editorLoading,
      );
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
      setText(editorModeFormBtn, t.formModeForm);
      editorModeFormBtn.classList.toggle('is-active', editorMode === 'form');
    }
    if (editorModeJsonBtn) {
      setText(editorModeJsonBtn, t.formModeJson);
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
          showEditorError(pickLabel(t.formSwitchError, translateError(error)));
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
      clearEditorError();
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

  function tip(el, ...keys) {
    if (!el) return;
    const t = labels.tool || {};
    const value = pickLabel(...keys.map((key) => t[key]));
    if (value) setTooltip(el, value);
  }

  function applyToolI18n() {
    const t = labels.tool || {};
    if (pageTitle) {
      setText(pageTitle, pickLabel(t.homePageTitle, t.pageTitle, siteConfig.title));
    }
    setText(ui.labelTemplate, t.template);
    setText(loadFileBtn, t.loadFile);
    tip(loadFileBtn, 'loadFileTitle', 'loadFile');
    setText(loadExampleBtn, t.loadExample);
    tip(loadExampleBtn, 'loadExampleTitle', 'loadExample');
    setText(copyJsonBtn, t.copyJson);
    tip(copyJsonBtn, 'copyJsonTitle', 'copyJson');
    setText(formatJsonBtn, t.formatJson);
    tip(formatJsonBtn, 'formatJsonTitle', 'formatJson');
    setText(downloadMenuTrigger, t.downloadJson);
    setText(downloadJsonBtn, t.downloadJsonItem);
    tip(downloadJsonBtn, 'downloadJsonItemTitle', 'downloadJsonItem');
    setText(displayHtmlBtn, t.displayHtml);
    tip(displayHtmlBtn, 'displayHtmlTitle', 'displayHtml');
    setText(downloadTexBtn, t.downloadTexItem);
    tip(downloadTexBtn, 'downloadTexTitle', 'downloadTexItem');
    setText(printPdfBtn, t.printPdf);
    tip(printPdfBtn, 'printPdfTitle', 'printPdf');
    if (ui.editorLabel && (t.editorLabelPrefix || t.editorLabelLink || t.editorLabelSuffix)) {
      const schemaUrl = siteConfig.links?.jsonResume || 'https://jsonresume.org/schema';
      const linkLabel = t.editorLabelLink || '';
      const link = linkLabel
        ? `<a href="${schemaUrl}" target="_blank" rel="noopener noreferrer">${linkLabel}</a>`
        : '';
      ui.editorLabel.innerHTML = `${t.editorLabelPrefix || ''}${link}${t.editorLabelSuffix || ''}`;
    }
    setText(ui.previewLabel, t.previewLabel);
    if (jsonInput && t.jsonPlaceholder) jsonInput.placeholder = t.jsonPlaceholder;
    if (previewFrame && t.previewFrameTitle) previewFrame.title = t.previewFrameTitle;
    if (confirmDialog) {
      confirmDialog.setLabels({
        confirm: t.confirmOk ?? '',
        cancel: t.confirmCancel ?? '',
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
      appLoadingLabel.textContent = pickLabel(t.appLoading, t.editorLoading);
    }
    setAriaLabel(document.querySelector('.editor-mode-toggle'), t.editorModeGroupLabel);
    setAriaLabel(
      document.querySelector('[data-pane-menu="editor"] .pane-menu__trigger'),
      t.editorMenuLabel,
    );
    setAriaLabel(
      document.querySelector('[data-pane-menu="preview"] .pane-menu__trigger'),
      t.previewMenuLabel,
    );
    const fileProtocolEl = document.getElementById('file-protocol-warning');
    if (fileProtocolEl && t.fileProtocolWarningHtml) {
      fileProtocolEl.innerHTML = t.fileProtocolWarningHtml;
    }
  }

  function confirmAction(message, buttonLabels = {}) {
    if (!confirmDialog) return Promise.resolve(window.confirm(message));
    const t = labels.tool || {};
    return confirmDialog.show(message, {
      confirm: pickLabel(buttonLabels.confirm, t.confirmOk),
      cancel: pickLabel(buttonLabels.cancel, t.confirmCancel),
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
    clearEditorError();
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
      clearPreviewError();
    } catch (error) {
      lastHtml = '';
      stopPreviewResizeObserver();
      previewResizeGen += 1;
      previewFrame.srcdoc = '';
      previewFrame.style.height = '';
      showEditorError(translateError(error));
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
    const message = labels.tool?.importConfirm;
    if (!message) return false;
    if (!skipConfirm && !(await confirmAction(message))) return false;
    try {
      if (!data?.basics?.name) {
        if (labels.tool?.importError) throw new Error(labels.tool.importError);
        return false;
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
      clearEditorError();
      return true;
    } catch (error) {
      showEditorError(error.message || translateError(error));
      return false;
    }
  }

  previewFrame.addEventListener('load', resizePreviewFrame);

  editorModeFormBtn?.addEventListener('click', () => {
    setEditorMode('form').catch((e) => showEditorError(e.message));
  });
  editorModeJsonBtn?.addEventListener('click', () => {
    setEditorMode('json').catch((e) => showEditorError(e.message));
  });

  async function init(initialLocale, { labels: prefetchedLabels } = {}) {
    setAppLoading(true);
    try {
      templates = await loadTemplateCatalog();
      if (!templates.length) throw new Error('No templates found');
      const urlTemplateId = getTemplateIdFromUrl();
      const storedTemplateId = localStorage.getItem(TEMPLATE_STORAGE_KEY)?.trim() || null;
      const initialTemplateId = resolveTemplateId(
        templates,
        urlTemplateId || storedTemplateId,
        siteConfig.defaultTemplate,
      );
      populateTemplateSelect(initialTemplateId);
      templateSelect.value = initialTemplateId;
      localStorage.setItem(TEMPLATE_STORAGE_KEY, initialTemplateId);
      if (urlTemplateId) {
        syncTemplateUrl(initialTemplateId);
      }
      await loadLabels(initialLocale, prefetchedLabels);
      await ensureTemplate(templateSelect.value);
      trackTemplateEvent(ANALYTICS_EVENTS.viewTemplate, {
        templateId: templateSelect.value,
        locale,
      });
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
    selectTemplate(templateSelect.value);
  });

  jsonInput.addEventListener('input', () => {
    if (editorMode === 'json') scheduleRender();
  });

  loadFileBtn.addEventListener('click', async () => {
    const message = labels.tool?.loadFileConfirm;
    if (!message || !(await confirmAction(message))) return;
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
        showEditorError(translateError(error));
      } finally {
        jsonFileInput.value = '';
      }
    };
    reader.onerror = () => {
      if (labels.tool?.loadFileError) showEditorError(labels.tool.loadFileError);
      jsonFileInput.value = '';
    };
    reader.readAsText(file);
  });

  loadExampleBtn.addEventListener('click', async () => {
    const message = labels.tool?.loadExampleConfirm;
    if (!message || !(await confirmAction(message))) return;
    loadExample().catch((e) => showEditorError(e.message));
  });

  copyJsonBtn?.addEventListener('click', async () => {
    const t = labels.tool || {};
    try {
      const json = editorMode === 'form'
        ? JSON.stringify(getResumeData(), null, 2)
        : jsonInput.value;
      await navigator.clipboard.writeText(json);
      clearEditorError();
      const label = copyJsonBtn.textContent;
      if (t.copyJsonCopied) copyJsonBtn.textContent = t.copyJsonCopied;
      setTimeout(() => {
        copyJsonBtn.textContent = label;
      }, 1500);
    } catch {
      if (t.copyJsonError) showEditorError(t.copyJsonError);
    }
  });

  formatJsonBtn.addEventListener('click', () => {
    try {
      const resume = normalizeResume(parseResumeJson(jsonInput.value));
      setJsonInput(JSON.stringify(resume, null, 2));
      clearEditorError();
    } catch (error) {
      showEditorError(translateError(error));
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
      link.download = `${slug}-json-resume-data-${resumeTimestamp()}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      clearEditorError();
    } catch (error) {
      showEditorError(translateError(error));
    }
  });

  displayHtmlBtn.addEventListener('click', () => {
    if (!lastHtml) return;
    clearPreviewError();
    try {
      const resume = getResumeData();
      const slug = resumeSlug(resume.basics?.name);
      downloadHtmlForDisplay(lastHtml, `${slug}-cv-${resumeTimestamp()}.html`);
      trackTemplateEvent(ANALYTICS_EVENTS.downloadHtml, {
        templateId: templateSelect.value,
        locale,
      });
      if (!openHtmlForDisplay(lastHtml) && labels.tool?.displayHtmlPopupBlocked) {
        showPreviewError(labels.tool.displayHtmlPopupBlocked);
      }
    } catch (error) {
      showPreviewError(translateError(error));
    }
  });

  downloadTexBtn?.addEventListener('click', async () => {
    clearPreviewError();
    try {
      const compileTex = await ensureTexExport();
      const resume = getResumeData();
      const slug = resumeSlug(resume.basics?.name);
      const context = buildRenderContext(resume, locale, labels, '', { dateFormat: 'full' });
      downloadTexFile(compileTex(context), `${slug}-cv-${resumeTimestamp()}.tex`);
    } catch (error) {
      showPreviewError(translateError(error));
    }
  });

  printPdfBtn.addEventListener('click', async () => {
    if (!lastHtml || !previewFrame?.contentWindow) return;
    clearPreviewError();

    const printWindow = previewFrame.contentWindow;
    const doc = previewFrame.contentDocument;
    if (!doc) return;

    trackTemplateEvent(ANALYTICS_EVENTS.printCv, {
      templateId: templateSelect.value,
      locale,
    });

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
    localStorage.setItem(TEMPLATE_STORAGE_KEY, templateId);
    syncTemplateUrl(templateId);
    const gen = ++templateLoadGen;
    setPreviewLoading(true);
    try {
      await ensureTemplate(templateId);
      if (gen === templateLoadGen) {
        clearPreviewError();
        render();
        trackTemplateEvent(ANALYTICS_EVENTS.selectTemplate, {
          templateId,
          locale,
        });
        trackTemplateEvent(ANALYTICS_EVENTS.viewTemplate, {
          templateId,
          locale,
        });
      }
      return gen === templateLoadGen;
    } catch (error) {
      if (gen === templateLoadGen) showPreviewError(error.message);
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
