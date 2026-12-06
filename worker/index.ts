const NNUE_KEY = 'pikafish.nnue';

function applyIsolationHeaders(headers: Headers): void {
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
}

function jsonResponse(body: unknown, status: number, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  applyIsolationHeaders(headers);
  return new Response(JSON.stringify(body), { status, headers });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1. R2 Health / Availability Check
    if (url.pathname === '/r2/status' && (request.method === 'GET' || request.method === 'HEAD')) {
      try {
        const head = await env.NNUE_BUCKET.head(NNUE_KEY);
        if (!head) {
          return jsonResponse({ available: false, reason: 'nnue-missing' }, 200);
        }
        return jsonResponse({ available: true, size: head.size, etag: head.httpEtag }, 200);
      } catch (err) {
        console.error(JSON.stringify({ message: 'r2 status error', error: err instanceof Error ? err.message : String(err) }));
        return jsonResponse({ available: false, reason: 'r2-unavailable' }, 200);
      }
    }

    // 2. Serve Pikafish NNUE (~48 MB) directly from Cloudflare R2 Free Tier
    if (url.pathname === `/r2/${NNUE_KEY}`) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return jsonResponse({ error: 'Method Not Allowed' }, 405, { Allow: 'GET, HEAD' });
      }

      try {
        if (request.method === 'HEAD') {
          const head = await env.NNUE_BUCKET.head(NNUE_KEY);
          if (!head) {
            return jsonResponse({ error: 'Pikafish NNUE not uploaded to R2 yet' }, 503, {
              'X-Pikafish-Status': 'nnue-missing',
            });
          }
          const headers = new Headers();
          head.writeHttpMetadata(headers);
          headers.set('Content-Type', 'application/octet-stream');
          headers.set('Content-Length', String(head.size));
          headers.set('ETag', head.httpEtag);
          headers.set('Cache-Control', 'public, max-age=31536000, immutable');
          applyIsolationHeaders(headers);
          return new Response(null, { status: 200, headers });
        }

        const object = await env.NNUE_BUCKET.get(NNUE_KEY, {
          onlyIf: request.headers,
        });

        if (!object) {
          console.error(JSON.stringify({ message: 'pikafish.nnue missing in R2', key: NNUE_KEY }));
          return jsonResponse(
            { error: 'Pikafish NNUE not uploaded to R2 yet. Run: pnpm run r2:setup' },
            503,
            { 'X-Pikafish-Status': 'nnue-missing' },
          );
        }

        // Conditional 304 Not Modified
        if (!('body' in object) || object.body === null) {
          const headers = new Headers();
          headers.set('ETag', object.httpEtag);
          headers.set('Cache-Control', 'public, max-age=31536000, immutable');
          applyIsolationHeaders(headers);
          return new Response(null, { status: 304, headers });
        }

        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set('Content-Type', 'application/octet-stream');
        headers.set('Content-Length', String(object.size));
        headers.set('ETag', object.httpEtag);
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        applyIsolationHeaders(headers);

        return new Response(object.body, { status: 200, headers });
      } catch (err) {
        console.error(JSON.stringify({ message: 'r2 fetch failed', error: err instanceof Error ? err.message : String(err) }));
        return jsonResponse({ error: 'Failed to read NNUE from R2' }, 502);
      }
    }

    // 3. Fallback to static assets (ensuring COOP/COEP headers)
    const assetResponse = await env.ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    applyIsolationHeaders(headers);
    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
} satisfies ExportedHandler<Env>;
