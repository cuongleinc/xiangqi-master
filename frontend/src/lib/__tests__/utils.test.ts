import { describe, it, expect } from 'vitest';
import { STARTING_FEN, PieceCode } from '@repo/shared';
import { uciToReadable, uciToVerbose, uciToCoords, pvToReadable } from '../notation';
import { computeMaterialSummary } from '../material';

describe('Xiangqi notation (en / vi / zh & verbose)', () => {
  it('formats Red Central Cannon horizontal move as C2=5 in EN', () => {
    expect(uciToReadable('h2e2', STARTING_FEN)).toBe('C2=5');
  });

  it('formats Red Horse advance with target file (H2+3) in EN', () => {
    expect(uciToReadable('h0g2', STARTING_FEN)).toBe('H2+3');
  });

  it('formats Red Chariot advance with step count (R1+1) in EN', () => {
    expect(uciToReadable('i0i1', STARTING_FEN)).toBe('R1+1');
  });

  it('formats Black Horse advance with target file (H8+7) in EN', () => {
    const fenAfterRed = 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RHEAKAEHR b - - 1 1';
    expect(uciToReadable('h9g7', fenAfterRed)).toBe('H8+7');
  });

  it('simulates multi-move PV cleanly in pvToReadable (EN & VI)', () => {
    const pv = ['h2e2', 'h9g7', 'h0g2'];
    expect(pvToReadable(pv, STARTING_FEN)).toEqual(['C2=5', 'H8+7', 'H2+3']);
    expect(pvToReadable(pv, STARTING_FEN, 'vi')).toEqual(['P2=5', 'M8+7', 'M2+3']);
  });

  it('formats Vietnamese short & verbose notation accurately', () => {
    const fenAfterRed = 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RHEAKAEHR b - - 1 1';
    expect(uciToReadable('h2e2', STARTING_FEN, 'vi')).toBe('P2=5');
    expect(uciToReadable('h0g2', STARTING_FEN, 'vi')).toBe('M2+3');
    expect(uciToReadable('i0i1', STARTING_FEN, 'vi')).toBe('X1+1');
    expect(uciToReadable('h9g7', fenAfterRed, 'vi')).toBe('M8+7');

    expect(uciToVerbose('h2e2', STARTING_FEN, 'vi')).toBe('Pháo 2 bình 5');
    expect(uciToVerbose('i0i1', STARTING_FEN, 'vi')).toBe('Xe 1 tiến 1');
    expect(uciToVerbose('h0g2', STARTING_FEN, 'vi')).toBe('Mã 2 tiến 3');
  });

  it('formats Chinese notation and parses UCI coords accurately', () => {
    const fenAfterRed = 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RHEAKAEHR b - - 1 1';
    expect(uciToReadable('h2e2', STARTING_FEN, 'zh')).toBe('炮二平五');
    expect(uciToReadable('h9g7', fenAfterRed, 'zh')).toBe('馬8進7');
    expect(uciToCoords('h2e2')).toEqual({ from: [2, 7], to: [2, 4] });
    expect(uciToCoords('bad')).toBeNull();
  });
});

describe('computeMaterialSummary', () => {
  it('returns zero captured pieces and 0 advantage at starting position', () => {
    const mat = computeMaterialSummary(STARTING_FEN);
    expect(mat.capturedRed).toEqual([]);
    expect(mat.capturedBlack).toEqual([]);
    expect(mat.redAdvantage).toBe(0);
  });

  it('detects captured Black Chariot (+9 advantage for Red)', () => {
    // Remove Black Chariot at a9
    const fen = '1heakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RHEAKAEHR w - - 0 1';
    const mat = computeMaterialSummary(fen);
    expect(mat.capturedBlack).toEqual([PieceCode.BLACK_CHARIOT]);
    expect(mat.capturedRed).toEqual([]);
    expect(mat.redAdvantage).toBe(9);
  });
});
