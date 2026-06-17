/**
 * Prepares résumé HTML for on-screen display (new tab or downloaded file):
 * centered viewport styles plus download/open helpers.
 */
const DISPLAY_STYLES = `
@media screen {
  html {
    background: #ffffff;
  }
  body {
    margin: 0;
    background: #ffffff;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    min-height: 100vh;
    padding: 1.5rem;
    box-sizing: border-box;
  }
  .resume-wrapper,
  .resume {
    width: 210mm;
    max-width: 100%;
    flex-shrink: 0;
    box-shadow: 0 2px 12px rgb(15 23 42 / 8%);
    border: 1px solid #e2e8f0;
  }
}
`;

export function htmlForDisplay(fullHtml) {
  const styleTag = `<style id="display-viewport">${DISPLAY_STYLES}</style>`;
  if (fullHtml.includes('</head>')) {
    return fullHtml.replace('</head>', `${styleTag}</head>`);
  }
  return `${styleTag}${fullHtml}`;
}

export function downloadHtmlForDisplay(fullHtml, filename = 'cv.html') {
  const blob = new Blob([htmlForDisplay(fullHtml)], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function openHtmlForDisplay(fullHtml) {
  // Do not pass noopener to window.open — it returns null while still opening the tab,
  // which breaks document.write and triggers a false "popup blocked" error.
  const win = window.open('', '_blank');
  if (!win) return false;
  win.opener = null;
  win.document.open();
  win.document.write(htmlForDisplay(fullHtml));
  win.document.close();
  return true;
}
