/* Pikafish browser UCI worker with Cache API persistence.
 * Based on brianhliou/pikafish-wasm worker.js.
 *
 * init: { type: 'init', jsUrl, wasmUrl, netUrl }
 *   Checks Cache API ('xiangqi-pikafish-nnue-7d13d735') first; if absent, streams
 *   the NNUE net from Cloudflare R2 (/r2/pikafish.nnue) with progress events,
 *   caches the response, writes /pikafish.nnue into MEMFS, and initializes Pikafish.
 * command: { type: 'command', command } — one UCI line.
 */

const CACHE_NAME = 'xiangqi-pikafish-nnue-7d13d735';
let command = null;

async function readStreamWithProgress(response, isCached) {
  const total = Number(response.headers.get('content-length')) || 0;
  if (!response.body) {
    const buf = new Uint8Array(await response.arrayBuffer());
    self.postMessage({
      type: 'net-progress',
      loaded: buf.byteLength,
      total: total || buf.byteLength,
      cached: isCached,
    });
    return buf;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    self.postMessage({
      type: 'net-progress',
      loaded,
      total,
      cached: isCached,
    });
  }

  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function fetchAndCacheNet(url) {
  let cache = null;
  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      for (const key of keys) {
        if (key.startsWith('xiangqi-pikafish-nnue-') && key !== CACHE_NAME) {
          await caches.delete(key);
        }
      }
      cache = await caches.open(CACHE_NAME);
      const cachedResp = await cache.match(url);
      if (cachedResp && cachedResp.ok) {
        return await readStreamWithProgress(cachedResp, true);
      }
    }
  } catch {
    // Ignore Cache API read errors (e.g. private browsing) and fall through to fetch
  }

  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`NNUE fetch failed (${response.status})`);
  }

  const bytes = await readStreamWithProgress(response, false);
  if (
    bytes.byteLength < 10_000_000 ||
    bytes[0] !== 0x28 ||
    bytes[1] !== 0xb5 ||
    bytes[2] !== 0x2f ||
    bytes[3] !== 0xfd
  ) {
    throw new Error(`Invalid NNUE payload (${bytes.byteLength} bytes)`);
  }

  if (cache) {
    try {
      await cache.put(
        url,
        new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(bytes.byteLength),
          },
        }),
      );
    } catch {
      // Ignore cache quota failures
    }
  }

  return bytes;
}

self.addEventListener('message', async (event) => {
  const message = event.data;
  if (message && message.type === 'init') {
    try {
      const netPromise = fetchAndCacheNet(message.netUrl);
      importScripts(message.jsUrl);
      const factory = self.Pikafish;
      if (typeof factory !== 'function') {
        throw new Error('Pikafish factory missing after script load');
      }

      const module = await factory({
        locateFile: (file) => (file.endsWith('.wasm') ? message.wasmUrl : file),
        mainScriptUrlOrBlob: message.jsUrl,
        print: (line) => self.postMessage({ type: 'line', line: String(line) }),
        printErr: (line) => self.postMessage({ type: 'stderr', line: String(line) }),
      });

      const net = await netPromise;
      self.postMessage({ type: 'net-initializing', bytes: net.byteLength });
      module.FS.writeFile('/pikafish.nnue', net);
      self.postMessage({ type: 'net-written', bytes: net.byteLength });

      const initialize = module.cwrap('pikafish_initialize', null, []);
      command = module.cwrap('pikafish_command', null, ['string']);
      initialize();
      self.postMessage({ type: 'ready' });
    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error instanceof Error ? error.message : String(error),
      });
    }
    return;
  }

  if (message && message.type === 'command' && typeof message.command === 'string') {
    if (!command) {
      self.postMessage({ type: 'error', error: 'Pikafish worker is not ready' });
      return;
    }
    try {
      command(message.command);
    } catch (error) {
      self.postMessage({
        type: 'error',
        error: error instanceof Error ? error.message : String(error && error.status !== undefined ? `ExitStatus(${error.status})` : error),
      });
    }
  }
});
