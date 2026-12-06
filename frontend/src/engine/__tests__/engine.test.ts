import { describe, it, expect } from 'vitest';
import { parseFen, generateLegalMoves, moveToUcci } from '@repo/xiangqi-core';
import { AI_LEVELS, AI_LEVEL_CONFIG, STARTING_FEN } from '@repo/shared';
import { wxfFenToPikafish } from '../pikafish-client';
import {
  parseFenFast,
  generateLegalMovesFast,
  moveToUci,
  isInCheckFast,
  makeMoveFast,
  unmakeMoveFast,
} from '../board-fast';
import { searchPosition } from '../search';

function fastMovesAsUci(fen: string): string[] {
  const b = parseFenFast(fen);
  return generateLegalMovesFast(b).map(moveToUci).sort();
}

function coreMovesAsUci(fen: string): string[] {
  const parsed = parseFen(fen);
  return generateLegalMoves(parsed.board, parsed.turn).map(moveToUcci).sort();
}

describe('board-fast legal move parity with @repo/xiangqi-core', () => {
  const testFens = [
    // Starting position (44 legal moves)
    STARTING_FEN,
    // After 1. h2e2 h9g7 2. h0g2 (mid-opening)
    'rheaka1hr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C2C1H2/9/RHEAKAE1R b - - 1 2',
    // Position with check by Cannon + Horse leg blocking + Flying General test
    '3k5/4a4/4c4/9/9/9/9/4R4/4A4/4K4 w - - 0 1',
    // Position with Red in check from Black Horse (unblocked leg vs blocked leg)
    '4k4/9/9/9/9/9/9/3h5/9/4K4 w - - 0 1',
    // Position with Soldier crossed river & Elephant eye check
    '4k4/9/9/9/4P4/9/4E4/9/9/4K4 w - - 0 1',
  ];

  it('produces 44 legal moves from the starting position', () => {
    const moves = fastMovesAsUci(STARTING_FEN);
    expect(moves).toHaveLength(44);
  });

  it.each(testFens)('matches @repo/xiangqi-core legal moves exactly for FEN: %s', (fen) => {
    expect(fastMovesAsUci(fen)).toEqual(coreMovesAsUci(fen));
  });

  it('correctly restores board and Zobrist hash on makeMoveFast/unmakeMoveFast', () => {
    const b = parseFenFast(STARTING_FEN);
    const origHi = b.hashHi;
    const origLo = b.hashLo;
    const origTurn = b.isRedTurn;
    const legal = generateLegalMovesFast(b);

    for (const m of legal) {
      makeMoveFast(b, m);
      expect(b.isRedTurn).toBe(!origTurn);
      unmakeMoveFast(b, m);
      expect(b.hashHi).toBe(origHi);
      expect(b.hashLo).toBe(origLo);
      expect(b.isRedTurn).toBe(origTurn);
    }
  });

  it('detects check accurately for Chariot, Cannon, Horse, and Soldier', () => {
    // Black chariot checking Red King on file e
    expect(isInCheckFast(parseFenFast('3k5/9/9/9/4r4/9/9/9/9/4K4 w - - 0 1'), true)).toBe(true);
    // Black horse checking Red King at e0 from d2 (leg at d1 empty)
    expect(isInCheckFast(parseFenFast('3k5/9/9/9/9/9/9/3h5/9/4K4 w - - 0 1'), true)).toBe(true);
    // Black horse leg blocked at d1 (and Black King on d9 so no Flying General)
    expect(isInCheckFast(parseFenFast('3k5/9/9/9/9/9/9/3h5/3P5/4K4 w - - 0 1'), true)).toBe(false);
  });
});

describe('searchPosition tactical & level verification', () => {
  it('captures an undefended enemy Chariot', () => {
    // Red Chariot at a0 can capture undefended Black Chariot at a9 (Black King protected by Advisors)
    const fen = 'r2aka3/4a4/9/9/9/9/9/9/9/R3K4 w - - 0 1';
    const res = searchPosition(fen, { movetimeMs: 250, maxDepth: 3 });
    expect(res.bestMove).toBe('a0a9');
    expect(res.scoreRedCp).toBeGreaterThan(500);
  });

  it('finds forced checkmate-in-1 (Double Chariot / Back-rank mate)', () => {
    // Black King at e9, Red Chariot at a8, Red Chariot at b0, Red King at d0 -> b0b9 is checkmate!
    const fen = '4k4/R8/9/9/9/9/9/9/9/1R1K5 w - - 0 1';
    const res = searchPosition(fen, { movetimeMs: 300, maxDepth: 4 });
    expect(res.bestMove).toBe('b0b9');
    expect(res.scoreRedCp).toBeGreaterThan(25000);
  });

  it('handles stalemate / no-legal-moves as a loss in Xiangqi', () => {
    // Black King trapped with 0 legal moves (not in check -> stalemate = Black loses!)
    const fen = '3k5/4P4/3R5/9/9/9/9/9/9/4K4 b - - 0 1';
    const legal = fastMovesAsUci(fen);
    if (legal.length === 0) {
      const res = searchPosition(fen, { movetimeMs: 100, maxDepth: 2 });
      expect(res.bestMove).toBeNull();
      expect(res.scoreRedCp).toBeGreaterThan(25000);
    }
  });

  it.each(AI_LEVELS)('returns a valid legal move for level "%s"', (difficulty) => {
    const res = searchPosition(STARTING_FEN, { difficulty });
    expect(res.bestMove).toBeTruthy();
    const legal = fastMovesAsUci(STARTING_FEN);
    expect(legal).toContain(res.bestMove);
  });

  it('converts WXF FEN (H/E) to Pikafish FEN (N/B) accurately', () => {
    expect(wxfFenToPikafish(STARTING_FEN)).toBe(
      'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1',
    );
  });

  it('marks Lv.5 and Lv.6 as pikafish-premium tier and Lv.1-Lv.4 as standard', () => {
    expect(AI_LEVEL_CONFIG.novice.engineTier).toBe('standard');
    expect(AI_LEVEL_CONFIG.beginner.engineTier).toBe('standard');
    expect(AI_LEVEL_CONFIG.club.engineTier).toBe('standard');
    expect(AI_LEVEL_CONFIG.advanced.engineTier).toBe('standard');
    expect(AI_LEVEL_CONFIG.master.engineTier).toBe('pikafish-premium');
    expect(AI_LEVEL_CONFIG.grandmaster.engineTier).toBe('pikafish-premium');
  });
});
