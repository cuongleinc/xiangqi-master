import { useEffect, useState } from 'react';
import { pikafishClient } from '../engine/pikafish-client';
import type { PikafishStatus } from '../engine/types';

export function usePikafishStatus(): PikafishStatus {
  const [status, setStatus] = useState<PikafishStatus>(() => pikafishClient.getStatus());

  useEffect(() => {
    const unsub = pikafishClient.subscribe(setStatus);
    pikafishClient.checkCacheStatus().catch(() => {});
    return unsub;
  }, []);

  return status;
}
