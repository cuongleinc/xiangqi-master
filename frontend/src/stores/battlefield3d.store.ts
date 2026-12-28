import { create } from 'zustand';
import {
  GameManager,
  generateLegalMoves,
  getColor,
  getPiece,
  indexFromRowCol,
  isInCheck,
  parseFen,
} from '@repo/xiangqi-core';
import { Color, STARTING_FEN } from '@repo/shared';
import type { Difficulty, GameStatus } from '@repo/shared';
import { engineClient, isPremiumDifficulty } from '../engine/engine-client';
import { pikafishClient } from '../engine/pikafish-client';
import { uciToCoords } from '../lib/notation';
import {
  playCapture,
  playCheck,
  playCombatSkillSfx,
  playGameOver,
  playPieceLift,
  playPiecePlace,
} from '../lib/sound';
import {
  UNIT_SKILL_META,
  type CameraPreset,
  type CombatSequence3D,
  type FxEvent3D,
  type HintArrow3D,
  type LegalMoveTarget3D,
  type MoveEntry3D,
  type UnitSkillKind,
} from '../components/battlefield3d/types';

let active3dManager: GameManager | null = null;
let nextFxId = 1;
let nextCombatId = 1;

function unitTypeToSkill(atkType: number): UnitSkillKind {
  switch (atkType) {
    case 1: return 'king';
    case 2: return 'advisor';
    case 3: return 'elephant';
    case 4: return 'horse';
    case 5: return 'chariot';
    case 6: return 'cannon';
    default: return 'soldier';
  }
}

function buildCombatSequence(
  fenBefore: string,
  uci: string,
  capturedPiece?: number,
): CombatSequence3D | null {
  const coords = uciToCoords(uci);
  if (!coords) return null;
  let attackerCode = 0;
  let defenderCode = capturedPiece ?? 0;
  try {
    const { board } = parseFen(fenBefore);
    attackerCode = getPiece(board, indexFromRowCol(coords.from[0], coords.from[1]));
    if (!defenderCode) {
      defenderCode = getPiece(board, indexFromRowCol(coords.to[0], coords.to[1]));
    }
  } catch {
    return null;
  }
  if (!attackerCode || !defenderCode) return null;

  const attackerIsRed = attackerCode <= 7;
  const atkType = attackerIsRed ? attackerCode : attackerCode - 7;
  const skill = unitTypeToSkill(atkType);
  const meta = UNIT_SKILL_META[skill];

  return {
    id: nextCombatId++,
    attackerCode,
    defenderCode,
    attackerIsRed,
    fromRow: coords.from[0],
    fromCol: coords.from[1],
    toRow: coords.to[0],
    toCol: coords.to[1],
    skill,
    skillName: meta.nameVi,
    callout: meta.callout,
    accent: meta.accent,
    impactPct: meta.impactPct,
    startedAt: performance.now(),
    durationMs: meta.durationMs,
  };
}

function detectCheckedKing(fen: string): Color | null {
  try {
    const { board } = parseFen(fen);
    if (isInCheck(board, Color.RED)) return Color.RED;
    if (isInCheck(board, Color.BLACK)) return Color.BLACK;
    return null;
  } catch {
    return null;
  }
}

function findKingSquare(fen: string, side: Color): [number, number] | null {
  try {
    const { board } = parseFen(fen);
    const target = side === Color.RED ? 1 : 8;
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        if (getPiece(board, indexFromRowCol(r, c)) === target) {
          return [r, c];
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

function toUci(fromRow: number, fromCol: number, toRow: number, toCol: number): string {
  return `${String.fromCharCode(97 + fromCol)}${fromRow}${String.fromCharCode(97 + toCol)}${toRow}`;
}

interface Battlefield3dState {
  fen: string;
  turn: Color;
  playerColor: Color;
  difficulty: Difficulty;
  status: GameStatus;
  resultReason: string | null;
  isAiThinking: boolean;
  moves: MoveEntry3D[];
  lastMoveUci: string | null;
  selectedSquare: [number, number] | null;
  legalMoves: LegalMoveTarget3D[];
  hintArrow: HintArrow3D | null;
  scoreRedCp: number | null;
  checkedKingColor: Color | null;
  checkBannerText: string | null;
  cameraPreset: CameraPreset;
  cameraResetTick: number;
  flipped: boolean;
  fxEvents: FxEvent3D[];
  activeCombat: CombatSequence3D | null;
  shakeTick: number;
  _epoch: number;

  initMatch: (difficulty?: Difficulty, playerColor?: Color) => void;
  cleanup: () => void;
  selectOrMoveSquare: (row: number, col: number) => void;
  undoMove: () => void;
  requestHint: () => void;
  resign: () => void;
  setCameraPreset: (preset: CameraPreset) => void;
  resetCamera: () => void;
  toggleFlip: () => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setPlayerColor: (color: Color) => void;
}

function pushFx(
  existing: FxEvent3D[],
  items: Omit<FxEvent3D, 'id' | 'createdAt'>[],
): FxEvent3D[] {
  const now = performance.now();
  // Keep only recent FX events so array stays tiny
  const recent = existing.filter((e) => now - e.createdAt < 1200);
  const added = items.map((item) => ({
    ...item,
    id: nextFxId++,
    createdAt: now,
  }));
  return [...recent, ...added];
}

function triggerAiMove(
  set: (
    partial:
      | Partial<Battlefield3dState>
      | ((s: Battlefield3dState) => Partial<Battlefield3dState>),
  ) => void,
  get: () => Battlefield3dState,
) {
  const cur = get();
  if (!active3dManager || cur.status !== 'playing') return;

  const myEpoch = cur._epoch;
  const historyFens = active3dManager.getMoveHistory().map((m) => m.fen);
  set({ isAiThinking: true, hintArrow: null });

  engineClient
    .getAiMove(cur.fen, cur.difficulty, historyFens)
    .then((res) => {
      const latest = get();
      if (latest._epoch !== myEpoch || latest.status !== 'playing' || !active3dManager) {
        return;
      }
      const uci = res.bestMove;
      if (!uci) {
        set({ isAiThinking: false });
        return;
      }

      const fenBefore = latest.fen;
      const moveResult = active3dManager.makeMove(uci);
      if (!moveResult.success || !moveResult.fen) {
        set({ isAiThinking: false });
        return;
      }

      const fenAfter = moveResult.fen;
      const nextTurn = active3dManager.getTurn();
      const isCapture = moveResult.captured !== undefined;
      const isCheck = Boolean(moveResult.isCheck);
      const nextStatus = (moveResult.gameResult as GameStatus) || 'playing';
      const resultReason =
        active3dManager.getState().result ||
        (nextStatus !== 'playing' ? 'perpetual_check' : null);

      const combatSeq = isCapture
        ? buildCombatSequence(fenBefore, uci, moveResult.captured)
        : null;

      if (nextStatus !== 'playing') playGameOver();
      else if (combatSeq) playCombatSkillSfx(combatSeq.skill);
      else if (isCheck) playCheck();
      else if (isCapture) playCapture();
      else playPiecePlace();

      const coords = uciToCoords(uci);
      const fxItems: Omit<FxEvent3D, 'id' | 'createdAt'>[] = [];
      if (coords) {
        fxItems.push({
          kind: isCapture ? 'capture' : 'move',
          row: coords.to[0],
          col: coords.to[1],
          color: latest.turn,
        });
      }
      const checkedKing = nextStatus === 'playing' ? detectCheckedKing(fenAfter) : null;
      if (checkedKing) {
        const kSq = findKingSquare(fenAfter, checkedKing);
        if (kSq) {
          fxItems.push({ kind: 'check', row: kSq[0], col: kSq[1], color: checkedKing });
        }
      }

      const entry: MoveEntry3D = {
        moveNumber: latest.moves.length + 1,
        uci,
        fenBefore,
        fenAfter,
        isCheck,
        isCapture,
      };

      set((s) => ({
        fen: fenAfter,
        turn: nextTurn,
        status: nextStatus,
        resultReason,
        isAiThinking: false,
        moves: [...s.moves, entry],
        lastMoveUci: uci,
        selectedSquare: null,
        legalMoves: [],
        scoreRedCp: res.fromBook ? s.scoreRedCp : res.scoreRedCp,
        checkedKingColor: checkedKing,
        checkBannerText: isCheck ? 'CHIẾU TƯỚNG!' : null,
        fxEvents: pushFx(s.fxEvents, fxItems),
        activeCombat: combatSeq,
        shakeTick: combatSeq ? s.shakeTick : isCapture ? s.shakeTick + 1 : s.shakeTick,
      }));

      if (combatSeq) {
        const impactDelay = Math.round(combatSeq.durationMs * combatSeq.impactPct);
        window.setTimeout(() => {
          if (get()._epoch === myEpoch && get().activeCombat?.id === combatSeq.id) {
            set((s) => ({ shakeTick: s.shakeTick + 1 }));
          }
        }, impactDelay);
        window.setTimeout(() => {
          if (get()._epoch === myEpoch && get().activeCombat?.id === combatSeq.id) {
            set({ activeCombat: null });
          }
        }, combatSeq.durationMs + 80);
      }

      if (isCheck) {
        window.setTimeout(() => {
          if (get()._epoch === myEpoch && get().checkBannerText) {
            set({ checkBannerText: null });
          }
        }, 1800);
      }
    })
    .catch((err) => {
      if (get()._epoch !== myEpoch) return;
      if (err instanceof Error && err.message === 'Cancelled') return;
      set({ isAiThinking: false });
    });
}

export const useBattlefield3dStore = create<Battlefield3dState>((set, get) => ({
  fen: STARTING_FEN,
  turn: Color.RED,
  playerColor: Color.RED,
  difficulty: 'club',
  status: 'playing',
  resultReason: null,
  isAiThinking: false,
  moves: [],
  lastMoveUci: null,
  selectedSquare: null,
  legalMoves: [],
  hintArrow: null,
  scoreRedCp: 0,
  checkedKingColor: null,
  checkBannerText: null,
  cameraPreset: 'tactical',
  cameraResetTick: 0,
  flipped: false,
  fxEvents: [],
  activeCombat: null,
  shakeTick: 0,
  _epoch: 0,

  initMatch: (difficulty, playerColor) => {
    const cur = get();
    const nextDiff = difficulty ?? cur.difficulty;
    const nextColor = playerColor ?? cur.playerColor;
    const nextEpoch = cur._epoch + 1;

    engineClient.resetWorker();
    active3dManager = new GameManager(STARTING_FEN);

    set({
      fen: STARTING_FEN,
      turn: Color.RED,
      playerColor: nextColor,
      difficulty: nextDiff,
      status: 'playing',
      resultReason: null,
      isAiThinking: false,
      moves: [],
      lastMoveUci: null,
      selectedSquare: null,
      legalMoves: [],
      hintArrow: null,
      scoreRedCp: 0,
      checkedKingColor: null,
      checkBannerText: null,
      flipped: nextColor === Color.BLACK,
      fxEvents: [],
      activeCombat: null,
      _epoch: nextEpoch,
    });

    if (isPremiumDifficulty(nextDiff)) {
      pikafishClient.ensureReady().catch(() => {});
    }

    if (nextColor === Color.BLACK) {
      triggerAiMove(set, get);
    }
  },

  cleanup: () => {
    engineClient.resetWorker();
    active3dManager = null;
    set((s) => ({ isAiThinking: false, _epoch: s._epoch + 1 }));
  },

  selectOrMoveSquare: (row, col) => {
    const cur = get();
    if (
      cur.status !== 'playing' ||
      cur.isAiThinking ||
      cur.turn !== cur.playerColor ||
      !active3dManager
    ) {
      return;
    }

    let board: Uint8Array;
    try {
      board = parseFen(cur.fen).board;
    } catch {
      return;
    }

    const piece = getPiece(board, indexFromRowCol(row, col));

    if (cur.selectedSquare) {
      const [selRow, selCol] = cur.selectedSquare;

      if (selRow === row && selCol === col) {
        set({ selectedSquare: null, legalMoves: [] });
        return;
      }

      // Switch selection to another own piece
      if (piece !== 0 && getColor(piece) === cur.playerColor) {
        const dests = generateLegalMoves(board, cur.playerColor)
          .filter((m) => m.fromRow === row && m.fromCol === col)
          .map((m) => ({
            row: m.toRow,
            col: m.toCol,
            isCapture: getPiece(board, indexFromRowCol(m.toRow, m.toCol)) !== 0,
          }));
        playPieceLift();
        set({ selectedSquare: [row, col], legalMoves: dests, hintArrow: null });
        return;
      }

      // Try executing a legal move
      const isLegal = cur.legalMoves.some((m) => m.row === row && m.col === col);
      if (isLegal) {
        const uci = toUci(selRow, selCol, row, col);
        const fenBefore = cur.fen;
        const moveResult = active3dManager.makeMove(uci);
        if (!moveResult.success || !moveResult.fen) return;

        const fenAfter = moveResult.fen;
        const nextTurn = active3dManager.getTurn();
        const isCapture = moveResult.captured !== undefined;
        const isCheck = Boolean(moveResult.isCheck);
        const nextStatus = (moveResult.gameResult as GameStatus) || 'playing';
        const resultReason =
          active3dManager.getState().result ||
          (nextStatus !== 'playing' ? 'perpetual_check' : null);

        const myEpoch = cur._epoch;
        const combatSeq = isCapture
          ? buildCombatSequence(fenBefore, uci, moveResult.captured)
          : null;

        if (nextStatus !== 'playing') playGameOver();
        else if (combatSeq) playCombatSkillSfx(combatSeq.skill);
        else if (isCheck) playCheck();
        else if (isCapture) playCapture();
        else playPiecePlace();

        const fxItems: Omit<FxEvent3D, 'id' | 'createdAt'>[] = [
          {
            kind: isCapture ? 'capture' : 'move',
            row,
            col,
            color: cur.playerColor,
          },
        ];
        const checkedKing = nextStatus === 'playing' ? detectCheckedKing(fenAfter) : null;
        if (checkedKing) {
          const kSq = findKingSquare(fenAfter, checkedKing);
          if (kSq) {
            fxItems.push({ kind: 'check', row: kSq[0], col: kSq[1], color: checkedKing });
          }
        }

        const entry: MoveEntry3D = {
          moveNumber: cur.moves.length + 1,
          uci,
          fenBefore,
          fenAfter,
          isCheck,
          isCapture,
        };

        set((s) => ({
          fen: fenAfter,
          turn: nextTurn,
          status: nextStatus,
          resultReason,
          moves: [...s.moves, entry],
          lastMoveUci: uci,
          selectedSquare: null,
          legalMoves: [],
          hintArrow: null,
          checkedKingColor: checkedKing,
          checkBannerText: isCheck ? 'CHIẾU TƯỚNG!' : null,
          fxEvents: pushFx(s.fxEvents, fxItems),
          activeCombat: combatSeq,
          shakeTick: combatSeq ? s.shakeTick : isCapture ? s.shakeTick + 1 : s.shakeTick,
        }));

        if (combatSeq) {
          const impactDelay = Math.round(combatSeq.durationMs * combatSeq.impactPct);
          window.setTimeout(() => {
            if (get()._epoch === myEpoch && get().activeCombat?.id === combatSeq.id) {
              set((s) => ({ shakeTick: s.shakeTick + 1 }));
            }
          }, impactDelay);
          window.setTimeout(() => {
            if (get()._epoch === myEpoch && get().activeCombat?.id === combatSeq.id) {
              set({ activeCombat: null });
            }
          }, combatSeq.durationMs + 80);
        }

        if (isCheck) {
          window.setTimeout(() => {
            if (get()._epoch === myEpoch && get().checkBannerText) {
              set({ checkBannerText: null });
            }
          }, 1800);
        }

        if (nextStatus === 'playing') {
          if (combatSeq) {
            window.setTimeout(() => {
              if (get()._epoch === myEpoch && get().status === 'playing') {
                triggerAiMove(set, get);
              }
            }, 680);
          } else {
            triggerAiMove(set, get);
          }
        }
        return;
      }

      set({ selectedSquare: null, legalMoves: [] });
      return;
    }

    // No piece selected yet — select own piece
    if (piece !== 0 && getColor(piece) === cur.playerColor) {
      const dests = generateLegalMoves(board, cur.playerColor)
        .filter((m) => m.fromRow === row && m.fromCol === col)
        .map((m) => ({
          row: m.toRow,
          col: m.toCol,
          isCapture: getPiece(board, indexFromRowCol(m.toRow, m.toCol)) !== 0,
        }));
      playPieceLift();
      set({ selectedSquare: [row, col], legalMoves: dests, hintArrow: null });
    }
  },

  undoMove: () => {
    const cur = get();
    if (cur.moves.length === 0) return;

    engineClient.resetWorker();
    const popCount =
      cur.isAiThinking || cur.turn !== cur.playerColor ? 1 : Math.min(2, cur.moves.length);
    const remaining = cur.moves.slice(0, cur.moves.length - popCount);

    // Prevent leaving player Black stuck before Red's first move
    if (cur.playerColor === Color.BLACK && remaining.length === 0) {
      get().initMatch(cur.difficulty, cur.playerColor);
      return;
    }

    const gm = new GameManager(STARTING_FEN);
    for (const m of remaining) {
      const res = gm.makeMove(m.uci);
      if (!res.success) break;
    }
    active3dManager = gm;

    const restoredFen = gm.getFen();
    const nextEpoch = cur._epoch + 1;

    set({
      fen: restoredFen,
      turn: gm.getTurn(),
      status: 'playing',
      resultReason: null,
      isAiThinking: false,
      moves: remaining,
      lastMoveUci: remaining.length > 0 ? remaining[remaining.length - 1]!.uci : null,
      selectedSquare: null,
      legalMoves: [],
      hintArrow: null,
      checkedKingColor: detectCheckedKing(restoredFen),
      checkBannerText: null,
      activeCombat: null,
      _epoch: nextEpoch,
    });

    engineClient
      .evaluatePosition(restoredFen, 220, isPremiumDifficulty(cur.difficulty))
      .then((res) => {
        if (get()._epoch === nextEpoch) {
          set({ scoreRedCp: res.scoreRedCp });
        }
      })
      .catch(() => {});
  },

  requestHint: () => {
    const cur = get();
    if (cur.status !== 'playing' || cur.isAiThinking || cur.turn !== cur.playerColor) return;
    const myEpoch = cur._epoch;
    engineClient
      .getHint(cur.fen, isPremiumDifficulty(cur.difficulty))
      .then((res) => {
        if (get()._epoch !== myEpoch || !res.bestMove) return;
        const coords = uciToCoords(res.bestMove);
        if (!coords) return;
        set({
          hintArrow: { from: coords.from, to: coords.to, uci: res.bestMove },
          selectedSquare: null,
          legalMoves: [],
          scoreRedCp: res.scoreRedCp,
        });
      })
      .catch(() => {});
  },

  resign: () => {
    const cur = get();
    if (cur.status !== 'playing') return;
    engineClient.resetWorker();
    playGameOver();
    set((s) => ({
      status: cur.playerColor === Color.RED ? 'black_wins' : 'red_wins',
      resultReason: 'resign',
      isAiThinking: false,
      selectedSquare: null,
      legalMoves: [],
      hintArrow: null,
      _epoch: s._epoch + 1,
    }));
  },

  setCameraPreset: (cameraPreset) =>
    set((s) => ({ cameraPreset, cameraResetTick: s.cameraResetTick + 1 })),
  resetCamera: () =>
    set((s) => ({ cameraResetTick: s.cameraResetTick + 1 })),
  toggleFlip: () => set((s) => ({ flipped: !s.flipped })),
  setDifficulty: (difficulty) => get().initMatch(difficulty, get().playerColor),
  setPlayerColor: (playerColor) => get().initMatch(get().difficulty, playerColor),
}));
