// ==========================================
// Game types
// ==========================================

import type { Color } from './pieces.types';

export type GameStatus = 'playing' | 'red_wins' | 'black_wins' | 'draw';

export type GameResultReason =
  | 'checkmate'
  | 'stalemate'
  | 'resign'
  | 'agreement'
  | 'fifty_move'
  | 'repetition'
  | 'perpetual_check'
  | 'perpetual_chase';

export type Difficulty =
  | 'novice'
  | 'beginner'
  | 'club'
  | 'advanced'
  | 'master'
  | 'grandmaster';

export const AI_LEVELS: readonly Difficulty[] = [
  'novice',
  'beginner',
  'club',
  'advanced',
  'master',
  'grandmaster',
] as const;

export type EngineTier = 'standard' | 'pikafish-premium';

export interface AiLevelConfig {
  id: Difficulty;
  level: number;
  elo: number;
  movetimeMs: number;
  maxDepth: number;
  noiseCp: number;
  bookRate: number; // 0..1 chance to use opening book
  engineTier: EngineTier;
  pikafishDepth?: number;
}

export const AI_LEVEL_CONFIG: Record<Difficulty, AiLevelConfig> = {
  novice:      { id: 'novice',      level: 1, elo: 800,  movetimeMs: 150,  maxDepth: 1, noiseCp: 180, bookRate: 0.0,  engineTier: 'standard' },
  beginner:    { id: 'beginner',    level: 2, elo: 1100, movetimeMs: 250,  maxDepth: 2, noiseCp: 75,  bookRate: 0.3,  engineTier: 'standard' },
  club:        { id: 'club',        level: 3, elo: 1400, movetimeMs: 450,  maxDepth: 3, noiseCp: 25,  bookRate: 0.6,  engineTier: 'standard' },
  advanced:    { id: 'advanced',    level: 4, elo: 1700, movetimeMs: 900,  maxDepth: 4, noiseCp: 5,   bookRate: 0.85, engineTier: 'standard' },
  master:      { id: 'master',      level: 5, elo: 2200, movetimeMs: 900,  maxDepth: 6, noiseCp: 0,   bookRate: 1.0,  engineTier: 'pikafish-premium', pikafishDepth: 10 },
  grandmaster: { id: 'grandmaster', level: 6, elo: 3000, movetimeMs: 2500, maxDepth: 8, noiseCp: 0,   bookRate: 1.0,  engineTier: 'pikafish-premium' },
};

export interface MoveRecord {
  moveNumber: number;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  evaluationBefore?: number;
  evaluationAfter?: number;
  classification?: string;
  isCheck: boolean;
  isCapture: boolean;
  capturedPiece?: number;
}

export interface GameResult {
  status: GameStatus;
  reason?: GameResultReason;
}

export interface GameStateData {
  id: string;
  fen: string;
  status: GameStatus;
  result?: string;
  moveCount: number;
  hintsRemaining: number;
  difficulty: Difficulty;
  isAiThinking: boolean;
  moves: MoveRecord[];
  recentAiMove?: {
    uci: string;
    fen: string;
  };
  createdAt: string;
  updatedAt: string;
}

export const DIFFICULTY_MOVETIME: Record<Difficulty, number> = {
  novice: 150,
  beginner: 250,
  club: 450,
  advanced: 900,
  master: 1600,
  grandmaster: 3000,
};
