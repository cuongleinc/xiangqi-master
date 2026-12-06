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

type NotationLocale = 'en' | 'vi' | 'zh';

const PIECE_ABBR_EN: Record<string, string> = {
  king: 'K',
  advisor: 'A',
  elephant: 'E',
  horse: 'H',
  chariot: 'R',
  cannon: 'C',
  soldier: 'P',
};

const PIECE_ABBR_VI: Record<string, string> = {
  king: 'Tg',
  advisor: 'S',
  elephant: 'T',
  horse: 'M',
  chariot: 'X',
  cannon: 'P',
  soldier: 'B',
};

const PIECE_NAMES_VI: Record<string, string> = {
  king: 'Tướng',
  advisor: 'Sĩ',
  elephant: 'Tượng',
  horse: 'Mã',
  chariot: 'Xe',
  cannon: 'Pháo',
  soldier: 'Tốt',
};

const PIECE_NAMES_EN: Record<string, string> = {
  king: 'King',
  advisor: 'Advisor',
  elephant: 'Elephant',
  horse: 'Horse',
  chariot: 'Chariot',
  cannon: 'Cannon',
  soldier: 'Soldier',
};

const PIECE_CHAR_ZH_RED: Record<string, string> = {
  king: '帥',
  advisor: '仕',
  elephant: '相',
  horse: '馬',
  chariot: '車',
  cannon: '炮',
  soldier: '兵',
};

const PIECE_CHAR_ZH_BLACK: Record<string, string> = {
  king: '將',
  advisor: '士',
  elephant: '象',
  horse: '馬',
  chariot: '車',
  cannon: '炮',
  soldier: '卒',
};

const ZH_RED_NUMERALS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;

const FILE_MAP: Record<string, number> = {
  a: 0, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7, i: 8,
};

function normalizeLocale(locale?: string): NotationLocale {
  if (!locale) return 'en';
  if (locale.startsWith('vi')) return 'vi';
  if (locale.startsWith('zh')) return 'zh';
  return 'en';
}

export function uciToCoords(
  uci: string,
): { from: [number, number]; to: [number, number] } | null {
  if (uci.length !== 4) return null;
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
    return null;
  }
  return {
    from: [fromRank, fromFile],
    to: [toRank, toFile],
  };
}

interface DecodedMove {
  type: PieceType;
  color: Color;
  fileNum: number;
  targetFileNum: number;
  direction: '=' | '+' | '-';
  targetValue: number;
}

function decodeMove(uci: string, fen: string): DecodedMove | null {
  const coords = uciToCoords(uci);
  if (!coords) return null;

  let board: Uint8Array;
  try {
    board = parseFen(fen).board;
  } catch {
    return null;
  }

  const [fromRank, fromFile] = coords.from;
  const [toRank, toFile] = coords.to;
  const fromIdx = indexFromRowCol(fromRank, fromFile);
  const piece = getPiece(board, fromIdx);
  if (piece === 0) return null;

  const info = getPieceInfo(piece);
  if (!info) return null;

  const fileNum = info.color === Color.RED ? 9 - fromFile : fromFile + 1;
  const targetFileNum = info.color === Color.RED ? 9 - toFile : toFile + 1;

  if (fromRank === toRank) {
    return {
      type: info.type,
      color: info.color,
      fileNum,
      targetFileNum,
      direction: '=',
      targetValue: targetFileNum,
    };
  }

  const isAdvance =
    info.color === Color.RED ? toRank > fromRank : toRank < fromRank;
  const direction = isAdvance ? '+' : '-';

  const isOblique =
    info.type === PieceType.ADVISOR ||
    info.type === PieceType.ELEPHANT ||
    info.type === PieceType.HORSE;

  return {
    type: info.type,
    color: info.color,
    fileNum,
    targetFileNum,
    direction,
    targetValue: isOblique ? targetFileNum : Math.abs(toRank - fromRank),
  };
}

/**
 * Convert a UCI move string (e.g. "h2e2", "h0g2") to localized Xiangqi notation:
 * - 'en' (WXF): "C2=5", "R2+6", "H2+3"
 * - 'vi' (VN):  "P2=5", "X2+6", "M2+3"
 * - 'zh' (CN):  "炮二平五", "車8進6"
 */
export function uciToReadable(
  uci: string,
  fen: string,
  locale: string = 'en',
): string {
  const decoded = decodeMove(uci, fen);
  if (!decoded) return uci;

  const loc = normalizeLocale(locale);
  if (loc === 'zh') {
    const isRed = decoded.color === Color.RED;
    const charMap = isRed ? PIECE_CHAR_ZH_RED : PIECE_CHAR_ZH_BLACK;
    const pieceChar = charMap[decoded.type] || '?';
    const actChar =
      decoded.direction === '=' ? '平' : decoded.direction === '+' ? '進' : '退';
    const numStr = (n: number) => (isRed ? (ZH_RED_NUMERALS[n] ?? String(n)) : String(n));
    return `${pieceChar}${numStr(decoded.fileNum)}${actChar}${numStr(decoded.targetValue)}`;
  }

  const abbrMap = loc === 'vi' ? PIECE_ABBR_VI : PIECE_ABBR_EN;
  const abbr = abbrMap[decoded.type] || '?';
  return `${abbr}${decoded.fileNum}${decoded.direction}${decoded.targetValue}`;
}

/**
 * Convert a UCI move string to a plain-language move explanation (e.g. "Xe 2 tiến 6").
 */
export function uciToVerbose(
  uci: string,
  fen: string,
  locale: string = 'en',
): string {
  const loc = normalizeLocale(locale);
  if (loc === 'zh') {
    return uciToReadable(uci, fen, 'zh');
  }

  const decoded = decodeMove(uci, fen);
  if (!decoded) return uci;

  if (loc === 'vi') {
    const name = PIECE_NAMES_VI[decoded.type] || '?';
    const verb =
      decoded.direction === '='
        ? 'bình'
        : decoded.direction === '+'
          ? 'tiến'
          : 'thoái';
    return `${name} ${decoded.fileNum} ${verb} ${decoded.targetValue}`;
  }

  const name = PIECE_NAMES_EN[decoded.type] || '?';
  return `${name} ${decoded.fileNum} ${decoded.direction}${decoded.targetValue}`;
}

/**
 * Convert a PV line (array of UCI strings) to localized Xiangqi notation,
 * simulating each move cleanly on the board via xiangqi-core.
 */
export function pvToReadable(
  pvUcis: string[],
  initialFen: string,
  locale: string = 'en',
): string[] {
  const result: string[] = [];
  let currentFen = initialFen;

  for (const uci of pvUcis) {
    const readable = uciToReadable(uci, currentFen, locale);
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
