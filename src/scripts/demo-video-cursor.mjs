/** @typedef {import('playwright').Page} Page */
/** @typedef {import('playwright').Locator} Locator */

const CURSOR_SVG = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">'
  + '<path fill="#111" stroke="#fff" stroke-width="1.2" d="M4 2l2 18 4-6 5 8 3-2-5-8h9z"/>'
  + '</svg>',
);

/** @param {Page} page */
export async function installDemoCursor(page) {
  await page.addInitScript((svg) => {
    if (window.__demoCursorInstalled) return;
    window.__demoCursorInstalled = true;

    const style = document.createElement('style');
    style.textContent = `
      #demo-recording-cursor {
        position: fixed;
        left: 0;
        top: 0;
        width: 28px;
        height: 28px;
        margin: -2px 0 0 -2px;
        pointer-events: none;
        z-index: 2147483647;
        background: url("data:image/svg+xml,${svg}") center / contain no-repeat;
        filter: drop-shadow(0 1px 2px rgb(0 0 0 / 35%));
        transform: translate(-9999px, -9999px) scale(1);
        transition: transform 0.08s ease;
        will-change: transform, left, top;
      }
      #demo-recording-cursor.is-click {
        transform: scale(0.86);
      }
    `;
    document.documentElement.appendChild(style);

    const el = document.createElement('div');
    el.id = 'demo-recording-cursor';
    document.documentElement.appendChild(el);

    window.__moveDemoCursor = (x, y, click = false) => {
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.style.transform = click ? 'scale(0.86)' : 'scale(1)';
      if (click) {
        window.setTimeout(() => {
          el.style.transform = 'scale(1)';
        }, 120);
      }
    };
  }, CURSOR_SVG);
}

/** @param {Page} page @param {number} x @param {number} y @param {boolean} [click] */
export async function syncCursor(page, x, y, click = false) {
  await page.evaluate(({ px, py, pulse }) => {
    window.__moveDemoCursor?.(px, py, pulse);
  }, { px: x, py: y, pulse: click });
}

/**
 * @param {Page} page
 * @param {{ x: number, y: number }} from
 * @param {number} toX
 * @param {number} toY
 * @param {number} [steps]
 */
export async function glideCursor(page, from, toX, toY, steps = 18) {
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const x = from.x + (toX - from.x) * t;
    const y = from.y + (toY - from.y) * t;
    await page.mouse.move(x, y);
    await syncCursor(page, x, y);
    await page.waitForTimeout(18);
  }
  return { x: toX, y: toY };
}

/**
 * @param {Page} page
 * @param {{ x: number, y: number }} cursor
 * @param {Locator | string} target
 */
export async function demoClick(page, cursor, target) {
  const loc = typeof target === 'string' ? page.locator(target) : target;
  await loc.waitFor({ state: 'visible', timeout: 15_000 });
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  if (!box) {
    await loc.click();
    return cursor;
  }
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const next = await glideCursor(page, cursor, x, y);
  await page.mouse.click(x, y);
  await syncCursor(page, x, y, true);
  return next;
}

/**
 * @param {Page} page
 * @param {{ x: number, y: number }} cursor
 * @param {Locator | string} target
 * @param {string} text
 */
export async function demoFill(page, cursor, target, text) {
  const loc = typeof target === 'string' ? page.locator(target) : target;
  const next = await demoClick(page, cursor, loc);
  await loc.fill(text);
  return next;
}

/**
 * @param {Page} page
 * @param {{ x: number, y: number }} cursor
 * @param {Locator | string} target
 */
export async function demoHover(page, cursor, target) {
  const loc = typeof target === 'string' ? page.locator(target) : target;
  const box = await loc.boundingBox();
  if (!box) {
    await loc.hover();
    return cursor;
  }
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  return glideCursor(page, cursor, x, y, 12);
}

/**
 * @param {Page} page
 * @param {{ x: number, y: number }} cursor
 * @param {Locator | string} target
 * @param {string} value
 */
export async function demoSelect(page, cursor, target, value) {
  const loc = typeof target === 'string' ? page.locator(target) : target;
  const next = await demoClick(page, cursor, loc);
  await loc.selectOption(value);
  return next;
}

/**
 * @param {Page} page
 * @param {{ x: number, y: number }} cursor
 * @param {{ x: number, y: number, width: number, height: number }} box
 * @param {number} deltaX
 */
export async function demoDrag(page, cursor, box, deltaX) {
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  let pos = await glideCursor(page, cursor, startX, startY, 10);
  await page.mouse.down();
  pos = await glideCursor(page, pos, startX + deltaX, startY, 14);
  await page.waitForTimeout(300);
  pos = await glideCursor(page, pos, startX + deltaX - 40, startY, 10);
  await page.mouse.up();
  return pos;
}
