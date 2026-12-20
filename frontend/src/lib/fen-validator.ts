import {
  generateFen,
  getPiece,
  indexFromRowCol,
  isFlyingGeneralViolation,
  isInCheck,
  parseFen,
} from '@repo/xiangqi-core';
import { Color, PieceCode } from '@repo/shared';

export type FenValidationErrorCode =
  | 'invalid_format'
  | 'missing_red_king'
  | 'multiple_red_kings'
  | 'red_king_outside_palace'
  | 'missing_black_king'
  | 'multiple_black_kings'
  | 'black_king_outside_palace'
  | 'flying_generals'
  | 'too_many_pieces'
  | 'illegal_advisor_square'
  | 'illegal_elephant_square'
  | 'illegal_soldier_square'
  | 'opponent_in_check';

export interface FenValidationResult {
  valid: boolean;
  errors: FenValidationErrorCode[];
  normalizedFen: string | null;
}

const RED_ADVISOR_SQUARES = new Set(['0,3', '0,5', '1,4', '2,3', '2,5']);
const BLACK_ADVISOR_SQUARES = new Set(['9,3', '9,5', '8,4', '7,3', '7,5']);

const RED_ELEPHANT_SQUARES = new Set([
  '0,2',
  '0,6',
  '2,0',
  '2,4',
  '2,8',
  '4,2',
  '4,6',
]);
const BLACK_ELEPHANT_SQUARES = new Set([
  '9,2',
  '9,6',
  '7,0',
  '7,4',
  '7,8',
  '5,2',
  '5,6',
]);

const PIECE_CAPS: Record<number, number> = {
  [PieceCode.RED_ADVISOR]: 2,
  [PieceCode.RED_ELEPHANT]: 2,
  [PieceCode.RED_HORSE]: 2,
  [PieceCode.RED_CHARIOT]: 2,
  [PieceCode.RED_CANNON]: 2,
  [PieceCode.RED_SOLDIER]: 5,
  [PieceCode.BLACK_ADVISOR]: 2,
  [PieceCode.BLACK_ELEPHANT]: 2,
  [PieceCode.BLACK_HORSE]: 2,
  [PieceCode.BLACK_CHARIOT]: 2,
  [PieceCode.BLACK_CANNON]: 2,
  [PieceCode.BLACK_SOLDIER]: 5,
};

export function serializeBoardToFen(board: Uint8Array, turn: Color): string {
  return generateFen(board, turn, 0, 1);
}

/**
 * Normalizes a pasted FEN string:
 * - Converts Pikafish piece letters N/n -> H/h (Horse) and B/b -> E/e (Elephant)
 * - Normalizes WXF side token 'r' -> 'w'
 * - Fills missing trailing fields with '- - 0 1'
 */
export function normalizePastedFen(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const parts = trimmed.split(/\s+/);
  const boardRaw = parts[0] ?? '';

  let boardNorm = '';
  for (let i = 0; i < boardRaw.length; i++) {
    const ch = boardRaw[i]!;
    switch (ch) {
      case 'N':
        boardNorm += 'H';
        break;
      case 'n':
        boardNorm += 'h';
        break;
      case 'B':
        boardNorm += 'E';
        break;
      case 'b':
        boardNorm += 'e';
        break;
      default:
        boardNorm += ch;
    }
  }

  let side = (parts[1] ?? 'w').toLowerCase();
  if (side === 'r') side = 'w';
  if (side !== 'w' && side !== 'b') side = 'w';

  const half = parts[4] && /^\d+$/.test(parts[4]) ? parts[4] : '0';
  const full = parts[5] && /^\d+$/.test(parts[5]) && parseInt(parts[5], 10) >= 1 ? parts[5] : '1';
  return `${boardNorm} ${side} - - ${half} ${full}`;
}

export function validateCustomBoard(board: Uint8Array, turn: Color): FenValidationResult {
  const errors = new Set<FenValidationErrorCode>();
  let redKings = 0;
  let blackKings = 0;
  const counts = new Map<number, number>();

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const piece = getPiece(board, indexFromRowCol(r, c));
      if (piece === PieceCode.EMPTY) continue;

      counts.set(piece, (counts.get(piece) ?? 0) + 1);
      const key = `${r},${c}`;

      if (piece === PieceCode.RED_KING) {
        redKings++;
        if (r < 0 || r > 2 || c < 3 || c > 5) {
          errors.add('red_king_outside_palace');
        }
      } else if (piece === PieceCode.BLACK_KING) {
        blackKings++;
        if (r < 7 || r > 9 || c < 3 || c > 5) {
          errors.add('black_king_outside_palace');
        }
      } else if (piece === PieceCode.RED_ADVISOR) {
        if (!RED_ADVISOR_SQUARES.has(key)) {
          errors.add('illegal_advisor_square');
        }
      } else if (piece === PieceCode.BLACK_ADVISOR) {
        if (!BLACK_ADVISOR_SQUARES.has(key)) {
          errors.add('illegal_advisor_square');
        }
      } else if (piece === PieceCode.RED_ELEPHANT) {
        if (!RED_ELEPHANT_SQUARES.has(key)) {
          errors.add('illegal_elephant_square');
        }
      } else if (piece === PieceCode.BLACK_ELEPHANT) {
        if (!BLACK_ELEPHANT_SQUARES.has(key)) {
          errors.add('illegal_elephant_square');
        }
      } else if (piece === PieceCode.RED_SOLDIER) {
        // Red soldiers start on rows 3..4 only at even files (0,2,4,6,8) and cannot be behind row 3
        if (r < 3 || (r <= 4 && c % 2 !== 0)) {
          errors.add('illegal_soldier_square');
        }
      } else if (piece === PieceCode.BLACK_SOLDIER) {
        // Black soldiers start on rows 5..6 only at even files (0,2,4,6,8) and cannot be behind row 6
        if (r > 6 || (r >= 5 && c % 2 !== 0)) {
          errors.add('illegal_soldier_square');
        }
      }
    }
  }

  if (redKings === 0) errors.add('missing_red_king');
  if (redKings > 1) errors.add('multiple_red_kings');
  if (blackKings === 0) errors.add('missing_black_king');
  if (blackKings > 1) errors.add('multiple_black_kings');

  for (const [piece, cap] of Object.entries(PIECE_CAPS)) {
    if ((counts.get(Number(piece)) ?? 0) > cap) {
      errors.add('too_many_pieces');
      break;
    }
  }

  if (redKings === 1 && blackKings === 1) {
    if (isFlyingGeneralViolation(board)) {
      errors.add('flying_generals');
    }

    const opponent = turn === Color.RED ? Color.BLACK : Color.RED;
    try {
      if (isInCheck(board, opponent)) {
        errors.add('opponent_in_check');
      }
    } catch {
      // ignore check computation errors on partially invalid boards
    }
  }

  const errorList = Array.from(errors);
  return {
    valid: errorList.length === 0,
    errors: errorList,
    normalizedFen: serializeBoardToFen(board, turn),
  };
}

export function validateCustomFen(rawFen: string): FenValidationResult {
  const normalized = normalizePastedFen(rawFen);
  if (!normalized) {
    return { valid: false, errors: ['invalid_format'], normalizedFen: null };
  }

  try {
    const parsed = parseFen(normalized);
    return validateCustomBoard(parsed.board, parsed.turn);
  } catch {
    return { valid: false, errors: ['invalid_format'], normalizedFen: null };
  }
}

export function createKingsOnlyFen(turn: Color = Color.RED): string {
  const board = new Uint8Array(90);
  board[indexFromRowCol(0, 4)] = PieceCode.RED_KING;
  board[indexFromRowCol(9, 4)] = PieceCode.BLACK_KING;
  return serializeBoardToFen(board, turn);
}

export function parseSharedFenFromUrl(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('fen');
    if (!raw) return null;
    const res = validateCustomFen(raw);
    return res.valid && res.normalizedFen ? res.normalizedFen : null;
  } catch {
    return null;
  }
}

export function buildShareUrl(fen: string): string {
  if (typeof window === 'undefined') {
    return `/?fen=${encodeURIComponent(fen)}`;
  }
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('fen', fen);
  return url.toString();
}
