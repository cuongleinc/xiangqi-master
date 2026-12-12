import { create } from 'zustand';
import { GameManager } from '@repo/xiangqi-core';
import { Color } from '@repo/shared';
import { XIANGQI_ENDGAMES, getEndgameById, type XiangqiEndgame } from '../data/endgames';
import { engineClient } from '../engine/engine-client';
import { pikafishClient } from '../engine/pikafish-client';
import { uciToCoords } from '../lib/notation';
import { loadClearedEndgames, markEndgameCleared } from '../lib/storage';
import { playCapture, playCheck, playGameOver, playPiecePlace } from '../lib/sound';
import { useUiStore } from './ui.store';

export type EndgameEngineMode = 'pikafish' | 'standard';

export interface EndgameMoveRecord {
  ply: number;
  side: Color;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  isCheck: boolean;
  isCapture: boolean;
}

let activeEndgameManager: GameManager | null = null;

interface EndgameStoreState {
  isOpen: boolean;
  currentEndgameId: string;
  engineMode: EndgameEngineMode;
  fen: string;
  turn: Color;
  status: 'playing' | 'won' | 'lost' | 'draw' | 'out_of_moves';
  resultReason: string | null;
  moves: EndgameMoveRecord[];
  lastMoveUci: string | null;
  isAiThinking: boolean;
  isHintLoading: boolean;
  hintLevel: 0 | 1 | 2;
  evalScoreRedCp: number | null;
  activeEngineSource: 'pikafish' | 'standard' | null;
  clearedIds: string[];
  _epoch: number;

  openEndgameMode: (endgameId?: string) => void;
  closeEndgameMode: () => void;
  selectEndgame: (endgameId: string) => void;
  setEngineMode: (mode: EndgameEngineMode) => void;
  makePlayerMove: (uci: string) => void;
  undoTurn: () => void;
  requestHint: () => Promise<void>;
  resetEndgame: () => void;
  nextEndgame: () => void;
}

function getDefaultEndgame(): XiangqiEndgame {
  return XIANGQI_ENDGAMES[0]!;
}

function triggerEndgameAiDefense(
  set: (partial: Partial<EndgameStoreState> | ((s: EndgameStoreState) => Partial<EndgameStoreState>)) => void,
  get: () => EndgameStoreState,
  epoch: number,
) {
  const cur = get();
  if (!activeEndgameManager || cur.status !== 'playing') return;

  const historyFens = cur.moves.map((m) => m.fenAfter);
  const aiDiff = cur.engineMode === 'pikafish' ? 'master' : 'club';
  set({ isAiThinking: true });

  engineClient
    .getAiMove(cur.fen, aiDiff, historyFens)
    .then((res) => {
      const latest = get();
      if (latest._epoch !== epoch || latest.status !== 'playing' || !activeEndgameManager) {
        return;
      }

      const uci = res.bestMove;
      if (!uci) {
        set({ isAiThinking: false });
        return;
      }

      const fenBefore = latest.fen;
      const moveRes = activeEndgameManager.makeMove(uci);
      if (!moveRes.success || !moveRes.fen) {
        set({ isAiThinking: false });
        return;
      }

      const isCapture = moveRes.captured !== undefined;
      const isCheck = Boolean(moveRes.isCheck);
      let nextStatus: EndgameStoreState['status'] = 'playing';
      let resultReason: string | null = null;
      if (moveRes.gameResult === 'black_wins') {
        nextStatus = 'lost';
        resultReason = activeEndgameManager.getState().result || 'checkmate';
        playGameOver();
      } else if (moveRes.gameResult === 'draw') {
        nextStatus = 'draw';
        resultReason = activeEndgameManager.getState().result || 'draw';
        playGameOver();
      } else if (isCheck) {
        playCheck();
      } else if (isCapture) {
        playCapture();
      } else {
        playPiecePlace();
      }

      const aiMove: EndgameMoveRecord = {
        ply: latest.moves.length + 1,
        side: Color.BLACK,
        uci,
        fenBefore,
        fenAfter: moveRes.fen,
        isCheck,
        isCapture,
      };

      set({
        fen: moveRes.fen,
        turn: activeEndgameManager.getTurn(),
        status: nextStatus,
        resultReason,
        moves: [...latest.moves, aiMove],
        lastMoveUci: uci,
        isAiThinking: false,
        evalScoreRedCp: res.scoreRedCp ?? latest.evalScoreRedCp,
        activeEngineSource: res.engineSource ?? null,
      });
    })
    .catch((err) => {
      if (err instanceof Error && err.message === 'Cancelled') return;
      const latest = get();
      if (latest._epoch !== epoch) return;
      set({ isAiThinking: false });
    });
}

export const useEndgameStore = create<EndgameStoreState>((set, get) => ({
  isOpen: false,
  currentEndgameId: getDefaultEndgame().id,
  engineMode: 'pikafish',
  fen: getDefaultEndgame().fen,
  turn: Color.RED,
  status: 'playing',
  resultReason: null,
  moves: [],
  lastMoveUci: null,
  isAiThinking: false,
  isHintLoading: false,
  hintLevel: 0,
  evalScoreRedCp: null,
  activeEngineSource: null,
  clearedIds: loadClearedEndgames(),
  _epoch: 0,

  openEndgameMode: (endgameId) => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    const cleared = loadClearedEndgames();
    const targetId =
      endgameId ||
      XIANGQI_ENDGAMES.find((e) => !cleared.includes(e.id))?.id ||
      getDefaultEndgame().id;
    const endgame = getEndgameById(targetId) || getDefaultEndgame();
    activeEndgameManager = new GameManager(endgame.fen);

    if (get().engineMode === 'pikafish') {
      pikafishClient.ensureReady().catch(() => {});
    }

    set((s) => ({
      isOpen: true,
      currentEndgameId: endgame.id,
      fen: endgame.fen,
      turn: Color.RED,
      status: 'playing',
      resultReason: null,
      moves: [],
      lastMoveUci: null,
      isAiThinking: false,
      isHintLoading: false,
      hintLevel: 0,
      evalScoreRedCp: null,
      activeEngineSource: null,
      clearedIds: cleared,
      _epoch: s._epoch + 1,
    }));
  },

  closeEndgameMode: () => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set((s) => ({
      isOpen: false,
      isAiThinking: false,
      isHintLoading: false,
      _epoch: s._epoch + 1,
    }));
  },

  selectEndgame: (endgameId) => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    const endgame = getEndgameById(endgameId) || getDefaultEndgame();
    activeEndgameManager = new GameManager(endgame.fen);

    if (get().engineMode === 'pikafish') {
      pikafishClient.ensureReady().catch(() => {});
    }

    set((s) => ({
      currentEndgameId: endgame.id,
      fen: endgame.fen,
      turn: Color.RED,
      status: 'playing',
      resultReason: null,
      moves: [],
      lastMoveUci: null,
      isAiThinking: false,
      isHintLoading: false,
      hintLevel: 0,
      evalScoreRedCp: null,
      activeEngineSource: null,
      _epoch: s._epoch + 1,
    }));
  },

  setEngineMode: (mode) => {
    if (mode === 'pikafish') {
      pikafishClient.ensureReady().catch(() => {});
    }
    set({ engineMode: mode });
  },

  makePlayerMove: (uci) => {
    const cur = get();
    if (
      !activeEndgameManager ||
      cur.status !== 'playing' ||
      cur.isAiThinking ||
      cur.turn !== Color.RED
    ) {
      return;
    }

    const endgame = getEndgameById(cur.currentEndgameId) || getDefaultEndgame();
    const fenBefore = cur.fen;
    const res = activeEndgameManager.makeMove(uci);
    if (!res.success || !res.fen) return;

    useUiStore.getState().clearAllHighlights();
    const isCapture = res.captured !== undefined;
    const isCheck = Boolean(res.isCheck);

    const redMove: EndgameMoveRecord = {
      ply: cur.moves.length + 1,
      side: Color.RED,
      uci,
      fenBefore,
      fenAfter: res.fen,
      isCheck,
      isCapture,
    };

    const nextMoves = [...cur.moves, redMove];
    const redMoveCount = nextMoves.filter((m) => m.side === Color.RED).length;

    if (res.gameResult === 'red_wins') {
      playGameOver();
      const updatedCleared = markEndgameCleared(endgame.id);
      set({
        fen: res.fen,
        turn: activeEndgameManager.getTurn(),
        status: 'won',
        resultReason: activeEndgameManager.getState().result || 'checkmate',
        moves: nextMoves,
        lastMoveUci: uci,
        hintLevel: 0,
        clearedIds: updatedCleared,
      });
      return;
    }

    if (res.gameResult === 'black_wins' || res.gameResult === 'draw') {
      playGameOver();
      set({
        fen: res.fen,
        turn: activeEndgameManager.getTurn(),
        status: res.gameResult === 'black_wins' ? 'lost' : 'draw',
        resultReason: activeEndgameManager.getState().result || res.gameResult,
        moves: nextMoves,
        lastMoveUci: uci,
        hintLevel: 0,
      });
      return;
    }

    if (redMoveCount >= endgame.targetMoves) {
      playGameOver();
      set({
        fen: res.fen,
        turn: activeEndgameManager.getTurn(),
        status: 'out_of_moves',
        resultReason: 'out_of_moves',
        moves: nextMoves,
        lastMoveUci: uci,
        hintLevel: 0,
      });
      return;
    }

    if (isCheck) playCheck();
    else if (isCapture) playCapture();
    else playPiecePlace();

    set({
      fen: res.fen,
      turn: activeEndgameManager.getTurn(),
      moves: nextMoves,
      lastMoveUci: uci,
      hintLevel: 0,
    });

    triggerEndgameAiDefense(set, get, cur._epoch);
  },

  undoTurn: () => {
    const cur = get();
    if (cur.moves.length === 0) return;

    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    const endgame = getEndgameById(cur.currentEndgameId) || getDefaultEndgame();
    const removeCount = cur.turn === Color.RED && cur.moves.length >= 2 ? 2 : 1;
    const remaining = cur.moves.slice(0, cur.moves.length - removeCount);

    const gm = new GameManager(endgame.fen);
    for (const m of remaining) {
      const r = gm.makeMove(m.uci);
      if (!r.success) break;
    }
    activeEndgameManager = gm;

    set((s) => ({
      fen: gm.getFen(),
      turn: gm.getTurn(),
      status: 'playing',
      resultReason: null,
      moves: remaining,
      lastMoveUci: remaining.length > 0 ? remaining[remaining.length - 1]!.uci : null,
      isAiThinking: false,
      isHintLoading: false,
      hintLevel: 0,
      _epoch: s._epoch + 1,
    }));
  },

  requestHint: async () => {
    const cur = get();
    if (
      cur.status !== 'playing' ||
      cur.isAiThinking ||
      cur.isHintLoading ||
      cur.turn !== Color.RED
    ) {
      return;
    }

    if (cur.hintLevel === 0) {
      set({ hintLevel: 1 });
      return;
    }

    const myEpoch = cur._epoch;
    set({ isHintLoading: true });
    try {
      const res = await engineClient.evaluatePosition(
        cur.fen,
        700,
        cur.engineMode === 'pikafish',
      );
      if (get()._epoch !== myEpoch) return;
      if (res.bestMove) {
        const coords = uciToCoords(res.bestMove);
        if (coords) {
          useUiStore.getState().showHint(coords.from, coords.to);
        }
      }
      set({
        isHintLoading: false,
        hintLevel: 2,
        evalScoreRedCp: res.scoreRedCp ?? get().evalScoreRedCp,
        activeEngineSource: res.engineSource ?? null,
      });
    } catch {
      if (get()._epoch !== myEpoch) return;
      set({ isHintLoading: false });
    }
  },

  resetEndgame: () => {
    get().selectEndgame(get().currentEndgameId);
  },

  nextEndgame: () => {
    const idx = XIANGQI_ENDGAMES.findIndex((e) => e.id === get().currentEndgameId);
    const next = XIANGQI_ENDGAMES[(idx + 1) % XIANGQI_ENDGAMES.length] || getDefaultEndgame();
    get().selectEndgame(next.id);
  },
}));
