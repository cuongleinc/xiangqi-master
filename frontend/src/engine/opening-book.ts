import { FastBoard, makeMoveFast, parseFenFast, uciToPackedMove, moveToUci } from './board-fast';

// ==========================================
// Classical Xiangqi Opening Book
// Built dynamically from verified UCCI move sequences starting from STARTING_FEN.
// Keys are 64-bit Zobrist hash strings `${hashHi}:${hashLo}` -> weighted candidate UCI moves.
// ==========================================

const STARTING_FEN = 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR w - - 0 1';

interface BookLine {
  moves: string[];
  weight: number;
}

const OPENING_LINES: BookLine[] = [
  // 1. Pháo đầu (Central Cannon) vs Bình Phong Mã (Screen Horses) - Straight Chariot
  { moves: ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'b0c2', 'b9c7'], weight: 30 },
  { moves: ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'c6c5', 'c3c4', 'h7i7'], weight: 20 },
  { moves: ['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'g6g5', 'g3g4', 'b9c7'], weight: 20 },
  { moves: ['h2e2', 'h9g7', 'h0g2', 'b9c7', 'i0h0', 'c6c5', 'c3c4', 'i9h9'], weight: 18 },
  // 2. Pháo đầu vs Bình Phong Mã - Pháo quá hà / Ngũ Thất Pháo
  { moves: ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b0c2', 'b9c7', 'a0b0', 'h7i7'], weight: 18 },
  { moves: ['h2e2', 'h9g7', 'h0g2', 'c6c5', 'b2d2', 'b9c7', 'b0c2', 'i9h9'], weight: 15 },
  // 3. Pháo đầu (Left) vs Bình Phong Mã
  { moves: ['b2e2', 'b9c7', 'b0c2', 'a9b9', 'a0b0', 'g6g5', 'h0g2', 'h9g7'], weight: 22 },
  // 4. Thuận Pháo (Same-Direction Cannons)
  { moves: ['h2e2', 'h7e7', 'h0g2', 'h9g7', 'i0h0', 'i9h9', 'b0c2', 'b9c7'], weight: 18 },
  { moves: ['h2e2', 'h7e7', 'h0g2', 'h9g7', 'i0h0', 'i9h8', 'c3c4', 'b9c7'], weight: 14 },
  { moves: ['b2e2', 'b7e7', 'b0c2', 'b9c7', 'a0b0', 'a9b9', 'h0g2', 'h9g7'], weight: 14 },
  // 5. Nghịch Pháo (Opposite-Direction Cannons)
  { moves: ['h2e2', 'b7e7', 'h0g2', 'b9c7', 'i0h0', 'h9g7', 'b0c2', 'i9h9'], weight: 12 },
  // 6. Phản Cung Mã (Sandwiched Horse)
  { moves: ['h2e2', 'b9c7', 'h0g2', 'h7f7', 'i0h0', 'h9g7', 'g3g4', 'g6g5'], weight: 12 },
  // 7. Tiên Nhân Chỉ Lộ (Pawn Opening)
  { moves: ['c3c4', 'h7e7', 'b0c2', 'h9g7', 'c0e2', 'b9c7', 'h2f2', 'i9h9'], weight: 16 },
  { moves: ['g3g4', 'b7e7', 'h0g2', 'b9c7', 'g0e2', 'h9g7', 'b2d2', 'a9b9'], weight: 14 },
  { moves: ['c3c4', 'c6c5', 'b2c2', 'h9g7', 'b0c2', 'b9c7'], weight: 10 },
  // 8. Phi Tượng Cục (Elephant Opening)
  { moves: ['c0e2', 'h7e7', 'b0c2', 'h9g7', 'h0g2', 'i9h9', 'h2i2', 'b9c7'], weight: 14 },
  { moves: ['g0e2', 'b7e7', 'h0g2', 'b9c7', 'b0c2', 'a9b9', 'b2a2', 'h9g7'], weight: 12 },
  // 9. Khởi Mã Cục (Knight Opening)
  { moves: ['b0c2', 'g6g5', 'h0g2', 'h9g7', 'c3c4', 'b9c7', 'b2e2', 'h7e7'], weight: 10 },
  { moves: ['h0g2', 'c6c5', 'b0c2', 'b9c7', 'g3g4', 'h9g7', 'h2e2', 'b7e7'], weight: 10 },
];

type BookMap = Map<string, Map<string, number>>;
let cachedBook: BookMap | null = null;

function buildBook(): BookMap {
  if (cachedBook) return cachedBook;
  const book: BookMap = new Map();

  for (const line of OPENING_LINES) {
    const board = parseFenFast(STARTING_FEN);
    for (const uci of line.moves) {
      const packed = uciToPackedMove(board, uci);
      if (packed === null) break;

      const key = `${board.hashHi}:${board.hashLo}`;
      let entries = book.get(key);
      if (!entries) {
        entries = new Map();
        book.set(key, entries);
      }
      entries.set(uci, (entries.get(uci) || 0) + line.weight);
      makeMoveFast(board, packed);
    }
  }

  cachedBook = book;
  return book;
}

export function probeOpeningBook(board: FastBoard, bookRate: number): string | null {
  if (bookRate <= 0) return null;
  if (bookRate < 1 && Math.random() > bookRate) return null;

  const book = buildBook();
  const key = `${board.hashHi}:${board.hashLo}`;
  const entries = book.get(key);
  if (!entries || entries.size === 0) return null;

  let totalWeight = 0;
  for (const w of entries.values()) totalWeight += w;
  let roll = Math.random() * totalWeight;

  for (const [uci, w] of entries.entries()) {
    roll -= w;
    if (roll <= 0) {
      const packed = uciToPackedMove(board, uci);
      if (packed !== null) return moveToUci(packed);
    }
  }

  const first = entries.keys().next().value;
  if (first) {
    const packed = uciToPackedMove(board, first);
    if (packed !== null) return moveToUci(packed);
  }
  return null;
}
