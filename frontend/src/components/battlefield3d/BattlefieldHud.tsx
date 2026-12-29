import React from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color } from '@repo/shared';
import type { Difficulty } from '@repo/shared';
import { useBattlefield3dStore } from '../../stores/battlefield3d.store';
import { useSettingsStore } from '../../stores/settings.store';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';
import { CAMERA_PRESETS, CAMERA_PRESET_CONFIG } from './types';
import { EvaluationBar } from '../analysis/EvaluationBar';

interface BattlefieldHudProps {
  onExitTo2d: () => void;
}

export const BattlefieldHud: React.FC<BattlefieldHudProps> = ({ onExitTo2d }) => {
  const { t } = useTranslation();
  const turn = useBattlefield3dStore((s) => s.turn);
  const playerColor = useBattlefield3dStore((s) => s.playerColor);
  const difficulty = useBattlefield3dStore((s) => s.difficulty);
  const status = useBattlefield3dStore((s) => s.status);
  const resultReason = useBattlefield3dStore((s) => s.resultReason);
  const isAiThinking = useBattlefield3dStore((s) => s.isAiThinking);
  const moves = useBattlefield3dStore((s) => s.moves);
  const scoreRedCp = useBattlefield3dStore((s) => s.scoreRedCp);
  const cameraPreset = useBattlefield3dStore((s) => s.cameraPreset);
  const flipped = useBattlefield3dStore((s) => s.flipped);

  const initMatch = useBattlefield3dStore((s) => s.initMatch);
  const undoMove = useBattlefield3dStore((s) => s.undoMove);
  const requestHint = useBattlefield3dStore((s) => s.requestHint);
  const resign = useBattlefield3dStore((s) => s.resign);
  const setCameraPreset = useBattlefield3dStore((s) => s.setCameraPreset);
  const resetCamera = useBattlefield3dStore((s) => s.resetCamera);
  const toggleFlip = useBattlefield3dStore((s) => s.toggleFlip);
  const setDifficulty = useBattlefield3dStore((s) => s.setDifficulty);
  const setPlayerColor = useBattlefield3dStore((s) => s.setPlayerColor);

  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);
  const pikafishStatus = usePikafishStatus();

  const levelCfg = AI_LEVEL_CONFIG[difficulty];
  const playerWon =
    (status === 'red_wins' && playerColor === Color.RED) ||
    (status === 'black_wins' && playerColor === Color.BLACK);

  const canUndo =
    status === 'playing' &&
    moves.length > 0 &&
    !(playerColor === Color.BLACK && moves.length === 1);
  const canHint =
    status === 'playing' && !isAiThinking && turn === playerColor;

  return (
    <>
      {/* ─── Top Floating War-Room Bar ─── */}
      <header className="pointer-events-none fixed top-0 inset-x-0 z-40 px-2.5 sm:px-4 pt-2.5">
        <div className="pointer-events-auto max-w-[1380px] mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#16120D]/85 backdrop-blur-md border border-brass/35 shadow-xl">
          {/* Left: Back to Lobby + 3D Mode Badge */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExitTo2d}
              className="px-2.5 py-1.5 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border text-xs font-semibold text-ivory transition-colors whitespace-nowrap flex-shrink-0"
            >
              ← {t('puzzles.backToLobby')}
            </button>
            <span className="px-2.5 py-1 rounded-full bg-brass/20 border border-brass/50 text-[10.5px] font-semibold tracking-wide text-brass-light whitespace-nowrap flex-shrink-0 flex items-center gap-1">
              <span className="font-brush text-xs leading-none">戰</span>
              <span>{t('nav.battlefield3d')}</span>
            </span>
          </div>

          {/* Center: Camera Angle Presets + Flip */}
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-ink-card/90 border border-ink-border">
            {CAMERA_PRESETS.map((preset) => {
              const cfg = CAMERA_PRESET_CONFIG[preset];
              const active = cameraPreset === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCameraPreset(preset)}
                  title={`${cfg.label} (${cfg.shortLabel})`}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-brass text-ink font-bold shadow-sm'
                      : 'text-ivory-muted hover:text-ivory'
                  }`}
                >
                  <span className="hidden md:inline">{cfg.label} </span>
                  <span className="font-mono">{cfg.shortLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={toggleFlip}
              title="Xoay bàn cờ 180°"
              className="px-2 py-1 rounded-lg text-xs text-ivory-muted hover:text-brass-light transition-colors"
            >
              ⇅
            </button>
            <button
              type="button"
              onClick={resetCamera}
              title="Reset góc nhìn camera"
              className="px-2 py-1 rounded-lg text-xs text-ivory-muted hover:text-brass-light transition-colors"
            >
              ⟲
            </button>
          </div>

          {/* Right: AI Level + Side + New Match */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <select
              value={difficulty}
              onChange={(e) => {
                const next = e.target.value as Difficulty;
                useSettingsStore.getState().setDifficulty(next);
                setDifficulty(next);
              }}
              aria-label="Chọn cấp AI"
              className="px-2 py-1.5 rounded-lg bg-ink-card border border-ink-border text-[11.5px] font-semibold text-ivory focus:outline-none focus:border-brass"
            >
              {AI_LEVELS.map((lvl) => {
                const cfg = AI_LEVEL_CONFIG[lvl];
                const isPrem = cfg.engineTier === 'pikafish-premium';
                return (
                  <option key={lvl} value={lvl}>
                    Lv.{cfg.level} {t(`levels.${lvl}.name`)}{isPrem ? ' ✦' : ''}
                  </option>
                );
              })}
            </select>

            <div className="inline-flex p-0.5 rounded-lg bg-ink-card border border-ink-border">
              <button
                type="button"
                onClick={() => {
                  useSettingsStore.getState().setPlayerColor(Color.RED);
                  setPlayerColor(Color.RED);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${
                  playerColor === Color.RED
                    ? 'bg-cinnabar text-ivory'
                    : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                帥 Đỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  useSettingsStore.getState().setPlayerColor(Color.BLACK);
                  setPlayerColor(Color.BLACK);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors ${
                  playerColor === Color.BLACK
                    ? 'bg-brass text-ink'
                    : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                將 Đen
              </button>
            </div>

            <button
              type="button"
              onClick={() => initMatch()}
              className="px-2.5 py-1.5 rounded-lg bg-cinnabar hover:bg-cinnabar-bright border border-brass/45 text-[11.5px] font-bold text-ivory transition-colors whitespace-nowrap"
            >
              ↺ Ván mới
            </button>
          </div>
        </div>
      </header>

      {/* ─── Right Floating Action Rail ─── */}
      <aside className="fixed right-3 top-1/2 -translate-y-1/2 z-40 hidden sm:flex flex-col items-center gap-2.5 p-2 rounded-2xl bg-[#16120D]/80 backdrop-blur-md border border-brass/30 shadow-xl">
        <div className="h-[190px] py-1">
          <EvaluationBar
            scoreRedCpOverride={scoreRedCp}
            isThinking={isAiThinking}
            flipped={flipped}
          />
        </div>

        <div className="w-full h-px bg-ink-border/80" />

        <button
          type="button"
          onClick={requestHint}
          disabled={!canHint}
          title="Gợi ý nước đi (vẽ mũi tên vàng 3D)"
          className="w-10 h-10 rounded-xl bg-brass/15 hover:bg-brass/30 border border-brass/45 text-brass-light disabled:opacity-35 flex items-center justify-center text-base transition-colors"
        >
          💡
        </button>

        <button
          type="button"
          onClick={undoMove}
          disabled={!canUndo}
          title="Hoàn tác (Đi lại)"
          className="w-10 h-10 rounded-xl bg-ink-card hover:bg-ink-hover border border-ink-border text-ivory disabled:opacity-35 flex items-center justify-center text-base transition-colors"
        >
          ↺
        </button>

        <button
          type="button"
          onClick={toggleSfx}
          title={sfxEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          className={`w-10 h-10 rounded-xl border flex items-center justify-center text-base transition-colors ${
            sfxEnabled
              ? 'bg-jade/15 border-jade/45 text-jade'
              : 'bg-ink-card border-ink-border text-ivory-muted'
          }`}
        >
          {sfxEnabled ? '🔊' : '🔇'}
        </button>

        <button
          type="button"
          onClick={resign}
          disabled={status !== 'playing'}
          title="Xin thua"
          className="w-10 h-10 rounded-xl bg-cinnabar/15 hover:bg-cinnabar/30 border border-cinnabar/45 text-cinnabar-bright disabled:opacity-35 flex items-center justify-center text-sm transition-colors"
        >
          ⚑
        </button>
      </aside>

      {/* ─── Bottom-Left Subtle 3D Orbit Hint (Desktop) ─── */}
      <div className="pointer-events-none fixed bottom-3 left-3 z-40 hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16120D]/80 backdrop-blur-md border border-brass/25 text-[11px] text-ivory-muted shadow-lg">
        <span>Kéo xoay 360°</span>
        <span className="text-ivory-subtle">·</span>
        <span>Cuộn zoom</span>
      </div>

      {/* ─── Bottom-Center Compact Status & Mobile Actions Pill ─── */}
      <div className="pointer-events-none fixed bottom-3 inset-x-0 z-40 flex flex-col items-center gap-2 px-3">
        {(pikafishStatus.phase === 'downloading' ||
          pikafishStatus.phase === 'initializing') && (
          <div className="pointer-events-auto px-3.5 py-1 rounded-full bg-[#16120D]/90 border border-brass/50 text-[11px] font-mono text-brass-light shadow-lg">
            ✦ Pikafish NNUE: {pikafishStatus.percent}%
          </div>
        )}

        <div className="pointer-events-auto flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#16120D]/85 backdrop-blur-md border border-brass/35 text-xs shadow-xl">
          <span
            className={`w-2 h-2 rounded-full ${
              isAiThinking
                ? 'bg-amber animate-pulse'
                : turn === Color.RED
                  ? 'bg-cinnabar-bright'
                  : 'bg-blue-400'
            }`}
          />
          <span className="font-semibold text-ivory">
            {status !== 'playing'
              ? status === 'draw'
                ? 'Hòa cờ'
                : playerWon
                  ? 'Bạn chiến thắng!'
                  : 'AI chiến thắng'
              : isAiThinking
                ? `AI Lv.${levelCfg.level} đang suy nghĩ…`
                : turn === Color.RED
                  ? 'Lượt Quân Đỏ'
                  : 'Lượt Quân Đen'}
          </span>
          <span className="text-ivory-subtle font-mono text-[11px]">
            · #{moves.length}
          </span>

          {/* Mobile compact actions */}
          <div className="flex sm:hidden items-center gap-1 ml-1 pl-2 border-l border-ink-border">
            <button
              type="button"
              onClick={requestHint}
              disabled={!canHint}
              className="px-2 py-0.5 rounded bg-brass/20 text-brass-light disabled:opacity-35 text-[11px]"
            >
              💡
            </button>
            <button
              type="button"
              onClick={undoMove}
              disabled={!canUndo}
              className="px-2 py-0.5 rounded bg-ink-card text-ivory disabled:opacity-35 text-[11px]"
            >
              ↺
            </button>
          </div>
        </div>
      </div>

      {/* ─── Game Over Floating Card ─── */}
      {status !== 'playing' && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="animate-modal-in w-full max-w-sm rounded-2xl bg-ink-elevated border border-brass/50 p-5 text-center shadow-2xl space-y-4">
            <div className="text-3xl">
              {status === 'draw' ? '🤝' : playerWon ? '🏆' : '⚔'}
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-ivory">
                {status === 'draw'
                  ? 'Hòa Cờ'
                  : playerWon
                    ? 'Chiến Thắng!'
                    : 'Thất Bại'}
              </h2>
              <p className="text-xs text-ivory-muted mt-1">
                {resultReason
                  ? t(`gameOver.reason.${resultReason}`, { defaultValue: resultReason })
                  : ''}{' '}
                · Lv.{levelCfg.level} {t(`levels.${difficulty}.name`)} · {moves.length} nước
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => initMatch()}
                className="py-2.5 rounded-xl bg-cinnabar hover:bg-cinnabar-bright border border-brass/45 text-ivory text-xs font-bold transition-colors"
              >
                ↺ Chơi ván mới
              </button>
              <button
                type="button"
                onClick={onExitTo2d}
                className="py-2.5 rounded-xl bg-ink-card hover:bg-ink-hover border border-ink-border text-ivory text-xs font-semibold transition-colors"
              >
                ← {t('puzzles.backToLobby')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
