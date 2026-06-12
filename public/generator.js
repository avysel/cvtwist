import {
  registerHandlebarsHelpers,
  buildRenderContext,
} from '../lib/helpers.js';
import { injectPrintUtilities } from '../lib/print-utils.js';
import { parseResumeJson } from '../lib/validate.js';
import { normalizeResume } from '../lib/resume-form.js';
import { htmlForDisplay } from '../lib/display-html.js';
import { createConfirmDialog } from './confirm-dialog.js';
import { createFormEditor } from './form-editor.js';
import { attachJsonLineNumbers } from './json-line-numbers.js';
import { IMPORT_URL_PARAM } from '../lib/import.js';
import {
  TEMPLATE_CSS,
  TEMPLATE_HBS,
  getTemplate,
  loadTemplateCatalog,
} from '../lib/templates.js';

const DRAFT_KEY = 'cv-generator-draft';
const EDITOR_MODE_KEY = 'cv-generator-editor-mode';

export async function loadSiteConfig() {
  const res = await fetch('config/site.json');
  if (!res.ok) throw new Error('Site config not found');
  return res.json();
}

async function loadTemplateAssets(templateId, templates) {
  const def = getTemplate(templates, templateId);
  if (!def) throw new Error(`Unknown template: ${templateId}`);
  const [hbsRes, cssRes] = await Promise.all([
    fetch(`templates/${templateId}/${TEMPLATE_HBS}`),
    fetch(`templates/${templateId}/${TEMPLATE_CSS}`),
  ]);
  if (!hbsRes.ok || !cssRes.ok) throw new Error('Could not load template');
  return {
    source: await hbsRes.text(),
    styles: await cssRes.text(),
  };
}

export function createGenerator(Handlebars, elements, siteConfig) {
  registerHandlebarsHelpers(Handlebars);

  const confirmDialog = elements.confirmDialogEl
    ? createConfirmDialog(elements.confirmDialogEl)
    : null;

  const {
    templateSelect,
    jsonInput,
    jsonLineGutter,
    jsonEditorEl,
    formEditorEl,
    editorModeFormBtn,
    editorModeJsonBtn,
    previewFrame,
    errorEl,
    loadFileBtn,
    jsonFileInput,
    loadExampleBtn,
    copyJsonBtn,
    formatJsonBtn,
    downloadJsonBtn,
    displayHtmlBtn,
    printPdfBtn,
    pageTitle,
    ui,
  } = elements;

  let labels = {};
  let locale = siteConfig.defaultLocale;
  let templates = [];
  let compiledTemplate = null;
  let styles = '';
  let lastHtml = '';
  let debounceTimer = null;
  let editorMode = localStorage.getItem(EDITOR_MODE_KEY) === 'form' ? 'form' : 'json';

  const formEditor = createFormEditor(formEditorEl, {
    onChange: () => {
      syncTextareaFromForm();
      scheduleRender();
    },
    confirmRemove: (message) => confirmAction(message),
  });

  const refreshJsonLineNumbers = jsonInput && jsonLineGutter
    ? attachJsonLineNumbers(jsonInput, jsonLineGutter)
    : () => {};

  function setJsonInput(value) {
    jsonInput.value = value;
    refreshJsonLineNumbers();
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

  function syncTextareaFromForm() {
    setJsonInput(JSON.stringify(formEditor.getResume(), null, 2));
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

  function setEditorMode(mode, { force } = {}) {
    if (!force && mode === editorMode) return true;
    const t = labels.tool || {};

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
    if (pageTitle) pageTitle.textContent = t.pageTitle || 'CV Generator';
    if (ui.labelTemplate) ui.labelTemplate.textContent = t.template || 'Template';
    if (loadFileBtn) {
      loadFileBtn.textContent = t.loadFile || 'Open';
      loadFileBtn.title = t.loadFileTitle || t.loadFile || 'Open JSON file';
    }
    if (loadExampleBtn) {
      loadExampleBtn.textContent = t.loadExample || 'Example';
      loadExampleBtn.title = t.loadExampleTitle || t.loadExample || 'Load example';
    }
    if (copyJsonBtn) {
      copyJsonBtn.textContent = t.copyJson || 'Copy';
      copyJsonBtn.title = t.copyJsonTitle || t.copyJson || 'Copy JSON to clipboard';
    }
    if (formatJsonBtn) {
      formatJsonBtn.textContent = t.formatJson || 'Format';
      formatJsonBtn.title = t.formatJsonTitle || t.formatJson || 'Format JSON';
    }
    if (downloadJsonBtn) {
      downloadJsonBtn.textContent = t.downloadJson || 'Download';
      downloadJsonBtn.title = t.downloadJsonTitle || t.downloadJson || 'Download JSON';
    }
    if (displayHtmlBtn) displayHtmlBtn.textContent = t.displayHtml || 'Display HTML';
    if (printPdfBtn) printPdfBtn.textContent = t.printPdf || 'Print / PDF';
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
  }

  function confirmAction(message, buttonLabels = {}) {
    if (!confirmDialog) return Promise.resolve(window.confirm(message));
    const t = labels.tool || {};
    return confirmDialog.show(message, {
      confirm: buttonLabels.confirm || t.confirmOk || 'Continue',
      cancel: buttonLabels.cancel || t.confirmCancel || 'Cancel',
    });
  }

  async function loadLabels(newLocale) {
    locale = newLocale;
    const res = await fetch(`i18n/${locale}.json`);
    if (!res.ok) throw new Error(`Locale not found: ${locale}`);
    labels = await res.json();
    applyToolI18n();
    return labels;
  }

  async function setLocale(newLocale) {
    await loadLabels(newLocale);
    render();
  }

  async function ensureTemplate(templateId) {
    const assets = await loadTemplateAssets(templateId, templates);
    styles = assets.styles;
    compiledTemplate = Handlebars.compile(assets.source);
  }

  function resizePreviewFrame() {
    try {
      const doc = previewFrame.contentDocument;
      if (!doc?.documentElement) return;
      const height = Math.max(doc.documentElement.scrollHeight, doc.body?.scrollHeight || 0);
      previewFrame.style.height = `${height}px`;
    } catch {
      // ignore cross-origin edge cases
    }
  }

  function render() {
    clearError();
    try {
      const resume = getResumeData();
      if (editorMode === 'form') {
        setJsonInput(JSON.stringify(resume, null, 2));
      }
      const context = buildRenderContext(resume, locale, labels, styles);
      lastHtml = injectPrintUtilities(compiledTemplate(context));
      previewFrame.srcdoc = lastHtml;
      localStorage.setItem(DRAFT_KEY, jsonInput.value);
      requestAnimationFrame(resizePreviewFrame);
    } catch (error) {
      lastHtml = '';
      previewFrame.srcdoc = '';
      previewFrame.style.height = '';
      showError(translateError(error));
    }
  }

  function scheduleRender() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(render, 300);
  }

  function populateTemplateSelect() {
    templateSelect.replaceChildren();
    for (const t of templates) {
      const option = document.createElement('option');
      option.value = t.id;
      option.textContent = t.name;
      if (t.id === siteConfig.defaultTemplate) option.selected = true;
      templateSelect.appendChild(option);
    }
  }

  async function loadExample() {
    const res = await fetch(siteConfig.exampleData);
    if (!res.ok) throw new Error(`Example not found: ${siteConfig.exampleData}`);
    const resume = await res.json();
    applyResumeToEditors(resume);
    await ensureTemplate(templateSelect.value);
    render();
  }

  async function importResume(data, { skipConfirm = false } = {}) {
    const message = labels.tool?.importConfirm
      || 'Import this LinkedIn profile? Your current JSON will be replaced.';
    if (!skipConfirm && !(await confirmAction(message))) return false;
    try {
      if (!data?.basics?.name) {
        throw new Error(labels.tool?.importError || 'Import failed : invalid data.');
      }
      const resume = normalizeResume(data);
      applyResumeToEditors(resume);
      await ensureTemplate(templateSelect.value);
      if (editorMode === 'form') {
        setEditorMode('form', { force: true });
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

  editorModeFormBtn?.addEventListener('click', () => setEditorMode('form'));
  editorModeJsonBtn?.addEventListener('click', () => setEditorMode('json'));

  async function init(initialLocale) {
    templates = await loadTemplateCatalog();
    if (!templates.length) throw new Error('No templates found');
    populateTemplateSelect();
    await loadLabels(initialLocale);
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
        if (!setEditorMode('form', { force: true })) {
          setEditorMode('json', { force: true });
        }
      } else {
        render();
      }
    } else {
      await loadExample();
      if (editorMode === 'form') {
        setEditorMode('form', { force: true });
      }
    }
  }

  templateSelect.addEventListener('change', () => {
    ensureTemplate(templateSelect.value).then(render).catch((e) => showError(e.message));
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
    reader.onload = () => {
      try {
        const resume = parseResumeJson(reader.result);
        applyResumeToEditors(resume);
        render();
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
      await navigator.clipboard.writeText(jsonInput.value);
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
      const slug = (resume.basics?.name || 'resume')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'resume';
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
    const blob = new Blob([htmlForDisplay(lastHtml)], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  });

  printPdfBtn.addEventListener('click', async () => {
    if (!lastHtml || !previewFrame?.contentWindow) return;
    clearError();

    const printWindow = previewFrame.contentWindow;
    const doc = previewFrame.contentDocument;
    if (!doc) return;

    const previousTitle = doc.title;
    doc.title = '\u00A0';

    if (doc.fonts?.ready) {
      await doc.fonts.ready;
    }

    const restoreTitle = () => {
      doc.title = previousTitle;
    };
    printWindow.addEventListener('afterprint', restoreTitle, { once: true });

    printWindow.focus();
    printWindow.print();
  });

  return { init, setLocale, importResume, getLastHtml: () => lastHtml };
}
