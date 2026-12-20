// ==========================================
// Client-side Xiangqi Engine Types & Constants
// Self-contained ESM (zero workspace CJS imports so Vite Worker bundles cleanly)
// ==========================================

export type EngineDifficulty =
  | 'novice'
  | 'beginner'
  | 'club'
  | 'advanced'
  | 'master'
  | 'grandmaster';

export interface LevelSearchProfile {
  movetimeMs: number;
  maxDepth: number;
  noiseCp: number;
  bookRate: number;
}

export const LEVEL_PROFILES: Record<EngineDifficulty, LevelSearchProfile> = {
  novice:      { movetimeMs: 150,  maxDepth: 1, noiseCp: 180, bookRate: 0.0  },
  beginner:    { movetimeMs: 250,  maxDepth: 2, noiseCp: 75,  bookRate: 0.3  },
  club:        { movetimeMs: 450,  maxDepth: 3, noiseCp: 25,  bookRate: 0.6  },
  advanced:    { movetimeMs: 900,  maxDepth: 4, noiseCp: 5,   bookRate: 0.85 },
  master:      { movetimeMs: 1600, maxDepth: 6, noiseCp: 0,   bookRate: 1.0  },
  grandmaster: { movetimeMs: 3000, maxDepth: 8, noiseCp: 0,   bookRate: 1.0  },
};

export type PikafishPhase =
  | 'idle'
  | 'downloading'
  | 'initializing'
  | 'ready'
  | 'fallback'
  | 'error';

export interface PikafishStatus {
  phase: PikafishPhase;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  cached: boolean;
  threads: number;
  nnueInfo: string | null;
  errorReason: string | null;
}

export const EMPTY = 0;
export const RED_KING = 1;
export const RED_ADVISOR = 2;
export const RED_ELEPHANT = 3;
export const RED_HORSE = 4;
export const RED_CHARIOT = 5;
export const RED_CANNON = 6;
export const RED_SOLDIER = 7;

export const BLACK_KING = 8;
export const BLACK_ADVISOR = 9;
export const BLACK_ELEPHANT = 10;
export const BLACK_HORSE = 11;
export const BLACK_CHARIOT = 12;
export const BLACK_CANNON = 13;
export const BLACK_SOLDIER = 14;

export interface SearchOptions {
  movetimeMs?: number;
  maxDepth?: number;
  difficulty?: EngineDifficulty;
  historyFens?: string[];
  multiPv?: number;
}

export interface MultiPvLine {
  rank: 1 | 2 | 3;
  move: string;
  /** Evaluation in centipawns from RED's perspective (+ = Red better, - = Black better) */
  scoreRedCp: number;
  depth: number;
  pv: string[];
}

export interface MultiPvResult {
  lines: MultiPvLine[];
  depth: number;
  nodes: number;
  nps: number;
  engineSource: 'pikafish' | 'standard';
}

export interface SearchResult {
  bestMove: string | null;
  /** Evaluation in centipawns from RED's perspective (+ = Red better, - = Black better) */
  scoreRedCp: number;
  depth: number;
  nodes: number;
  nps: number;
  pv: string[];
  fromBook?: boolean;
  engineSource?: 'standard' | 'pikafish';
}

export interface WorkerRequest {
  requestId: number;
  type: 'bestMove' | 'evaluate' | 'multiPv';
  fen: string;
  options?: SearchOptions;
}

export interface WorkerResponse {
  requestId: number;
  result?: SearchResult;
  multiPvResult?: MultiPvResult;
  error?: string;
}
