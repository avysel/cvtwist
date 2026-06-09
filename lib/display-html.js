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
