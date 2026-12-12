import { describe, it, expect } from 'vitest';
import { GameManager, generateLegalMoves } from '@repo/xiangqi-core';
import { STARTING_FEN, PieceCode } from '@repo/shared';
import { XIANGQI_PUZZLES } from '../../data/puzzles';
import { XIANGQI_OPENINGS, detectOpening } from '../../data/openings';
import { XIANGQI_ENDGAMES } from '../../data/endgames';
import {
  ATMOSPHERE_PRESETS,
  BOARD_THEMES,
  PIECE_THEMES,
} from '../../data/themes';
import { explainMove } from '../move-explainer';

describe('Tactical Puzzles (XIANGQI_PUZZLES)', () => {
  it('verifies all 12 puzzles have legal solutions ending in red_wins checkmate', () => {
    expect(XIANGQI_PUZZLES.length).toBe(12);

    for (const puzzle of XIANGQI_PUZZLES) {
      expect(puzzle.solutions.length).toBeGreaterThan(0);
      expect(puzzle.stepNotes.vi.length).toBe(puzzle.solutions[0]!.length);
      expect(puzzle.stepNotes.en.length).toBe(puzzle.solutions[0]!.length);
      expect(puzzle.stepNotes.zh.length).toBe(puzzle.solutions[0]!.length);

      for (const line of puzzle.solutions) {
        const gm = new GameManager(puzzle.fen);
        for (const uci of line) {
          const res = gm.makeMove(uci);
          expect(res.success, `${puzzle.id} move ${uci} failed: ${res.error}`).toBe(true);
        }
        expect(gm.getState().status, `${puzzle.id} did not end in red_wins`).toBe('red_wins');
      }
    }
  });
});

describe('Opening Manuals & Live Detector (XIANGQI_OPENINGS)', () => {
  it('verifies all 12 opening manuals have legal 14-ply games, matching notes, and legal matchSequences', () => {
    expect(XIANGQI_OPENINGS.length).toBe(12);

    for (const op of XIANGQI_OPENINGS) {
      expect(op.canonicalMoves.length).toBe(14);
      expect(op.moveNotes.vi.length).toBe(op.canonicalMoves.length);
      expect(op.moveNotes.en.length).toBe(op.canonicalMoves.length);
      expect(op.moveNotes.zh.length).toBe(op.canonicalMoves.length);
      expect(op.classicSource.vi.length).toBeGreaterThan(3);
      expect(op.keyLesson.vi.length).toBeGreaterThan(5);

      for (const seq of [op.canonicalMoves, ...op.matchSequences]) {
        const gm = new GameManager(STARTING_FEN);
        for (const uci of seq) {
          const res = gm.makeMove(uci);
          expect(res.success, `${op.id} move ${uci} illegal`).toBe(true);
        }
      }
    }
  });

  it('detects the most specific opening including 1-ply families and mirrors', () => {
    expect(detectOpening([])).toBeNull();
    expect(detectOpening(['h2e2'])?.id).toBe('central-cannon-screen-horses');
    expect(detectOpening(['b2e2'])?.id).toBe('central-cannon-screen-horses');
    expect(detectOpening(['c3c4'])?.id).toBe('pawn-vs-cannon');
    expect(detectOpening(['h2e2', 'h7e7'])?.id).toBe('same-direction-cannons');
    expect(detectOpening(['h2e2', 'h9g7', 'h0g2', 'b9c7'])?.id).toBe(
      'central-cannon-screen-horses',
    );
    expect(
      detectOpening(['h2e2', 'h9g7', 'h0g2', 'i9h9', 'i0h0', 'g6g5', 'h0h6'])?.id,
    ).toBe('central-cannon-crossed-chariot');
    expect(detectOpening(['c3c4', 'h7e7'])?.id).toBe('pawn-vs-cannon');
    expect(detectOpening(['g0e2'])?.id).toBe('elephant-opening');
  });
});

describe('Detailed Move Explainer (explainMove)', () => {
  it('explains centralizing Cannon move in Vietnamese and English', () => {
    const gm = new GameManager(STARTING_FEN);
    const fenBefore = gm.getFen();
    const res = gm.makeMove('h2e2');
    expect(res.success).toBe(true);

    const viDetail = explainMove({
      uci: 'h2e2',
      fenBefore,
      fenAfter: res.fen!,
      classification: 'BEST',
      evaluationBefore: 10,
      evaluationAfter: 35,
      locale: 'vi',
    });

    expect(viDetail.readable).toBe('P2=5');
    expect(viDetail.verbose).toBe('Pháo 2 bình 5');
    expect(viDetail.headline).toContain('tối ưu');
    expect(viDetail.reasons.some((r) => r.includes('trung lộ 5'))).toBe(true);

    const enDetail = explainMove({
      uci: 'h2e2',
      fenBefore,
      fenAfter: res.fen!,
      classification: 'EXCELLENT',
      locale: 'en',
    });
    expect(enDetail.readable).toBe('C2=5');
    expect(enDetail.verbose).toBe('Cannon 2 =5');
  });

  it('warns on hanging capture blunder and suggests stronger alternative', () => {
    const gm = new GameManager(STARTING_FEN);
    const fenBefore = gm.getFen();
    // Moving Red Chariot to capture or drop into enemy capture? Let us use i0i1 or h2h9 (captured by Black Horse/Rook!)
    const res = gm.makeMove('h2h9');
    expect(res.success).toBe(true);

    const detail = explainMove({
      uci: 'h2h9',
      fenBefore,
      fenAfter: res.fen!,
      classification: 'BLUNDER',
      evaluationBefore: 15,
      evaluationAfter: -380,
      bestMoveBefore: 'h2e2',
      isCapture: true,
      capturedPiece: PieceCode.BLACK_HORSE,
      locale: 'vi',
    });

    expect(detail.deltaCp).toBe(-395);
    expect(detail.headline).toContain('Sai lầm nghiêm trọng');
    expect(detail.reasons.some((r) => r.includes('Cảnh báo'))).toBe(true);
    expect(detail.alternative?.readable).toBe('P2=5');
    expect(detail.alternative?.verbose).toBe('Pháo 2 bình 5');
  });
});

describe('Classical Endgames Trainer (XIANGQI_ENDGAMES)', () => {
  it('verifies all 10 endgames parse cleanly, start in playing state with legal moves, and have trilingual copy', () => {
    expect(XIANGQI_ENDGAMES.length).toBe(10);

    for (const eg of XIANGQI_ENDGAMES) {
      expect(eg.targetMoves).toBeGreaterThanOrEqual(10);
      expect(eg.title.vi.length).toBeGreaterThan(3);
      expect(eg.title.en.length).toBeGreaterThan(3);
      expect(eg.title.zh.length).toBeGreaterThan(1);
      expect(eg.hintText.vi.length).toBeGreaterThan(5);

      const gm = new GameManager(eg.fen);
      expect(gm.getState().status, `${eg.id} not in playing status`).toBe('playing');
      expect(
        generateLegalMoves(gm.getState().board, gm.getTurn()).length,
        `${eg.id} too few legal moves`,
      ).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('Atmosphere & Board/Piece Themes Registry', () => {
  it('verifies all 5 presets map cleanly to valid board and piece themes', () => {
    expect(ATMOSPHERE_PRESETS.length).toBe(5);
    for (const preset of ATMOSPHERE_PRESETS) {
      expect(BOARD_THEMES[preset.boardTheme]).toBeDefined();
      expect(PIECE_THEMES[preset.pieceTheme]).toBeDefined();
      expect(preset.name.vi.length).toBeGreaterThan(2);
      expect(preset.name.en.length).toBeGreaterThan(2);
      expect(preset.name.zh.length).toBeGreaterThan(1);
    }
  });
});
