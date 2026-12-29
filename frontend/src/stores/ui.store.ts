import { create } from 'zustand';
import {
  generateLegalMoves,
  parseFen,
  indexFromRowCol,
  getPiece,
  getColor,
} from '@repo/xiangqi-core';
import type { Move } from '@repo/xiangqi-core';
import { Color } from '@repo/shared';
import { playPieceLift } from '../lib/sound';

export type LobbyTab = 'levels' | 'battlefield3d' | 'pvp' | 'puzzles' | 'openings' | 'endgames';

interface UiStoreState {
  lobbyTab: LobbyTab;
  openModalMode: LobbyTab | null;
  selectedSquare: [number, number] | null;
  legalMoves: [number, number][];
  hintMove: { from: [number, number]; to: [number, number] } | null;
  pendingMoveUci: string | null;
  activeDialog: string | null;
  confirmMessage: string | null;
  confirmCallback: (() => void) | null;

  setLobbyTab: (tab: LobbyTab) => void;
  openModeModal: (mode: LobbyTab) => void;
  closeModeModal: () => void;
  selectSquare: (
    row: number,
    col: number,
    fen: string | null,
    turn: Color,
    playerColor: Color,
    interactive: boolean,
  ) => void;
  clearSelection: () => void;
  showHint: (from: [number, number], to: [number, number]) => void;
  clearHint: () => void;
  clearAllHighlights: () => void;
  consumePendingMove: () => string | null;
  openDialog: (dialog: string) => void;
  closeDialog: () => void;
  showConfirm: (message: string, onConfirm: () => void) => void;
  clearConfirm: () => void;
}

export const useUiStore = create<UiStoreState>((set, get) => ({
  lobbyTab: 'levels',
  openModalMode: null,
  selectedSquare: null,
  legalMoves: [],
  hintMove: null,
  pendingMoveUci: null,
  activeDialog: null,
  confirmMessage: null,
  confirmCallback: null,

  setLobbyTab: (tab) => set({ lobbyTab: tab }),
  openModeModal: (mode) => set({ openModalMode: mode, lobbyTab: mode }),
  closeModeModal: () => set({ openModalMode: null }),

  selectSquare: (row, col, fen, turn, playerColor, interactive) => {
    if (!fen || !interactive || turn !== playerColor) return;

    const { selectedSquare } = get();
    const parsed = parseFen(fen);
    const board = parsed.board;
    const idx = indexFromRowCol(row, col);
    const piece = getPiece(board, idx);

    if (selectedSquare) {
      const [selRow, selCol] = selectedSquare;

      // Tapping same square deselects cleanly
      if (selRow === row && selCol === col) {
        set({ selectedSquare: null, legalMoves: [] });
        return;
      }

      // Clicking another own piece switches selection
      if (piece !== 0 && piece !== undefined && getColor(piece) === playerColor) {
        const moves = generateLegalMoves(board, playerColor);
        const dests: [number, number][] = moves
          .filter((m: Move) => m.fromRow === row && m.fromCol === col)
          .map((m: Move) => [m.toRow, m.toCol] as [number, number]);
        playPieceLift();
        set({ selectedSquare: [row, col], legalMoves: dests });
        return;
      }

      // Clicking a legal destination executes the move
      const isLegal = get().legalMoves.some(([r, c]) => r === row && c === col);
      if (isLegal) {
        const uci = `${String.fromCharCode(97 + selCol)}${selRow}${String.fromCharCode(97 + col)}${row}`;
        set({ selectedSquare: null, legalMoves: [], pendingMoveUci: uci });
        return;
      }

      set({ selectedSquare: null, legalMoves: [] });
      return;
    }

    // No square selected yet — select if it's the player's own piece
    if (piece !== 0 && piece !== undefined && getColor(piece) === playerColor) {
      const moves = generateLegalMoves(board, playerColor);
      const dests: [number, number][] = moves
        .filter((m: Move) => m.fromRow === row && m.fromCol === col)
        .map((m: Move) => [m.toRow, m.toCol] as [number, number]);
      playPieceLift();
      set({ selectedSquare: [row, col], legalMoves: dests });
    }
  },

  clearSelection: () => set({ selectedSquare: null, legalMoves: [] }),

  showHint: (from, to) => set({ hintMove: { from, to }, selectedSquare: null, legalMoves: [] }),
  clearHint: () => set({ hintMove: null }),

  clearAllHighlights: () => set({ selectedSquare: null, legalMoves: [], hintMove: null }),

  consumePendingMove: () => {
    const uci = get().pendingMoveUci;
    if (uci) set({ pendingMoveUci: null });
    return uci;
  },

  openDialog: (dialog) => set({ activeDialog: dialog }),
  closeDialog: () => set({ activeDialog: null }),

  showConfirm: (message, onConfirm) => set({ confirmMessage: message, confirmCallback: onConfirm }),
  clearConfirm: () => set({ confirmMessage: null, confirmCallback: null }),
}));
