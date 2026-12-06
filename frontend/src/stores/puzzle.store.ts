import { create } from 'zustand';
import { GameManager } from '@repo/xiangqi-core';
import { Color } from '@repo/shared';
import { XIANGQI_PUZZLES, getPuzzleById, type XiangqiPuzzle } from '../data/puzzles';
import { uciToCoords, uciToReadable, uciToVerbose } from '../lib/notation';
import { loadSolvedPuzzles, markPuzzleSolved } from '../lib/storage';
import { playCapture, playCheck, playGameOver, playPiecePlace } from '../lib/sound';
import { useUiStore } from './ui.store';

export interface PuzzleStepHistory {
  ply: number;
  side: Color;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  noteIndex: number;
}

export interface PuzzleWrongFeedback {
  uci: string;
  fenBefore: string;
}

interface PuzzleStoreState {
  isOpen: boolean;
  currentPuzzleId: string;
  fen: string;
  stepIndex: number;
  activeSolutionIdx: number;
  status: 'solving' | 'wrong' | 'solved';
  lastMoveUci: string | null;
  history: PuzzleStepHistory[];
  hintLevel: 0 | 1 | 2;
  wrongFeedback: PuzzleWrongFeedback | null;
  solvedIds: string[];
  isAutoReplying: boolean;
  _epoch: number;

  openPuzzleMode: (puzzleId?: string) => void;
  closePuzzleMode: () => void;
  selectPuzzle: (puzzleId: string) => void;
  tryMove: (uci: string) => void;
  requestHint: () => void;
  playSolution: () => void;
  resetPuzzle: () => void;
  nextPuzzle: () => void;
}

let replyTimer: ReturnType<typeof setTimeout> | null = null;
const solutionTimers: ReturnType<typeof setTimeout>[] = [];

function clearPendingTimers() {
  if (replyTimer) {
    clearTimeout(replyTimer);
    replyTimer = null;
  }
  while (solutionTimers.length > 0) {
    const t = solutionTimers.pop();
    if (t) clearTimeout(t);
  }
}

function getInitialPuzzle(): XiangqiPuzzle {
  return XIANGQI_PUZZLES[0]!;
}

export const usePuzzleStore = create<PuzzleStoreState>((set, get) => ({
  isOpen: false,
  currentPuzzleId: getInitialPuzzle().id,
  fen: getInitialPuzzle().fen,
  stepIndex: 0,
  activeSolutionIdx: 0,
  status: 'solving',
  lastMoveUci: null,
  history: [],
  hintLevel: 0,
  wrongFeedback: null,
  solvedIds: loadSolvedPuzzles(),
  isAutoReplying: false,
  _epoch: 0,

  openPuzzleMode: (puzzleId) => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();
    const solved = loadSolvedPuzzles();
    const targetId =
      puzzleId ||
      XIANGQI_PUZZLES.find((p) => !solved.includes(p.id))?.id ||
      getInitialPuzzle().id;
    const puzzle = getPuzzleById(targetId) || getInitialPuzzle();
    set((s) => ({
      isOpen: true,
      currentPuzzleId: puzzle.id,
      fen: puzzle.fen,
      stepIndex: 0,
      activeSolutionIdx: 0,
      status: 'solving',
      lastMoveUci: null,
      history: [],
      hintLevel: 0,
      wrongFeedback: null,
      solvedIds: solved,
      isAutoReplying: false,
      _epoch: s._epoch + 1,
    }));
  },

  closePuzzleMode: () => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();
    set((s) => ({
      isOpen: false,
      isAutoReplying: false,
      _epoch: s._epoch + 1,
    }));
  },

  selectPuzzle: (puzzleId) => {
    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();
    const puzzle = getPuzzleById(puzzleId) || getInitialPuzzle();
    set((s) => ({
      currentPuzzleId: puzzle.id,
      fen: puzzle.fen,
      stepIndex: 0,
      activeSolutionIdx: 0,
      status: 'solving',
      lastMoveUci: null,
      history: [],
      hintLevel: 0,
      wrongFeedback: null,
      isAutoReplying: false,
      _epoch: s._epoch + 1,
    }));
  },

  resetPuzzle: () => {
    get().selectPuzzle(get().currentPuzzleId);
  },

  nextPuzzle: () => {
    const idx = XIANGQI_PUZZLES.findIndex((p) => p.id === get().currentPuzzleId);
    const next = XIANGQI_PUZZLES[(idx + 1) % XIANGQI_PUZZLES.length] || getInitialPuzzle();
    get().selectPuzzle(next.id);
  },

  requestHint: () => {
    const { currentPuzzleId, stepIndex, activeSolutionIdx, hintLevel, status } = get();
    if (status === 'solved') return;
    const puzzle = getPuzzleById(currentPuzzleId);
    if (!puzzle) return;

    const nextLevel: 0 | 1 | 2 = hintLevel === 0 ? 1 : 2;
    if (nextLevel === 2) {
      const line = puzzle.solutions[activeSolutionIdx] || puzzle.solutions[0] || [];
      const uci = line[stepIndex];
      if (uci) {
        const coords = uciToCoords(uci);
        if (coords) {
          useUiStore.getState().showHint(coords.from, coords.to);
        }
      }
    }
    set({ hintLevel: nextLevel });
  },

  tryMove: (uci) => {
    const cur = get();
    if (cur.status === 'solved' || cur.isAutoReplying) return;
    const puzzle = getPuzzleById(cur.currentPuzzleId);
    if (!puzzle) return;

    const fenBefore = cur.fen;
    const gm = new GameManager(fenBefore);
    const res = gm.makeMove(uci);
    if (!res.success || !res.fen) return;

    const playedSoFar = cur.history.map((h) => h.uci);
    // Find any valid solution whose prefix matches playedSoFar and whose next move is uci
    const matchedSolIdx = puzzle.solutions.findIndex((sol) => {
      if (sol[cur.stepIndex] !== uci) return false;
      for (let i = 0; i < playedSoFar.length; i++) {
        if (sol[i] !== playedSoFar[i]) return false;
      }
      return true;
    });

    const isDirectCheckmate = res.gameResult === 'red_wins';

    if (matchedSolIdx === -1 && !isDirectCheckmate) {
      playPiecePlace();
      useUiStore.getState().clearSelection();
      set({
        status: 'wrong',
        wrongFeedback: { uci, fenBefore },
      });
      return;
    }

    const solIdx = matchedSolIdx !== -1 ? matchedSolIdx : cur.activeSolutionIdx;
    const solution = puzzle.solutions[solIdx] || puzzle.solutions[0] || [];
    const fenAfter = res.fen;
    const nextStepIdx = cur.stepIndex + 1;
    const newEntry: PuzzleStepHistory = {
      ply: nextStepIdx,
      side: Color.RED,
      uci,
      fenBefore,
      fenAfter,
      noteIndex: cur.stepIndex,
    };

    const nextHistory = [...cur.history, newEntry];
    useUiStore.getState().clearAllHighlights();

    if (isDirectCheckmate || nextStepIdx >= solution.length) {
      playGameOver();
      const updatedSolved = markPuzzleSolved(puzzle.id);
      set({
        fen: fenAfter,
        stepIndex: nextStepIdx,
        activeSolutionIdx: solIdx,
        status: 'solved',
        lastMoveUci: uci,
        history: nextHistory,
        hintLevel: 0,
        wrongFeedback: null,
        solvedIds: updatedSolved,
        isAutoReplying: false,
      });
      return;
    }

    if (res.isCheck) playCheck();
    else if (res.captured !== undefined) playCapture();
    else playPiecePlace();

    const myEpoch = cur._epoch;
    set({
      fen: fenAfter,
      stepIndex: nextStepIdx,
      activeSolutionIdx: solIdx,
      status: 'solving',
      lastMoveUci: uci,
      history: nextHistory,
      hintLevel: 0,
      wrongFeedback: null,
      isAutoReplying: true,
    });

    const replyUci = solution[nextStepIdx];
    if (!replyUci) return;

    replyTimer = setTimeout(() => {
      const latest = get();
      if (latest._epoch !== myEpoch) return;

      const replyGm = new GameManager(latest.fen);
      const replyRes = replyGm.makeMove(replyUci);
      if (!replyRes.success || !replyRes.fen) {
        set({ isAutoReplying: false });
        return;
      }

      if (replyRes.captured !== undefined) playCapture();
      else playPiecePlace();

      const replyEntry: PuzzleStepHistory = {
        ply: nextStepIdx + 1,
        side: Color.BLACK,
        uci: replyUci,
        fenBefore: latest.fen,
        fenAfter: replyRes.fen,
        noteIndex: nextStepIdx,
      };

      set({
        fen: replyRes.fen,
        stepIndex: nextStepIdx + 1,
        lastMoveUci: replyUci,
        history: [...latest.history, replyEntry],
        isAutoReplying: false,
      });
    }, 450);
  },

  playSolution: () => {
    const cur = get();
    const puzzle = getPuzzleById(cur.currentPuzzleId);
    if (!puzzle) return;

    clearPendingTimers();
    useUiStore.getState().clearAllHighlights();

    const myEpoch = cur._epoch + 1;
    set({
      fen: puzzle.fen,
      stepIndex: 0,
      activeSolutionIdx: 0,
      status: 'solving',
      lastMoveUci: null,
      history: [],
      hintLevel: 0,
      wrongFeedback: null,
      isAutoReplying: true,
      _epoch: myEpoch,
    });

    const solution = puzzle.solutions[0] || [];
    const gm = new GameManager(puzzle.fen);

    solution.forEach((uci, idx) => {
      const t = setTimeout(() => {
        const latest = get();
        if (latest._epoch !== myEpoch) return;

        const fenBefore = gm.getFen();
        const side = gm.getTurn();
        const res = gm.makeMove(uci);
        if (!res.success || !res.fen) return;

        const isLast = idx === solution.length - 1 || res.gameResult === 'red_wins';
        if (isLast) playGameOver();
        else if (res.isCheck) playCheck();
        else if (res.captured !== undefined) playCapture();
        else playPiecePlace();

        const entry: PuzzleStepHistory = {
          ply: idx + 1,
          side,
          uci,
          fenBefore,
          fenAfter: res.fen,
          noteIndex: idx,
        };

        set({
          fen: res.fen,
          stepIndex: idx + 1,
          lastMoveUci: uci,
          history: [...latest.history, entry],
          status: isLast ? 'solved' : 'solving',
          isAutoReplying: !isLast,
          solvedIds: isLast ? markPuzzleSolved(puzzle.id) : latest.solvedIds,
        });
      }, (idx + 1) * 650);
      solutionTimers.push(t);
    });
  },
}));

export function formatWrongMove(fb: PuzzleWrongFeedback, locale: string) {
  return {
    readable: uciToReadable(fb.uci, fb.fenBefore, locale),
    verbose: uciToVerbose(fb.uci, fb.fenBefore, locale),
  };
}
