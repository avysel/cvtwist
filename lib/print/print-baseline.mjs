/** Shared print baseline — injected via print-utils.js into every rendered CV. */
export const PRINT_BASELINE_CSS = `
@media print {
  @page {
    size: A4;
    margin: 0;
  }

  html,
  body {
    min-height: auto !important;
    height: auto !important;
    overflow: visible !important;
  }

  .resume,
  .resume-wrapper {
    min-height: auto !important;
    height: auto !important;
    overflow: visible !important;
  }

  html,
  body,
  .resume,
  .resume-wrapper,
  .resume *,
  .resume-wrapper * {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
}
`;
