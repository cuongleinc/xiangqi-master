// ==========================================
// Board -> Screen coordinate mapping
// ==========================================
//
// Engine rows: 0 = Red's back rank, 9 = Black's back rank.
// Standard view (flipped = false): Red at BOTTOM, Black at TOP.
// Flipped view  (flipped = true):  Black at BOTTOM, Red at TOP (also mirrors files a..i).

export const BOARD_ROWS = 10;
export const BOARD_COLS = 9;

export function toScreenRow(row: number, flipped: boolean = false): number {
  return flipped ? row : BOARD_ROWS - 1 - row;
}

export function toScreenCol(col: number, flipped: boolean = false): number {
  return flipped ? BOARD_COLS - 1 - col : col;
}

export function colToX(
  col: number,
  cellSize: number,
  padding: number,
  flipped: boolean = false,
): number {
  return padding + toScreenCol(col, flipped) * cellSize;
}

export function rowToY(
  row: number,
  cellSize: number,
  padding: number,
  flipped: boolean = false,
): number {
  return padding + toScreenRow(row, flipped) * cellSize;
}
