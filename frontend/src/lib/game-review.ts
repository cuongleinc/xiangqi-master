import { calculateAccuracyFromClassifications } from '@repo/xiangqi-core';
import { Color, MoveClassification } from '@repo/shared';

export interface ReviewMove {
  moveNumber: number;
  side: Color;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  evaluationBefore?: number;
  evaluationAfter?: number;
  bestMoveBefore?: string;
  classification?: MoveClassification;
  isCheck: boolean;
  isCapture: boolean;
  capturedPiece?: number;
}

export interface EvalPoint {
  ply: number;
  scoreRedCp: number;
  side?: Color;
  classification?: MoveClassification;
}

export interface CriticalMistake {
  plyIndex: number; // 0-based index into moves[]
  moveNumber: number; // 1-based ply number
  side: Color;
  playedUci: string;
  bestMoveUci: string | null;
  fenBefore: string;
  fenAfter: string;
  evalBeforeRedCp: number;
  evalAfterRedCp: number;
  cpLoss: number;
  classification: MoveClassification;
}

export interface SideSummary {
  counts: Record<MoveClassification, number>;
  counted: number;
  accuracy: number | null;
}

export interface GameReviewSummary {
  red: SideSummary;
  black: SideSummary;
  evalPoints: EvalPoint[];
  mistakes: CriticalMistake[];
  missingEvalCount: number;
}

const SEVERITY_ORDER: Record<MoveClassification, number> = {
  [MoveClassification.BLUNDER]: 0,
  [MoveClassification.MISTAKE]: 1,
  [MoveClassification.INACCURACY]: 2,
  [MoveClassification.GOOD]: 3,
  [MoveClassification.EXCELLENT]: 4,
  [MoveClassification.BEST]: 5,
};

function createEmptyCounts(): Record<MoveClassification, number> {
  return {
    [MoveClassification.BEST]: 0,
    [MoveClassification.EXCELLENT]: 0,
    [MoveClassification.GOOD]: 0,
    [MoveClassification.INACCURACY]: 0,
    [MoveClassification.MISTAKE]: 0,
    [MoveClassification.BLUNDER]: 0,
  };
}

export function buildGameReviewSummary(moves: ReviewMove[]): GameReviewSummary {
  const redCounts = createEmptyCounts();
  const blackCounts = createEmptyCounts();
  let redCounted = 0;
  let blackCounted = 0;
  let missingEvalCount = 0;

  const evalPoints: EvalPoint[] = [];
  const startScore = moves[0]?.evaluationBefore ?? 0;
  evalPoints.push({ ply: 0, scoreRedCp: startScore });

  let prevScore = startScore;
  const mistakes: CriticalMistake[] = [];

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i]!;
    const hasEval =
      typeof m.evaluationAfter === 'number' && Number.isFinite(m.evaluationAfter);
    const hasBefore =
      typeof m.evaluationBefore === 'number' && Number.isFinite(m.evaluationBefore);

    if (!hasEval || !m.classification) {
      missingEvalCount++;
    }

    const evalBeforeRedCp = hasBefore ? m.evaluationBefore! : prevScore;
    const evalAfterRedCp = hasEval ? m.evaluationAfter! : evalBeforeRedCp;
    prevScore = evalAfterRedCp;

    evalPoints.push({
      ply: i + 1,
      scoreRedCp: evalAfterRedCp,
      side: m.side,
      classification: m.classification,
    });

    if (m.classification && m.classification in redCounts) {
      if (m.side === Color.RED) {
        redCounts[m.classification]++;
        redCounted++;
      } else {
        blackCounts[m.classification]++;
        blackCounted++;
      }
    }

    if (hasEval) {
      const evalBeforeMover = m.side === Color.RED ? evalBeforeRedCp : -evalBeforeRedCp;
      const evalAfterMover = m.side === Color.RED ? evalAfterRedCp : -evalAfterRedCp;
      const cpLoss = Math.max(0, evalBeforeMover - evalAfterMover);

      const isFlaggedCls =
        m.classification === MoveClassification.BLUNDER ||
        m.classification === MoveClassification.MISTAKE ||
        m.classification === MoveClassification.INACCURACY;

      if (isFlaggedCls || cpLoss >= 90) {
        const cls: MoveClassification = isFlaggedCls
          ? m.classification!
          : cpLoss >= 250
            ? MoveClassification.BLUNDER
            : cpLoss >= 150
              ? MoveClassification.MISTAKE
              : MoveClassification.INACCURACY;

        mistakes.push({
          plyIndex: i,
          moveNumber: m.moveNumber,
          side: m.side,
          playedUci: m.uci,
          bestMoveUci: m.bestMoveBefore ?? null,
          fenBefore: m.fenBefore,
          fenAfter: m.fenAfter,
          evalBeforeRedCp,
          evalAfterRedCp,
          cpLoss,
          classification: cls,
        });
      }
    }
  }

  mistakes.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.classification] - SEVERITY_ORDER[b.classification];
    if (sevDiff !== 0) return sevDiff;
    return b.cpLoss - a.cpLoss;
  });

  return {
    red: {
      counts: redCounts,
      counted: redCounted,
      accuracy:
        redCounted > 0 ? calculateAccuracyFromClassifications(redCounts, redCounted) : null,
    },
    black: {
      counts: blackCounts,
      counted: blackCounted,
      accuracy:
        blackCounted > 0 ? calculateAccuracyFromClassifications(blackCounts, blackCounted) : null,
    },
    evalPoints,
    mistakes,
    missingEvalCount,
  };
}
