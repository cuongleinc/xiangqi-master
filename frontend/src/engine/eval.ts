import {
  EMPTY,
  RED_KING,
  RED_ADVISOR,
  RED_ELEPHANT,
  RED_HORSE,
  RED_CHARIOT,
  RED_CANNON,
  RED_SOLDIER,
} from './types';
import { FastBoard } from './board-fast';

// ==========================================
// Tapered Xiangqi Evaluation (MG/EG + PST + Structural Bonuses)
// All PSTs are indexed [row * 9 + col] where row 0 = Red back rank, row 9 = Black back rank.
// Returns score from SIDE-TO-MOVE perspective in centipawns.
// ==========================================

export const PIECE_VALUE_MG = [0, 0, 200, 200, 410, 900, 450, 95];
export const PIECE_VALUE_EG = [0, 0, 210, 210, 440, 960, 410, 175];

// Phase weights per piece (Chariot=4, Cannon=2, Horse=2, others=0 -> max phase = 24)
const PHASE_WEIGHT = [0, 0, 0, 0, 2, 4, 2, 0];
const MAX_PHASE = 24;

// Chariot PST (row 0 -> 9): strong on files, rank 7 (enemy cannon rank), central files
const CHARIOT_PST = [
  -6,  6,  4, 12,  0, 12,  4,  6, -6, // row 0 (back rank)
   0, 10,  8, 14,  8, 14,  8, 10,  0, // row 1
  -2,  6,  4, 12,  8, 12,  4,  6, -2, // row 2
   4,  8,  6, 14, 12, 14,  6,  8,  4, // row 3
   6, 12, 10, 18, 16, 18, 10, 12,  6, // row 4 (riverbank)
  10, 16, 14, 22, 18, 22, 14, 16, 10, // row 5 (crossed river)
  12, 18, 16, 24, 20, 24, 16, 18, 12, // row 6 (enemy soldier rank)
  14, 24, 20, 26, 20, 26, 20, 24, 14, // row 7 (enemy cannon rank)
  12, 20, 18, 22, 16, 22, 18, 20, 12, // row 8
   8, 12, 10, 14, 12, 14, 10, 12,  8, // row 9 (enemy back rank)
];

// Horse PST: penalize corners/edges, reward central/outpost squares
const HORSE_PST = [
   0, -8,  2,  0, -4,  0,  2, -8,  0, // row 0
  -4,  2,  4,  6, -2,  6,  4,  2, -4, // row 1
   0,  4, 14,  8, 12,  8, 14,  4,  0, // row 2 (proper horse)
   2,  8, 12, 14, 14, 14, 12,  8,  2, // row 3
   4, 10, 16, 18, 16, 18, 16, 10,  4, // row 4
   6, 14, 20, 22, 20, 22, 20, 14,  6, // row 5
   8, 16, 24, 26, 22, 26, 24, 16,  8, // row 6
   6, 14, 22, 24, 18, 24, 22, 14,  6, // row 7 (wo-cao horse threat)
   2,  8, 12, 14,  8, 14, 12,  8,  2, // row 8
  -6,  0,  4,  2, -4,  2,  4,  0, -6, // row 9
];

// Cannon PST: strong on central file (col 4), riverbank, and enemy home rank
const CANNON_PST = [
   0,  0,  2,  4,  6,  4,  2,  0,  0, // row 0
   2,  4,  4,  6,  8,  6,  4,  4,  2, // row 1
   4,  6,  8,  8, 22,  8,  8,  6,  4, // row 2 (central cannon col 4!)
   2,  4,  6,  8, 12,  8,  6,  4,  2, // row 3
   4,  6, 10, 12, 14, 12, 10,  6,  4, // row 4 (riverbank cannon)
   4,  8, 10, 12, 14, 12, 10,  8,  4, // row 5
   2,  6,  8, 10, 12, 10,  8,  6,  2, // row 6
   4,  8,  6,  8,  6,  8,  6,  8,  4, // row 7
   2,  4,  4,  2,  0,  2,  4,  4,  2, // row 8
   4,  6,  4,  2,  0,  2,  4,  6,  4, // row 9 (bottom-rank cannon)
];

// Soldier PST: low value before river, huge leap once crossed river & near palace
const SOLDIER_PST_MG = [
   0,  0,  0,  0,  0,  0,  0,  0,  0, // row 0
   0,  0,  0,  0,  0,  0,  0,  0,  0, // row 1
   0,  0,  0,  0,  0,  0,  0,  0,  0, // row 2
  -2,  0,  4,  0,  8,  0,  4,  0, -2, // row 3 (initial soldier)
   4,  0, 10,  0, 16,  0, 10,  0,  4, // row 4
  18, 26, 36, 44, 52, 44, 36, 26, 18, // row 5 (just crossed!)
  24, 34, 48, 60, 72, 60, 48, 34, 24, // row 6
  28, 40, 56, 72, 84, 72, 56, 40, 28, // row 7
  16, 28, 44, 62, 74, 62, 44, 28, 16, // row 8
   0,  4, 10, 18, 22, 18, 10,  4,  0, // row 9 (old pawn on back rank)
];

const SOLDIER_PST_EG = [
   0,  0,  0,  0,  0,  0,  0,  0,  0,
   0,  0,  0,  0,  0,  0,  0,  0,  0,
   0,  0,  0,  0,  0,  0,  0,  0,  0,
   0,  0,  6,  0, 10,  0,  6,  0,  0,
   8,  0, 14,  0, 22,  0, 14,  0,  8,
  26, 36, 48, 60, 68, 60, 48, 36, 26,
  36, 48, 64, 80, 92, 80, 64, 48, 36,
  40, 56, 76, 98,112, 98, 76, 56, 40,
  22, 36, 58, 82, 96, 82, 58, 36, 22,
   0,  4, 10, 18, 20, 18, 10,  4,  0,
];

// Advisor & Elephant positional tweaks (prefer central link at e1 / e2)
const ADVISOR_PST = [
   0, 0, 0,  6, 0,  6, 0, 0, 0,
   0, 0, 0,  0,16,  0, 0, 0, 0,
   0, 0, 0,  8, 0,  8, 0, 0, 0,
];

const ELEPHANT_PST = [
   0, 0,  4, 0, 0, 0,  4, 0, 0,
   0, 0,  0, 0, 0, 0,  0, 0, 0,
   2, 0,  0, 0,16, 0,  0, 0, 2,
   0, 0,  0, 0, 0, 0,  0, 0, 0,
   0, 0, -2, 0, 0, 0, -2, 0, 0,
];

const KING_PST = [
   0, 0, 0,  4, 12,  4, 0, 0, 0,
   0, 0, 0, -2,  2, -2, 0, 0, 0,
   0, 0, 0, -8, -6, -8, 0, 0, 0,
];

/**
 * Evaluate board from SIDE-TO-MOVE perspective (in centipawns).
 */
export function evaluateFast(b: FastBoard): number {
  const sq = b.squares;
  let mgRed = 0;
  let egRed = 0;
  let mgBlack = 0;
  let egBlack = 0;
  let phase = 0;

  let redAdvisors = 0;
  let redElephants = 0;
  let blackAdvisors = 0;
  let blackElephants = 0;

  for (let idx = 0; idx < 90; idx++) {
    const p = sq[idx]!;
    if (p === EMPTY) continue;

    const r = Math.floor(idx / 9);
    const c = idx % 9;

    if (p <= RED_SOLDIER) {
      phase += PHASE_WEIGHT[p]!;
      const matMg = PIECE_VALUE_MG[p]!;
      const matEg = PIECE_VALUE_EG[p]!;
      mgRed += matMg;
      egRed += matEg;

      switch (p) {
        case RED_KING: {
          const pst = KING_PST[r * 9 + c] || 0;
          mgRed += pst;
          egRed += pst;
          break;
        }
        case RED_ADVISOR: {
          redAdvisors++;
          const pst = ADVISOR_PST[r * 9 + c] || 0;
          mgRed += pst;
          egRed += pst;
          break;
        }
        case RED_ELEPHANT: {
          redElephants++;
          const pst = ELEPHANT_PST[r * 9 + c] || 0;
          mgRed += pst;
          egRed += pst;
          break;
        }
        case RED_HORSE: {
          const pst = HORSE_PST[idx]!;
          mgRed += pst;
          egRed += pst;
          break;
        }
        case RED_CHARIOT: {
          const pst = CHARIOT_PST[idx]!;
          mgRed += pst;
          egRed += pst;
          break;
        }
        case RED_CANNON: {
          const pst = CANNON_PST[idx]!;
          mgRed += pst;
          egRed += pst;
          // Central cannon alignment bonus when enemy king is on file 4
          if (c === 4 && b.blackKingSq % 9 === 4) {
            mgRed += 20;
          }
          break;
        }
        case RED_SOLDIER: {
          mgRed += SOLDIER_PST_MG[idx]!;
          egRed += SOLDIER_PST_EG[idx]!;
          break;
        }
      }
    } else {
      const pType = p - 7;
      phase += PHASE_WEIGHT[pType]!;
      const matMg = PIECE_VALUE_MG[pType]!;
      const matEg = PIECE_VALUE_EG[pType]!;
      mgBlack += matMg;
      egBlack += matEg;

      const mr = 9 - r;
      const mIdx = mr * 9 + c;

      switch (pType) {
        case RED_KING: {
          const pst = KING_PST[mIdx] || 0;
          mgBlack += pst;
          egBlack += pst;
          break;
        }
        case RED_ADVISOR: {
          blackAdvisors++;
          const pst = ADVISOR_PST[mIdx] || 0;
          mgBlack += pst;
          egBlack += pst;
          break;
        }
        case RED_ELEPHANT: {
          blackElephants++;
          const pst = ELEPHANT_PST[mIdx] || 0;
          mgBlack += pst;
          egBlack += pst;
          break;
        }
        case RED_HORSE: {
          const pst = HORSE_PST[mIdx]!;
          mgBlack += pst;
          egBlack += pst;
          break;
        }
        case RED_CHARIOT: {
          const pst = CHARIOT_PST[mIdx]!;
          mgBlack += pst;
          egBlack += pst;
          break;
        }
        case RED_CANNON: {
          const pst = CANNON_PST[mIdx]!;
          mgBlack += pst;
          egBlack += pst;
          if (c === 4 && b.redKingSq % 9 === 4) {
            mgBlack += 20;
          }
          break;
        }
        case RED_SOLDIER: {
          mgBlack += SOLDIER_PST_MG[mIdx]!;
          egBlack += SOLDIER_PST_EG[mIdx]!;
          break;
        }
      }
    }
  }

  // Full defense bonus (士象全): 2 advisors + 2 elephants protect king well
  if (redAdvisors === 2 && redElephants === 2) {
    mgRed += 25;
    egRed += 30;
  }
  if (blackAdvisors === 2 && blackElephants === 2) {
    mgBlack += 25;
    egBlack += 30;
  }

  // Hollow palace penalty if advisors are completely gone while heavy pieces remain
  if (redAdvisors === 0 && phase >= 8) {
    mgRed -= 35;
  }
  if (blackAdvisors === 0 && phase >= 8) {
    mgBlack -= 35;
  }

  // Tempo bonus
  const tempo = b.isRedTurn ? 12 : -12;

  const clampedPhase = Math.min(MAX_PHASE, phase);
  const mgScore = mgRed - mgBlack;
  const egScore = egRed - egBlack;
  const redScore = Math.round((mgScore * clampedPhase + egScore * (MAX_PHASE - clampedPhase)) / MAX_PHASE) + tempo;

  return b.isRedTurn ? redScore : -redScore;
}
