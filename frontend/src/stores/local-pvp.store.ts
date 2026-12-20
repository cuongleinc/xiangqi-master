import { create } from 'zustand';
import { GameManager, classifyMove } from '@repo/xiangqi-core';
import { Color, DEFAULT_THRESHOLDS, STARTING_FEN } from '@repo/shared';
import type { MoveClassification } from '@repo/shared';
import { engineClient } from '../engine/engine-client';
import { pikafishClient } from '../engine/pikafish-client';
import { uciToCoords } from '../lib/notation';
import { playCapture, playCheck, playGameOver, playPiecePlace } from '../lib/sound';
import { useUiStore } from './ui.store';

export type TimeControlPreset = 'unlimited' | '5+0' | '10+5' | '15+10' | '30+0';

export const TIME_CONTROL_PRESETS: TimeControlPreset[] = [
  'unlimited',
  '5+0',
  '10+5',
  '15+10',
  '30+0',
];

export const TIME_CONTROL_CONFIG: Record<
  TimeControlPreset,
  { initialMs: number; incMs: number }
> = {
  unlimited: { initialMs: 0, incMs: 0 },
  '5+0': { initialMs: 5 * 60 * 1000, incMs: 0 },
  '10+5': { initialMs: 10 * 60 * 1000, incMs: 5 * 1000 },
  '15+10': { initialMs: 15 * 60 * 1000, incMs: 10 * 1000 },
  '30+0': { initialMs: 30 * 60 * 1000, incMs: 0 },
};

export interface LocalPvpMove {
  moveNumber: number;
  side: Color;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  isCheck: boolean;
  isCapture: boolean;
  capturedPiece?: number;
  evaluationBefore?: number;
  evaluationAfter?: number;
  bestMoveBefore?: string;
  classification?: MoveClassification;
}

export type LocalPvpStatus = 'playing' | 'red_wins' | 'black_wins' | 'draw';

let activePvpManager: GameManager | null = null;

interface LocalPvpState {
  isOpen: boolean;
  fen: string;
  turn: Color;
  status: LocalPvpStatus;
  resultReason: string | null;
  moves: LocalPvpMove[];
  lastMoveUci: string | null;
  timePreset: TimeControlPreset;
  redTimeMs: number;
  blackTimeMs: number;
  isClockPaused: boolean;
  tabletopRotate: boolean;
  flipped: boolean;
  redName: string;
  blackName: string;

  // Live Pikafish Coach state
  pikafishCoach: boolean;
  autoShowArrow: boolean;
  isAnalyzing: boolean;
  scoreRedCp: number | null;
  bestMove: string | null;
  pv: string[];
  depth: number | null;
  nps: number | null;
  engineSource: 'pikafish' | 'standard' | null;
  _epoch: number;

  setSetupConfig: (
    patch: Partial<
      Pick<
        LocalPvpState,
        'timePreset' | 'tabletopRotate' | 'redName' | 'blackName' | 'pikafishCoach' | 'autoShowArrow'
      >
    >,
  ) => void;
  startLocalPvp: (
    override?: Partial<
      Pick<
        LocalPvpState,
        'timePreset' | 'tabletopRotate' | 'redName' | 'blackName' | 'pikafishCoach' | 'autoShowArrow'
      >
    > & { customFen?: string },
  ) => void;
  closeLocalPvp: () => void;
  makeMove: (uci: string) => void;
  tickClock: (deltaMs: number) => void;
  togglePauseClock: () => void;
  toggleTabletopRotate: () => void;
  toggleFlip: () => void;
  togglePikafishCoach: () => void;
  toggleAutoShowArrow: () => void;
  undoMove: () => void;
  resignCurrent: () => void;
  agreeDraw: () => void;
  rematch: (swapSides?: boolean) => void;
}

interface AnalyzeParams {
  epoch: number;
  targetFen: string;
  moveIdx: number | null;
  moverColor: Color | null;
  prevRedScore: number | null;
  prevBestMove: string | null;
}

function analyzePvpPosition(
  params: AnalyzeParams,
  set: (partial: Partial<LocalPvpState> | ((s: LocalPvpState) => Partial<LocalPvpState>)) => void,
  get: () => LocalPvpState,
) {
  const { epoch, targetFen, moveIdx, moverColor, prevRedScore, prevBestMove } = params;
  set({ isAnalyzing: true });

  engineClient
    .evaluatePosition(targetFen, 450, true)
    .then((res) => {
      const cur = get();
      if (cur._epoch !== epoch || !cur.isOpen || !cur.pikafishCoach) return;

      const nextBest = res.bestMove || res.pv[0] || null;
      const scoreAfterRed = res.scoreRedCp;

      let updatedMoves = cur.moves;
      if (moveIdx !== null && moverColor !== null && cur.moves[moveIdx]) {
        const baseScoreRed = prevRedScore ?? 0;
        const evalBeforeMover = moverColor === Color.RED ? baseScoreRed : -baseScoreRed;
        const evalAfterOpponent = moverColor === Color.RED ? -scoreAfterRed : scoreAfterRed;
        const cls = classifyMove(
          evalAfterOpponent,
          evalBeforeMover,
          moverColor,
          DEFAULT_THRESHOLDS,
        );
        updatedMoves = [...cur.moves];
        updatedMoves[moveIdx] = {
          ...updatedMoves[moveIdx]!,
          evaluationBefore: baseScoreRed,
          evaluationAfter: scoreAfterRed,
          bestMoveBefore: prevBestMove ?? undefined,
          classification: cls,
        };
      }

      set({
        moves: updatedMoves,
        scoreRedCp: scoreAfterRed,
        bestMove: nextBest,
        pv: res.pv || [],
        depth: res.depth,
        nps: res.nps,
        engineSource: res.engineSource ?? 'standard',
        isAnalyzing: false,
      });

      if (
        cur.autoShowArrow &&
        cur.status === 'playing' &&
        nextBest &&
        !useUiStore.getState().selectedSquare
      ) {
        const coords = uciToCoords(nextBest);
        if (coords) {
          useUiStore.getState().showHint(coords.from, coords.to);
        }
      }
    })
    .catch((err) => {
      if (err instanceof Error && err.message === 'Cancelled') return;
      const cur = get();
      if (cur._epoch !== epoch) return;
      set({ isAnalyzing: false });
    });
}

export const useLocalPvpStore = create<LocalPvpState>((set, get) => ({
  isOpen: false,
  fen: STARTING_FEN,
  turn: Color.RED,
  status: 'playing',
  resultReason: null,
  moves: [],
  lastMoveUci: null,
  timePreset: '10+5',
  redTimeMs: TIME_CONTROL_CONFIG['10+5'].initialMs,
  blackTimeMs: TIME_CONTROL_CONFIG['10+5'].initialMs,
  isClockPaused: false,
  tabletopRotate: true,
  flipped: false,
  redName: '',
  blackName: '',

  pikafishCoach: true,
  autoShowArrow: true,
  isAnalyzing: false,
  scoreRedCp: 0,
  bestMove: null,
  pv: [],
  depth: null,
  nps: null,
  engineSource: null,
  _epoch: 0,

  setSetupConfig: (patch) => set(patch),

  startLocalPvp: (override) => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    const cur = get();
    const preset = override?.timePreset ?? cur.timePreset;
    const tabletopRotate = override?.tabletopRotate ?? cur.tabletopRotate;
    const redName = override?.redName ?? cur.redName;
    const blackName = override?.blackName ?? cur.blackName;
    const pikafishCoach = override?.pikafishCoach ?? cur.pikafishCoach;
    const autoShowArrow = override?.autoShowArrow ?? cur.autoShowArrow;
    const cfg = TIME_CONTROL_CONFIG[preset];
    const nextEpoch = cur._epoch + 1;

    const startFen = override?.customFen || STARTING_FEN;
    activePvpManager = new GameManager(startFen);
    const resolvedFen = activePvpManager.getFen();
    const resolvedTurn = activePvpManager.getTurn();
    set({
      isOpen: true,
      fen: resolvedFen,
      turn: resolvedTurn,
      status: 'playing',
      resultReason: null,
      moves: [],
      lastMoveUci: null,
      timePreset: preset,
      redTimeMs: cfg.initialMs,
      blackTimeMs: cfg.initialMs,
      isClockPaused: false,
      tabletopRotate,
      flipped: false,
      redName,
      blackName,
      pikafishCoach,
      autoShowArrow,
      isAnalyzing: false,
      scoreRedCp: 0,
      bestMove: null,
      pv: [],
      depth: null,
      nps: null,
      engineSource: null,
      _epoch: nextEpoch,
    });

    if (pikafishCoach) {
      pikafishClient.ensureReady().catch(() => {});
      analyzePvpPosition(
        {
          epoch: nextEpoch,
          targetFen: resolvedFen,
          moveIdx: null,
          moverColor: null,
          prevRedScore: 0,
          prevBestMove: null,
        },
        set,
        get,
      );
    }
  },

  closeLocalPvp: () => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set((s) => ({
      isOpen: false,
      isClockPaused: false,
      isAnalyzing: false,
      _epoch: s._epoch + 1,
    }));
  },

  makeMove: (uci) => {
    const cur = get();
    if (!activePvpManager || cur.status !== 'playing' || cur.isClockPaused) return;

    const fenBefore = cur.fen;
    const mover = cur.turn;
    const res = activePvpManager.makeMove(uci);
    if (!res.success || !res.fen) return;

    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    const isCapture = res.captured !== undefined;
    const isCheck = Boolean(res.isCheck);
    const nextStatus = (res.gameResult as LocalPvpStatus) || 'playing';
    const resultReason =
      nextStatus !== 'playing'
        ? activePvpManager.getState().result || 'checkmate'
        : null;

    if (nextStatus !== 'playing') playGameOver();
    else if (isCheck) playCheck();
    else if (isCapture) playCapture();
    else playPiecePlace();

    const cfg = TIME_CONTROL_CONFIG[cur.timePreset];
    const nextRedMs =
      cur.timePreset !== 'unlimited' && mover === Color.RED
        ? cur.redTimeMs + cfg.incMs
        : cur.redTimeMs;
    const nextBlackMs =
      cur.timePreset !== 'unlimited' && mover === Color.BLACK
        ? cur.blackTimeMs + cfg.incMs
        : cur.blackTimeMs;

    const prevRedScore = cur.scoreRedCp;
    const prevBestMove = cur.bestMove;
    const moveIdx = cur.moves.length;
    const nextEpoch = cur._epoch + 1;

    const record: LocalPvpMove = {
      moveNumber: moveIdx + 1,
      side: mover,
      uci,
      fenBefore,
      fenAfter: res.fen,
      isCheck,
      isCapture,
      capturedPiece: res.captured,
    };

    set({
      fen: res.fen,
      turn: activePvpManager.getTurn(),
      status: nextStatus,
      resultReason,
      moves: [...cur.moves, record],
      lastMoveUci: uci,
      redTimeMs: nextRedMs,
      blackTimeMs: nextBlackMs,
      bestMove: null,
      pv: [],
      isAnalyzing: nextStatus === 'playing' && cur.pikafishCoach,
      _epoch: nextEpoch,
    });

    if (cur.pikafishCoach && nextStatus === 'playing') {
      analyzePvpPosition(
        {
          epoch: nextEpoch,
          targetFen: res.fen,
          moveIdx,
          moverColor: mover,
          prevRedScore,
          prevBestMove,
        },
        set,
        get,
      );
    }
  },

  tickClock: (deltaMs) => {
    const cur = get();
    if (
      cur.status !== 'playing' ||
      cur.isClockPaused ||
      cur.timePreset === 'unlimited' ||
      cur.moves.length === 0
    ) {
      return;
    }

    if (cur.turn === Color.RED) {
      const next = Math.max(0, cur.redTimeMs - deltaMs);
      if (next <= 0) {
        engineClient.resetWorker();
        useUiStore.getState().clearHint();
        playGameOver();
        set((s) => ({
          redTimeMs: 0,
          status: 'black_wins',
          resultReason: 'timeout',
          isAnalyzing: false,
          _epoch: s._epoch + 1,
        }));
      } else {
        set({ redTimeMs: next });
      }
    } else {
      const next = Math.max(0, cur.blackTimeMs - deltaMs);
      if (next <= 0) {
        engineClient.resetWorker();
        useUiStore.getState().clearHint();
        playGameOver();
        set((s) => ({
          blackTimeMs: 0,
          status: 'red_wins',
          resultReason: 'timeout',
          isAnalyzing: false,
          _epoch: s._epoch + 1,
        }));
      } else {
        set({ blackTimeMs: next });
      }
    }
  },

  togglePauseClock: () => set((s) => ({ isClockPaused: !s.isClockPaused })),
  toggleTabletopRotate: () => set((s) => ({ tabletopRotate: !s.tabletopRotate })),
  toggleFlip: () => set((s) => ({ flipped: !s.flipped })),

  togglePikafishCoach: () => {
    const cur = get();
    const next = !cur.pikafishCoach;
    const nextEpoch = cur._epoch + 1;

    if (!next) {
      engineClient.resetWorker();
      useUiStore.getState().clearHint();
      set({
        pikafishCoach: false,
        isAnalyzing: false,
        _epoch: nextEpoch,
      });
      return;
    }

    set({ pikafishCoach: true, _epoch: nextEpoch });
    pikafishClient.ensureReady().catch(() => {});

    if (cur.isOpen && cur.status === 'playing') {
      analyzePvpPosition(
        {
          epoch: nextEpoch,
          targetFen: cur.fen,
          moveIdx: null,
          moverColor: null,
          prevRedScore: cur.scoreRedCp,
          prevBestMove: null,
        },
        set,
        get,
      );
    }
  },

  toggleAutoShowArrow: () => {
    const cur = get();
    const next = !cur.autoShowArrow;
    set({ autoShowArrow: next });

    if (!next) {
      useUiStore.getState().clearHint();
    } else if (cur.pikafishCoach && cur.status === 'playing' && cur.bestMove) {
      const coords = uciToCoords(cur.bestMove);
      if (coords) {
        useUiStore.getState().showHint(coords.from, coords.to);
      }
    }
  },

  undoMove: () => {
    const cur = get();
    if (cur.moves.length === 0) return;

    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    const remaining = cur.moves.slice(0, -1);
    const startFen = cur.moves[0]?.fenBefore || STARTING_FEN;
    const gm = new GameManager(startFen);
    for (const m of remaining) {
      const res = gm.makeMove(m.uci);
      if (!res.success) break;
    }
    activePvpManager = gm;
    const restoredFen = gm.getFen();
    const nextEpoch = cur._epoch + 1;

    set({
      fen: restoredFen,
      turn: gm.getTurn(),
      status: 'playing',
      resultReason: null,
      moves: remaining,
      lastMoveUci: remaining.length > 0 ? remaining[remaining.length - 1]!.uci : null,
      isClockPaused: false,
      bestMove: null,
      pv: [],
      isAnalyzing: cur.pikafishCoach,
      _epoch: nextEpoch,
    });

    if (cur.pikafishCoach) {
      analyzePvpPosition(
        {
          epoch: nextEpoch,
          targetFen: restoredFen,
          moveIdx: null,
          moverColor: null,
          prevRedScore: null,
          prevBestMove: null,
        },
        set,
        get,
      );
    }
  },

  resignCurrent: () => {
    const cur = get();
    if (cur.status !== 'playing') return;
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    playGameOver();
    set((s) => ({
      status: cur.turn === Color.RED ? 'black_wins' : 'red_wins',
      resultReason: 'resign',
      isAnalyzing: false,
      _epoch: s._epoch + 1,
    }));
  },

  agreeDraw: () => {
    const cur = get();
    if (cur.status !== 'playing') return;
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    playGameOver();
    set((s) => ({
      status: 'draw',
      resultReason: 'agreement',
      isAnalyzing: false,
      _epoch: s._epoch + 1,
    }));
  },

  rematch: (swapSides = false) => {
    const cur = get();
    get().startLocalPvp({
      redName: swapSides ? cur.blackName : cur.redName,
      blackName: swapSides ? cur.redName : cur.blackName,
    });
  },
}));
