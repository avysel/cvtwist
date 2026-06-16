const PRINT_LINK_CSS = `
@media print {
  a[href]::after,
  a[href]::before {
    content: none !important;
  }
}
`;

export function injectPrintUtilities(html) {
  return html.replace('</head>', `<style id="print-utils">${PRINT_LINK_CSS}</style></head>`);
}
