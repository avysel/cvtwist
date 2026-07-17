---
name: playwright-feature-video
description: >-
  Record silent, reproducible product feature walkthrough videos with Playwright
  (WebM → MP4), synthetic cursor overlay, and automated dev-server bootstrap.
  Use when the user asks for a demo video, feature screencast, Playwright recording,
  silent walkthrough, or to extend npm run demo:video in this repo.
---

# Playwright feature video (silent demo)

## Goal

Produce a **silent**, **reproducible** MP4 that shows product features — not marketing voice-over. One command regenerates the same walkthrough after UI changes.

**Reference implementation (this repo):**

| File | Role |
|------|------|
| `src/scripts/record-feature-demo.mjs` | Orchestration: server, record, storyboard |
| `src/scripts/demo-video-cursor.mjs` | Synthetic pointer (visible in video) |
| `src/scripts/demo-video-ffmpeg.mjs` | WebM → MP4 via `ffmpeg-static` |
| `videos/` | Output (`gitignore`) |

## Quick start (CV Twist)

```bash
npm run demo:video:deps   # first time: Chromium + Playwright ffmpeg
npm run demo:video        # → videos/cvtwist-features-demo.mp4
```

| Env | Effect |
|-----|--------|
| `DEMO_BASE_URL` | Target URL (default `http://localhost:3456`) |
| `DEMO_CURSOR=0` | Hide synthetic cursor |
| `DEMO_HEADLESS=1` | Headless (cursor overlay still works if enabled) |
| `DEMO_SLOW_MO=80` | Slower actions |
| `DEMO_KEEP_WEBM=1` | Keep intermediate `.webm` |

## When to use this vs alternatives

| Approach | Best for |
|----------|----------|
| **Playwright + recordVideo** (this skill) | Regenerable CI/demo, silent feature tour, same script every release |
| OBS / QuickTime / Screen Studio | Polish (zooms, native OS menus), one-off marketing |
| Playwright `page.screencast` (≥1.59) | Built-in animated cursor — prefer when available in your Playwright version |

## Architecture

```
npm run demo:video
  ├─ ensure dev server (spawn vite if localhost down)
  ├─ chromium.launch({ slowMo })
  ├─ context.recordVideo({ dir, size: 1920×1080 })
  ├─ runDemo(page) — storyboard with pauses
  ├─ close context → WebM artifact
  ├─ ffmpeg-static: WebM → H.264 MP4
  └─ delete WebM (unless DEMO_KEEP_WEBM)
```

**Dependencies (dev):** `playwright`, `ffmpeg-static`. Do **not** use Playwright’s bundled `ffmpeg-mac` for MP4 — it lacks `libx264`. Use `ffmpeg-static` first.

## Creating a new demo from scratch

### 1. Storyboard first

Silent feature videos: **~5–8 s per beat**, 1 s pause after each action.

Template:

| # | Action | Feature shown |
|---|--------|---------------|
| 1 | Landing / hero | Entry point |
| 2 | Primary CTA | Open main tool |
| 3 | Load sample data | No empty state |
| 4 | Core interaction + live feedback | Main value |
| 5 | Secondary modes / toggles | Depth |
| 6 | Export or output | Deliverable |
| 7 | Hold on final state | Let viewer absorb |

Pick **stable selectors**: `#id`, `data-*`, `getByRole`, `getByLabel`. Avoid brittle text if i18n matters — use `?lang=en` for English UI.

### 2. Scaffold scripts

```
src/scripts/
  record-feature-demo.mjs   # main entry + storyboard
  demo-video-ffmpeg.mjs     # resolve ffmpeg + convert
  demo-video-cursor.mjs     # optional cursor helpers
videos/                     # gitignored output
```

`package.json`:

```json
"demo:video": "node src/scripts/record-feature-demo.mjs",
"demo:video:deps": "playwright install chromium ffmpeg"
```

`.gitignore`: `videos/`

### 3. Recording setup

```javascript
const browser = await chromium.launch({
  headless: process.env.DEMO_HEADLESS === '1',
  slowMo: Number(process.env.DEMO_SLOW_MO || 40),
});

const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  locale: 'en-US',
  recordVideo: { dir: outDir, size: { width: 1920, height: 1080 } },
});
```

- **1920×1080**, `deviceScaleFactor: 1`
- `waitUntil: 'networkidle'` on first navigation, then explicit `waitFor` on key elements
- Use `requestAnimationFrame` double-pass only if measuring DOM after render

### 4. Pacing helpers

```javascript
const PAUSE = { short: 800, medium: 1400, long: 2200 };
async function pause(page, ms) {
  await page.waitForTimeout(ms);
}
```

Schedule re-renders with `ResizeObserver` on scroll containers if layout affects margin alignment.

### 5. Synthetic cursor (required for visible pointer)

Playwright `recordVideo` does **not** capture the OS cursor. Inject an in-page overlay:

1. `page.addInitScript` → fixed `#demo-recording-cursor` (SVG arrow, `pointer-events: none`, max z-index)
2. `window.__moveDemoCursor(x, y, click?)` updated from Node
3. Before each click: `glideCursor` — interpolate `page.mouse.move` in ~12–18 steps with short delays
4. `demoClick` / `demoFill` / `demoHover` / `demoDrag` wrap locators + cursor sync

Never use raw `locator.click()` in the recorded path if cursor visibility matters — use the cursor helpers.

### 6. MP4 export

```javascript
import ffmpegStatic from 'ffmpeg-static';
// convertWebmToMp4(ffmpegStatic, webmPath, mp4Path)
// args: -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an
```

Resolve order: `ffmpeg-static` → `which ffmpeg` → Playwright bundle (encode may fail).

### 7. Dev server bootstrap

If `fetch(BASE_URL)` fails within 3 s, `spawn('npm', ['run', 'dev'], { detached: true })`, wait until HTTP 200, kill process group in `finally` only if **this script** started it.

## Interaction pitfalls

| Pattern | Problem | Fix |
|---------|---------|-----|
| `selectOption()` on `<select>` | Dropdown never opens on video | Use gallery / in-page UI, or click + keyboard + pause (native menu may still be invisible) |
| Native `<select>` menu | OS-drawn, often outside viewport capture | Prefer custom in-page pickers for demo beats |
| Desktop toolbar vs mobile menu | `#pane-menu__trigger` hidden ≥901px | Click visible `#load-example` etc., not hamburger |
| Confirm dialogs | Block flow | Detect `#confirm-dialog:not([hidden])`, click `.confirm-dialog__ok` |
| `print` / system dialog | Not in page capture | Hover export button + show preview pane instead |
| Headless + no cursor overlay | No pointer | Keep `DEMO_CURSOR` on (default) |

## Extending the CV Twist demo

1. Edit `runDemo()` in `src/scripts/record-feature-demo.mjs`
2. Add beats with `tap(page, cursor, '#selector')` or cursor helpers
3. Keep `let cursor = { x: 960, y: 540 }` updated through the flow
4. Run `npm run demo:video` and watch `videos/cvtwist-features-demo.mp4`
5. Tune `PAUSE` constants if too fast/slow

To show **template picking visibly**, use landing gallery cards (`#hero-gallery-track .template-gallery__card`) instead of `#template-select` + `selectOption`.

## Checklist before shipping

- [ ] `npm run demo:video` exits 0
- [ ] MP4 plays in browser + QuickTime/VLC
- [ ] UI language matches audience (`?lang=en`)
- [ ] No personal data on screen (use Example / fixture)
- [ ] Cursor visible on every intentional click (unless `DEMO_CURSOR=0`)
- [ ] `videos/` not committed
- [ ] Storyboard covers agreed features, ~2–3 min max

## Agent workflow

When user asks to add/change a feature demo video:

1. Read this skill + `src/scripts/record-feature-demo.mjs`
2. Map requested features → storyboard beats
3. Identify selectors in real HTML (readonly grep/read)
4. Implement with cursor helpers + pauses
5. Run `npm run demo:video` (request `all` permissions for browser/ffmpeg)
6. Report output path and env knobs

Do **not** commit `videos/*.mp4` unless user explicitly asks.

## Additional reference

Project-specific storyboard and selectors: [cv-twist-demo.md](cv-twist-demo.md)
