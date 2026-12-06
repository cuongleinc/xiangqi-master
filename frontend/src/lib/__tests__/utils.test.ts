import { describe, it, expect } from 'vitest';
import { STARTING_FEN, PieceCode } from '@repo/shared';
import { uciToReadable, pvToReadable } from '../notation';
import { computeMaterialSummary } from '../material';

describe('WXF notation (uciToReadable & pvToReadable)', () => {
  it('formats Red Central Cannon horizontal move as C2=5', () => {
    expect(uciToReadable('h2e2', STARTING_FEN)).toBe('C2=5');
  });

  it('formats Red Horse advance with target file (H2+3)', () => {
    // h0 -> g2: Red right Horse (col 7 => file 2) advances to col 6 (file 3)
    expect(uciToReadable('h0g2', STARTING_FEN)).toBe('H2+3');
  });

  it('formats Red Chariot advance with step count (R1+1)', () => {
    // i0 -> i1: Red right Chariot (col 8 => file 1) advances 1 rank
    expect(uciToReadable('i0i1', STARTING_FEN)).toBe('R1+1');
  });

  it('formats Black Horse advance with target file (H8+7)', () => {
    // h9 -> g7: Black col 7 => file 8, moves to col 6 => file 7
    const fenAfterRed = 'rheakaehr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C4/9/RHEAKAEHR b - - 1 1';
    expect(uciToReadable('h9g7', fenAfterRed)).toBe('H8+7');
  });

  it('simulates multi-move PV cleanly in pvToReadable', () => {
    const pv = ['h2e2', 'h9g7', 'h0g2'];
    expect(pvToReadable(pv, STARTING_FEN)).toEqual(['C2=5', 'H8+7', 'H2+3']);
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
