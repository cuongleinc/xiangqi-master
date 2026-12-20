import type { MultiPvLine, MultiPvResult, PikafishStatus, SearchResult } from './types';

const NNUE_VERSION = '7d13d735';
const CACHE_NAME = `xiangqi-pikafish-nnue-${NNUE_VERSION}`;
const NNUE_URL_PATH = `/r2/pikafish.nnue?v=${NNUE_VERSION}`;
const EXPECTED_NNUE_BYTES = 50_706_378;
const MATE_CP = 29_500;

/**
 * Convert WXF standard FEN (H=Horse, E=Elephant) to Pikafish FEN (N=Horse, B=Elephant).
 */
export function wxfFenToPikafish(fen: string): string {
  const parts = fen.trim().split(/\s+/);
  const boardPart = parts[0];
  if (!boardPart) return fen;

  let converted = '';
  for (let i = 0; i < boardPart.length; i++) {
    const ch = boardPart[i]!;
    switch (ch) {
      case 'H': converted += 'N'; break;
      case 'h': converted += 'n'; break;
      case 'E': converted += 'B'; break;
      case 'e': converted += 'b'; break;
      default: converted += ch;
    }
  }
  return [converted, ...parts.slice(1)].join(' ');
}

interface ParsedInfo {
  depth: number;
  multipv?: number;
  scoreCp: number;
  nodes: number;
  nps: number;
  pv: string[];
}

function parseInfoLine(line: string): Partial<ParsedInfo> | null {
  if (!line.startsWith('info ') || line.includes(' currmove ')) return null;
  const tokens = line.split(/\s+/);
  const out: Partial<ParsedInfo> = {};

  for (let i = 1; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === 'depth' && tokens[i + 1]) {
      out.depth = parseInt(tokens[++i]!, 10);
    } else if (tok === 'multipv' && tokens[i + 1]) {
      out.multipv = parseInt(tokens[++i]!, 10);
    } else if (tok === 'nodes' && tokens[i + 1]) {
      out.nodes = parseInt(tokens[++i]!, 10);
    } else if (tok === 'nps' && tokens[i + 1]) {
      out.nps = parseInt(tokens[++i]!, 10);
    } else if (tok === 'score' && tokens[i + 1] && tokens[i + 2]) {
      const kind = tokens[++i]!;
      const val = parseInt(tokens[++i]!, 10);
      if (kind === 'cp') {
        out.scoreCp = val;
      } else if (kind === 'mate') {
        out.scoreCp = val > 0 ? MATE_CP - val * 10 : -MATE_CP - val * 10;
      }
    } else if (tok === 'pv') {
      out.pv = tokens.slice(i + 1);
      break;
    }
  }

  return out.depth !== undefined ? out : null;
}

class PikafishWasmClient {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private lineListeners = new Set<(line: string) => void>();
  private activeSearchReject: ((err: Error) => void) | null = null;
  private lastEngineError: string | null = null;

  private status: PikafishStatus = {
    phase: 'idle',
    loadedBytes: 0,
    totalBytes: 0,
    percent: 0,
    cached: false,
    threads: 1,
    nnueInfo: null,
    errorReason: null,
  };
  private statusListeners = new Set<(s: PikafishStatus) => void>();

  private emitStatus(patch: Partial<PikafishStatus>) {
    this.status = { ...this.status, ...patch };
    for (const listener of this.statusListeners) {
      listener(this.status);
    }
  }

  getStatus(): PikafishStatus {
    return this.status;
  }

  isReady(): boolean {
    return this.status.phase === 'ready';
  }

  subscribe(listener: (s: PikafishStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  async checkCacheStatus(): Promise<boolean> {
    if (typeof window === 'undefined' || typeof caches === 'undefined') return false;
    try {
      const cache = await caches.open(CACHE_NAME);
      const netUrl = `${window.location.origin}${NNUE_URL_PATH}`;
      const hit = await cache.match(netUrl);
      const isCached = Boolean(hit && hit.ok);
      if (isCached && !this.status.cached) {
        this.emitStatus({ cached: true });
      }
      return isCached;
    } catch {
      return false;
    }
  }

  private sendCommand(cmd: string) {
    this.worker?.postMessage({ type: 'command', command: cmd });
  }

  private waitForLine(predicate: (line: string) => boolean, timeoutMs: number): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.lineListeners.delete(onLine);
        reject(new Error(`Pikafish UCI timeout waiting for response`));
      }, timeoutMs);

      const onLine = (line: string) => {
        if (predicate(line)) {
          clearTimeout(timer);
          this.lineListeners.delete(onLine);
          resolve(line);
        }
      };

      this.lineListeners.add(onLine);
    });
  }

  async ensureReady(): Promise<void> {
    if (this.status.phase === 'ready' && this.worker) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.doInitialize().catch((err) => {
      this.initPromise = null;
      throw err;
    });
    return this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    if (typeof window === 'undefined' || typeof Worker === 'undefined') {
      this.emitStatus({ phase: 'fallback', errorReason: 'no-worker' });
      throw new Error('Web Workers unavailable');
    }

    if (!window.crossOriginIsolated || typeof SharedArrayBuffer === 'undefined') {
      this.emitStatus({ phase: 'fallback', errorReason: 'no-sab' });
      throw new Error('Cross-Origin Isolation (SharedArrayBuffer) unavailable');
    }

    const origin = window.location.origin;
    const jsUrl = `${origin}/engine/pikafish/pikafish.js?v=${NNUE_VERSION}`;
    const wasmUrl = `${origin}/engine/pikafish/pikafish.wasm?v=${NNUE_VERSION}`;
    const netUrl = `${origin}${NNUE_URL_PATH}`;

    this.lastEngineError = null;
    const cachedAlready = await this.checkCacheStatus();
    this.emitStatus({
      phase: 'downloading',
      loadedBytes: 0,
      totalBytes: 0,
      percent: 0,
      cached: cachedAlready,
      errorReason: null,
    });

    const worker = new Worker(`/engine/pikafish/worker.js?v=${NNUE_VERSION}`);
    this.worker = worker;

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Pikafish WASM initialization timed out'));
      }, 120_000);

      worker.onmessage = (event: MessageEvent) => {
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'net-progress') {
          const loaded = Number(msg.loaded) || 0;
          const total = Number(msg.total) || EXPECTED_NNUE_BYTES;
          const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
          this.emitStatus({
            phase: 'downloading',
            loadedBytes: loaded,
            totalBytes: total,
            percent: pct,
            cached: Boolean(msg.cached),
          });
          return;
        }

        if (msg.type === 'net-initializing' || msg.type === 'net-written') {
          this.emitStatus({ phase: 'initializing', percent: 100, cached: true });
          return;
        }

        if (msg.type === 'ready') {
          clearTimeout(timeout);
          resolve();
          return;
        }

        if (msg.type === 'error') {
          clearTimeout(timeout);
          const errMsg = String(msg.error || 'Pikafish worker error');
          const resolvedReason = this.lastEngineError || errMsg;
          console.error('[Pikafish]', resolvedReason);
          this.emitStatus({ phase: 'fallback', errorReason: resolvedReason });
          if (this.activeSearchReject) {
            const rej = this.activeSearchReject;
            this.activeSearchReject = null;
            rej(new Error(resolvedReason));
          }
          worker.terminate();
          if (this.worker === worker) this.worker = null;
          this.initPromise = null;
          reject(new Error(resolvedReason));
          return;
        }

        if (msg.type === 'line' || msg.type === 'stderr') {
          const line = String(msg.line);
          if (msg.type === 'stderr' || line.includes('ERROR:')) {
            this.lastEngineError = line;
            console.error('[Pikafish]', line);
          } else if (line.startsWith('info string')) {
            console.info('[Pikafish]', line);
          }
          if (line.includes('NNUE evaluation using')) {
            this.emitStatus({ nnueInfo: line.replace(/^info string\s+/, '') });
          }
          if (line.includes('The engine will be terminated now')) {
            const resolvedReason = this.lastEngineError || 'NNUE network incompatible with Pikafish WASM';
            console.error('[Pikafish]', resolvedReason);
            clearTimeout(timeout);
            this.emitStatus({ phase: 'fallback', errorReason: resolvedReason });
            if (this.activeSearchReject) {
              const rej = this.activeSearchReject;
              this.activeSearchReject = null;
              rej(new Error(resolvedReason));
            }
            worker.terminate();
            if (this.worker === worker) this.worker = null;
            this.initPromise = null;
          }
          for (const listener of this.lineListeners) {
            listener(line);
          }
        }
      };

      worker.onerror = (err) => {
        clearTimeout(timeout);
        const errMsg = err.message || 'Pikafish worker crashed';
        const resolvedReason = this.lastEngineError || errMsg;
        console.error('[Pikafish]', resolvedReason);
        this.emitStatus({ phase: 'fallback', errorReason: resolvedReason });
        if (this.activeSearchReject) {
          const rej = this.activeSearchReject;
          this.activeSearchReject = null;
          rej(new Error(resolvedReason));
        }
        worker.terminate();
        if (this.worker === worker) this.worker = null;
        this.initPromise = null;
        reject(new Error(resolvedReason));
      };

      worker.postMessage({ type: 'init', jsUrl, wasmUrl, netUrl });
    });

    // Configure UCI options
    this.sendCommand('uci');
    await this.waitForLine((l) => l === 'uciok', 15_000);

    const threads = Math.min(4, Math.max(1, navigator.hardwareConcurrency || 2));
    this.sendCommand(`setoption name Threads value ${threads}`);
    this.sendCommand('setoption name Hash value 32');
    this.sendCommand('isready');
    await this.waitForLine((l) => l === 'readyok', 15_000);

    this.emitStatus({
      phase: 'ready',
      threads,
      cached: true,
      percent: 100,
      errorReason: null,
    });
  }

  async search(
    fen: string,
    opts: { movetimeMs: number; depth?: number },
  ): Promise<SearchResult> {
    const task = this.queue.then(() => this.runSearch(fen, opts));
    this.queue = task.catch(() => {});
    return task;
  }

  private async runSearch(
    fen: string,
    opts: { movetimeMs: number; depth?: number },
  ): Promise<SearchResult> {
    await this.ensureReady();

    const isRedTurn = !fen.includes(' b ');
    const pfFen = wxfFenToPikafish(fen);

    this.sendCommand(`position fen ${pfFen}`);

    const goCmd = opts.depth
      ? `go movetime ${opts.movetimeMs} depth ${opts.depth}`
      : `go movetime ${opts.movetimeMs}`;

    return new Promise<SearchResult>((resolve, reject) => {
      let bestInfo: ParsedInfo = {
        depth: 1,
        scoreCp: 0,
        nodes: 0,
        nps: 0,
        pv: [],
      };

      const cleanup = () => {
        clearTimeout(safetyTimer);
        this.lineListeners.delete(onLine);
        this.activeSearchReject = null;
      };

      const safetyTimer = setTimeout(() => {
        cleanup();
        this.sendCommand('stop');
        reject(new Error('Pikafish search timeout'));
      }, opts.movetimeMs + 10_000);

      this.activeSearchReject = (err: Error) => {
        cleanup();
        reject(err);
      };

      const onLine = (line: string) => {
        const info = parseInfoLine(line);
        if (info) {
          bestInfo = {
            depth: info.depth ?? bestInfo.depth,
            scoreCp: info.scoreCp ?? bestInfo.scoreCp,
            nodes: info.nodes ?? bestInfo.nodes,
            nps: info.nps ?? bestInfo.nps,
            pv: info.pv && info.pv.length > 0 ? info.pv : bestInfo.pv,
          };
          return;
        }

        if (line.startsWith('bestmove ')) {
          cleanup();
          const parts = line.split(/\s+/);
          const rawBest = parts[1];
          const bestMove = rawBest && rawBest !== '(none)' ? rawBest : null;
          const scoreRedCp = isRedTurn ? bestInfo.scoreCp : -bestInfo.scoreCp;
          const pv = bestInfo.pv.length > 0 ? bestInfo.pv : bestMove ? [bestMove] : [];

          resolve({
            bestMove,
            scoreRedCp,
            depth: bestInfo.depth,
            nodes: bestInfo.nodes,
            nps: bestInfo.nps,
            pv: pv.slice(0, 6),
            engineSource: 'pikafish',
          });
        }
      };

      this.lineListeners.add(onLine);
      this.sendCommand(goCmd);
    });
  }

  async analyzeMultiPv(
    fen: string,
    opts?: { multiPv?: number; movetimeMs?: number; depth?: number },
  ): Promise<MultiPvResult> {
    const task = this.queue.then(() => this.runMultiPv(fen, opts));
    this.queue = task.catch(() => {});
    return task;
  }

  private async runMultiPv(
    fen: string,
    opts?: { multiPv?: number; movetimeMs?: number; depth?: number },
  ): Promise<MultiPvResult> {
    await this.ensureReady();

    const k = Math.min(3, Math.max(1, opts?.multiPv ?? 3));
    const movetimeMs = opts?.movetimeMs ?? 900;
    const isRedTurn = !fen.includes(' b ');
    const pfFen = wxfFenToPikafish(fen);

    this.sendCommand(`setoption name MultiPV value ${k}`);
    this.sendCommand('isready');
    await this.waitForLine((l) => l === 'readyok', 10_000);

    const resetMultiPv = () => {
      if (this.worker && this.status.phase === 'ready') {
        this.sendCommand('setoption name MultiPV value 1');
      }
    };

    this.sendCommand(`position fen ${pfFen}`);
    const goCmd = opts?.depth
      ? `go movetime ${movetimeMs} depth ${opts.depth}`
      : `go movetime ${movetimeMs}`;

    try {
      return await new Promise<MultiPvResult>((resolve, reject) => {
        const linesByRank = new Map<number, ParsedInfo>();
        let maxDepth = 1;
        let lastNodes = 0;
        let lastNps = 0;

        const cleanup = () => {
          clearTimeout(safetyTimer);
          this.lineListeners.delete(onLine);
          this.activeSearchReject = null;
        };

        const safetyTimer = setTimeout(() => {
          cleanup();
          this.sendCommand('stop');
          reject(new Error('Pikafish MultiPV timeout'));
        }, movetimeMs + 10_000);

        this.activeSearchReject = (err: Error) => {
          cleanup();
          reject(err);
        };

        const onLine = (line: string) => {
          const info = parseInfoLine(line);
          if (info) {
            if (info.depth !== undefined && info.depth > maxDepth) maxDepth = info.depth;
            if (info.nodes !== undefined) lastNodes = info.nodes;
            if (info.nps !== undefined) lastNps = info.nps;

            if (info.pv && info.pv.length > 0) {
              const rank = info.multipv ?? 1;
              if (rank >= 1 && rank <= k) {
                const prev = linesByRank.get(rank);
                // Keep the highest depth (or latest info at same depth) for each rank
                if (!prev || (info.depth ?? 0) >= prev.depth) {
                  linesByRank.set(rank, {
                    depth: info.depth ?? prev?.depth ?? 1,
                    multipv: rank,
                    scoreCp: info.scoreCp ?? prev?.scoreCp ?? 0,
                    nodes: info.nodes ?? prev?.nodes ?? 0,
                    nps: info.nps ?? prev?.nps ?? 0,
                    pv: info.pv,
                  });
                }
              }
            }
            return;
          }

          if (line.startsWith('bestmove ')) {
            cleanup();
            const parts = line.split(/\s+/);
            const rawBest = parts[1];
            const bestMove = rawBest && rawBest !== '(none)' ? rawBest : null;

            const resultLines: MultiPvLine[] = [];
            const ranks = Array.from(linesByRank.keys()).sort((a, b) => a - b);
            for (const r of ranks) {
              const entry = linesByRank.get(r)!;
              const mv = entry.pv[0];
              if (!mv) continue;
              resultLines.push({
                rank: r as 1 | 2 | 3,
                move: mv,
                scoreRedCp: isRedTurn ? entry.scoreCp : -entry.scoreCp,
                depth: entry.depth,
                pv: entry.pv.slice(0, 6),
              });
            }

            if (resultLines.length === 0 && bestMove) {
              resultLines.push({
                rank: 1,
                move: bestMove,
                scoreRedCp: 0,
                depth: maxDepth,
                pv: [bestMove],
              });
            }

            resolve({
              lines: resultLines.slice(0, k),
              depth: maxDepth,
              nodes: lastNodes,
              nps: lastNps,
              engineSource: 'pikafish',
            });
          }
        };

        this.lineListeners.add(onLine);
        this.sendCommand(goCmd);
      });
    } finally {
      resetMultiPv();
    }
  }

  stopSearch() {
    if (this.worker && this.status.phase === 'ready') {
      this.sendCommand('stop');
    }
    if (this.activeSearchReject) {
      const rej = this.activeSearchReject;
      this.activeSearchReject = null;
      rej(new Error('Cancelled'));
    }
  }
}

export const pikafishClient = new PikafishWasmClient();
