const PRINT_LINK_CSS = `
@media print {
  a[href^="http"]::after {
    content: " (" attr(href) ")";
    font-size: 7.5pt;
    font-weight: normal;
    color: inherit;
    opacity: 0.85;
    word-break: break-all;
  }

  .contact-social a[href^="http"]::after,
  .sidebar .contact-info a[href^="http"]::after {
    content: none !important;
  }
}
`;

export function injectPrintUtilities(html) {
  return html.replace('</head>', `<style id="print-utils">${PRINT_LINK_CSS}</style></head>`);
}
