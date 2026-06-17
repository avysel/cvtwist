/**
 * Chrome extension popup: checks the active LinkedIn tab, scrapes the profile,
 * and sends JSON Resume data to the generator.
 */
const importBtn = document.getElementById('import-btn');
const statusEl = document.getElementById('status');
const errorEl = document.getElementById('error');

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

function isLinkedInProfileUrl(url) {
  if (!url) return false;
  try {
    const { hostname, pathname } = new URL(url);
    if (!hostname.endsWith('linkedin.com')) return false;
    return /^\/in\/[^/]+/i.test(pathname);
  } catch {
    return false;
  }
}

async function scrapeTab(tabId) {
  try {
    return await chrome.tabs.sendMessage(tabId, { type: 'cv-generator:scrape-profile' });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['scrape-linkedin.js'],
    });
    return chrome.tabs.sendMessage(tabId, { type: 'cv-generator:scrape-profile' });
  }
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const onProfile = isLinkedInProfileUrl(tab?.url);

  if (onProfile) {
    importBtn.disabled = false;
    statusEl.textContent = 'Import the open LinkedIn profile into CV Generator.';
  } else if (!tab?.url) {
    statusEl.textContent = 'Cannot read the active tab. Reload the LinkedIn profile and try again.';
  } else {
    statusEl.textContent = 'Open a LinkedIn profile (linkedin.com/in/username) in this tab, then reopen the extension.';
  }

  importBtn.addEventListener('click', async () => {
    if (!tab?.id) return;
    showError('');
    importBtn.disabled = true;
    statusEl.textContent = 'Reading profile… (scrolls the page, may take a few seconds)';
    try {
      const response = await scrapeTab(tab.id);
      if (!response?.ok) {
        throw new Error(response?.error || 'Could not read profile');
      }
      const locale = navigator.language?.startsWith('fr') ? 'fr' : 'en';
      await chrome.runtime.sendMessage({
        type: 'cv-generator:store-import',
        resume: response.resume,
        locale,
      });
      window.close();
    } catch (error) {
      showError(error.message || String(error));
      importBtn.disabled = false;
    }
  });
}

init();
