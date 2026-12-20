import {
  EMPTY,
  LEVEL_PROFILES,
  RED_CHARIOT,
  RED_CANNON,
  RED_HORSE,
  BLACK_CHARIOT,
  BLACK_CANNON,
  BLACK_HORSE,
  type MultiPvLine,
  type MultiPvResult,
  type SearchOptions,
  type SearchResult,
} from './types';
import {
  FastBoard,
  parseFenFast,
  makeMoveFast,
  unmakeMoveFast,
  makeNullMoveFast,
  isInCheckFast,
  generatePseudoMovesFast,
  generateLegalMovesFast,
  moveFrom,
  moveTo,
  moveCaptured,
  movePiece,
  moveToUci,
  computeFenZobrist,
} from './board-fast';
import { evaluateFast, PIECE_VALUE_MG } from './eval';
import { probeOpeningBook } from './opening-book';

// ==========================================
// Xiangqi Search Engine: Iterative Deepening + PVS + TT + Quiescence + LMR + NMP
// ==========================================

const INF = 100_000;
const MATE_SCORE = 30_000;
const MAX_PLY = 48;

// Transposition Table (65,536 entries using parallel typed arrays for zero GC)
const TT_SIZE = 1 << 16;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 1;
const TT_LOWER = 2; // alpha/fail-high (beta cutoff)
const TT_UPPER = 3; // beta/fail-low

const ttKeyHi = new Int32Array(TT_SIZE);
const ttKeyLo = new Int32Array(TT_SIZE);
const ttMove = new Int32Array(TT_SIZE);
const ttScore = new Int32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE);

function clearTT() {
  ttFlag.fill(0);
}

function scoreToTT(score: number, ply: number): number {
  if (score > MATE_SCORE - 500) return score + ply;
  if (score < -MATE_SCORE + 500) return score - ply;
  return score;
}

function scoreFromTT(score: number, ply: number): number {
  if (score > MATE_SCORE - 500) return score - ply;
  if (score < -MATE_SCORE + 500) return score + ply;
  return score;
}

// Pre-allocated move buffers per ply to eliminate allocations in search
const MOVE_BUF = new Int32Array(MAX_PLY * 160);
const SCORE_BUF = new Int32Array(MAX_PLY * 160);
const KILLERS = new Int32Array(MAX_PLY * 2);
const HISTORY = new Int32Array(15 * 90);

function pieceTypeValue(p: number): number {
  if (p === EMPTY) return 0;
  const t = p <= 7 ? p : p - 7;
  return t === 1 ? 10000 : PIECE_VALUE_MG[t]!;
}

function hasMajorPieces(b: FastBoard): boolean {
  const sq = b.squares;
  if (b.isRedTurn) {
    for (let i = 0; i < 90; i++) {
      const p = sq[i]!;
      if (p === RED_CHARIOT || p === RED_CANNON || p === RED_HORSE) return true;
    }
  } else {
    for (let i = 0; i < 90; i++) {
      const p = sq[i]!;
      if (p === BLACK_CHARIOT || p === BLACK_CANNON || p === BLACK_HORSE) return true;
    }
  }
  return false;
}

class SearchContext {
  board: FastBoard;
  nodes = 0;
  startTime = 0;
  deadline = 0;
  aborted = false;
  historySet = new Set<string>();
  plyHashesHi = new Int32Array(MAX_PLY + 4);
  plyHashesLo = new Int32Array(MAX_PLY + 4);

  constructor(board: FastBoard, movetimeMs: number, historyFens?: string[]) {
    this.board = board;
    this.startTime = performance.now();
    this.deadline = this.startTime + movetimeMs;

    if (historyFens && historyFens.length > 0) {
      // Count positions seen 2+ times or recent game history for repetition avoidance
      const counts = new Map<string, number>();
      for (const fen of historyFens) {
        try {
          const [hi, lo] = computeFenZobrist(fen);
          const k = `${hi}:${lo}`;
          const next = (counts.get(k) || 0) + 1;
          counts.set(k, next);
          if (next >= 2) this.historySet.add(k);
        } catch {
          // ignore malformed historical FEN
        }
      }
    }
  }

  checkTime() {
    if ((this.nodes & 1023) === 0 && performance.now() >= this.deadline) {
      this.aborted = true;
    }
  }

  isRepetitionInPath(ply: number): boolean {
    const hi = this.board.hashHi;
    const lo = this.board.hashLo;
    for (let p = ply - 2; p >= 0; p -= 2) {
      if (this.plyHashesHi[p] === hi && this.plyHashesLo[p] === lo) {
        return true;
      }
    }
    if (ply > 0 && this.historySet.has(`${hi}:${lo}`)) {
      return true;
    }
    return false;
  }

  scoreMoves(start: number, end: number, ttBest: number, ply: number) {
    for (let i = start; i < end; i++) {
      const m = MOVE_BUF[i]!;
      if (m === ttBest) {
        SCORE_BUF[i] = 1_000_000;
        continue;
      }
      const cap = moveCaptured(m);
      if (cap !== EMPTY) {
        const victimVal = pieceTypeValue(cap);
        const attackerVal = pieceTypeValue(movePiece(m));
        SCORE_BUF[i] = 100_000 + victimVal * 10 - Math.floor(attackerVal / 10);
      } else if (m === KILLERS[ply * 2]) {
        SCORE_BUF[i] = 90_000;
      } else if (m === KILLERS[ply * 2 + 1]) {
        SCORE_BUF[i] = 80_000;
      } else {
        SCORE_BUF[i] = HISTORY[movePiece(m) * 90 + moveTo(m)]!;
      }
    }
  }

  pickBestMove(start: number, end: number, index: number): number {
    let bestIdx = index;
    let bestScore = SCORE_BUF[index]!;
    for (let j = index + 1; j < end; j++) {
      const s = SCORE_BUF[j]!;
      if (s > bestScore) {
        bestScore = s;
        bestIdx = j;
      }
    }
    if (bestIdx !== index) {
      const tmpM = MOVE_BUF[index]!;
      MOVE_BUF[index] = MOVE_BUF[bestIdx]!;
      MOVE_BUF[bestIdx] = tmpM;
      const tmpS = SCORE_BUF[index]!;
      SCORE_BUF[index] = SCORE_BUF[bestIdx]!;
      SCORE_BUF[bestIdx] = tmpS;
    }
    return MOVE_BUF[index]!;
  }

  quiescence(alpha: number, beta: number, ply: number, qPly: number): number {
    this.nodes++;
    this.checkTime();
    if (this.aborted) return 0;

    const standPat = evaluateFast(this.board);
    if (qPly >= 6 || ply >= MAX_PLY - 1) return standPat;

    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;

    const bufStart = ply * 160;
    const bufEnd = generatePseudoMovesFast(this.board, MOVE_BUF, bufStart, true);
    this.scoreMoves(bufStart, bufEnd, 0, ply);

    const movingRed = this.board.isRedTurn;

    for (let i = bufStart; i < bufEnd; i++) {
      const m = this.pickBestMove(bufStart, bufEnd, i);
      // Delta pruning for clearly hopeless captures
      const capVal = pieceTypeValue(moveCaptured(m));
      if (standPat + capVal + 180 < alpha) continue;

      makeMoveFast(this.board, m);
      if (isInCheckFast(this.board, movingRed)) {
        unmakeMoveFast(this.board, m);
        continue;
      }
      const score = -this.quiescence(-beta, -alpha, ply + 1, qPly + 1);
      unmakeMoveFast(this.board, m);

      if (this.aborted) return 0;
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }

    return alpha;
  }

  negamax(depth: number, alpha: number, beta: number, ply: number, allowNull: boolean): number {
    this.nodes++;
    this.checkTime();
    if (this.aborted) return 0;

    if (ply > 0 && this.isRepetitionInPath(ply)) {
      // Slight contempt to avoid passive draws when ahead, neutral otherwise
      return -15;
    }

    if (ply >= MAX_PLY - 1) {
      return evaluateFast(this.board);
    }

    const inCheck = isInCheckFast(this.board, this.board.isRedTurn);
    if (inCheck && depth === 0) {
      depth = 1; // Check extension at horizon
    }

    if (depth <= 0) {
      return this.quiescence(alpha, beta, ply, 0);
    }

    // TT lookup
    const ttIdx = (this.board.hashLo & TT_MASK) >>> 0;
    let ttBest = 0;
    const isPv = beta - alpha > 1;
    if (ttFlag[ttIdx] !== 0 && ttKeyHi[ttIdx] === this.board.hashHi && ttKeyLo[ttIdx] === this.board.hashLo) {
      ttBest = ttMove[ttIdx]!;
      if (!isPv && ply > 0 && ttDepth[ttIdx]! >= depth) {
        const tScore = scoreFromTT(ttScore[ttIdx]!, ply);
        const flag = ttFlag[ttIdx]!;
        if (flag === TT_EXACT) return tScore;
        if (flag === TT_LOWER && tScore >= beta) return tScore;
        if (flag === TT_UPPER && tScore <= alpha) return tScore;
      }
    }

    // Null Move Pruning
    if (allowNull && !inCheck && !isPv && depth >= 3 && hasMajorPieces(this.board)) {
      const R = depth >= 6 ? 3 : 2;
      makeNullMoveFast(this.board);
      const nullScore = -this.negamax(depth - 1 - R, -beta, -beta + 1, ply + 1, false);
      makeNullMoveFast(this.board);
      if (this.aborted) return 0;
      if (nullScore >= beta) return beta;
    }

    this.plyHashesHi[ply] = this.board.hashHi;
    this.plyHashesLo[ply] = this.board.hashLo;

    const bufStart = ply * 160;
    const bufEnd = generatePseudoMovesFast(this.board, MOVE_BUF, bufStart, false);
    this.scoreMoves(bufStart, bufEnd, ttBest, ply);

    const movingRed = this.board.isRedTurn;
    let legalMovesCount = 0;
    let bestScore = -INF;
    let bestMove = 0;
    const origAlpha = alpha;

    for (let i = bufStart; i < bufEnd; i++) {
      const m = this.pickBestMove(bufStart, bufEnd, i);

      makeMoveFast(this.board, m);
      if (isInCheckFast(this.board, movingRed)) {
        unmakeMoveFast(this.board, m);
        continue;
      }

      legalMovesCount++;
      const isQuiet = moveCaptured(m) === EMPTY;
      const givesCheck = isInCheckFast(this.board, this.board.isRedTurn);
      const extension = givesCheck ? 1 : 0;

      let score: number;
      if (legalMovesCount === 1) {
        score = -this.negamax(depth - 1 + extension, -beta, -alpha, ply + 1, true);
      } else {
        // Late Move Reduction (LMR) for late quiet moves
        let reduction = 0;
        if (depth >= 3 && legalMovesCount >= 4 && isQuiet && !inCheck && !givesCheck) {
          reduction = legalMovesCount >= 10 ? 2 : 1;
        }
        score = -this.negamax(depth - 1 - reduction + extension, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && (reduction > 0 || score < beta)) {
          score = -this.negamax(depth - 1 + extension, -beta, -alpha, ply + 1, true);
        }
      }

      unmakeMoveFast(this.board, m);
      if (this.aborted) return 0;

      if (score > bestScore) {
        bestScore = score;
        bestMove = m;
        if (score > alpha) {
          alpha = score;
          if (alpha >= beta) {
            if (isQuiet) {
              KILLERS[ply * 2 + 1] = KILLERS[ply * 2]!;
              KILLERS[ply * 2] = m;
              const hIdx = movePiece(m) * 90 + moveTo(m);
              HISTORY[hIdx] = Math.min(50_000, HISTORY[hIdx]! + depth * depth);
            }
            break;
          }
        }
      }
    }

    // Checkmate OR Stalemate: in Xiangqi, having 0 legal moves ALWAYS loses!
    if (legalMovesCount === 0) {
      return -MATE_SCORE + ply;
    }

    // Store in TT
    ttKeyHi[ttIdx] = this.board.hashHi;
    ttKeyLo[ttIdx] = this.board.hashLo;
    ttMove[ttIdx] = bestMove;
    ttScore[ttIdx] = scoreToTT(bestScore, ply);
    ttDepth[ttIdx] = depth;
    ttFlag[ttIdx] = bestScore <= origAlpha ? TT_UPPER : bestScore >= beta ? TT_LOWER : TT_EXACT;

    return bestScore;
  }
}

function extractPvFromTT(board: FastBoard, maxLen: number): string[] {
  const pv: string[] = [];
  const applied: number[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < maxLen; i++) {
    const key = `${board.hashHi}:${board.hashLo}`;
    if (seen.has(key)) break;
    seen.add(key);

    const ttIdx = (board.hashLo & TT_MASK) >>> 0;
    if (ttFlag[ttIdx] === 0 || ttKeyHi[ttIdx] !== board.hashHi || ttKeyLo[ttIdx] !== board.hashLo) {
      break;
    }
    const m = ttMove[ttIdx]!;
    if (!m) break;

    // Verify move legality before pushing
    const legal = generateLegalMovesFast(board);
    let isLegal = false;
    for (let j = 0; j < legal.length; j++) {
      if (legal[j] === m) {
        isLegal = true;
        break;
      }
    }
    if (!isLegal) break;

    pv.push(moveToUci(m));
    makeMoveFast(board, m);
    applied.push(m);
  }

  for (let i = applied.length - 1; i >= 0; i--) {
    unmakeMoveFast(board, applied[i]!);
  }
  return pv;
}

export function searchPosition(fen: string, options: SearchOptions = {}): SearchResult {
  const difficulty = options.difficulty;
  const profile = difficulty ? LEVEL_PROFILES[difficulty] : undefined;

  const movetimeMs = options.movetimeMs ?? profile?.movetimeMs ?? 450;
  const maxDepth = options.maxDepth ?? profile?.maxDepth ?? 5;
  const noiseCp = profile?.noiseCp ?? 0;
  const bookRate = profile?.bookRate ?? 0;

  const board = parseFenFast(fen);
  const legalMoves = generateLegalMovesFast(board);

  if (legalMoves.length === 0) {
    return {
      bestMove: null,
      scoreRedCp: board.isRedTurn ? -MATE_SCORE : MATE_SCORE,
      depth: 0,
      nodes: 0,
      nps: 0,
      pv: [],
    };
  }

  // Opening book probe for natural play at higher levels
  if (difficulty && bookRate > 0) {
    const bookMove = probeOpeningBook(board, bookRate);
    if (bookMove) {
      const staticRed = board.isRedTurn ? evaluateFast(board) : -evaluateFast(board);
      return {
        bestMove: bookMove,
        scoreRedCp: staticRed,
        depth: 0,
        nodes: 1,
        nps: 0,
        pv: [bookMove],
        fromBook: true,
      };
    }
  }

  clearTT();
  KILLERS.fill(0);
  HISTORY.fill(0);

  const ctx = new SearchContext(board, movetimeMs, options.historyFens);

  // If skill noise is configured (Novice / Beginner / Club), score every legal root move
  // and select with calibrated human-like tolerance so lower levels feel natural and beatable.
  if (noiseCp > 0) {
    const scored: { move: number; score: number }[] = [];
    const targetDepth = Math.max(1, maxDepth);

    for (let i = 0; i < legalMoves.length; i++) {
      const m = legalMoves[i]!;
      makeMoveFast(board, m);
      const s = -ctx.negamax(targetDepth - 1, -INF, INF, 1, true);
      unmakeMoveFast(board, m);
      scored.push({ move: m, score: s });
      if (ctx.aborted && scored.length >= 3) break;
    }

    scored.sort((a, b) => b.score - a.score);
    const best = scored[0]!;

    // Pick among moves with controlled noise; still avoid hanging mate unless novice
    let chosen = best;
    let bestNoisy = -INF;
    for (const candidate of scored) {
      // Never walk straight into checkmate on Club/Beginner if a non-mate exists
      if (noiseCp <= 80 && best.score > -MATE_SCORE + 500 && candidate.score <= -MATE_SCORE + 500) {
        continue;
      }
      const jitter = (Math.random() * 2 - 1) * noiseCp;
      const noisyScore = candidate.score + jitter;
      if (noisyScore > bestNoisy) {
        bestNoisy = noisyScore;
        chosen = candidate;
      }
    }

    const elapsedSec = Math.max(0.001, (performance.now() - ctx.startTime) / 1000);
    const uci = moveToUci(chosen.move);
    const scoreRedCp = board.isRedTurn ? best.score : -best.score;
    return {
      bestMove: uci,
      scoreRedCp,
      depth: targetDepth,
      nodes: ctx.nodes,
      nps: Math.round(ctx.nodes / elapsedSec),
      pv: [uci],
    };
  }

  // Full-strength Iterative Deepening (for Advanced / Master / Grandmaster / Analysis / Hints)
  let bestMove = legalMoves[0]!;
  let bestScore = 0;
  let completedDepth = 0;

  for (let depth = 1; depth <= maxDepth; depth++) {
    const score = ctx.negamax(depth, -INF, INF, 0, true);
    if (ctx.aborted) break;

    const ttIdx = (board.hashLo & TT_MASK) >>> 0;
    if (ttFlag[ttIdx] !== 0 && ttKeyHi[ttIdx] === board.hashHi && ttKeyLo[ttIdx] === board.hashLo && ttMove[ttIdx]) {
      bestMove = ttMove[ttIdx]!;
    }
    bestScore = score;
    completedDepth = depth;

    // Stop early if forced mate is found
    if (Math.abs(score) > MATE_SCORE - 100) break;
    if (performance.now() - ctx.startTime > movetimeMs * 0.65) break;
  }

  // Fallback if depth 1 somehow timed out
  if (completedDepth === 0) {
    bestScore = evaluateFast(board);
    completedDepth = 1;
  }

  const pv = extractPvFromTT(board, 6);
  const bestUci = moveToUci(bestMove);
  if (pv.length === 0) pv.push(bestUci);

  const elapsedSec = Math.max(0.001, (performance.now() - ctx.startTime) / 1000);
  const scoreRedCp = board.isRedTurn ? bestScore : -bestScore;

  return {
    bestMove: bestUci,
    scoreRedCp,
    depth: completedDepth,
    nodes: ctx.nodes,
    nps: Math.round(ctx.nodes / elapsedSec),
    pv,
  };
}

export function searchMultiPv(fen: string, options: SearchOptions = {}): MultiPvResult {
  const k = Math.min(3, Math.max(1, options.multiPv ?? 3));
  const movetimeMs = options.movetimeMs ?? 650;
  const targetDepth = Math.min(options.maxDepth ?? 3, 3);

  const board = parseFenFast(fen);
  const legalMoves = generateLegalMovesFast(board);

  if (legalMoves.length === 0) {
    return {
      lines: [],
      depth: 0,
      nodes: 0,
      nps: 0,
      engineSource: 'standard',
    };
  }

  clearTT();
  KILLERS.fill(0);
  HISTORY.fill(0);

  const ctx = new SearchContext(board, movetimeMs, options.historyFens);
  const scored: Array<{ move: number; score: number }> = [];

  for (let i = 0; i < legalMoves.length; i++) {
    const m = legalMoves[i]!;
    makeMoveFast(board, m);
    const s = -ctx.negamax(targetDepth - 1, -INF, INF, 1, true);
    unmakeMoveFast(board, m);
    if (ctx.aborted && scored.length >= k) break;
    scored.push({ move: m, score: s });
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, k);
  const lines: MultiPvLine[] = top.map((entry, idx) => {
    const uci = moveToUci(entry.move);
    let pv: string[] = [uci];
    makeMoveFast(board, entry.move);
    try {
      const tail = extractPvFromTT(board, 4);
      pv = [uci, ...tail];
    } finally {
      unmakeMoveFast(board, entry.move);
    }

    return {
      rank: (idx + 1) as 1 | 2 | 3,
      move: uci,
      scoreRedCp: board.isRedTurn ? entry.score : -entry.score,
      depth: targetDepth,
      pv,
    };
  });

  const elapsedSec = Math.max(0.001, (performance.now() - ctx.startTime) / 1000);
  return {
    lines,
    depth: targetDepth,
    nodes: ctx.nodes,
    nps: Math.round(ctx.nodes / elapsedSec),
    engineSource: 'standard',
  };
}
