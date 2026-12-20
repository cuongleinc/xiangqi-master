import { searchMultiPv, searchPosition } from './search';
import type { WorkerRequest, WorkerResponse } from './types';

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { requestId, type, fen, options } = event.data;
  try {
    if (type === 'multiPv') {
      const multiPvResult = searchMultiPv(fen, options);
      const response: WorkerResponse = { requestId, multiPvResult };
      self.postMessage(response);
      return;
    }
    const result = searchPosition(fen, options);
    const response: WorkerResponse = { requestId, result };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(response);
  }
};
