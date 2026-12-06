import { searchPosition } from './search';
import { pikafishClient } from './pikafish-client';
import type {
  EngineDifficulty,
  SearchOptions,
  SearchResult,
  WorkerRequest,
  WorkerResponse,
} from './types';

interface PendingJob {
  resolve: (res: SearchResult) => void;
  reject: (err: Error) => void;
  kind: 'bestMove' | 'evaluate';
}

export function isPremiumDifficulty(difficulty: EngineDifficulty): boolean {
  return difficulty === 'master' || difficulty === 'grandmaster';
}

class ClientEngineManager {
  private worker: Worker | null = null;
  private nextRequestId = 1;
  private pending = new Map<number, PendingJob>();

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;
    if (this.worker) return this.worker;

    try {
      this.worker = new Worker(new URL('./ai.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const { requestId, result, error } = event.data;
        const job = this.pending.get(requestId);
        if (!job) return;
        this.pending.delete(requestId);
        if (error) {
          job.reject(new Error(error));
        } else if (result) {
          job.resolve({ ...result, engineSource: 'standard' });
        } else {
          job.reject(new Error('Empty worker response'));
        }
      };
      this.worker.onerror = (err) => {
        const errorObj = new Error(err.message || 'AI Worker crashed');
        for (const [, job] of this.pending) {
          job.reject(errorObj);
        }
        this.pending.clear();
        this.worker?.terminate();
        this.worker = null;
      };
      return this.worker;
    } catch {
      return null;
    }
  }

  private runStandardTask(
    type: 'bestMove' | 'evaluate',
    fen: string,
    options?: SearchOptions,
  ): Promise<SearchResult> {
    const worker = this.ensureWorker();
    if (!worker) {
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          try {
            const res = searchPosition(fen, options);
            resolve({ ...res, engineSource: 'standard' });
          } catch (err) {
            reject(err instanceof Error ? err : new Error(String(err)));
          }
        }, 0);
      });
    }

    const requestId = this.nextRequestId++;
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject, kind: type });
      const req: WorkerRequest = { requestId, type, fen, options };
      worker.postMessage(req);
    });
  }

  /** Stop/reset active searches on Undo / New Game / Resign */
  resetWorker(): void {
    pikafishClient.stopSearch();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    for (const [, job] of this.pending) {
      job.reject(new Error('Cancelled'));
    }
    this.pending.clear();
  }

  async getAiMove(
    fen: string,
    difficulty: EngineDifficulty,
    historyFens?: string[],
  ): Promise<SearchResult> {
    if (isPremiumDifficulty(difficulty)) {
      try {
        const opts =
          difficulty === 'master'
            ? { movetimeMs: 900, depth: 10 }
            : { movetimeMs: 2500 };
        return await pikafishClient.search(fen, opts);
      } catch (err) {
        if (err instanceof Error && err.message === 'Cancelled') {
          throw err;
        }
        // Graceful fallback to built-in Web Worker AI if R2 NNUE or SharedArrayBuffer is unavailable
        return this.runStandardTask('bestMove', fen, { difficulty, historyFens });
      }
    }

    return this.runStandardTask('bestMove', fen, { difficulty, historyFens });
  }

  async evaluatePosition(
    fen: string,
    movetimeMs: number = 320,
    preferPikafish: boolean = false,
  ): Promise<SearchResult> {
    if (preferPikafish && pikafishClient.isReady()) {
      try {
        return await pikafishClient.search(fen, { movetimeMs: Math.max(300, movetimeMs), depth: 10 });
      } catch (err) {
        if (err instanceof Error && err.message === 'Cancelled') throw err;
      }
    }
    return this.runStandardTask('evaluate', fen, { movetimeMs, maxDepth: 5 });
  }

  async getHint(fen: string, preferPikafish: boolean = false): Promise<SearchResult> {
    if (preferPikafish && pikafishClient.isReady()) {
      try {
        return await pikafishClient.search(fen, { movetimeMs: 1200 });
      } catch (err) {
        if (err instanceof Error && err.message === 'Cancelled') throw err;
      }
    }
    return this.runStandardTask('bestMove', fen, { movetimeMs: 750, maxDepth: 6 });
  }
}

export const engineClient = new ClientEngineManager();
