import {
  parseFen,
  getPiece,
  getPieceInfo,
  indexFromRowCol,
  validateMove,
  applyMove,
  generateFen,
} from '@repo/xiangqi-core';
import { Color, PieceType } from '@repo/shared';

/** Piece abbreviation for WXF move notation */
const PIECE_ABBR: Record<string, string> = {
  king: 'K',
  advisor: 'A',
  elephant: 'E',
  horse: 'H',
  chariot: 'R',
  cannon: 'C',
  soldier: 'P',
};

const FILE_MAP: Record<string, number> = {
  a: 0, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7, i: 8,
};

/**
 * Convert a UCI move string (e.g. "h2e2", "h0g2") to standard WXF Xiangqi notation.
 *
 * Coordinate convention in xiangqi-core:
 *   row 0 = Red's back rank, row 9 = Black's back rank.
 *   Red advances when toRank > fromRank (+), retreats when toRank < fromRank (-).
 *   Black advances when toRank < fromRank (+), retreats when toRank > fromRank (-).
 *
 * File numbers (1..9 from each player's right to left):
 *   Red:   file 1 = i (col 8), file 9 = a (col 0) => 9 - col
 *   Black: file 1 = a (col 0), file 9 = i (col 8) => col + 1
 *
 * Target indicator:
 *   - Horizontal (`fromRank === toRank`): `=targetFile`
 *   - Oblique pieces (Advisor, Elephant, Horse): `+targetFile` / `-targetFile`
 *   - Straight pieces (King, Chariot, Cannon, Soldier): `+steps` / `-steps`
 */
export function uciToReadable(uci: string, fen: string): string {
  if (uci.length !== 4) return uci;

  let board: Uint8Array;
  try {
    board = parseFen(fen).board;
  } catch {
    return uci;
  }

  const fromFile = FILE_MAP[uci[0]!];
  const fromRank = parseInt(uci[1]!, 10);
  const toFile = FILE_MAP[uci[2]!];
  const toRank = parseInt(uci[3]!, 10);
  if (
    fromFile === undefined ||
    toFile === undefined ||
    isNaN(fromRank) ||
    isNaN(toRank) ||
    fromRank < 0 ||
    fromRank > 9 ||
    toRank < 0 ||
    toRank > 9
  ) {
    return uci;
  }

  const fromIdx = indexFromRowCol(fromRank, fromFile);
  const piece = getPiece(board, fromIdx);
  if (piece === 0) return uci;

  const info = getPieceInfo(piece);
  if (!info) return uci;

  const abbr = PIECE_ABBR[info.type] || '?';
  const fileNum = info.color === Color.RED ? 9 - fromFile : fromFile + 1;
  const targetFileNum = info.color === Color.RED ? 9 - toFile : toFile + 1;

  if (fromRank === toRank) {
    return `${abbr}${fileNum}=${targetFileNum}`;
  }

  const isAdvance =
    info.color === Color.RED ? toRank > fromRank : toRank < fromRank;
  const action = isAdvance ? '+' : '-';

  const isOblique =
    info.type === PieceType.ADVISOR ||
    info.type === PieceType.ELEPHANT ||
    info.type === PieceType.HORSE;

  if (isOblique) {
    return `${abbr}${fileNum}${action}${targetFileNum}`;
  }

  const steps = Math.abs(toRank - fromRank);
  return `${abbr}${fileNum}${action}${steps}`;
}

/**
 * Convert a PV line (array of UCI strings) to readable WXF notation,
 * simulating each move cleanly on the board via xiangqi-core.
 */
export function pvToReadable(pvUcis: string[], initialFen: string): string[] {
  const result: string[] = [];
  let currentFen = initialFen;

  for (const uci of pvUcis) {
    const readable = uciToReadable(uci, currentFen);
    result.push(readable);

    try {
      const parsed = parseFen(currentFen);
      const move = validateMove(parsed.board, uci, parsed.turn);
      if (!move) break;

      const nextBoard = applyMove(parsed.board, move);
      const nextTurn = parsed.turn === Color.RED ? Color.BLACK : Color.RED;
      const isSoldierOrCap = move.captured !== undefined || move.piece === 7 || move.piece === 14;
      const nextHalf = isSoldierOrCap ? 0 : parsed.halfMoveClock + 1;
      const nextFull = nextTurn === Color.RED ? parsed.fullMoveNumber + 1 : parsed.fullMoveNumber;
      currentFen = generateFen(nextBoard, nextTurn, nextHalf, nextFull);
    } catch {
      break;
    }
  }

  return result;
}
