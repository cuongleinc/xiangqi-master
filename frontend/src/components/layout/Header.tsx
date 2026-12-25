import React from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVEL_CONFIG } from '@repo/shared';
import { useUiStore } from '../../stores/ui.store';
import { useGameStore } from '../../stores/game.store';
import { useSettingsStore } from '../../stores/settings.store';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MusicToggle } from './MusicToggle';
import { ModeNav } from './ModeNav';
import { ThemePicker } from './ThemePicker';

export const Header: React.FC = () => {
  const { t } = useTranslation();
  const openDialog = useUiStore((s) => s.openDialog);
  const showConfirm = useUiStore((s) => s.showConfirm);
  const setLobbyTab = useUiStore((s) => s.setLobbyTab);
  const closeModeModal = useUiStore((s) => s.closeModeModal);
  const difficulty = useGameStore((s) => s.difficulty);
  const status = useGameStore((s) => s.status);
  const moveCount = useGameStore((s) => s.moveCount);
  const returnToLobby = useGameStore((s) => s.returnToLobby);

  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);
  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const toggleCoordinates = useSettingsStore((s) => s.toggleCoordinates);
  const showEvalBar = useSettingsStore((s) => s.showEvalBar);
  const toggleEvalBar = useSettingsStore((s) => s.toggleEvalBar);
  const toggleFlip = useSettingsStore((s) => s.toggleFlip);

  const levelCfg = AI_LEVEL_CONFIG[difficulty];

  const handleBackLobby = () => {
    const goBack = () => {
      closeModeModal();
      setLobbyTab('levels');
      returnToLobby();
    };
    if (status === 'playing' && moveCount > 0) {
      showConfirm(t('confirm.lobby'), goBack);
    } else {
      goBack();
    }
  };

  return (
    <header className="bg-ink-elevated/95 backdrop-blur-md border-b border-ink-border sticky top-0 z-30">
      <div className="h-12 px-2.5 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-2">
      {/* Left: Brand + Back to Lobby + Active AI Level Pill */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
        <button
          onClick={handleBackLobby}
          title={t('header.backToLobby')}
          className="flex items-center gap-2 group text-left min-w-0"
        >
          <span className="w-7 h-7 rounded-lg bg-cinnabar border border-brass/50 flex items-center justify-center font-brush text-ivory text-base shadow-sm group-hover:bg-cinnabar-bright transition-colors flex-shrink-0">
            帥
          </span>
          <span className="font-display text-lg font-bold text-ivory tracking-tight whitespace-nowrap hidden xl:inline group-hover:text-brass-light transition-colors">
            {t('header.title')}
          </span>
        </button>

        <span className="text-ink-border hidden sm:inline">/</span>

        <div
          className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-full border text-[11px] sm:text-xs whitespace-nowrap ${
            levelCfg.engineTier === 'pikafish-premium'
              ? 'bg-brass/15 border-brass/55'
              : 'bg-ink-card border-ink-border'
          }`}
        >
          <span className="text-brass font-semibold">Lv.{levelCfg.level}</span>
          <span className="text-ivory font-medium">{t(`levels.${difficulty}.name`)}</span>
          {levelCfg.engineTier === 'pikafish-premium' && (
            <span className="hidden sm:inline-block px-1.5 py-0.2 rounded bg-brass text-ink text-[9px] font-bold tracking-wider">
              {t('premium.badge')}
            </span>
          )}
          <span className="text-ivory-subtle font-mono text-[11px] hidden lg:inline">
            {levelCfg.elo}
          </span>
        </div>
      </div>

      {/* Center: Always-accessible 3-Mode Switcher */}
      <div className="hidden lg:flex items-center justify-center">
        <ModeNav compact />
      </div>

      {/* Right: Quick Arena Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
        {/* Flip board */}
        <button
          onClick={toggleFlip}
          title={t('header.flipBoard')}
          aria-label={t('header.flipBoard')}
          className="p-1.5 sm:p-2 rounded-lg bg-ink-card/80 text-ivory-muted border border-ink-border hover:text-ivory hover:border-brass/30 transition-all"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 16V4m0 0L3 8m4-4l4 4" />
            <path d="M17 8v12m0 0l4-4m-4 4l-4-4" />
          </svg>
        </button>

        {/* Coordinates toggle */}
        <button
          onClick={toggleCoordinates}
          title={t('header.coordsToggle')}
          aria-label={t('header.coordsToggle')}
          className={`hidden sm:inline-flex p-2 rounded-lg border transition-all text-xs font-mono font-bold ${
            showCoordinates
              ? 'bg-brass/15 text-brass-light border-brass/50'
              : 'bg-ink-card/80 text-ivory-muted border-ink-border hover:text-ivory'
          }`}
        >
          1-9
        </button>

        {/* Eval bar toggle */}
        <button
          onClick={toggleEvalBar}
          title={t('header.evalToggle')}
          aria-label={t('header.evalToggle')}
          className={`hidden sm:inline-flex p-2 rounded-lg border transition-all ${
            showEvalBar
              ? 'bg-brass/15 text-brass-light border-brass/50'
              : 'bg-ink-card/80 text-ivory-muted border-ink-border hover:text-ivory'
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
            <rect x="4" y="4" width="6" height="16" rx="1.5" />
            <path d="M14 8h6M14 12h4M14 16h6" />
          </svg>
        </button>

        {/* SFX toggle */}
        <button
          onClick={toggleSfx}
          title={sfxEnabled ? t('header.sfxOn') : t('header.sfxOff')}
          aria-label={sfxEnabled ? t('header.sfxOn') : t('header.sfxOff')}
          className={`p-1.5 sm:p-2 rounded-lg border transition-all ${
            sfxEnabled
              ? 'bg-brass/15 text-brass-light border-brass/50'
              : 'bg-ink-card/80 text-ivory-muted border-ink-border hover:text-ivory'
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            {sfxEnabled ? (
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            ) : (
              <line x1="22" y1="9" x2="16" y2="15" />
            )}
          </svg>
        </button>

        <MusicToggle />

        <ThemePicker />

        <LanguageSwitcher />

        <button
          onClick={() => openDialog('about')}
          className="hidden md:inline-flex px-2.5 py-1.5 text-xs text-ivory-muted hover:text-brass-light transition-colors font-medium"
        >
          {t('header.about')}
        </button>
      </div>
      </div>
      <div className="lg:hidden px-2.5 py-1.5 border-t border-ink-border/60 flex justify-center">
        <ModeNav compact />
      </div>
    </header>
  );
};
