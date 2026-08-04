import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';

const MIME = {
  css: 'text/css; charset=utf-8',
  hbs: 'text/plain; charset=utf-8',
  json: 'application/json; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  webp: 'image/webp',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
};

/** Paths fetched at runtime (must not pass through Vite transforms). */
function isRawRuntimePath(pathname) {
  if (pathname.startsWith('templates/')) return true;
  if (pathname.startsWith('config/')) return true;
  if (pathname.startsWith('i18n/')) return true;
  if (pathname.startsWith('data/')) return true;
  if (pathname === 'lib/tex/export.tex.hbs') return true;
  return false;
}

/**
 * Resolve raw runtime files: templates/ live at repo root; everything else under src/.
 * @param {{ srcRoot: string, repoRoot: string }} roots
 */
function resolveRawFile(pathname, { srcRoot, repoRoot }) {
  if (pathname.startsWith('templates/')) {
    return normalize(join(repoRoot, pathname));
  }
  return normalize(join(srcRoot, pathname));
}

function rawStaticMiddleware(roots) {
  const { srcRoot, repoRoot } = roots;
  return async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const pathname = (req.url?.split('?')[0] ?? '').replace(/^\//, '');
    if (!pathname || !isRawRuntimePath(pathname)) return next();

    const filePath = resolveRawFile(pathname, roots);
    const allowed = [normalize(srcRoot), normalize(repoRoot)];
    if (!allowed.some((base) => filePath.startsWith(base))) return next();

    try {
      const body = await readFile(filePath);
      const ext = pathname.split('.').pop()?.toLowerCase() ?? '';
      res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(body);
    } catch {
      next();
    }
  };
}

/** Serve runtime fetch targets as raw files (dev + preview). */
export function viteRawStaticPlugin(roots) {
  const attach = (server) => {
    server.middlewares.use(rawStaticMiddleware(roots));
  };

  return {
    name: 'cv-raw-static',
    configureServer: {
      order: 'pre',
      handler: attach,
    },
    configurePreviewServer: attach,
  };
}
