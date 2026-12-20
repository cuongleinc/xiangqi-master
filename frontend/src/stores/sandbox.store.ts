import { create } from 'zustand';
import {
  GameManager,
  getPiece,
  indexFromRowCol,
  parseFen,
  setPiece,
} from '@repo/xiangqi-core';
import { Color, PieceCode, STARTING_FEN } from '@repo/shared';
import { engineClient } from '../engine/engine-client';
import { pikafishClient } from '../engine/pikafish-client';
import type { MultiPvLine } from '../engine/types';
import {
  createKingsOnlyFen,
  serializeBoardToFen,
  validateCustomBoard,
  validateCustomFen,
  type FenValidationResult,
} from '../lib/fen-validator';
import { playCapture, playCheck, playPieceLift, playPiecePlace } from '../lib/sound';
import { useUiStore } from './ui.store';

export type SandboxMode = 'edit' | 'analyze';
export type PieceCodeValue = (typeof PieceCode)[keyof typeof PieceCode];

interface SandboxState {
  isOpen: boolean;
  mode: SandboxMode;
  fen: string;
  turn: Color;
  flipped: boolean;
  selectedBrush: PieceCodeValue | 'erase';
  validation: FenValidationResult;

  // Multi-PV Analysis state
  isAnalyzing: boolean;
  multiPvLines: MultiPvLine[];
  hoveredRank: 1 | 2 | 3 | null;
  depth: number | null;
  nps: number | null;
  engineSource: 'pikafish' | 'standard' | null;

  // History stack for undo while exploring lines in analyze mode
  moveStack: Array<{ fen: string; uci: string }>;
  lastMoveUci: string | null;
  _epoch: number;

  openSandbox: (initialFen?: string, initialMode?: SandboxMode) => void;
  closeSandbox: () => void;
  setMode: (mode: SandboxMode) => void;
  setBrush: (brush: PieceCodeValue | 'erase') => void;
  placePieceAt: (row: number, col: number) => void;
  setTurn: (turn: Color) => void;
  loadFenInput: (raw: string) => boolean;
  resetStartingBoard: () => void;
  clearToKingsOnly: () => void;
  makeSandboxMove: (uci: string) => void;
  undoSandboxMove: () => void;
  runMultiPvAnalysis: () => void;
  setHoveredRank: (rank: 1 | 2 | 3 | null) => void;
  toggleFlip: () => void;
}

function clearFenQueryParam() {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('fen')) {
      url.searchParams.delete('fen');
      const next = `${url.pathname}${url.search}${url.hash}`;
      window.history.replaceState({}, '', next);
    }
  } catch {
    // ignore history errors
  }
}

function executeMultiPv(
  epoch: number,
  targetFen: string,
  set: (partial: Partial<SandboxState> | ((s: SandboxState) => Partial<SandboxState>)) => void,
  get: () => SandboxState,
) {
  set({ isAnalyzing: true, hoveredRank: null });
  engineClient
    .analyzeMultiPv(targetFen, { multiPv: 3, movetimeMs: 900, preferPikafish: true })
    .then((res) => {
      const cur = get();
      if (cur._epoch !== epoch || !cur.isOpen) return;
      set({
        isAnalyzing: false,
        multiPvLines: res.lines,
        depth: res.depth,
        nps: res.nps,
        engineSource: res.engineSource,
      });
    })
    .catch((err) => {
      const cur = get();
      if (cur._epoch !== epoch || !cur.isOpen) return;
      if (err instanceof Error && err.message === 'Cancelled') return;
      set({ isAnalyzing: false });
    });
}

export const useSandboxStore = create<SandboxState>((set, get) => ({
  isOpen: false,
  mode: 'edit',
  fen: STARTING_FEN,
  turn: Color.RED,
  flipped: false,
  selectedBrush: PieceCode.RED_CHARIOT,
  validation: validateCustomFen(STARTING_FEN),

  isAnalyzing: false,
  multiPvLines: [],
  hoveredRank: null,
  depth: null,
  nps: null,
  engineSource: null,

  moveStack: [],
  lastMoveUci: null,
  _epoch: 0,

  openSandbox: (initialFen, initialMode = 'edit') => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    let resolvedFen = STARTING_FEN;
    let resolvedValidation = validateCustomFen(STARTING_FEN);
    if (initialFen) {
      const check = validateCustomFen(initialFen);
      if (check.normalizedFen) {
        resolvedFen = check.normalizedFen;
        resolvedValidation = check;
      }
    }
    const resolvedTurn: Color = resolvedFen.includes(' b ') ? Color.BLACK : Color.RED;
    const nextEpoch = get()._epoch + 1;
    const nextMode: SandboxMode =
      initialMode === 'analyze' && resolvedValidation.valid ? 'analyze' : 'edit';

    set({
      isOpen: true,
      mode: nextMode,
      fen: resolvedFen,
      turn: resolvedTurn,
      flipped: false,
      validation: resolvedValidation,
      isAnalyzing: false,
      multiPvLines: [],
      hoveredRank: null,
      depth: null,
      nps: null,
      engineSource: null,
      moveStack: [],
      lastMoveUci: null,
      _epoch: nextEpoch,
    });

    if (nextMode === 'analyze' && resolvedValidation.valid) {
      executeMultiPv(nextEpoch, resolvedFen, set, get);
    }
  },

  closeSandbox: () => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    clearFenQueryParam();
    set((s) => ({
      isOpen: false,
      isAnalyzing: false,
      hoveredRank: null,
      _epoch: s._epoch + 1,
    }));
  },

  setMode: (mode) => {
    const cur = get();
    if (mode === 'analyze' && !cur.validation.valid) return;
    useUiStore.getState().clearAllHighlights();
    const nextEpoch = cur._epoch + 1;
    engineClient.resetWorker();
    set({
      mode,
      isAnalyzing: false,
      hoveredRank: null,
      _epoch: nextEpoch,
    });
    if (mode === 'analyze' && cur.validation.valid) {
      executeMultiPv(nextEpoch, cur.fen, set, get);
    }
  },

  setBrush: (brush) => set({ selectedBrush: brush }),

  placePieceAt: (row, col) => {
    const cur = get();
    if (cur.mode !== 'edit') return;

    let board: Uint8Array;
    try {
      board = parseFen(cur.fen).board;
    } catch {
      return;
    }

    const idx = indexFromRowCol(row, col);
    const existing = getPiece(board, idx);

    if (cur.selectedBrush === 'erase') {
      if (existing === PieceCode.EMPTY) return;
      board = setPiece(board, idx, PieceCode.EMPTY);
      playPieceLift();
    } else if (existing === cur.selectedBrush) {
      // Tapping same piece removes it cleanly
      board = setPiece(board, idx, PieceCode.EMPTY);
      playPieceLift();
    } else {
      // If placing a King, relocate any existing King of the same color so user doesn't get stuck
      if (
        cur.selectedBrush === PieceCode.RED_KING ||
        cur.selectedBrush === PieceCode.BLACK_KING
      ) {
        for (let i = 0; i < 90; i++) {
          if (getPiece(board, i) === cur.selectedBrush) {
            board = setPiece(board, i, PieceCode.EMPTY);
          }
        }
      }
      board = setPiece(board, idx, cur.selectedBrush);
      playPiecePlace();
    }

    const nextFen = serializeBoardToFen(board, cur.turn);
    const validation = validateCustomBoard(board, cur.turn);
    engineClient.resetWorker();
    set((s) => ({
      fen: nextFen,
      validation,
      multiPvLines: [],
      depth: null,
      nps: null,
      hoveredRank: null,
      moveStack: [],
      lastMoveUci: null,
      isAnalyzing: false,
      _epoch: s._epoch + 1,
    }));
  },

  setTurn: (turn) => {
    const cur = get();
    if (cur.turn === turn) return;
    let board: Uint8Array;
    try {
      board = parseFen(cur.fen).board;
    } catch {
      return;
    }
    const nextFen = serializeBoardToFen(board, turn);
    const validation = validateCustomBoard(board, turn);
    const nextEpoch = cur._epoch + 1;
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set({
      turn,
      fen: nextFen,
      validation,
      multiPvLines: [],
      depth: null,
      nps: null,
      hoveredRank: null,
      moveStack: [],
      lastMoveUci: null,
      isAnalyzing: false,
      _epoch: nextEpoch,
    });
    if (cur.mode === 'analyze' && validation.valid) {
      executeMultiPv(nextEpoch, nextFen, set, get);
    }
  },

  loadFenInput: (raw) => {
    const res = validateCustomFen(raw);
    if (!res.normalizedFen) return false;
    const nextTurn: Color = res.normalizedFen.includes(' b ') ? Color.BLACK : Color.RED;
    const nextEpoch = get()._epoch + 1;
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set({
      fen: res.normalizedFen,
      turn: nextTurn,
      validation: res,
      mode: res.valid ? get().mode : 'edit',
      multiPvLines: [],
      depth: null,
      nps: null,
      hoveredRank: null,
      moveStack: [],
      lastMoveUci: null,
      isAnalyzing: false,
      _epoch: nextEpoch,
    });
    if (get().mode === 'analyze' && res.valid) {
      executeMultiPv(nextEpoch, res.normalizedFen, set, get);
    }
    return true;
  },

  resetStartingBoard: () => {
    const nextEpoch = get()._epoch + 1;
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set({
      fen: STARTING_FEN,
      turn: Color.RED,
      validation: validateCustomFen(STARTING_FEN),
      multiPvLines: [],
      depth: null,
      nps: null,
      hoveredRank: null,
      moveStack: [],
      lastMoveUci: null,
      isAnalyzing: false,
      _epoch: nextEpoch,
    });
    if (get().mode === 'analyze') {
      executeMultiPv(nextEpoch, STARTING_FEN, set, get);
    }
  },

  clearToKingsOnly: () => {
    const cur = get();
    const emptyFen = createKingsOnlyFen(cur.turn);
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set((s) => ({
      fen: emptyFen,
      validation: validateCustomFen(emptyFen),
      mode: 'edit',
      multiPvLines: [],
      depth: null,
      nps: null,
      hoveredRank: null,
      moveStack: [],
      lastMoveUci: null,
      isAnalyzing: false,
      _epoch: s._epoch + 1,
    }));
  },

  makeSandboxMove: (uci) => {
    const cur = get();
    if (!cur.validation.valid) return;
    const gm = new GameManager(cur.fen);
    const res = gm.makeMove(uci);
    if (!res.success || !res.fen) return;

    useUiStore.getState().clearAllHighlights();
    if (res.isCheck) playCheck();
    else if (res.captured !== undefined) playCapture();
    else playPiecePlace();

    const nextTurn = gm.getTurn();
    const nextEpoch = cur._epoch + 1;
    engineClient.resetWorker();
    set({
      fen: res.fen,
      turn: nextTurn,
      validation: validateCustomFen(res.fen),
      moveStack: [...cur.moveStack, { fen: cur.fen, uci }],
      lastMoveUci: uci,
      multiPvLines: [],
      hoveredRank: null,
      _epoch: nextEpoch,
    });
    if (cur.mode === 'analyze') {
      executeMultiPv(nextEpoch, res.fen, set, get);
    }
  },

  undoSandboxMove: () => {
    const cur = get();
    if (cur.moveStack.length === 0) return;
    const prev = cur.moveStack[cur.moveStack.length - 1]!;
    const remaining = cur.moveStack.slice(0, -1);
    const nextTurn: Color = prev.fen.includes(' b ') ? Color.BLACK : Color.RED;
    const nextEpoch = cur._epoch + 1;
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set({
      fen: prev.fen,
      turn: nextTurn,
      validation: validateCustomFen(prev.fen),
      moveStack: remaining,
      lastMoveUci: remaining.length > 0 ? remaining[remaining.length - 1]!.uci : null,
      multiPvLines: [],
      hoveredRank: null,
      _epoch: nextEpoch,
    });
    if (cur.mode === 'analyze') {
      executeMultiPv(nextEpoch, prev.fen, set, get);
    }
  },

  runMultiPvAnalysis: () => {
    const cur = get();
    if (!cur.validation.valid) return;
    const nextEpoch = cur._epoch + 1;
    engineClient.resetWorker();
    set({ _epoch: nextEpoch });
    executeMultiPv(nextEpoch, cur.fen, set, get);
  },

  setHoveredRank: (rank) => set({ hoveredRank: rank }),

  toggleFlip: () => set((s) => ({ flipped: !s.flipped })),
}));

// Expose a helper to pre-warm Pikafish NNUE explicitly from Sandbox
export async function loadPikafishForSandbox(): Promise<void> {
  await pikafishClient.ensureReady();
}
