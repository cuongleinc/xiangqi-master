import { create } from 'zustand';
import { GameManager, classifyMove } from '@repo/xiangqi-core';
import { Color, DEFAULT_THRESHOLDS, MoveClassification, STARTING_FEN } from '@repo/shared';
import { engineClient } from '../engine/engine-client';
import { pikafishClient } from '../engine/pikafish-client';
import { uciToCoords } from '../lib/notation';
import { playCapture, playCheck, playPiecePlace } from '../lib/sound';
import type { CriticalMistake, ReviewMove } from '../lib/game-review';
import { useGameStore } from './game.store';
import { useLocalPvpStore } from './local-pvp.store';
import { useUiStore } from './ui.store';

export type RetryStatus = 'idle' | 'playing' | 'evaluating' | 'solved' | 'wrong';

interface ReviewStoreState {
  isOpen: boolean;
  source: 'pvc' | 'pvp';
  redLabel: string;
  blackLabel: string;
  initialFen: string;
  playerColor: Color | null;
  flipped: boolean;
  moves: ReviewMove[];
  plyIndex: number;
  isBackfilling: boolean;
  backfillProgress: { done: number; total: number };
  _epoch: number;

  // Retry Mistake state
  retryMistake: CriticalMistake | null;
  retryStatus: RetryStatus;
  retryPlayedUci: string | null;
  retryLossCp: number | null;
  retryBoardFen: string | null;
  solvedMistakePlies: number[];
  retryHintShown: boolean;

  openReviewFromPvc: () => void;
  openReviewFromPvp: () => void;
  closeReview: () => void;
  setPlyIndex: (idx: number) => void;
  toggleFlip: () => void;
  startRetryMistake: (mistake: CriticalMistake) => void;
  exitRetryMistake: () => void;
  showRetryHint: () => void;
  retryCurrentAgain: () => void;
  submitRetryMove: (uci: string) => void;
}

function runMissingEvalBackfill(
  epoch: number,
  set: (partial: Partial<ReviewStoreState> | ((s: ReviewStoreState) => Partial<ReviewStoreState>)) => void,
  get: () => ReviewStoreState,
) {
  const initialMoves = get().moves;
  const todoIndices: number[] = [];
  for (let i = 0; i < initialMoves.length; i++) {
    const m = initialMoves[i]!;
    if (
      typeof m.evaluationAfter !== 'number' ||
      !Number.isFinite(m.evaluationAfter) ||
      !m.classification
    ) {
      todoIndices.push(i);
    }
  }

  if (todoIndices.length === 0) {
    set({ isBackfilling: false, backfillProgress: { done: 0, total: 0 } });
    return;
  }

  set({ isBackfilling: true, backfillProgress: { done: 0, total: todoIndices.length } });

  const preferPikafish = pikafishClient.isReady();

  const processAll = async () => {
    let lastScoreRed: number | null = null;
    let lastBestMove: string | null = null;
    let done = 0;

    for (let i = 0; i < get().moves.length; i++) {
      if (get()._epoch !== epoch || !get().isOpen) return;
      const cur = get().moves[i]!;

      const needsEval =
        typeof cur.evaluationAfter !== 'number' ||
        !Number.isFinite(cur.evaluationAfter) ||
        !cur.classification;

      if (!needsEval) {
        lastScoreRed = cur.evaluationAfter!;
        lastBestMove = null;
        continue;
      }

      let evalBeforeRed =
        typeof cur.evaluationBefore === 'number' && Number.isFinite(cur.evaluationBefore)
          ? cur.evaluationBefore
          : lastScoreRed;
      let bestBefore = cur.bestMoveBefore ?? lastBestMove;

      if (evalBeforeRed === null) {
        const resBefore = await engineClient.evaluatePosition(
          cur.fenBefore,
          150,
          preferPikafish,
        );
        if (get()._epoch !== epoch || !get().isOpen) return;
        evalBeforeRed = resBefore.scoreRedCp;
        bestBefore = bestBefore || resBefore.bestMove;
      }

      const resAfter = await engineClient.evaluatePosition(
        cur.fenAfter,
        150,
        preferPikafish,
      );
      if (get()._epoch !== epoch || !get().isOpen) return;

      const evalAfterRed = resAfter.scoreRedCp;
      const evalBeforeMover = cur.side === Color.RED ? evalBeforeRed : -evalBeforeRed;
      const evalAfterOpponent = cur.side === Color.RED ? -evalAfterRed : evalAfterRed;
      const cls = classifyMove(
        evalAfterOpponent,
        evalBeforeMover,
        cur.side,
        DEFAULT_THRESHOLDS,
      );

      done++;
      set((state) => {
        if (state._epoch !== epoch) return {};
        const nextMoves = [...state.moves];
        nextMoves[i] = {
          ...nextMoves[i]!,
          evaluationBefore: evalBeforeRed!,
          evaluationAfter: evalAfterRed,
          bestMoveBefore: bestBefore ?? undefined,
          classification: cls,
        };
        return {
          moves: nextMoves,
          backfillProgress: { done, total: todoIndices.length },
        };
      });

      lastScoreRed = evalAfterRed;
      lastBestMove = resAfter.bestMove;
    }

    if (get()._epoch === epoch) {
      set({ isBackfilling: false });
    }
  };

  processAll().catch(() => {
    if (get()._epoch === epoch) {
      set({ isBackfilling: false });
    }
  });
}

export const useReviewStore = create<ReviewStoreState>((set, get) => ({
  isOpen: false,
  source: 'pvc',
  redLabel: 'Red',
  blackLabel: 'Black',
  initialFen: STARTING_FEN,
  playerColor: Color.RED,
  flipped: false,
  moves: [],
  plyIndex: 0,
  isBackfilling: false,
  backfillProgress: { done: 0, total: 0 },
  _epoch: 0,

  retryMistake: null,
  retryStatus: 'idle',
  retryPlayedUci: null,
  retryLossCp: null,
  retryBoardFen: null,
  solvedMistakePlies: [],
  retryHintShown: false,

  openReviewFromPvc: () => {
    const g = useGameStore.getState();
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    const moves: ReviewMove[] = g.moves.map((m) => ({
      moveNumber: m.moveNumber,
      side: m.fenBefore.includes(' b ') ? Color.BLACK : Color.RED,
      uci: m.uci,
      fenBefore: m.fenBefore,
      fenAfter: m.fenAfter,
      evaluationBefore: m.evaluationBefore,
      evaluationAfter: m.evaluationAfter,
      bestMoveBefore: m.bestMoveBefore,
      classification: m.classification as MoveClassification | undefined,
      isCheck: m.isCheck,
      isCapture: m.isCapture,
      capturedPiece: m.capturedPiece,
    }));

    const nextEpoch = get()._epoch + 1;
    set({
      isOpen: true,
      source: 'pvc',
      redLabel: g.playerColor === Color.RED ? 'YOU' : 'AI',
      blackLabel: g.playerColor === Color.BLACK ? 'YOU' : 'AI',
      initialFen: moves[0]?.fenBefore ?? g.fen ?? STARTING_FEN,
      playerColor: g.playerColor,
      flipped: g.playerColor === Color.BLACK,
      moves,
      plyIndex: moves.length,
      isBackfilling: false,
      backfillProgress: { done: 0, total: 0 },
      retryMistake: null,
      retryStatus: 'idle',
      retryPlayedUci: null,
      retryLossCp: null,
      retryBoardFen: null,
      solvedMistakePlies: [],
      retryHintShown: false,
      _epoch: nextEpoch,
    });

    runMissingEvalBackfill(nextEpoch, set, get);
  },

  openReviewFromPvp: () => {
    const p = useLocalPvpStore.getState();
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    const moves: ReviewMove[] = p.moves.map((m) => ({
      moveNumber: m.moveNumber,
      side: m.side,
      uci: m.uci,
      fenBefore: m.fenBefore,
      fenAfter: m.fenAfter,
      evaluationBefore: m.evaluationBefore,
      evaluationAfter: m.evaluationAfter,
      bestMoveBefore: m.bestMoveBefore,
      classification: m.classification,
      isCheck: m.isCheck,
      isCapture: m.isCapture,
      capturedPiece: m.capturedPiece,
    }));

    const nextEpoch = get()._epoch + 1;
    set({
      isOpen: true,
      source: 'pvp',
      redLabel: p.redName || 'RED',
      blackLabel: p.blackName || 'BLACK',
      initialFen: moves[0]?.fenBefore ?? p.fen ?? STARTING_FEN,
      playerColor: null,
      flipped: false,
      moves,
      plyIndex: moves.length,
      isBackfilling: false,
      backfillProgress: { done: 0, total: 0 },
      retryMistake: null,
      retryStatus: 'idle',
      retryPlayedUci: null,
      retryLossCp: null,
      retryBoardFen: null,
      solvedMistakePlies: [],
      retryHintShown: false,
      _epoch: nextEpoch,
    });

    runMissingEvalBackfill(nextEpoch, set, get);
  },

  closeReview: () => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    set((s) => ({
      isOpen: false,
      isBackfilling: false,
      retryMistake: null,
      retryStatus: 'idle',
      retryBoardFen: null,
      retryPlayedUci: null,
      retryLossCp: null,
      retryHintShown: false,
      _epoch: s._epoch + 1,
    }));
  },

  setPlyIndex: (idx) => {
    const cur = get();
    const clamped = Math.max(0, Math.min(cur.moves.length, idx));
    useUiStore.getState().clearAllHighlights();
    set({
      plyIndex: clamped,
      retryMistake: null,
      retryStatus: 'idle',
      retryPlayedUci: null,
      retryLossCp: null,
      retryBoardFen: null,
      retryHintShown: false,
    });
  },

  toggleFlip: () => set((s) => ({ flipped: !s.flipped })),

  startRetryMistake: (mistake) => {
    useUiStore.getState().clearAllHighlights();
    set({
      plyIndex: mistake.plyIndex,
      flipped: mistake.side === Color.BLACK,
      retryMistake: mistake,
      retryStatus: 'playing',
      retryPlayedUci: null,
      retryLossCp: null,
      retryBoardFen: mistake.fenBefore,
      retryHintShown: false,
    });
  },

  exitRetryMistake: () => {
    useUiStore.getState().clearAllHighlights();
    set({
      retryMistake: null,
      retryStatus: 'idle',
      retryPlayedUci: null,
      retryLossCp: null,
      retryBoardFen: null,
      retryHintShown: false,
    });
  },

  retryCurrentAgain: () => {
    const cur = get();
    if (!cur.retryMistake) return;
    useUiStore.getState().clearAllHighlights();
    set({
      retryStatus: 'playing',
      retryPlayedUci: null,
      retryLossCp: null,
      retryBoardFen: cur.retryMistake.fenBefore,
      retryHintShown: false,
    });
  },

  showRetryHint: () => {
    const cur = get();
    const target = cur.retryMistake?.bestMoveUci;
    if (!target) return;
    const coords = uciToCoords(target);
    if (!coords) return;
    useUiStore.getState().showHint(coords.from, coords.to);
    set({ retryHintShown: true });
  },

  submitRetryMove: (uci) => {
    const cur = get();
    const mistake = cur.retryMistake;
    if (!mistake || cur.retryStatus !== 'playing') return;

    const gm = new GameManager(mistake.fenBefore);
    const res = gm.makeMove(uci);
    if (!res.success || !res.fen) return;

    useUiStore.getState().clearAllHighlights();
    if (res.isCheck) playCheck();
    else if (res.captured !== undefined) playCapture();
    else playPiecePlace();

    if (uci === mistake.playedUci) {
      set({
        retryStatus: 'wrong',
        retryPlayedUci: uci,
        retryLossCp: mistake.cpLoss,
        retryBoardFen: res.fen,
      });
      return;
    }

    if (mistake.bestMoveUci && uci === mistake.bestMoveUci) {
      set((s) => ({
        retryStatus: 'solved',
        retryPlayedUci: uci,
        retryLossCp: 0,
        retryBoardFen: res.fen,
        solvedMistakePlies: s.solvedMistakePlies.includes(mistake.plyIndex)
          ? s.solvedMistakePlies
          : [...s.solvedMistakePlies, mistake.plyIndex],
      }));
      return;
    }

    const myEpoch = cur._epoch;
    set({
      retryStatus: 'evaluating',
      retryPlayedUci: uci,
      retryLossCp: null,
      retryBoardFen: res.fen,
    });

    engineClient
      .evaluatePosition(res.fen, 260, pikafishClient.isReady())
      .then((evalRes) => {
        const latest = get();
        if (latest._epoch !== myEpoch || latest.retryMistake?.plyIndex !== mistake.plyIndex) {
          return;
        }
        const evalBeforeMover =
          mistake.side === Color.RED ? mistake.evalBeforeRedCp : -mistake.evalBeforeRedCp;
        const evalAfterMover =
          mistake.side === Color.RED ? evalRes.scoreRedCp : -evalRes.scoreRedCp;
        const moverLoss = Math.max(0, evalBeforeMover - evalAfterMover);
        const solved =
          moverLoss <= 85 || (mistake.cpLoss - moverLoss >= 100 && moverLoss <= 160);

        set((s) => ({
          retryStatus: solved ? 'solved' : 'wrong',
          retryLossCp: moverLoss,
          solvedMistakePlies:
            solved && !s.solvedMistakePlies.includes(mistake.plyIndex)
              ? [...s.solvedMistakePlies, mistake.plyIndex]
              : s.solvedMistakePlies,
        }));
      })
      .catch(() => {
        if (get()._epoch !== myEpoch) return;
        set({ retryStatus: 'wrong', retryLossCp: null });
      });
  },
}));
