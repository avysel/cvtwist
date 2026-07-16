import { readFile } from 'node:fs/promises';
import { join, normalize } from 'node:path';

const MIME = {
  css: 'text/css; charset=utf-8',
  hbs: 'text/plain; charset=utf-8',
  json: 'application/json; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  webp: 'image/webp',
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

function rawStaticMiddleware(rootDir) {
  return async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const pathname = (req.url?.split('?')[0] ?? '').replace(/^\//, '');
    if (!pathname || !isRawRuntimePath(pathname)) return next();

    const filePath = normalize(join(rootDir, pathname));
    if (!filePath.startsWith(normalize(rootDir))) return next();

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
export function viteRawStaticPlugin(rootDir) {
  const attach = (server) => {
    server.middlewares.use(rawStaticMiddleware(rootDir));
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
