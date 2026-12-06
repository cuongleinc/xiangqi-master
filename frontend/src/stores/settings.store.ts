import { create } from 'zustand';
import { AI_LEVELS, Color } from '@repo/shared';
import type { Difficulty } from '@repo/shared';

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

  setDifficulty: (d: Difficulty) => void;
  setPlayerColor: (c: Color) => void;
  toggleSfx: () => void;
  toggleMusic: () => void;
  toggleLegalMoves: () => void;
  toggleCoordinates: () => void;
  toggleEvalBar: () => void;
  toggleCoachMode: () => void;
  toggleFlip: () => void;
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

function loadSettings(): Partial<SettingsStoreState> {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      return {
        ...parsed,
        difficulty: migrateDifficulty(parsed.difficulty),
        playerColor: parsed.playerColor === Color.BLACK ? Color.BLACK : Color.RED,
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
}));
