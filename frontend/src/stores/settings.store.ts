import { create } from 'zustand';
import { AI_LEVELS, Color } from '@repo/shared';
import type { Difficulty } from '@repo/shared';
import {
  ATMOSPHERE_PRESETS,
  BOARD_THEMES,
  PIECE_THEMES,
  getAtmospherePreset,
  type AtmosphereId,
  type BoardThemeId,
  type PieceThemeId,
} from '../data/themes';

interface SettingsStoreState {
  difficulty: Difficulty;
  playerColor: Color;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  showLegalMoves: boolean;
  showCoordinates: boolean;
  showEvalBar: boolean;
  coachMode: boolean;
  flipBoard: boolean;
  atmosphere: AtmosphereId;
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;

  setDifficulty: (d: Difficulty) => void;
  setPlayerColor: (c: Color) => void;
  toggleSfx: () => void;
  toggleMusic: () => void;
  toggleLegalMoves: () => void;
  toggleCoordinates: () => void;
  toggleEvalBar: () => void;
  toggleCoachMode: () => void;
  toggleFlip: () => void;
  applyAtmospherePreset: (id: AtmosphereId) => void;
  setBoardTheme: (id: BoardThemeId) => void;
  setPieceTheme: (id: PieceThemeId) => void;
}

const STORAGE_KEY = 'xiangqi-settings-v2';
const LEGACY_STORAGE_KEY = 'xiangqi-settings';

function migrateDifficulty(raw: unknown): Difficulty {
  if (typeof raw === 'string') {
    if ((AI_LEVELS as readonly string[]).includes(raw)) {
      return raw as Difficulty;
    }
    switch (raw) {
      case 'easy': return 'novice';
      case 'medium': return 'club';
      case 'hard': return 'advanced';
      case 'expert': return 'master';
    }
  }
  return 'club';
}

function sanitizeAtmosphere(raw: unknown): AtmosphereId {
  return typeof raw === 'string' && ATMOSPHERE_PRESETS.some((p) => p.id === raw)
    ? (raw as AtmosphereId)
    : 'sandalwood';
}

function sanitizeBoardTheme(raw: unknown): BoardThemeId {
  return typeof raw === 'string' && raw in BOARD_THEMES
    ? (raw as BoardThemeId)
    : 'sandalwood';
}

function sanitizePieceTheme(raw: unknown): PieceThemeId {
  return typeof raw === 'string' && raw in PIECE_THEMES
    ? (raw as PieceThemeId)
    : 'boxwood';
}

function loadSettings(): Partial<SettingsStoreState> {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      return {
        ...parsed,
        difficulty: migrateDifficulty(parsed.difficulty),
        playerColor: parsed.playerColor === Color.BLACK ? Color.BLACK : Color.RED,
        atmosphere: sanitizeAtmosphere(parsed.atmosphere),
        boardTheme: sanitizeBoardTheme(parsed.boardTheme),
        pieceTheme: sanitizePieceTheme(parsed.pieceTheme),
      };
    }
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsed = JSON.parse(rawLegacy);
      return {
        difficulty: migrateDifficulty(parsed.difficulty),
        musicEnabled: parsed.soundEnabled ?? false,
        showLegalMoves: parsed.showLegalMoves ?? true,
        showCoordinates: parsed.showCoordinates ?? true,
        flipBoard: parsed.flipBoard ?? false,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveSettings(state: SettingsStoreState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        difficulty: state.difficulty,
        playerColor: state.playerColor,
        sfxEnabled: state.sfxEnabled,
        musicEnabled: state.musicEnabled,
        showLegalMoves: state.showLegalMoves,
        showCoordinates: state.showCoordinates,
        showEvalBar: state.showEvalBar,
        coachMode: state.coachMode,
        flipBoard: state.flipBoard,
        atmosphere: state.atmosphere,
        boardTheme: state.boardTheme,
        pieceTheme: state.pieceTheme,
      }),
    );
  } catch {
    // ignore storage errors
  }
}

const saved = loadSettings();

export const useSettingsStore = create<SettingsStoreState>((set, get) => ({
  difficulty: saved.difficulty ?? 'club',
  playerColor: saved.playerColor ?? Color.RED,
  sfxEnabled: saved.sfxEnabled ?? true,
  musicEnabled: saved.musicEnabled ?? false,
  showLegalMoves: saved.showLegalMoves ?? true,
  showCoordinates: saved.showCoordinates ?? true,
  showEvalBar: saved.showEvalBar ?? true,
  coachMode: saved.coachMode ?? true,
  flipBoard: saved.flipBoard ?? false,
  atmosphere: saved.atmosphere ?? 'sandalwood',
  boardTheme: saved.boardTheme ?? 'sandalwood',
  pieceTheme: saved.pieceTheme ?? 'boxwood',

  setDifficulty: (d) => {
    set({ difficulty: d });
    saveSettings(get());
  },
  setPlayerColor: (c) => {
    set({ playerColor: c });
    saveSettings(get());
  },
  toggleSfx: () => {
    set({ sfxEnabled: !get().sfxEnabled });
    saveSettings(get());
  },
  toggleMusic: () => {
    set({ musicEnabled: !get().musicEnabled });
    saveSettings(get());
  },
  toggleLegalMoves: () => {
    set({ showLegalMoves: !get().showLegalMoves });
    saveSettings(get());
  },
  toggleCoordinates: () => {
    set({ showCoordinates: !get().showCoordinates });
    saveSettings(get());
  },
  toggleEvalBar: () => {
    set({ showEvalBar: !get().showEvalBar });
    saveSettings(get());
  },
  toggleCoachMode: () => {
    set({ coachMode: !get().coachMode });
    saveSettings(get());
  },
  toggleFlip: () => {
    set({ flipBoard: !get().flipBoard });
    saveSettings(get());
  },
  applyAtmospherePreset: (id) => {
    const preset = getAtmospherePreset(id);
    set({
      atmosphere: preset.id,
      boardTheme: preset.boardTheme,
      pieceTheme: preset.pieceTheme,
    });
    saveSettings(get());
  },
  setBoardTheme: (id) => {
    set({ boardTheme: id });
    saveSettings(get());
  },
  setPieceTheme: (id) => {
    set({ pieceTheme: id });
    saveSettings(get());
  },
}));
