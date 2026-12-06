import { parseFen, getPiece, getPieceInfo } from '@repo/xiangqi-core';
import { Color, PieceCode, PieceType } from '@repo/shared';

// Starting material counts per side (excluding Kings)
const STARTING_COUNTS: Record<Exclude<PieceType, typeof PieceType.KING>, number> = {
  [PieceType.CHARIOT]: 2,
  [PieceType.HORSE]: 2,
  [PieceType.CANNON]: 2,
  [PieceType.ADVISOR]: 2,
  [PieceType.ELEPHANT]: 2,
  [PieceType.SOLDIER]: 5,
};

// Standard Xiangqi material points (in pawns / soldier units)
const PIECE_POINTS: Record<PieceType, number> = {
  [PieceType.KING]: 0,
  [PieceType.CHARIOT]: 9,
  [PieceType.CANNON]: 4.5,
  [PieceType.HORSE]: 4,
  [PieceType.ADVISOR]: 2,
  [PieceType.ELEPHANT]: 2,
  [PieceType.SOLDIER]: 1,
};

const DISPLAY_ORDER: Exclude<PieceType, typeof PieceType.KING>[] = [
  PieceType.CHARIOT,
  PieceType.CANNON,
  PieceType.HORSE,
  PieceType.ELEPHANT,
  PieceType.ADVISOR,
  PieceType.SOLDIER,
];

export interface MaterialSummary {
  /** Red pieces captured by Black (displayed in Black's banner) */
  capturedRed: number[];
  /** Black pieces captured by Red (displayed in Red's banner) */
  capturedBlack: number[];
  /** Material score from Red's perspective (e.g. +4.5 means Red is ahead by 4.5) */
  redAdvantage: number;
}

function pieceCodeFor(color: Color, type: Exclude<PieceType, typeof PieceType.KING>): number {
  if (color === Color.RED) {
    switch (type) {
      case PieceType.CHARIOT: return PieceCode.RED_CHARIOT;
      case PieceType.CANNON: return PieceCode.RED_CANNON;
      case PieceType.HORSE: return PieceCode.RED_HORSE;
      case PieceType.ADVISOR: return PieceCode.RED_ADVISOR;
      case PieceType.ELEPHANT: return PieceCode.RED_ELEPHANT;
      case PieceType.SOLDIER: return PieceCode.RED_SOLDIER;
    }
  }
  switch (type) {
    case PieceType.CHARIOT: return PieceCode.BLACK_CHARIOT;
    case PieceType.CANNON: return PieceCode.BLACK_CANNON;
    case PieceType.HORSE: return PieceCode.BLACK_HORSE;
    case PieceType.ADVISOR: return PieceCode.BLACK_ADVISOR;
    case PieceType.ELEPHANT: return PieceCode.BLACK_ELEPHANT;
    case PieceType.SOLDIER: return PieceCode.BLACK_SOLDIER;
  }
}

export function computeMaterialSummary(fen: string | null): MaterialSummary {
  if (!fen) {
    return { capturedRed: [], capturedBlack: [], redAdvantage: 0 };
  }

  let board: Uint8Array;
  try {
    board = parseFen(fen).board;
  } catch {
    return { capturedRed: [], capturedBlack: [], redAdvantage: 0 };
  }

  const redAlive: Record<string, number> = {};
  const blackAlive: Record<string, number> = {};
  let redPoints = 0;
  let blackPoints = 0;

  for (let i = 0; i < 90; i++) {
    const code = getPiece(board, i);
    if (code === 0) continue;
    const info = getPieceInfo(code);
    if (!info) continue;

    if (info.color === Color.RED) {
      redAlive[info.type] = (redAlive[info.type] || 0) + 1;
      redPoints += PIECE_POINTS[info.type];
    } else {
      blackAlive[info.type] = (blackAlive[info.type] || 0) + 1;
      blackPoints += PIECE_POINTS[info.type];
    }
  }

  const capturedRed: number[] = [];
  const capturedBlack: number[] = [];

  for (const type of DISPLAY_ORDER) {
    const expected = STARTING_COUNTS[type];
    const missingRed = Math.max(0, expected - (redAlive[type] || 0));
    for (let k = 0; k < missingRed; k++) {
      capturedRed.push(pieceCodeFor(Color.RED, type));
    }

    const missingBlack = Math.max(0, expected - (blackAlive[type] || 0));
    for (let k = 0; k < missingBlack; k++) {
      capturedBlack.push(pieceCodeFor(Color.BLACK, type));
    }
  }

  const redAdvantage = Math.round((redPoints - blackPoints) * 10) / 10;

  return { capturedRed, capturedBlack, redAdvantage };
}
