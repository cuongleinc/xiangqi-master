import { describe, it, expect } from 'vitest';
import { GameManager, generateLegalMoves } from '@repo/xiangqi-core';
import { STARTING_FEN, PieceCode, Color, MoveClassification } from '@repo/shared';
import { XIANGQI_PUZZLES } from '../../data/puzzles';
import { XIANGQI_OPENINGS, detectOpening } from '../../data/openings';
import { XIANGQI_ENDGAMES } from '../../data/endgames';
import {
  ATMOSPHERE_PRESETS,
  BOARD_THEMES,
  PIECE_THEMES,
} from '../../data/themes';
import { explainMove } from '../move-explainer';
import { buildGameReviewSummary } from '../game-review';
import {
  buildShareUrl,
  parseSharedFenFromUrl,
  validateCustomFen,
} from '../fen-validator';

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

describe('Board Editor FEN Validator & Share URL (fen-validator)', () => {
  it('accepts STARTING_FEN, valid endgame FEN, and normalizes Pikafish N/B letters', () => {
    expect(validateCustomFen(STARTING_FEN).valid).toBe(true);
    expect(validateCustomFen(XIANGQI_ENDGAMES[0]!.fen).valid).toBe(true);

    // Pikafish notation with N/n and B/b and WXF side 'r'
    const pfFen = 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR r - - 0 1';
    const res = validateCustomFen(pfFen);
    expect(res.valid).toBe(true);
    expect(res.normalizedFen).toContain('RHEAKAEHR');
    expect(res.normalizedFen).toContain(' w ');
  });

  it('rejects missing king, flying generals, illegal elephant/advisor/soldier squares, and opponent in check', () => {
    // Missing Red King
    expect(validateCustomFen('4k4/9/9/9/9/9/9/9/9/9 w - - 0 1').errors).toContain(
      'missing_red_king',
    );
    // Flying generals
    expect(validateCustomFen('4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1').errors).toContain(
      'flying_generals',
    );
    // Illegal elephant crossed river
    expect(validateCustomFen('4k4/9/9/9/9/4E4/9/9/9/3K5 w - - 0 1').errors).toContain(
      'illegal_elephant_square',
    );
    // Illegal advisor outside palace
    expect(validateCustomFen('4k4/9/9/9/9/9/9/9/9/A2K5 w - - 0 1').errors).toContain(
      'illegal_advisor_square',
    );
    // Illegal Red soldier behind rank 3
    expect(validateCustomFen('4k4/9/9/9/9/9/9/9/P8/3K5 w - - 0 1').errors).toContain(
      'illegal_soldier_square',
    );
    // Opponent (Black) already in check when it is Red's turn
    expect(validateCustomFen('4k4/9/9/9/9/9/9/9/4R4/3K5 w - - 0 1').errors).toContain(
      'opponent_in_check',
    );
  });

  it('round-trips valid FEN through share URL query parameter and rejects invalid ones', () => {
    const url = buildShareUrl(STARTING_FEN);
    const search = url.slice(url.indexOf('?'));
    expect(parseSharedFenFromUrl(search)).toBe(STARTING_FEN);
    expect(parseSharedFenFromUrl('?fen=invalid-fen')).toBeNull();
    expect(parseSharedFenFromUrl('?fen=4k4/9/9/9/9/9/9/9/9/4K4%20w')).toBeNull();
  });
});

describe('Game Review Summary Builder (game-review)', () => {
  it('computes accuracy, classification counts, eval curve, and sorts mistakes by severity', () => {
    const summary = buildGameReviewSummary([
      {
        moveNumber: 1,
        side: Color.RED,
        uci: 'h2e2',
        fenBefore: STARTING_FEN,
        fenAfter: STARTING_FEN,
        evaluationBefore: 10,
        evaluationAfter: 25,
        bestMoveBefore: 'h2e2',
        classification: MoveClassification.BEST,
        isCheck: false,
        isCapture: false,
      },
      {
        moveNumber: 2,
        side: Color.BLACK,
        uci: 'h9g7',
        fenBefore: STARTING_FEN,
        fenAfter: STARTING_FEN,
        evaluationBefore: 25,
        evaluationAfter: 145,
        bestMoveBefore: 'h7e7',
        classification: MoveClassification.INACCURACY,
        isCheck: false,
        isCapture: false,
      },
      {
        moveNumber: 3,
        side: Color.RED,
        uci: 'h2h9',
        fenBefore: STARTING_FEN,
        fenAfter: STARTING_FEN,
        evaluationBefore: 145,
        evaluationAfter: -310,
        bestMoveBefore: 'h0g2',
        classification: MoveClassification.BLUNDER,
        isCheck: false,
        isCapture: true,
      },
    ]);

    expect(summary.evalPoints.length).toBe(4);
    expect(summary.evalPoints[0]!.scoreRedCp).toBe(10);
    expect(summary.evalPoints[3]!.scoreRedCp).toBe(-310);

    expect(summary.red.counted).toBe(2);
    expect(summary.red.counts[MoveClassification.BEST]).toBe(1);
    expect(summary.red.counts[MoveClassification.BLUNDER]).toBe(1);
    expect(summary.black.counted).toBe(1);
    expect(summary.black.counts[MoveClassification.INACCURACY]).toBe(1);

    expect(summary.mistakes.length).toBe(2);
    expect(summary.mistakes[0]!.classification).toBe(MoveClassification.BLUNDER);
    expect(summary.mistakes[0]!.cpLoss).toBe(455);
    expect(summary.mistakes[1]!.classification).toBe(MoveClassification.INACCURACY);
    expect(summary.mistakes[1]!.cpLoss).toBe(120);
  });
});
