# CV Twist — demo video reference

## Commands

```bash
npm run demo:video:deps
npm run demo:video
# → videos/cvtwist-features-demo.mp4
```

## Current storyboard (silent, English)

| Beat | Selector / action | Feature |
|------|-------------------|---------|
| Gallery scroll | `#hero-gallery-track` evaluate scrollBy | Template catalog |
| Enter editor | `#hero-cta` | Twist my resume |
| Sample data | `#load-example` + confirm | Example JSON |
| Form edit | `#editor-mode-form`, label `Title / role` | Form + live preview |
| JSON mode | `#editor-mode-json` | Dual editor |
| Templates | `#template-select` selectOption | Layout switch |
| Resize | `#pane-splitter` drag | Pane splitter |
| Locale | `#locale-select` fr → en | i18n |
| Theme | `#theme-toggle` ×2 | Dark/light |
| JSON tools | `#format-json`, `#copy-json` | Format / copy |
| Export hover | `#display-html`, `#print-pdf` | HTML / PDF |
| Form scroll | `.editor-pane__views` scrollBy | Schema sections |
| Focus mode | `#app-focus-toggle` ×2 | Full screen |
| Finale | `#preview-scroll` top + long pause | Hold on preview |

## Stable IDs (contract)

| ID | Role |
|----|------|
| `#hero-cta` | Primary CTA |
| `#hero-gallery-track` | Template gallery |
| `#load-example` | Load sample |
| `#editor-mode-form` / `#editor-mode-json` | Mode toggle |
| `#template-select` | Template picker |
| `#locale-select` | Language (in `#site-header`) |
| `#theme-toggle` | Theme |
| `#format-json` / `#copy-json` | Editor menu items |
| `#display-html` / `#print-pdf` | Preview menu items |
| `#pane-splitter` | Resize handle |
| `#app-focus-toggle` | Full screen |
| `#confirm-dialog` / `.confirm-dialog__ok` | Load confirm |

## Known limitations

- `#template-select` uses `selectOption` — dropdown menu not visible; use gallery for visible template pick.
- Print dialog not recorded — hover `#print-pdf` only.
- Desktop (≥901px): toolbar buttons inline; `#pane-menu__trigger` hidden.

## Env recap

| Variable | Default |
|----------|---------|
| `DEMO_BASE_URL` | `http://localhost:3456` |
| `DEMO_CURSOR` | on (`0` disables) |
| `DEMO_SLOW_MO` | `40` |
| `DEMO_HEADLESS` | off |
| `DEMO_KEEP_WEBM` | off |
