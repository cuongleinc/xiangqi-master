import { create } from 'zustand';
import {
  GameManager,
  classifyMove,
  calculateAccuracyFromClassifications,
} from '@repo/xiangqi-core';
import {
  Color,
  STARTING_FEN,
  DEFAULT_THRESHOLDS,
  DEFAULT_HINTS_PER_GAME,
  FILE_MAP,
  MoveClassification,
} from '@repo/shared';
import type { Difficulty, GameStatus } from '@repo/shared';
import { engineClient, isPremiumDifficulty } from '../engine/engine-client';
import { pikafishClient } from '../engine/pikafish-client';
import { playCapture, playCheck, playGameOver, playPiecePlace } from '../lib/sound';
import { getOpeningById } from '../data/openings';
import {
  clearSavedGame,
  loadPracticeStats,
  loadSavedGame,
  recordGameOutcome,
  saveActiveGame,
  type PracticeStats,
  type SavedMoveRecord,
} from '../lib/storage';
import { useAnalysisStore } from './analysis.store';
import { useUiStore } from './ui.store';

export type MoveRecordData = SavedMoveRecord;

let activeManager: GameManager | null = null;

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `game-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function computePlayerAccuracy(
  moves: MoveRecordData[],
  playerColor: Color,
): number | null {
  const counts: Record<MoveClassification, number> = {
    [MoveClassification.BEST]: 0,
    [MoveClassification.EXCELLENT]: 0,
    [MoveClassification.GOOD]: 0,
    [MoveClassification.INACCURACY]: 0,
    [MoveClassification.MISTAKE]: 0,
    [MoveClassification.BLUNDER]: 0,
  };
  let total = 0;

  for (let i = 0; i < moves.length; i++) {
    const isRedMove = i % 2 === 0;
    const isPlayerMove =
      (playerColor === Color.RED && isRedMove) ||
      (playerColor === Color.BLACK && !isRedMove);
    if (!isPlayerMove) continue;

    const cls = moves[i]?.classification as MoveClassification | undefined;
    if (cls && cls in counts) {
      counts[cls]++;
      total++;
    }
  }

  if (total === 0) return null;
  return calculateAccuracyFromClassifications(counts, total);
}

interface GameStoreState {
  gameId: string | null;
  fen: string | null;
  turn: Color;
  playerColor: Color;
  difficulty: Difficulty;
  status: GameStatus;
  resultReason: string | null;
  moveCount: number;
  hintsRemaining: number;
  isAiThinking: boolean;
  moves: MoveRecordData[];
  lastMoveUci: string | null;
  viewMoveIndex: number | null;
  error: string | null;
  _epoch: number;
  stats: PracticeStats;
  hasSavedGame: boolean;
  justBeatNewLevel: boolean;

  startNewGame: (
    difficulty: Difficulty,
    playerColor: Color,
    openingId?: string,
    maxPlies?: number,
    customFen?: string,
  ) => void;
  resumeSavedGame: () => void;
  makePlayerMove: (uci: string) => boolean;
  requestHint: () => Promise<{ from: [number, number]; to: [number, number]; uci: string } | null>;
  undoMove: () => void;
  resign: () => void;
  setViewMoveIndex: (idx: number | null) => void;
  returnToLobby: () => void;
  setError: (error: string | null) => void;
}

function persistSnapshot(state: GameStoreState) {
  if (!state.gameId || !state.fen || state.status !== 'playing') return;
  saveActiveGame({
    gameId: state.gameId,
    fen: state.fen,
    playerColor: state.playerColor,
    difficulty: state.difficulty,
    hintsRemaining: state.hintsRemaining,
    moves: state.moves,
    lastMoveUci: state.lastMoveUci,
    savedAt: new Date().toISOString(),
  });
}

function finalizeGameStats(
  set: (partial: Partial<GameStoreState>) => void,
  get: () => GameStoreState,
  finalStatus: GameStatus,
  finalMoves: MoveRecordData[],
) {
  const { playerColor, difficulty, stats } = get();
  const prevWins = stats.byLevel[difficulty]?.wins || 0;
  let outcome: 'win' | 'loss' | 'draw' = 'draw';
  if (finalStatus === 'red_wins') {
    outcome = playerColor === Color.RED ? 'win' : 'loss';
  } else if (finalStatus === 'black_wins') {
    outcome = playerColor === Color.BLACK ? 'win' : 'loss';
  }
  const acc = computePlayerAccuracy(finalMoves, playerColor);
  const nextStats = recordGameOutcome(stats, difficulty, outcome, acc);
  clearSavedGame();
  set({
    stats: nextStats,
    hasSavedGame: false,
    justBeatNewLevel: outcome === 'win' && prevWins === 0,
  });
}

function classifyMoveAsync(
  epoch: number,
  moveIdx: number,
  fenBefore: string,
  fenAfter: string,
  moverColor: Color,
  prevRedScore: number | null,
  prevBestMove: string | null,
  preferPikafish: boolean,
  set: (fn: (s: GameStoreState) => Partial<GameStoreState>) => void,
  get: () => GameStoreState,
) {
  const run = async () => {
    let scoreBeforeRed = prevRedScore;
    let bestBefore = prevBestMove;
    if (scoreBeforeRed === null) {
      const resBefore = await engineClient.evaluatePosition(fenBefore, 180, preferPikafish);
      if (get()._epoch !== epoch) return;
      scoreBeforeRed = resBefore.scoreRedCp;
      bestBefore = bestBefore || resBefore.bestMove;
    }

    const resAfter = await engineClient.evaluatePosition(fenAfter, 280, preferPikafish);
    if (get()._epoch !== epoch) return;
    const scoreAfterRed = resAfter.scoreRedCp;

    // Update live eval bar with latest engine reading only if no newer move has been played
    if (get().moves.length === moveIdx + 1) {
      useAnalysisStore.getState().setFromSearch({
        scoreRedCp: scoreAfterRed,
        bestMove: resAfter.bestMove,
        depth: resAfter.depth,
        nodes: resAfter.nodes,
        nps: resAfter.nps,
        pv: resAfter.pv,
        engineSource: resAfter.engineSource,
      });
    }

    // Convert Red-centric scores to classifyMove's expected perspectives
    const evalBeforeMover = moverColor === Color.RED ? scoreBeforeRed : -scoreBeforeRed;
    const evalAfterOpponent = moverColor === Color.RED ? -scoreAfterRed : scoreAfterRed;
    const cls = classifyMove(evalAfterOpponent, evalBeforeMover, moverColor, DEFAULT_THRESHOLDS);

    useAnalysisStore.getState().setClassification(cls);

    set((state) => {
      if (state._epoch !== epoch || !state.moves[moveIdx]) return {};
      const updated = [...state.moves];
      updated[moveIdx] = {
        ...updated[moveIdx]!,
        evaluationBefore: scoreBeforeRed ?? undefined,
        evaluationAfter: scoreAfterRed,
        bestMoveBefore: bestBefore ?? undefined,
        classification: cls,
      };
      const nextState = { ...state, moves: updated };
      if (state.status === 'playing') {
        persistSnapshot(nextState);
      }
      return { moves: updated };
    });
  };

  run().catch(() => {});
}

function triggerAiTurn(
  set: (partial: Partial<GameStoreState> | ((s: GameStoreState) => Partial<GameStoreState>)) => void,
  get: () => GameStoreState,
) {
  const { gameId, fen, difficulty, status, _epoch } = get();
  if (!gameId || !fen || status !== 'playing' || !activeManager) return;

  const myEpoch = _epoch;
  const historyFens = activeManager.getMoveHistory().map((m) => m.fen);
  set({ isAiThinking: true, error: null });

  const prevRedScore = useAnalysisStore.getState().scoreRedCp;
  const prevBestMove = useAnalysisStore.getState().bestMove;

  engineClient
    .getAiMove(fen, difficulty, historyFens)
    .then((res) => {
      const cur = get();
      if (cur._epoch !== myEpoch || cur.status !== 'playing' || !activeManager) {
        return;
      }

      const uci = res.bestMove;
      if (!uci) {
        set({ isAiThinking: false });
        return;
      }

      const fenBefore = cur.fen!;
      const moverColor = cur.turn;
      const moveResult = activeManager.makeMove(uci);
      if (!moveResult.success || !moveResult.fen) {
        set({ isAiThinking: false, error: moveResult.error || 'AI failed to find legal move' });
        return;
      }

      const fenAfter = moveResult.fen;
      const nextTurn = activeManager.getTurn();
      const isCapture = moveResult.captured !== undefined;
      const isCheck = Boolean(moveResult.isCheck);
      const nextStatus = (moveResult.gameResult as GameStatus) || 'playing';
      const resultReason = activeManager.getState().result || (nextStatus !== 'playing' ? 'perpetual_check' : null);

      if (nextStatus !== 'playing') playGameOver();
      else if (isCheck) playCheck();
      else if (isCapture) playCapture();
      else playPiecePlace();

      const newMove: MoveRecordData = {
        moveNumber: cur.moves.length + 1,
        uci,
        fenBefore,
        fenAfter,
        isCheck,
        isCapture,
        capturedPiece: moveResult.captured,
      };
      const nextMoves = [...cur.moves, newMove];

      // Immediately update analysis bar from AI's search score (unless book move)
      if (!res.fromBook) {
        useAnalysisStore.getState().setFromSearch({
          scoreRedCp: res.scoreRedCp,
          bestMove: null,
          depth: res.depth,
          nodes: res.nodes,
          nps: res.nps,
          pv: res.pv,
          engineSource: res.engineSource,
        });
      }

      set({
        fen: fenAfter,
        turn: nextTurn,
        status: nextStatus,
        resultReason,
        moveCount: nextMoves.length,
        isAiThinking: false,
        moves: nextMoves,
        lastMoveUci: uci,
        viewMoveIndex: null,
      });

      if (nextStatus !== 'playing') {
        finalizeGameStats(set, get, nextStatus, nextMoves);
      } else {
        persistSnapshot(get());
        classifyMoveAsync(
          myEpoch,
          nextMoves.length - 1,
          fenBefore,
          fenAfter,
          moverColor,
          prevRedScore,
          prevBestMove,
          isPremiumDifficulty(cur.difficulty),
          set,
          get,
        );
      }
    })
    .catch((err) => {
      if (get()._epoch !== myEpoch) return;
      if ((err as Error).message !== 'Cancelled') {
        set({ isAiThinking: false, error: (err as Error).message });
      }
    });
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  gameId: null,
  fen: null,
  turn: Color.RED,
  playerColor: Color.RED,
  difficulty: 'club',
  status: 'playing',
  resultReason: null,
  moveCount: 0,
  hintsRemaining: DEFAULT_HINTS_PER_GAME,
  isAiThinking: false,
  moves: [],
  lastMoveUci: null,
  viewMoveIndex: null,
  error: null,
  _epoch: 0,
  stats: loadPracticeStats(),
  hasSavedGame: Boolean(loadSavedGame()),
  justBeatNewLevel: false,

  startNewGame: (difficulty, playerColor, openingId, maxPlies, customFen) => {
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    useAnalysisStore.getState().clear();

    const baseFen = !openingId && customFen ? customFen : STARTING_FEN;
    activeManager = new GameManager(baseFen);
    const initialMoves: MoveRecordData[] = [];
    if (openingId) {
      const opening = getOpeningById(openingId);
      if (opening) {
        const line =
          maxPlies !== undefined
            ? opening.canonicalMoves.slice(0, maxPlies)
            : opening.canonicalMoves;
        for (const uci of line) {
          const fenBefore = activeManager.getFen();
          const res = activeManager.makeMove(uci);
          if (!res.success || !res.fen) break;
          initialMoves.push({
            moveNumber: initialMoves.length + 1,
            uci,
            fenBefore,
            fenAfter: res.fen,
            isCheck: Boolean(res.isCheck),
            isCapture: res.captured !== undefined,
            capturedPiece: res.captured,
          });
        }
      }
    }

    const nextEpoch = get()._epoch + 1;
    const gameId = generateId();
    const currentTurn = activeManager.getTurn();
    const currentFen = activeManager.getFen();
    const lastUci =
      initialMoves.length > 0 ? initialMoves[initialMoves.length - 1]!.uci : null;

    const initialState: Partial<GameStoreState> = {
      gameId,
      fen: currentFen,
      turn: currentTurn,
      playerColor,
      difficulty,
      status: 'playing',
      resultReason: null,
      moveCount: initialMoves.length,
      hintsRemaining: DEFAULT_HINTS_PER_GAME,
      isAiThinking: false,
      moves: initialMoves,
      lastMoveUci: lastUci,
      viewMoveIndex: null,
      error: null,
      _epoch: nextEpoch,
      hasSavedGame: true,
      justBeatNewLevel: false,
    };

    set(initialState);
    persistSnapshot(get());

    // Pre-warm Pikafish WASM + R2 NNUE immediately when starting a Premium level
    if (isPremiumDifficulty(difficulty)) {
      pikafishClient.ensureReady().catch(() => {});
    }

    // If it's AI's turn to move first (e.g. player chose Black, or opening leaves AI to move), trigger AI
    if (currentTurn !== playerColor) {
      triggerAiTurn(set, get);
    } else if (initialMoves.length > 0) {
      useAnalysisStore
        .getState()
        .evaluatePosition(currentFen, isPremiumDifficulty(difficulty));
    }
  },

  resumeSavedGame: () => {
    const saved = loadSavedGame();
    if (!saved) return;

    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    useAnalysisStore.getState().clear();

    const manager = new GameManager(STARTING_FEN);
    for (const m of saved.moves) {
      const ok = manager.makeMove(m.uci);
      if (!ok.success) break;
    }
    activeManager = manager;

    const currentTurn = manager.getTurn();
    const nextEpoch = get()._epoch + 1;

    set({
      gameId: saved.gameId,
      fen: manager.getFen(),
      turn: currentTurn,
      playerColor: saved.playerColor,
      difficulty: saved.difficulty,
      status: 'playing',
      resultReason: null,
      moveCount: saved.moves.length,
      hintsRemaining: saved.hintsRemaining,
      isAiThinking: false,
      moves: saved.moves,
      lastMoveUci: saved.lastMoveUci,
      viewMoveIndex: null,
      error: null,
      _epoch: nextEpoch,
      hasSavedGame: true,
      justBeatNewLevel: false,
    });

    if (isPremiumDifficulty(saved.difficulty)) {
      pikafishClient.ensureReady().catch(() => {});
    }

    if (currentTurn !== saved.playerColor) {
      triggerAiTurn(set, get);
    } else {
      useAnalysisStore.getState().evaluatePosition(manager.getFen(), isPremiumDifficulty(saved.difficulty));
    }
  },

  makePlayerMove: (uci: string) => {
    const cur = get();
    if (
      !cur.gameId ||
      !cur.fen ||
      !activeManager ||
      cur.status !== 'playing' ||
      cur.isAiThinking ||
      cur.turn !== cur.playerColor ||
      cur.viewMoveIndex !== null
    ) {
      return false;
    }

    const fenBefore = cur.fen;
    const moverColor = cur.turn;
    const prevRedScore = useAnalysisStore.getState().scoreRedCp;
    const prevBestMove = useAnalysisStore.getState().bestMove;
    const res = activeManager.makeMove(uci);

    if (!res.success || !res.fen) {
      set({ error: res.error || 'Illegal move' });
      return false;
    }

    const fenAfter = res.fen;
    const nextTurn = activeManager.getTurn();
    const isCapture = res.captured !== undefined;
    const isCheck = Boolean(res.isCheck);
    const nextStatus = (res.gameResult as GameStatus) || 'playing';
    const resultReason = activeManager.getState().result || (nextStatus !== 'playing' ? 'perpetual_check' : null);

    if (nextStatus !== 'playing') playGameOver();
    else if (isCheck) playCheck();
    else if (isCapture) playCapture();
    else playPiecePlace();

    const newMove: MoveRecordData = {
      moveNumber: cur.moves.length + 1,
      uci,
      fenBefore,
      fenAfter,
      isCheck,
      isCapture,
      capturedPiece: res.captured,
    };

    const nextMoves = [...cur.moves, newMove];
    const myEpoch = cur._epoch;

    set({
      fen: fenAfter,
      turn: nextTurn,
      status: nextStatus,
      resultReason,
      moveCount: nextMoves.length,
      moves: nextMoves,
      lastMoveUci: uci,
      viewMoveIndex: null,
      error: null,
    });

    if (nextStatus !== 'playing') {
      finalizeGameStats(set, get, nextStatus, nextMoves);
      return true;
    }

    persistSnapshot(get());
    classifyMoveAsync(
      myEpoch,
      nextMoves.length - 1,
      fenBefore,
      fenAfter,
      moverColor,
      prevRedScore,
      prevBestMove,
      false,
      set,
      get,
    );

    // Launch AI response
    triggerAiTurn(set, get);
    return true;
  },

  requestHint: async () => {
    const cur = get();
    if (
      !cur.gameId ||
      !cur.fen ||
      cur.status !== 'playing' ||
      cur.isAiThinking ||
      cur.turn !== cur.playerColor ||
      cur.hintsRemaining <= 0
    ) {
      return null;
    }

    const myEpoch = cur._epoch;
    const res = await engineClient.getHint(cur.fen, isPremiumDifficulty(cur.difficulty));
    if (get()._epoch !== myEpoch || !res.bestMove) return null;

    const uci = res.bestMove;
    const fromFile = FILE_MAP[uci[0]!];
    const fromRank = parseInt(uci[1]!, 10);
    const toFile = FILE_MAP[uci[2]!];
    const toRank = parseInt(uci[3]!, 10);
    if (
      fromFile === undefined ||
      toFile === undefined ||
      isNaN(fromRank) ||
      isNaN(toRank)
    ) {
      return null;
    }

    set((s) => {
      const next = { hintsRemaining: Math.max(0, s.hintsRemaining - 1) };
      persistSnapshot({ ...s, ...next });
      return next;
    });

    return {
      from: [fromRank, fromFile],
      to: [toRank, toFile],
      uci,
    };
  },

  undoMove: () => {
    const cur = get();
    if (!cur.gameId || !activeManager || cur.moves.length === 0 || cur.status !== 'playing') {
      return;
    }

    // Cancel any running AI search
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();

    // If AI is currently thinking or it's AI's turn, undo 1 ply back to player.
    // If it's player's turn:
    //   - if player is Black and only 1 move was played (Red's opening), don't undo past AI's move 1 or undo 1 then re-trigger AI;
    //   - normally undo 2 plies (AI + player's previous move).
    let undoCount = cur.isAiThinking || cur.turn !== cur.playerColor ? 1 : 2;
    if (cur.playerColor === Color.BLACK && cur.moves.length === 1) {
      // Cannot undo Red's opening move when Black hasn't moved yet
      return;
    }
    undoCount = Math.min(undoCount, cur.moves.length);

    for (let i = 0; i < undoCount; i++) {
      activeManager.undoMove();
    }

    const nextMoves = cur.moves.slice(0, cur.moves.length - undoCount);
    const nextFen = activeManager.getFen();
    const nextTurn = activeManager.getTurn();
    const nextLastUci = nextMoves.length > 0 ? nextMoves[nextMoves.length - 1]!.uci : null;
    const nextEpoch = cur._epoch + 1;

    useAnalysisStore.getState().clear();
    useAnalysisStore.getState().evaluatePosition(nextFen, isPremiumDifficulty(cur.difficulty));

    set({
      fen: nextFen,
      turn: nextTurn,
      moveCount: nextMoves.length,
      moves: nextMoves,
      lastMoveUci: nextLastUci,
      isAiThinking: false,
      viewMoveIndex: null,
      error: null,
      _epoch: nextEpoch,
    });

    persistSnapshot(get());
  },

  resign: () => {
    const cur = get();
    if (!cur.gameId || cur.status !== 'playing') return;

    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    playGameOver();

    const finalStatus: GameStatus =
      cur.playerColor === Color.RED ? 'black_wins' : 'red_wins';

    set({
      status: finalStatus,
      resultReason: 'resign',
      isAiThinking: false,
      viewMoveIndex: null,
    });

    finalizeGameStats(set, get, finalStatus, cur.moves);
  },

  setViewMoveIndex: (idx) => {
    const cur = get();
    if (idx === null || idx >= cur.moves.length) {
      set({ viewMoveIndex: null });
      return;
    }
    set({ viewMoveIndex: Math.max(0, idx) });
    useUiStore.getState().clearSelection();
  },

  returnToLobby: () => {
    const cur = get();
    engineClient.resetWorker();
    useUiStore.getState().clearAllHighlights();
    useUiStore.getState().closeDialog();

    if (cur.status === 'playing' && cur.gameId) {
      persistSnapshot({ ...cur, isAiThinking: false });
    }

    set({
      gameId: null,
      isAiThinking: false,
      viewMoveIndex: null,
      hasSavedGame: Boolean(loadSavedGame()),
    });
  },

  setError: (error) => set({ error }),
}));
