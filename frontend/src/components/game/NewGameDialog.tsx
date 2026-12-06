import React from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color } from '@repo/shared';
import { useGameStore } from '../../stores/game.store';
import { useUiStore } from '../../stores/ui.store';
import { useSettingsStore } from '../../stores/settings.store';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';
import { isPremiumDifficulty } from '../../engine/engine-client';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';

interface NewGameDialogProps {
  isInitial?: boolean;
}

export const NewGameDialog: React.FC<NewGameDialogProps> = ({ isInitial }) => {
  const { t } = useTranslation();
  const startNewGame = useGameStore((s) => s.startNewGame);
  const resumeSavedGame = useGameStore((s) => s.resumeSavedGame);
  const stats = useGameStore((s) => s.stats);
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);

  const closeDialog = useUiStore((s) => s.closeDialog);
  const openDialog = useUiStore((s) => s.openDialog);

  const difficulty = useSettingsStore((s) => s.difficulty);
  const setDifficulty = useSettingsStore((s) => s.setDifficulty);
  const playerColor = useSettingsStore((s) => s.playerColor);
  const setPlayerColor = useSettingsStore((s) => s.setPlayerColor);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);
  const pikafishStatus = usePikafishStatus();

  const handleStart = () => {
    startNewGame(difficulty, playerColor);
    closeDialog();
  };

  const selectedCfg = AI_LEVEL_CONFIG[difficulty];
  const isSelectedPremium = selectedCfg.engineTier === 'pikafish-premium';

  // ─── In-Game Level / Rematch Modal ───
  if (!isInitial) {
    return (
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={closeDialog}
      >
        <div
          className="animate-modal-in w-full max-w-lg rounded-2xl bg-ink-elevated border border-brass/35 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-ink-border flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-ivory">
              {t('newGame.heading')}
            </h2>
            <button
              onClick={closeDialog}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-ivory-muted hover:text-ivory hover:bg-ink-hover transition-colors"
              aria-label={t('common.close')}
            >
              ✕
            </button>
          </div>

          <div className="p-5 space-y-4 max-h-[80dvh] overflow-y-auto">
            {/* Side Picker */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ivory-muted mb-2">
                {t('lobby.sideSection')}
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setPlayerColor(Color.RED)}
                  className={`flex items-center gap-2 sm:gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                    playerColor === Color.RED
                      ? 'bg-cinnabar/15 border-cinnabar text-ivory'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:border-brass/30'
                  }`}
                >
                  <span className="w-8 h-8 rounded-full bg-[#F8ECD4] text-[#B91C1C] font-brush text-lg font-bold flex items-center justify-center flex-shrink-0 border border-[#9C5C2E]">
                    帥
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-snug">{t('lobby.sideRed')}</div>
                    <div className="text-[11px] text-ivory-subtle leading-snug mt-0.5">{t('lobby.sideRedDesc')}</div>
                  </div>
                </button>
                <button
                  onClick={() => setPlayerColor(Color.BLACK)}
                  className={`flex items-center gap-2 sm:gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                    playerColor === Color.BLACK
                      ? 'bg-brass/15 border-brass text-ivory'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:border-brass/30'
                  }`}
                >
                  <span className="w-8 h-8 rounded-full bg-[#EADBBC] text-[#1A1E24] font-brush text-lg font-bold flex items-center justify-center flex-shrink-0 border border-[#6A5233]">
                    將
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold leading-snug">{t('lobby.sideBlack')}</div>
                    <div className="text-[11px] text-ivory-subtle leading-snug mt-0.5">{t('lobby.sideBlackDesc')}</div>
                  </div>
                </button>
              </div>
            </div>

            {/* 6 Levels */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-ivory-muted mb-2">
                {t('lobby.levelSection')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {AI_LEVELS.map((lvl) => {
                  const cfg = AI_LEVEL_CONFIG[lvl];
                  const active = difficulty === lvl;
                  const isPrem = cfg.engineTier === 'pikafish-premium';
                  return (
                    <button
                      key={lvl}
                      onClick={() => setDifficulty(lvl)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? isPrem
                            ? 'bg-gradient-to-br from-brass/25 via-ink-card to-ink-card border-brass-light text-ivory'
                            : 'bg-brass/15 border-brass text-ivory'
                          : isPrem
                            ? 'bg-ink-card border-brass/35 text-ivory-muted hover:border-brass/70'
                            : 'bg-ink-card border-ink-border text-ivory-muted hover:border-brass/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-mono font-bold text-brass">
                          Lv.{cfg.level}
                        </span>
                        {isPrem && (
                          <span className="px-1.5 py-0.5 rounded bg-brass/20 border border-brass/50 text-[9px] font-bold tracking-wider text-brass-light">
                            {t('premium.badge')}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-ivory-subtle ml-auto">
                          {cfg.elo}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-ivory mt-0.5">
                        {t(`levels.${lvl}.name`)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleStart}
              className="w-full py-3 rounded-xl bg-cinnabar hover:bg-cinnabar-bright text-ivory font-semibold text-sm tracking-wide border border-brass/40 shadow-lg transition-all"
            >
              {t('newGame.play')} · Lv.{selectedCfg.level} ({selectedCfg.elo})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Compute aggregated stats
  let totalWins = 0;
  let levelsCleared = 0;
  for (const lvl of AI_LEVELS) {
    const w = stats.byLevel[lvl]?.wins || 0;
    totalWins += w;
    if (w > 0) levelsCleared++;
  }
  const winRate = stats.totalGames > 0 ? Math.round((totalWins / stats.totalGames) * 100) : 0;

  // ═══════════════════════════════════════════════
  // TRAINING LOBBY (Initial Screen)
  // ═══════════════════════════════════════════════
  return (
    <div className="atelier-bg min-h-[100dvh] flex flex-col">
      {/* Top Bar — always clean & responsive */}
      <header className="w-full border-b border-ink-border/70 bg-ink-elevated/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-cinnabar border border-brass/50 flex items-center justify-center font-brush text-ivory text-lg shadow-sm flex-shrink-0">
              帥
            </span>
            <div className="min-w-0">
              <span className="font-display text-lg sm:text-xl font-bold text-ivory tracking-tight block leading-none">
                {t('lobby.title')}
              </span>
              <span className="text-[11px] text-ivory-subtle hidden sm:block mt-0.5">
                {t('header.subtitle')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              onClick={toggleSfx}
              title={sfxEnabled ? t('header.sfxOn') : t('header.sfxOff')}
              aria-label={sfxEnabled ? t('header.sfxOn') : t('header.sfxOff')}
              className={`p-2 rounded-lg border transition-all ${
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
            <LanguageSwitcher />
            <button
              onClick={() => openDialog('about')}
              className="hidden sm:inline-flex px-2.5 py-1.5 text-xs font-medium text-ivory-muted hover:text-brass-light transition-colors"
            >
              {t('header.about')}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* ─── Left Column: Hero + Side Picker + Actions + Progress ─── */}
          <section className="lg:col-span-5 space-y-5 animate-fade-up">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brass/10 border border-brass/30 text-[11px] font-semibold tracking-wider text-brass-light mb-3">
                <span className="w-1.5 h-1.5 rounded-full bg-cinnabar-bright" />
                {t('lobby.badge')}
              </div>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold text-ivory leading-[1.12] tracking-tight">
                {t('lobby.title')}
              </h1>
              <p className="text-sm text-ivory-muted leading-relaxed mt-2.5">
                {t('lobby.subtitle')}
              </p>
            </div>

            {/* Side Selector */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                {t('lobby.sideSection')}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => setPlayerColor(Color.RED)}
                  className={`flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl border text-left transition-all ${
                    playerColor === Color.RED
                      ? 'bg-cinnabar/15 border-cinnabar shadow-md ring-1 ring-cinnabar/30'
                      : 'bg-ink-elevated/90 border-ink-border hover:border-brass/35'
                  }`}
                >
                  <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#F8ECD4] text-[#B91C1C] font-brush text-lg sm:text-xl font-bold flex items-center justify-center flex-shrink-0 border-2 border-[#9C5C2E] shadow-sm">
                    帥
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-ivory leading-snug">
                      {t('lobby.sideRed')}
                    </div>
                    <div className="text-[11px] text-ivory-subtle leading-snug mt-0.5">
                      {t('lobby.sideRedDesc')}
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setPlayerColor(Color.BLACK)}
                  className={`flex items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl border text-left transition-all ${
                    playerColor === Color.BLACK
                      ? 'bg-brass/15 border-brass shadow-md ring-1 ring-brass/30'
                      : 'bg-ink-elevated/90 border-ink-border hover:border-brass/35'
                  }`}
                >
                  <span className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#EADBBC] text-[#1A1E24] font-brush text-lg sm:text-xl font-bold flex items-center justify-center flex-shrink-0 border-2 border-[#6A5233] shadow-sm">
                    將
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold text-ivory leading-snug">
                      {t('lobby.sideBlack')}
                    </div>
                    <div className="text-[11px] text-ivory-subtle leading-snug mt-0.5">
                      {t('lobby.sideBlackDesc')}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="space-y-2.5 pt-1">
              {isSelectedPremium && (
                <div className="p-3 rounded-xl bg-gradient-to-r from-brass/15 via-ink-card to-ink-card border border-brass/50 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-brass-light">
                      {t('premium.engineTitle')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-brass text-ink text-[10px] font-bold tracking-wider flex-shrink-0">
                      {t('premium.badge')}
                    </span>
                  </div>
                  <p className="text-[11px] text-ivory-muted leading-snug">
                    {pikafishStatus.cached || pikafishStatus.phase === 'ready'
                      ? `✓ ${t('premium.cachedReady')}`
                      : t('premium.firstLoadHint')}
                  </p>
                </div>
              )}

              <button
                onClick={handleStart}
                className={`w-full py-3.5 px-5 rounded-xl font-semibold text-sm sm:text-base tracking-wide border shadow-xl transition-all flex items-center justify-between ${
                  isSelectedPremium
                    ? 'bg-gradient-to-r from-[#8E241E] via-[#B4342D] to-[#9E7B3B] hover:brightness-110 text-ivory border-brass-light/70'
                    : 'bg-gradient-to-r from-cinnabar-deep via-cinnabar to-cinnabar-deep hover:from-cinnabar hover:to-cinnabar-bright text-ivory border-brass/45'
                }`}
              >
                <span>
                  {isSelectedPremium ? `✦ ${t('premium.startCta')}` : t('lobby.startPractice')}
                </span>
                <span className="text-xs font-mono bg-black/30 px-2.5 py-1 rounded-lg text-brass-light">
                  Lv.{selectedCfg.level} · {selectedCfg.elo}
                </span>
              </button>

              {hasSavedGame && (
                <button
                  onClick={resumeSavedGame}
                  className="w-full py-2.5 px-4 rounded-xl bg-ink-elevated border border-brass/40 text-brass-light hover:bg-brass/10 text-xs sm:text-sm font-semibold transition-all"
                >
                  ↺ {t('lobby.resumeGame')}
                </button>
              )}
            </div>

            {/* Practice Progress Summary */}
            <div className="p-3.5 rounded-xl bg-ink-elevated/90 border border-ink-border">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ivory-subtle mb-2.5">
                {t('lobby.stats.title')}
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-lg bg-ink-card border border-ink-border/70">
                  <div className="font-mono text-base font-bold text-ivory">{stats.totalGames}</div>
                  <div className="text-[10px] text-ivory-subtle mt-0.5">{t('lobby.stats.games')}</div>
                </div>
                <div className="p-2 rounded-lg bg-ink-card border border-ink-border/70">
                  <div className="font-mono text-base font-bold text-jade">{winRate}%</div>
                  <div className="text-[10px] text-ivory-subtle mt-0.5">{t('lobby.stats.winRate')}</div>
                </div>
                <div className="p-2 rounded-lg bg-ink-card border border-ink-border/70">
                  <div className="font-mono text-base font-bold text-brass-light">{stats.bestStreak}</div>
                  <div className="text-[10px] text-ivory-subtle mt-0.5">{t('lobby.stats.streak')}</div>
                </div>
                <div className="p-2 rounded-lg bg-ink-card border border-ink-border/70">
                  <div className="font-mono text-base font-bold text-ivory">{levelsCleared}/6</div>
                  <div className="text-[10px] text-ivory-subtle mt-0.5">{t('lobby.stats.cleared')}</div>
                </div>
              </div>
            </div>
          </section>

          {/* ─── Right Column: 6-Level AI Training Ladder ─── */}
          <section className="lg:col-span-7 space-y-3 animate-fade-up">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                {t('lobby.levelSection')}
              </h2>
              <span className="text-[11px] font-mono text-ivory-subtle">
                800 — 3000 Elo
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AI_LEVELS.map((lvl) => {
                const cfg = AI_LEVEL_CONFIG[lvl];
                const active = difficulty === lvl;
                const isPrem = isPremiumDifficulty(lvl);
                const lvlStats = stats.byLevel[lvl];
                const totalLvlGames = (lvlStats?.wins || 0) + (lvlStats?.draws || 0) + (lvlStats?.losses || 0);
                const cleared = (lvlStats?.wins || 0) > 0;

                return (
                  <button
                    key={lvl}
                    onClick={() => setDifficulty(lvl)}
                    className={`group p-4 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between gap-2.5 relative overflow-hidden ${
                      active
                        ? isPrem
                          ? 'bg-gradient-to-br from-brass/20 via-ink-card to-ink-card border-brass-light shadow-lg ring-1 ring-brass-light/45'
                          : 'bg-ink-card border-brass shadow-lg ring-1 ring-brass/35'
                        : isPrem
                          ? 'bg-gradient-to-br from-brass/10 via-ink-elevated to-ink-elevated border-brass/45 hover:border-brass-light/70'
                          : 'bg-ink-elevated/85 border-ink-border hover:border-brass/40 hover:bg-ink-card/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                              active
                                ? 'bg-brass text-ink'
                                : isPrem
                                  ? 'bg-brass/20 text-brass-light border border-brass/45'
                                  : 'bg-ink-card text-brass border border-ink-border'
                            }`}
                          >
                            LV.{cfg.level}
                          </span>
                          <span className="font-serif text-sm text-ivory-muted">
                            {t(`levels.${lvl}.chinese`)}
                          </span>
                          {isPrem && (
                            <span className="px-1.5 py-0.5 rounded bg-brass/20 border border-brass/50 text-[9px] font-bold tracking-wider text-brass-light">
                              {t('premium.badge')}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {cleared && (
                            <span className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-jade text-[10px] font-semibold">
                              ✓ {t('lobby.stats.beaten')}
                            </span>
                          )}
                          <span className="font-mono text-xs text-ivory-subtle">
                            {cfg.elo}
                          </span>
                        </div>
                      </div>

                      <div className="text-base font-bold text-ivory mt-2 group-hover:text-brass-light transition-colors flex items-center justify-between gap-2">
                        <span>{t(`levels.${lvl}.name`)}</span>
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                            isPrem
                              ? 'bg-cinnabar/20 text-brass-light border border-brass/30'
                              : 'text-ivory-subtle'
                          }`}
                        >
                          {isPrem ? t('premium.engineShort') : t('premium.standardShort')}
                        </span>
                      </div>
                      <p className="text-xs text-ivory-muted leading-relaxed mt-1">
                        {t(`levels.${lvl}.desc`)}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-ink-border/60 flex items-center justify-between text-[11px] text-ivory-subtle">
                      <span>
                        {totalLvlGames > 0
                          ? t('lobby.stats.record', {
                              wins: lvlStats?.wins || 0,
                              draws: lvlStats?.draws || 0,
                              losses: lvlStats?.losses || 0,
                            })
                          : '0W · 0D · 0L'}
                      </span>
                      {lvlStats?.bestAccuracy !== null && lvlStats?.bestAccuracy !== undefined && (
                        <span className="font-mono text-brass-dim">
                          {lvlStats.bestAccuracy}%
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 px-4 text-center border-t border-ink-border/50 text-xs text-ivory-subtle">
        <span>
          &copy; {new Date().getFullYear()}{' '}
          <a
            href="https://github.com/cuongleinc"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ivory-muted hover:text-brass-light transition-colors"
          >
            Cuong Le
          </a>{' '}
          — {t('footer.tagline')}
        </span>
        <button
          onClick={() => openDialog('about')}
          className="ml-3 sm:hidden text-brass-dim hover:text-brass-light underline"
        >
          {t('header.about')}
        </button>
      </footer>
    </div>
  );
};
