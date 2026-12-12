import { AI_LEVELS, Color } from '@repo/shared';
import type { Difficulty } from '@repo/shared';

export interface LevelStats {
  wins: number;
  losses: number;
  draws: number;
  bestAccuracy: number | null;
}

export interface PracticeStats {
  totalGames: number;
  currentStreak: number;
  bestStreak: number;
  byLevel: Record<Difficulty, LevelStats>;
}

export interface SavedMoveRecord {
  moveNumber: number;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  evaluationBefore?: number;
  evaluationAfter?: number;
  bestMoveBefore?: string;
  classification?: string;
  isCheck: boolean;
  isCapture: boolean;
  capturedPiece?: number;
}

export interface SavedGameState {
  gameId: string;
  fen: string;
  playerColor: Color;
  difficulty: Difficulty;
  hintsRemaining: number;
  moves: SavedMoveRecord[];
  lastMoveUci: string | null;
  savedAt: string;
}

const STATS_KEY = 'xiangqi-practice-stats-v1';
const SAVED_GAME_KEY = 'xiangqi-saved-game-v1';
const PUZZLES_SOLVED_KEY = 'xiangqi-puzzles-solved-v1';
const OPENINGS_MASTERED_KEY = 'xiangqi-openings-mastered-v1';
const ENDGAMES_CLEARED_KEY = 'xiangqi-endgames-cleared-v1';

export function loadSolvedPuzzles(): string[] {
  try {
    const raw = localStorage.getItem(PUZZLES_SOLVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markPuzzleSolved(puzzleId: string): string[] {
  const existing = loadSolvedPuzzles();
  if (existing.includes(puzzleId)) return existing;
  const next = [...existing, puzzleId];
  try {
    localStorage.setItem(PUZZLES_SOLVED_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadMasteredOpenings(): string[] {
  try {
    const raw = localStorage.getItem(OPENINGS_MASTERED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markOpeningMastered(openingId: string): string[] {
  const existing = loadMasteredOpenings();
  if (existing.includes(openingId)) return existing;
  const next = [...existing, openingId];
  try {
    localStorage.setItem(OPENINGS_MASTERED_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function loadClearedEndgames(): string[] {
  try {
    const raw = localStorage.getItem(ENDGAMES_CLEARED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markEndgameCleared(endgameId: string): string[] {
  const existing = loadClearedEndgames();
  if (existing.includes(endgameId)) return existing;
  const next = [...existing, endgameId];
  try {
    localStorage.setItem(ENDGAMES_CLEARED_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function createEmptyStats(): PracticeStats {
  const byLevel = {} as Record<Difficulty, LevelStats>;
  for (const lvl of AI_LEVELS) {
    byLevel[lvl] = { wins: 0, losses: 0, draws: 0, bestAccuracy: null };
  }
  return {
    totalGames: 0,
    currentStreak: 0,
    bestStreak: 0,
    byLevel,
  };
}

export function loadPracticeStats(): PracticeStats {
  const base = createEmptyStats();
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PracticeStats>;
    const merged: PracticeStats = {
      totalGames: typeof parsed.totalGames === 'number' ? parsed.totalGames : 0,
      currentStreak: typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      byLevel: { ...base.byLevel },
    };
    if (parsed.byLevel) {
      for (const lvl of AI_LEVELS) {
        const entry = parsed.byLevel[lvl];
        if (entry) {
          merged.byLevel[lvl] = {
            wins: entry.wins || 0,
            losses: entry.losses || 0,
            draws: entry.draws || 0,
            bestAccuracy: typeof entry.bestAccuracy === 'number' ? entry.bestAccuracy : null,
          };
        }
      }
    }
    return merged;
  } catch {
    return base;
  }
}

export function savePracticeStats(stats: PracticeStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

export function recordGameOutcome(
  current: PracticeStats,
  difficulty: Difficulty,
  outcome: 'win' | 'loss' | 'draw',
  playerAccuracy: number | null,
): PracticeStats {
  const prevLvl = current.byLevel[difficulty] || { wins: 0, losses: 0, draws: 0, bestAccuracy: null };
  const nextBestAcc =
    playerAccuracy !== null
      ? prevLvl.bestAccuracy !== null
        ? Math.max(prevLvl.bestAccuracy, playerAccuracy)
        : playerAccuracy
      : prevLvl.bestAccuracy;

  const nextStreak = outcome === 'win' ? current.currentStreak + 1 : 0;

  const next: PracticeStats = {
    totalGames: current.totalGames + 1,
    currentStreak: nextStreak,
    bestStreak: Math.max(current.bestStreak, nextStreak),
    byLevel: {
      ...current.byLevel,
      [difficulty]: {
        wins: prevLvl.wins + (outcome === 'win' ? 1 : 0),
        losses: prevLvl.losses + (outcome === 'loss' ? 1 : 0),
        draws: prevLvl.draws + (outcome === 'draw' ? 1 : 0),
        bestAccuracy: nextBestAcc,
      },
    },
  };

  savePracticeStats(next);
  return next;
}

export function loadSavedGame(): SavedGameState | null {
  try {
    const raw = localStorage.getItem(SAVED_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameState;
    if (!parsed || !parsed.gameId || !parsed.fen || !Array.isArray(parsed.moves)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveGame(state: SavedGameState): void {
  try {
    localStorage.setItem(SAVED_GAME_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVED_GAME_KEY);
  } catch {
    // ignore
  }
}
