/**
 * Download a .tex file in the browser.
 */
export function downloadTexFile(content, filename = 'cv.tex') {
  const blob = new Blob([content], { type: 'application/x-tex;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
