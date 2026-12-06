import {
  EMPTY,
  RED_KING,
  RED_ADVISOR,
  RED_ELEPHANT,
  RED_HORSE,
  RED_CHARIOT,
  RED_CANNON,
  RED_SOLDIER,
  BLACK_KING,
  BLACK_ADVISOR,
  BLACK_ELEPHANT,
  BLACK_HORSE,
  BLACK_CHARIOT,
  BLACK_CANNON,
  BLACK_SOLDIER,
} from './types';

// ==========================================
// Fast Mutable Board + Zobrist Hashing + Move Generator
// Index = row * 9 + col (row 0 = Red back rank, row 9 = Black back rank)
// ==========================================

const FILES = 'abcdefghi';

const FEN_TO_CODE: Record<string, number> = {
  K: RED_KING,
  A: RED_ADVISOR,
  E: RED_ELEPHANT,
  B: RED_ELEPHANT,
  H: RED_HORSE,
  N: RED_HORSE,
  R: RED_CHARIOT,
  C: RED_CANNON,
  P: RED_SOLDIER,
  k: BLACK_KING,
  a: BLACK_ADVISOR,
  e: BLACK_ELEPHANT,
  b: BLACK_ELEPHANT,
  h: BLACK_HORSE,
  n: BLACK_HORSE,
  r: BLACK_CHARIOT,
  c: BLACK_CANNON,
  p: BLACK_SOLDIER,
};

// Deterministic 64-bit Zobrist tables (split into Hi / Lo 32-bit ints)
const ZOBRIST_HI = new Int32Array(15 * 90);
const ZOBRIST_LO = new Int32Array(15 * 90);
let TURN_HASH_HI = 0;
let TURN_HASH_LO = 0;

(function initZobrist() {
  let seed = 0x9e3779b9;
  const nextRand32 = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return seed | 0;
  };
  for (let i = 0; i < ZOBRIST_HI.length; i++) {
    ZOBRIST_HI[i] = nextRand32();
    ZOBRIST_LO[i] = nextRand32();
  }
  TURN_HASH_HI = nextRand32();
  TURN_HASH_LO = nextRand32();
})();

export interface FastBoard {
  squares: Int8Array; // length 90
  isRedTurn: boolean;
  redKingSq: number;
  blackKingSq: number;
  hashHi: number;
  hashLo: number;
}

// Move bit-packing:
// bits  0..6  : fromSq (0..89)
// bits  7..13 : toSq   (0..89)
// bits 14..17 : captured piece (0..14)
// bits 18..21 : moving piece   (1..14)
export function packMove(from: number, to: number, captured: number, piece: number): number {
  return from | (to << 7) | (captured << 14) | (piece << 18);
}

export function moveFrom(m: number): number {
  return m & 0x7f;
}

export function moveTo(m: number): number {
  return (m >>> 7) & 0x7f;
}

export function moveCaptured(m: number): number {
  return (m >>> 14) & 0xf;
}

export function movePiece(m: number): number {
  return (m >>> 18) & 0xf;
}

export function moveToUci(m: number): string {
  const f = moveFrom(m);
  const t = moveTo(m);
  const fr = Math.floor(f / 9);
  const fc = f % 9;
  const tr = Math.floor(t / 9);
  const tc = t % 9;
  return `${FILES[fc]}${fr}${FILES[tc]}${tr}`;
}

export function isRedPiece(p: number): boolean {
  return p >= RED_KING && p <= RED_SOLDIER;
}

export function isBlackPiece(p: number): boolean {
  return p >= BLACK_KING && p <= BLACK_SOLDIER;
}

export function parseFenFast(fen: string): FastBoard {
  const parts = fen.trim().split(/\s+/);
  const boardStr = parts[0] || '';
  const turnStr = parts[1] || 'w';
  const ranks = boardStr.split('/');
  if (ranks.length !== 10) {
    throw new Error(`Invalid FEN ranks: ${fen}`);
  }

  const squares = new Int8Array(90);
  let redKingSq = -1;
  let blackKingSq = -1;
  let hashHi = 0;
  let hashLo = 0;

  for (let rankIdx = 0; rankIdx < 10; rankIdx++) {
    const row = 9 - rankIdx;
    const rankStr = ranks[rankIdx] || '';
    let col = 0;
    for (let i = 0; i < rankStr.length; i++) {
      const ch = rankStr[i]!;
      const code = ch.charCodeAt(0);
      if (code >= 49 && code <= 57) {
        col += code - 48;
      } else {
        const piece = FEN_TO_CODE[ch];
        if (piece === undefined) {
          throw new Error(`Unknown FEN char '${ch}'`);
        }
        const sq = row * 9 + col;
        squares[sq] = piece;
        if (piece === RED_KING) redKingSq = sq;
        else if (piece === BLACK_KING) blackKingSq = sq;
        const zIdx = piece * 90 + sq;
        hashHi ^= ZOBRIST_HI[zIdx]!;
        hashLo ^= ZOBRIST_LO[zIdx]!;
        col++;
      }
    }
  }

  const isRedTurn = turnStr === 'w';
  if (!isRedTurn) {
    hashHi ^= TURN_HASH_HI;
    hashLo ^= TURN_HASH_LO;
  }

  return {
    squares,
    isRedTurn,
    redKingSq,
    blackKingSq,
    hashHi,
    hashLo,
  };
}

export function normalizePositionKey(fen: string): string {
  const parts = fen.trim().split(/\s+/);
  return `${parts[0] || ''} ${parts[1] || 'w'}`;
}

export function computeFenZobrist(fen: string): [number, number] {
  const b = parseFenFast(fen);
  return [b.hashHi, b.hashLo];
}

export function makeMoveFast(b: FastBoard, move: number): void {
  const from = moveFrom(move);
  const to = moveTo(move);
  const captured = moveCaptured(move);
  const piece = movePiece(move);

  const sq = b.squares;
  // Remove moving piece from `from`
  let zIdx = piece * 90 + from;
  b.hashHi ^= ZOBRIST_HI[zIdx]!;
  b.hashLo ^= ZOBRIST_LO[zIdx]!;

  // Remove captured piece from `to` if present
  if (captured !== EMPTY) {
    zIdx = captured * 90 + to;
    b.hashHi ^= ZOBRIST_HI[zIdx]!;
    b.hashLo ^= ZOBRIST_LO[zIdx]!;
  }

  // Place moving piece on `to`
  zIdx = piece * 90 + to;
  b.hashHi ^= ZOBRIST_HI[zIdx]!;
  b.hashLo ^= ZOBRIST_LO[zIdx]!;

  sq[from] = EMPTY;
  sq[to] = piece;

  if (piece === RED_KING) b.redKingSq = to;
  else if (piece === BLACK_KING) b.blackKingSq = to;

  b.isRedTurn = !b.isRedTurn;
  b.hashHi ^= TURN_HASH_HI;
  b.hashLo ^= TURN_HASH_LO;
}

export function unmakeMoveFast(b: FastBoard, move: number): void {
  const from = moveFrom(move);
  const to = moveTo(move);
  const captured = moveCaptured(move);
  const piece = movePiece(move);

  const sq = b.squares;
  // Remove moving piece from `to`
  let zIdx = piece * 90 + to;
  b.hashHi ^= ZOBRIST_HI[zIdx]!;
  b.hashLo ^= ZOBRIST_LO[zIdx]!;

  // Restore captured piece on `to` if present
  if (captured !== EMPTY) {
    zIdx = captured * 90 + to;
    b.hashHi ^= ZOBRIST_HI[zIdx]!;
    b.hashLo ^= ZOBRIST_LO[zIdx]!;
  }

  // Place moving piece back on `from`
  zIdx = piece * 90 + from;
  b.hashHi ^= ZOBRIST_HI[zIdx]!;
  b.hashLo ^= ZOBRIST_LO[zIdx]!;

  sq[to] = captured;
  sq[from] = piece;

  if (piece === RED_KING) b.redKingSq = from;
  else if (piece === BLACK_KING) b.blackKingSq = from;

  b.isRedTurn = !b.isRedTurn;
  b.hashHi ^= TURN_HASH_HI;
  b.hashLo ^= TURN_HASH_LO;
}

export function makeNullMoveFast(b: FastBoard): void {
  b.isRedTurn = !b.isRedTurn;
  b.hashHi ^= TURN_HASH_HI;
  b.hashLo ^= TURN_HASH_LO;
}

export function isFlyingGeneralFast(b: FastBoard): boolean {
  const rk = b.redKingSq;
  const bk = b.blackKingSq;
  if (rk < 0 || bk < 0) return false;
  const rCol = rk % 9;
  const bCol = bk % 9;
  if (rCol !== bCol) return false;
  const sq = b.squares;
  for (let idx = rk + 9; idx < bk; idx += 9) {
    if (sq[idx] !== EMPTY) return false;
  }
  return true;
}

// Horse attack offsets from king: [dr, dc, legDr, legDc]
// Enemy horse at (kr + dr, kc + dc) attacks (kr, kc) iff its leg at (kr + legDr, kc + legDc) is EMPTY
const HORSE_CHECK_OFFSETS: readonly [number, number, number, number][] = [
  [-2, -1, -1, -1],
  [-2, 1, -1, 1],
  [2, -1, 1, -1],
  [2, 1, 1, 1],
  [-1, -2, -1, -1],
  [1, -2, 1, -1],
  [-1, 2, -1, 1],
  [1, 2, 1, 1],
];

export function isInCheckFast(b: FastBoard, redSide: boolean): boolean {
  const kingSq = redSide ? b.redKingSq : b.blackKingSq;
  if (kingSq < 0) return true;

  const sq = b.squares;
  const kr = Math.floor(kingSq / 9);
  const kc = kingSq % 9;

  const enemyChariot = redSide ? BLACK_CHARIOT : RED_CHARIOT;
  const enemyCannon = redSide ? BLACK_CANNON : RED_CANNON;
  const enemyHorse = redSide ? BLACK_HORSE : RED_HORSE;
  const enemySoldier = redSide ? BLACK_SOLDIER : RED_SOLDIER;
  const enemyKing = redSide ? BLACK_KING : RED_KING;

  // 1. Orthogonal rays (Chariot, Cannon, Flying General)
  // Up (+row)
  let screen = false;
  for (let r = kr + 1; r <= 9; r++) {
    const p = sq[r * 9 + kc]!;
    if (p !== EMPTY) {
      if (!screen) {
        if (p === enemyChariot || p === enemyKing) return true;
        screen = true;
      } else {
        if (p === enemyCannon) return true;
        break;
      }
    }
  }
  // Down (-row)
  screen = false;
  for (let r = kr - 1; r >= 0; r--) {
    const p = sq[r * 9 + kc]!;
    if (p !== EMPTY) {
      if (!screen) {
        if (p === enemyChariot || p === enemyKing) return true;
        screen = true;
      } else {
        if (p === enemyCannon) return true;
        break;
      }
    }
  }
  // Right (+col)
  screen = false;
  for (let c = kc + 1; c <= 8; c++) {
    const p = sq[kr * 9 + c]!;
    if (p !== EMPTY) {
      if (!screen) {
        if (p === enemyChariot) return true;
        screen = true;
      } else {
        if (p === enemyCannon) return true;
        break;
      }
    }
  }
  // Left (-col)
  screen = false;
  for (let c = kc - 1; c >= 0; c--) {
    const p = sq[kr * 9 + c]!;
    if (p !== EMPTY) {
      if (!screen) {
        if (p === enemyChariot) return true;
        screen = true;
      } else {
        if (p === enemyCannon) return true;
        break;
      }
    }
  }

  // 2. Enemy Horses
  for (let i = 0; i < 8; i++) {
    const [dr, dc, ldr, ldc] = HORSE_CHECK_OFFSETS[i]!;
    const hr = kr + dr;
    const hc = kc + dc;
    if (hr >= 0 && hr <= 9 && hc >= 0 && hc <= 8) {
      if (sq[hr * 9 + hc] === enemyHorse) {
        if (sq[(kr + ldr) * 9 + (kc + ldc)] === EMPTY) {
          return true;
        }
      }
    }
  }

  // 3. Enemy Soldiers
  if (redSide) {
    // Black soldiers move down (-row) and sideways in Red half (rows 0..4)
    if (kr + 1 <= 9 && sq[(kr + 1) * 9 + kc] === enemySoldier) return true;
    if (kc - 1 >= 0 && sq[kr * 9 + (kc - 1)] === enemySoldier) return true;
    if (kc + 1 <= 8 && sq[kr * 9 + (kc + 1)] === enemySoldier) return true;
  } else {
    // Red soldiers move up (+row) and sideways in Black half (rows 5..9)
    if (kr - 1 >= 0 && sq[(kr - 1) * 9 + kc] === enemySoldier) return true;
    if (kc - 1 >= 0 && sq[kr * 9 + (kc - 1)] === enemySoldier) return true;
    if (kc + 1 <= 8 && sq[kr * 9 + (kc + 1)] === enemySoldier) return true;
  }

  return false;
}

const ADVISOR_DIRS: readonly [number, number][] = [
  [-1, -1], [-1, 1], [1, -1], [1, 1],
];

const ELEPHANT_DIRS: readonly [number, number][] = [
  [-2, -2], [-2, 2], [2, -2], [2, 2],
];

const HORSE_MOVES: readonly [number, number, number, number][] = [
  [-2, -1, -1, 0],
  [-2, 1, -1, 0],
  [2, -1, 1, 0],
  [2, 1, 1, 0],
  [-1, -2, 0, -1],
  [1, -2, 0, -1],
  [-1, 2, 0, 1],
  [1, 2, 0, 1],
];

const ORTHO_DIRS: readonly [number, number][] = [
  [-1, 0], [1, 0], [0, -1], [0, 1],
];

/**
 * Generate pseudo-legal moves into `outBuf` starting at `offset`.
 * Returns the new end index.
 */
export function generatePseudoMovesFast(
  b: FastBoard,
  outBuf: Int32Array,
  offset: number,
  capturesOnly: boolean,
): number {
  const sq = b.squares;
  const red = b.isRedTurn;
  const minPiece = red ? RED_KING : BLACK_KING;
  const maxPiece = red ? RED_SOLDIER : BLACK_SOLDIER;
  let count = offset;

  for (let from = 0; from < 90; from++) {
    const piece = sq[from]!;
    if (piece < minPiece || piece > maxPiece) continue;

    const r = Math.floor(from / 9);
    const c = from % 9;
    const pType = red ? piece : piece - 7;

    switch (pType) {
      case RED_KING: {
        const rMin = red ? 0 : 7;
        const rMax = red ? 2 : 9;
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = ORTHO_DIRS[i]!;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < rMin || nr > rMax || nc < 3 || nc > 5) continue;
          const to = nr * 9 + nc;
          const target = sq[to]!;
          if (target !== EMPTY) {
            if (target >= minPiece && target <= maxPiece) continue;
            outBuf[count++] = packMove(from, to, target, piece);
          } else if (!capturesOnly) {
            outBuf[count++] = packMove(from, to, EMPTY, piece);
          }
        }
        break;
      }

      case RED_ADVISOR: {
        const rMin = red ? 0 : 7;
        const rMax = red ? 2 : 9;
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = ADVISOR_DIRS[i]!;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < rMin || nr > rMax || nc < 3 || nc > 5) continue;
          const to = nr * 9 + nc;
          const target = sq[to]!;
          if (target !== EMPTY) {
            if (target >= minPiece && target <= maxPiece) continue;
            outBuf[count++] = packMove(from, to, target, piece);
          } else if (!capturesOnly) {
            outBuf[count++] = packMove(from, to, EMPTY, piece);
          }
        }
        break;
      }

      case RED_ELEPHANT: {
        const rMin = red ? 0 : 5;
        const rMax = red ? 4 : 9;
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = ELEPHANT_DIRS[i]!;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < rMin || nr > rMax || nc < 0 || nc > 8) continue;
          const eyeSq = (r + (dr >> 1)) * 9 + (c + (dc >> 1));
          if (sq[eyeSq] !== EMPTY) continue;
          const to = nr * 9 + nc;
          const target = sq[to]!;
          if (target !== EMPTY) {
            if (target >= minPiece && target <= maxPiece) continue;
            outBuf[count++] = packMove(from, to, target, piece);
          } else if (!capturesOnly) {
            outBuf[count++] = packMove(from, to, EMPTY, piece);
          }
        }
        break;
      }

      case RED_HORSE: {
        for (let i = 0; i < 8; i++) {
          const [dr, dc, ldr, ldc] = HORSE_MOVES[i]!;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr > 9 || nc < 0 || nc > 8) continue;
          if (sq[(r + ldr) * 9 + (c + ldc)] !== EMPTY) continue;
          const to = nr * 9 + nc;
          const target = sq[to]!;
          if (target !== EMPTY) {
            if (target >= minPiece && target <= maxPiece) continue;
            outBuf[count++] = packMove(from, to, target, piece);
          } else if (!capturesOnly) {
            outBuf[count++] = packMove(from, to, EMPTY, piece);
          }
        }
        break;
      }

      case RED_CHARIOT: {
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = ORTHO_DIRS[i]!;
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr <= 9 && nc >= 0 && nc <= 8) {
            const to = nr * 9 + nc;
            const target = sq[to]!;
            if (target === EMPTY) {
              if (!capturesOnly) {
                outBuf[count++] = packMove(from, to, EMPTY, piece);
              }
            } else {
              if (!(target >= minPiece && target <= maxPiece)) {
                outBuf[count++] = packMove(from, to, target, piece);
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
        break;
      }

      case RED_CANNON: {
        for (let i = 0; i < 4; i++) {
          const [dr, dc] = ORTHO_DIRS[i]!;
          let nr = r + dr;
          let nc = c + dc;
          let screen = false;
          while (nr >= 0 && nr <= 9 && nc >= 0 && nc <= 8) {
            const to = nr * 9 + nc;
            const target = sq[to]!;
            if (!screen) {
              if (target === EMPTY) {
                if (!capturesOnly) {
                  outBuf[count++] = packMove(from, to, EMPTY, piece);
                }
              } else {
                screen = true;
              }
            } else if (target !== EMPTY) {
              if (!(target >= minPiece && target <= maxPiece)) {
                outBuf[count++] = packMove(from, to, target, piece);
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
        break;
      }

      case RED_SOLDIER: {
        if (red) {
          if (r + 1 <= 9) {
            const to = (r + 1) * 9 + c;
            const target = sq[to]!;
            if (target === EMPTY) {
              if (!capturesOnly) outBuf[count++] = packMove(from, to, EMPTY, piece);
            } else if (target > maxPiece) {
              outBuf[count++] = packMove(from, to, target, piece);
            }
          }
          if (r >= 5) {
            if (c - 1 >= 0) {
              const to = r * 9 + (c - 1);
              const target = sq[to]!;
              if (target === EMPTY) {
                if (!capturesOnly) outBuf[count++] = packMove(from, to, EMPTY, piece);
              } else if (target > maxPiece) {
                outBuf[count++] = packMove(from, to, target, piece);
              }
            }
            if (c + 1 <= 8) {
              const to = r * 9 + (c + 1);
              const target = sq[to]!;
              if (target === EMPTY) {
                if (!capturesOnly) outBuf[count++] = packMove(from, to, EMPTY, piece);
              } else if (target > maxPiece) {
                outBuf[count++] = packMove(from, to, target, piece);
              }
            }
          }
        } else {
          if (r - 1 >= 0) {
            const to = (r - 1) * 9 + c;
            const target = sq[to]!;
            if (target === EMPTY) {
              if (!capturesOnly) outBuf[count++] = packMove(from, to, EMPTY, piece);
            } else if (target < minPiece) {
              outBuf[count++] = packMove(from, to, target, piece);
            }
          }
          if (r <= 4) {
            if (c - 1 >= 0) {
              const to = r * 9 + (c - 1);
              const target = sq[to]!;
              if (target === EMPTY) {
                if (!capturesOnly) outBuf[count++] = packMove(from, to, EMPTY, piece);
              } else if (target < minPiece) {
                outBuf[count++] = packMove(from, to, target, piece);
              }
            }
            if (c + 1 <= 8) {
              const to = r * 9 + (c + 1);
              const target = sq[to]!;
              if (target === EMPTY) {
                if (!capturesOnly) outBuf[count++] = packMove(from, to, EMPTY, piece);
              } else if (target < minPiece) {
                outBuf[count++] = packMove(from, to, target, piece);
              }
            }
          }
        }
        break;
      }
    }
  }

  return count;
}

export function generateLegalMovesFast(b: FastBoard): number[] {
  const buf = new Int32Array(256);
  const end = generatePseudoMovesFast(b, buf, 0, false);
  const legal: number[] = [];
  const movingRed = b.isRedTurn;

  for (let i = 0; i < end; i++) {
    const m = buf[i]!;
    makeMoveFast(b, m);
    if (!isInCheckFast(b, movingRed)) {
      legal.push(m);
    }
    unmakeMoveFast(b, m);
  }
  return legal;
}

export function uciToPackedMove(b: FastBoard, uci: string): number | null {
  if (uci.length !== 4) return null;
  const fc = FILES.indexOf(uci[0]!);
  const fr = parseInt(uci[1]!, 10);
  const tc = FILES.indexOf(uci[2]!);
  const tr = parseInt(uci[3]!, 10);
  if (fc < 0 || tc < 0 || isNaN(fr) || isNaN(tr)) return null;
  const from = fr * 9 + fc;
  const to = tr * 9 + tc;
  const legal = generateLegalMovesFast(b);
  for (let i = 0; i < legal.length; i++) {
    const m = legal[i]!;
    if (moveFrom(m) === from && moveTo(m) === to) return m;
  }
  return null;
}
