import { create } from 'zustand';
import { GameManager } from '@repo/xiangqi-core';
import { Color, STARTING_FEN } from '@repo/shared';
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

  setSetupConfig: (
    patch: Partial<Pick<LocalPvpState, 'timePreset' | 'tabletopRotate' | 'redName' | 'blackName'>>,
  ) => void;
  startLocalPvp: (
    override?: Partial<
      Pick<LocalPvpState, 'timePreset' | 'tabletopRotate' | 'redName' | 'blackName'>
    >,
  ) => void;
  closeLocalPvp: () => void;
  makeMove: (uci: string) => void;
  tickClock: (deltaMs: number) => void;
  togglePauseClock: () => void;
  toggleTabletopRotate: () => void;
  toggleFlip: () => void;
  undoMove: () => void;
  resignCurrent: () => void;
  agreeDraw: () => void;
  rematch: (swapSides?: boolean) => void;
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

  setSetupConfig: (patch) => set(patch),

  startLocalPvp: (override) => {
    useUiStore.getState().clearAllHighlights();
    const cur = get();
    const preset = override?.timePreset ?? cur.timePreset;
    const tabletopRotate = override?.tabletopRotate ?? cur.tabletopRotate;
    const redName = override?.redName ?? cur.redName;
    const blackName = override?.blackName ?? cur.blackName;
    const cfg = TIME_CONTROL_CONFIG[preset];

    activePvpManager = new GameManager(STARTING_FEN);
    set({
      isOpen: true,
      fen: STARTING_FEN,
      turn: Color.RED,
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
    });
  },

  closeLocalPvp: () => {
    useUiStore.getState().clearAllHighlights();
    set({ isOpen: false, isClockPaused: false });
  },

  makeMove: (uci) => {
    const cur = get();
    if (!activePvpManager || cur.status !== 'playing' || cur.isClockPaused) return;

    const fenBefore = cur.fen;
    const mover = cur.turn;
    const res = activePvpManager.makeMove(uci);
    if (!res.success || !res.fen) return;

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

    const record: LocalPvpMove = {
      moveNumber: cur.moves.length + 1,
      side: mover,
      uci,
      fenBefore,
      fenAfter: res.fen,
      isCheck,
      isCapture,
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
    });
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
        playGameOver();
        set({ redTimeMs: 0, status: 'black_wins', resultReason: 'timeout' });
      } else {
        set({ redTimeMs: next });
      }
    } else {
      const next = Math.max(0, cur.blackTimeMs - deltaMs);
      if (next <= 0) {
        playGameOver();
        set({ blackTimeMs: 0, status: 'red_wins', resultReason: 'timeout' });
      } else {
        set({ blackTimeMs: next });
      }
    }
  },

  togglePauseClock: () => set((s) => ({ isClockPaused: !s.isClockPaused })),
  toggleTabletopRotate: () => set((s) => ({ tabletopRotate: !s.tabletopRotate })),
  toggleFlip: () => set((s) => ({ flipped: !s.flipped })),

  undoMove: () => {
    const cur = get();
    if (cur.moves.length === 0) return;

    useUiStore.getState().clearAllHighlights();
    const remaining = cur.moves.slice(0, -1);
    const gm = new GameManager(STARTING_FEN);
    for (const m of remaining) {
      const res = gm.makeMove(m.uci);
      if (!res.success) break;
    }
    activePvpManager = gm;

    set({
      fen: gm.getFen(),
      turn: gm.getTurn(),
      status: 'playing',
      resultReason: null,
      moves: remaining,
      lastMoveUci: remaining.length > 0 ? remaining[remaining.length - 1]!.uci : null,
      isClockPaused: false,
    });
  },

  resignCurrent: () => {
    const cur = get();
    if (cur.status !== 'playing') return;
    useUiStore.getState().clearAllHighlights();
    playGameOver();
    set({
      status: cur.turn === Color.RED ? 'black_wins' : 'red_wins',
      resultReason: 'resign',
    });
  },

  agreeDraw: () => {
    const cur = get();
    if (cur.status !== 'playing') return;
    useUiStore.getState().clearAllHighlights();
    playGameOver();
    set({
      status: 'draw',
      resultReason: 'agreement',
    });
  },

  rematch: (swapSides = false) => {
    const cur = get();
    get().startLocalPvp({
      redName: swapSides ? cur.blackName : cur.redName,
      blackName: swapSides ? cur.redName : cur.blackName,
    });
  },
}));
