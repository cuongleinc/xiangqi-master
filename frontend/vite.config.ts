import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Emulates the Cloudflare Worker `/r2/pikafish.nnue` & `/r2/status` routes
 * during local `vite dev` / `vite preview` by streaming `.pikafish-assets/pikafish.nnue`.
 */
function serveLocalR2Nnue(): Plugin {
  const nnuePath = path.resolve(__dirname, '../.pikafish-assets/pikafish.nnue');

  const middleware = (req: import('http').IncomingMessage, res: import('http').ServerResponse, next: () => void) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

    const urlPath = req.url?.split('?')[0];

    if (urlPath === '/r2/status') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
      if (fs.existsSync(nnuePath)) {
        const stat = fs.statSync(nnuePath);
        res.end(JSON.stringify({ available: true, size: stat.size }));
      } else {
        res.end(JSON.stringify({ available: false, reason: 'local-nnue-missing' }));
      }
      return;
    }

    if (urlPath === '/r2/pikafish.nnue') {
      if (!fs.existsSync(nnuePath)) {
        res.statusCode = 503;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('X-Pikafish-Status', 'nnue-missing');
        res.end(JSON.stringify({ error: 'Local .pikafish-assets/pikafish.nnue not found' }));
        return;
      }

      const stat = fs.statSync(nnuePath);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', String(stat.size));
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(nnuePath).pipe(res);
      return;
    }

    next();
  };

  return {
    name: 'serve-local-r2-nnue',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

const isolationHeaders = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export default defineConfig({
  plugins: [react(), serveLocalR2Nnue()],
  optimizeDeps: {
    include: ['@repo/shared', '@repo/xiangqi-core'],
  },
  worker: {
    format: 'es',
  },
  build: {
    commonjsOptions: {
      include: [/node_modules/, /packages\/(shared|xiangqi-core)\/dist/],
      transformMixedEsModules: true,
    },
  },
  server: {
    port: 5173,
    headers: isolationHeaders,
  },
  preview: {
    headers: isolationHeaders,
  },
});
