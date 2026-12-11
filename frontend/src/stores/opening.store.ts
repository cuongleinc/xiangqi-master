import { create } from 'zustand';
import { GameManager } from '@repo/xiangqi-core';
import { Color, STARTING_FEN } from '@repo/shared';
import {
  XIANGQI_OPENINGS,
  getOpeningById,
  type OpeningEntry,
} from '../data/openings';
import { uciToCoords, uciToReadable, uciToVerbose } from '../lib/notation';
import { loadMasteredOpenings, markOpeningMastered } from '../lib/storage';
import { playCapture, playCheck, playGameOver, playPiecePlace } from '../lib/sound';
import { useUiStore } from './ui.store';

export type OpeningStudyMode = 'study' | 'drill';

export interface OpeningPlyFrame {
  ply: number;
  side: Color;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  isCapture: boolean;
  isCheck: boolean;
}

export interface OpeningWrongFeedback {
  uci: string;
  fenBefore: string;
}

interface OpeningStoreState {
  isOpen: boolean;
  currentOpeningId: string;
  studyMode: OpeningStudyMode;
  drillSide: Color;
  plyIndex: number;
  frames: OpeningPlyFrame[];
  fen: string;
  lastMoveUci: string | null;
  isAutoPlaying: boolean;
  isAutoReplying: boolean;
  drillStatus: 'ready' | 'wrong' | 'completed';
  hintLevel: 0 | 1 | 2;
  wrongFeedback: OpeningWrongFeedback | null;
  masteredIds: string[];
  _epoch: number;

  openOpeningStudy: (openingId?: string, mode?: OpeningStudyMode) => void;
  closeOpeningStudy: () => void;
  selectOpening: (openingId: string) => void;
  setStudyMode: (mode: OpeningStudyMode) => void;
  setDrillSide: (side: Color) => void;
  stepTo: (ply: number, withSound?: boolean) => void;
  stepStart: () => void;
  stepPrev: () => void;
  stepNext: () => void;
  stepEnd: () => void;
  toggleAutoPlay: () => void;
  tryDrillMove: (uci: string) => void;
  requestDrillHint: () => void;
  resetDrill: () => void;
  nextOpening: () => void;
}

let autoPlayTimer: ReturnType<typeof setTimeout> | null = null;
let replyTimer: ReturnType<typeof setTimeout> | null = null;

function clearPendingTimers() {
  if (autoPlayTimer) {
    clearTimeout(autoPlayTimer);
    autoPlayTimer = null;
  }
  if (replyTimer) {
    clearTimeout(replyTimer);
    replyTimer = null;
  }
}

function getDefaultOpening(): OpeningEntry {
  return XIANGQI_OPENINGS[0]!;
}

function buildFrames(moves: string[]): OpeningPlyFrame[] {
  const gm = new GameManager(STARTING_FEN);
  const frames: OpeningPlyFrame[] = [];
  for (let i = 0; i < moves.length; i++) {
    const uci = moves[i]!;
    const fenBefore = gm.getFen();
    const side = gm.getTurn();
    const res = gm.makeMove(uci);
    if (!res.success || !res.fen) break;
    frames.push({
      ply: i + 1,
      side,
      uci,
      fenBefore,
      fenAfter: res.fen,
      isCapture: res.captured !== undefined,
      isCheck: Boolean(res.isCheck),
    });
  }
  return frames;
}

function playFrameSfx(frame: OpeningPlyFrame) {
  if (frame.isCheck) playCheck();
  else if (frame.isCapture) playCapture();
  else playPiecePlace();
}

function scheduleOpponentBookReply(
  set: (partial: Partial<OpeningStoreState> | ((s: OpeningStoreState) => Partial<OpeningStoreState>)) => void,
  get: () => OpeningStoreState,
  epoch: number,
  targetPlyAfterPlayer: number,
) {
  const state = get();
  const nextFrame = state.frames[targetPlyAfterPlayer];
  if (!nextFrame) return;

  set({ isAutoReplying: true });
  replyTimer = setTimeout(() => {
    const latest = get();
    if (latest._epoch !== epoch || latest.studyMode !== 'drill') return;

    const frame = latest.frames[targetPlyAfterPlayer];
    if (!frame) {
      set({ isAutoReplying: false });
      return;
    }

    const nextPly = targetPlyAfterPlayer + 1;
    const isFinished = nextPly >= latest.frames.length;
    if (isFinished) {
      playGameOver();
    } else {
      playFrameSfx(frame);
    }

    const nextMastered = isFinished
      ? markOpeningMastered(latest.currentOpeningId)
      : latest.masteredIds;

    set({
      plyIndex: nextPly,
      fen: frame.fenAfter,
      lastMoveUci: frame.uci,
      isAutoReplying: false,
      drillStatus: isFinished ? 'completed' : 'ready',
      masteredIds: nextMastered,
      hintLevel: 0,
      wrongFeedback: null,
    });
  }, 460);
}

function scheduleAutoPlayTick(
  set: (partial: Partial<OpeningStoreState> | ((s: OpeningStoreState) => Partial<OpeningStoreState>)) => void,
  get: () => OpeningStoreState,
  epoch: number,
) {
  autoPlayTimer = setTimeout(() => {
    const cur = get();
    if (cur._epoch !== epoch || !cur.isAutoPlaying || cur.studyMode !== 'study') {
      return;
    }

    if (cur.plyIndex >= cur.frames.length) {
      set({ isAutoPlaying: false });
      return;
    }

    const nextPly = cur.plyIndex + 1;
    const frame = cur.frames[nextPly - 1]!;
    playFrameSfx(frame);
    const reachedEnd = nextPly >= cur.frames.length;

    set({
      plyIndex: nextPly,
      fen: frame.fenAfter,
      lastMoveUci: frame.uci,
      isAutoPlaying: !reachedEnd,
    });

    if (!reachedEnd) {
      scheduleAutoPlayTick(set, get, epoch);
    }
  }, 1350);
}

export const useOpeningStore = create<OpeningStoreState>((set, get) => ({
  isOpen: false,
  currentOpeningId: getDefaultOpening().id,
  studyMode: 'study',
  drillSide: Color.RED,
  plyIndex: 0,
  frames: buildFrames(getDefaultOpening().canonicalMoves),
  fen: STARTING_FEN,
  lastMoveUci: null,
  isAutoPlaying: false,
  isAutoReplying: false,
  drillStatus: 'ready',
  hintLevel: 0,
  wrongFeedback: null,
  masteredIds: loadMasteredOpenings(),
  _epoch: 0,

  openOpeningStudy: (openingId, mode = 'study') => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();

    const mastered = loadMasteredOpenings();
    const targetId =
      openingId ||
      XIANGQI_OPENINGS.find((o) => !mastered.includes(o.id))?.id ||
      getDefaultOpening().id;
    const opening = getOpeningById(targetId) || getDefaultOpening();
    const frames = buildFrames(opening.canonicalMoves);
    const nextEpoch = get()._epoch + 1;

    set({
      isOpen: true,
      currentOpeningId: opening.id,
      studyMode: mode,
      plyIndex: 0,
      frames,
      fen: STARTING_FEN,
      lastMoveUci: null,
      isAutoPlaying: false,
      isAutoReplying: false,
      drillStatus: 'ready',
      hintLevel: 0,
      wrongFeedback: null,
      masteredIds: mastered,
      _epoch: nextEpoch,
    });

    if (mode === 'drill' && get().drillSide === Color.BLACK) {
      scheduleOpponentBookReply(set, get, nextEpoch, 0);
    }
  },

  closeOpeningStudy: () => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();
    set((s) => ({
      isOpen: false,
      isAutoPlaying: false,
      isAutoReplying: false,
      _epoch: s._epoch + 1,
    }));
  },

  selectOpening: (openingId) => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();

    const cur = get();
    const opening = getOpeningById(openingId) || getDefaultOpening();
    const frames = buildFrames(opening.canonicalMoves);
    const nextEpoch = cur._epoch + 1;

    set({
      currentOpeningId: opening.id,
      plyIndex: 0,
      frames,
      fen: STARTING_FEN,
      lastMoveUci: null,
      isAutoPlaying: false,
      isAutoReplying: false,
      drillStatus: 'ready',
      hintLevel: 0,
      wrongFeedback: null,
      _epoch: nextEpoch,
    });

    if (cur.studyMode === 'drill' && cur.drillSide === Color.BLACK) {
      scheduleOpponentBookReply(set, get, nextEpoch, 0);
    }
  },

  setStudyMode: (mode) => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();

    const cur = get();
    const nextEpoch = cur._epoch + 1;

    set({
      studyMode: mode,
      plyIndex: 0,
      fen: STARTING_FEN,
      lastMoveUci: null,
      isAutoPlaying: false,
      isAutoReplying: false,
      drillStatus: 'ready',
      hintLevel: 0,
      wrongFeedback: null,
      _epoch: nextEpoch,
    });

    if (mode === 'drill' && cur.drillSide === Color.BLACK) {
      scheduleOpponentBookReply(set, get, nextEpoch, 0);
    }
  },

  setDrillSide: (side) => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();

    const cur = get();
    const nextEpoch = cur._epoch + 1;

    set({
      drillSide: side,
      plyIndex: 0,
      fen: STARTING_FEN,
      lastMoveUci: null,
      isAutoPlaying: false,
      isAutoReplying: false,
      drillStatus: 'ready',
      hintLevel: 0,
      wrongFeedback: null,
      _epoch: nextEpoch,
    });

    if (cur.studyMode === 'drill' && side === Color.BLACK) {
      scheduleOpponentBookReply(set, get, nextEpoch, 0);
    }
  },

  stepTo: (ply, withSound = false) => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();

    const cur = get();
    const clamped = Math.max(0, Math.min(ply, cur.frames.length));
    const frame = clamped > 0 ? cur.frames[clamped - 1]! : null;
    if (withSound && frame) {
      playFrameSfx(frame);
    }

    set({
      plyIndex: clamped,
      fen: frame ? frame.fenAfter : STARTING_FEN,
      lastMoveUci: frame ? frame.uci : null,
      isAutoPlaying: false,
      _epoch: cur._epoch + 1,
    });
  },

  stepStart: () => get().stepTo(0, false),
  stepPrev: () => get().stepTo(get().plyIndex - 1, false),
  stepNext: () => get().stepTo(get().plyIndex + 1, true),
  stepEnd: () => get().stepTo(get().frames.length, false),

  toggleAutoPlay: () => {
    const cur = get();
    if (cur.studyMode !== 'study') return;

    if (cur.isAutoPlaying) {
      clearPendingTimers();
      set({ isAutoPlaying: false, _epoch: cur._epoch + 1 });
      return;
    }

    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();
    const nextEpoch = cur._epoch + 1;
    const atEnd = cur.plyIndex >= cur.frames.length;

    set({
      plyIndex: atEnd ? 0 : cur.plyIndex,
      fen: atEnd ? STARTING_FEN : cur.fen,
      lastMoveUci: atEnd ? null : cur.lastMoveUci,
      isAutoPlaying: true,
      _epoch: nextEpoch,
    });

    scheduleAutoPlayTick(set, get, nextEpoch);
  },

  tryDrillMove: (uci) => {
    const cur = get();
    if (cur.studyMode !== 'drill' || cur.drillStatus === 'completed' || cur.isAutoReplying) {
      return;
    }
    const expectedFrame = cur.frames[cur.plyIndex];
    if (!expectedFrame) return;

    const gm = new GameManager(cur.fen);
    const res = gm.makeMove(uci);
    if (!res.success || !res.fen) return;

    if (uci !== expectedFrame.uci) {
      playPiecePlace();
      useUiStore.getState().clearSelection();
      set({
        drillStatus: 'wrong',
        wrongFeedback: { uci, fenBefore: cur.fen },
      });
      return;
    }

    useUiStore.getState().clearAllHighlights();
    const nextPly = cur.plyIndex + 1;
    const isFinished = nextPly >= cur.frames.length;

    if (isFinished) {
      playGameOver();
      const updatedMastered = markOpeningMastered(cur.currentOpeningId);
      set({
        plyIndex: nextPly,
        fen: expectedFrame.fenAfter,
        lastMoveUci: expectedFrame.uci,
        drillStatus: 'completed',
        hintLevel: 0,
        wrongFeedback: null,
        isAutoReplying: false,
        masteredIds: updatedMastered,
      });
      return;
    }

    playFrameSfx(expectedFrame);
    set({
      plyIndex: nextPly,
      fen: expectedFrame.fenAfter,
      lastMoveUci: expectedFrame.uci,
      drillStatus: 'ready',
      hintLevel: 0,
      wrongFeedback: null,
    });

    scheduleOpponentBookReply(set, get, cur._epoch, nextPly);
  },

  requestDrillHint: () => {
    const cur = get();
    if (cur.studyMode !== 'drill' || cur.drillStatus === 'completed' || cur.isAutoReplying) {
      return;
    }
    const expectedFrame = cur.frames[cur.plyIndex];
    if (!expectedFrame) return;

    const nextLevel: 0 | 1 | 2 = cur.hintLevel === 0 ? 1 : 2;
    if (nextLevel === 2) {
      const coords = uciToCoords(expectedFrame.uci);
      if (coords) {
        useUiStore.getState().showHint(coords.from, coords.to);
      }
    }
    set({ hintLevel: nextLevel });
  },

  resetDrill: () => {
    const cur = get();
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();
    const nextEpoch = cur._epoch + 1;

    set({
      plyIndex: 0,
      fen: STARTING_FEN,
      lastMoveUci: null,
      isAutoReplying: false,
      drillStatus: 'ready',
      hintLevel: 0,
      wrongFeedback: null,
      _epoch: nextEpoch,
    });

    if (cur.drillSide === Color.BLACK) {
      scheduleOpponentBookReply(set, get, nextEpoch, 0);
    }
  },

  nextOpening: () => {
    const idx = XIANGQI_OPENINGS.findIndex((o) => o.id === get().currentOpeningId);
    const next = XIANGQI_OPENINGS[(idx + 1) % XIANGQI_OPENINGS.length] || getDefaultOpening();
    get().selectOpening(next.id);
  },
}));

export function formatOpeningWrongMove(fb: OpeningWrongFeedback, locale: string) {
  return {
    readable: uciToReadable(fb.uci, fb.fenBefore, locale),
    verbose: uciToVerbose(fb.uci, fb.fenBefore, locale),
  };
}
