import { create } from 'zustand';
import { engineClient } from '../engine/engine-client';
import type { MoveClassification } from '@repo/shared';

interface AnalysisStoreState {
  /** Evaluation from RED's perspective in centipawns (+ = Red advantage, - = Black advantage) */
  scoreRedCp: number | null;
  bestMove: string | null;
  depth: number | null;
  nodes: number | null;
  nps: number | null;
  pv: string[];
  engineSource: 'standard' | 'pikafish';
  lastClassification: MoveClassification | null;
  isEvaluating: boolean;
  _requestId: number;

  evaluatePosition: (fen: string, preferPikafish?: boolean) => Promise<void>;
  setFromSearch: (data: {
    scoreRedCp: number;
    bestMove?: string | null;
    depth: number;
    nodes?: number;
    nps?: number;
    pv: string[];
    engineSource?: 'standard' | 'pikafish';
  }) => void;
  setClassification: (c: MoveClassification | null) => void;
  clear: () => void;
}

export const useAnalysisStore = create<AnalysisStoreState>((set, get) => ({
  scoreRedCp: 0,
  bestMove: null,
  depth: null,
  nodes: null,
  nps: null,
  pv: [],
  engineSource: 'standard',
  lastClassification: null,
  isEvaluating: false,
  _requestId: 0,

  evaluatePosition: async (fen: string, preferPikafish: boolean = false) => {
    const id = get()._requestId + 1;
    set({ isEvaluating: true, _requestId: id });
    try {
      const data = await engineClient.evaluatePosition(fen, 280, preferPikafish);
      if (get()._requestId === id) {
        set({
          scoreRedCp: data.scoreRedCp,
          bestMove: data.bestMove || data.pv[0] || null,
          depth: data.depth,
          nodes: data.nodes,
          nps: data.nps,
          pv: data.pv || [],
          engineSource: data.engineSource ?? 'standard',
          isEvaluating: false,
        });
      }
    } catch {
      if (get()._requestId === id) {
        set({ isEvaluating: false });
      }
    }
  },

  setFromSearch: (data) =>
    set({
      scoreRedCp: data.scoreRedCp,
      bestMove: data.bestMove ?? data.pv[0] ?? null,
      depth: data.depth,
      nodes: data.nodes ?? null,
      nps: data.nps ?? null,
      pv: data.pv,
      engineSource: data.engineSource ?? 'standard',
      isEvaluating: false,
    }),

  setClassification: (c) => set({ lastClassification: c }),

  clear: () =>
    set((s) => ({
      scoreRedCp: 0,
      bestMove: null,
      depth: null,
      nodes: null,
      nps: null,
      pv: [],
      engineSource: 'standard',
      lastClassification: null,
      isEvaluating: false,
      _requestId: s._requestId + 1,
    })),
}));
