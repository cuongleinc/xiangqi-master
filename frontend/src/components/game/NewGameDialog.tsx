import React from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color } from '@repo/shared';
import { useGameStore } from '../../stores/game.store';
import { useUiStore } from '../../stores/ui.store';
import { usePuzzleStore } from '../../stores/puzzle.store';
import { useOpeningStore } from '../../stores/opening.store';
import { useEndgameStore } from '../../stores/endgame.store';
import { useSandboxStore } from '../../stores/sandbox.store';
import { useSettingsStore } from '../../stores/settings.store';
import { XIANGQI_PUZZLES } from '../../data/puzzles';
import { XIANGQI_OPENINGS } from '../../data/openings';
import { XIANGQI_ENDGAMES } from '../../data/endgames';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ThemePicker } from '../layout/ThemePicker';
import { ModeSetupModal } from './ModeSetupModal';

interface NewGameDialogProps {
  isInitial?: boolean;
}

export const NewGameDialog: React.FC<NewGameDialogProps> = ({ isInitial }) => {
  const { t } = useTranslation();

  const openModeModal = useUiStore((s) => s.openModeModal);
  const closeModeModal = useUiStore((s) => s.closeModeModal);
  const closeDialog = useUiStore((s) => s.closeDialog);
  const openDialog = useUiStore((s) => s.openDialog);

  const startNewGame = useGameStore((s) => s.startNewGame);
  const resumeSavedGame = useGameStore((s) => s.resumeSavedGame);
  const stats = useGameStore((s) => s.stats);
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);

  const solvedPuzzleIds = usePuzzleStore((s) => s.solvedIds);
  const masteredOpeningIds = useOpeningStore((s) => s.masteredIds);
  const clearedEndgameIds = useEndgameStore((s) => s.clearedIds);

  const difficulty = useSettingsStore((s) => s.difficulty);
  const setDifficulty = useSettingsStore((s) => s.setDifficulty);
  const playerColor = useSettingsStore((s) => s.playerColor);
  const setPlayerColor = useSettingsStore((s) => s.setPlayerColor);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);

  const handleStart = () => {
    startNewGame(difficulty, playerColor);
    closeDialog();
  };

  const selectedCfg = AI_LEVEL_CONFIG[difficulty];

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

  const puzzleProgressPct = Math.round((solvedPuzzleIds.length / XIANGQI_PUZZLES.length) * 100);
  const openingProgressPct = Math.round(
    (masteredOpeningIds.length / XIANGQI_OPENINGS.length) * 100,
  );
  const endgameProgressPct = Math.round(
    (clearedEndgameIds.length / XIANGQI_ENDGAMES.length) * 100,
  );

  // ═══════════════════════════════════════════════════════════════════
  // CLEAN SINGLE-VIEWPORT MAIN MENU (Cards open ModeSetupModal popups)
  // ═══════════════════════════════════════════════════════════════════
  return (
    <div className="atelier-bg min-h-[100dvh] flex flex-col">
      {/* Top Header */}
      <header className="w-full border-b border-ink-border/80 bg-ink-elevated/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-cinnabar border border-brass/50 flex items-center justify-center font-brush text-ivory text-lg shadow-sm flex-shrink-0">
              帥
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold text-ivory tracking-tight block leading-none">
                {t('lobby.title')}
              </h1>
              <span className="text-[11px] text-ivory-subtle hidden sm:block mt-0.5">
                {t('header.subtitle')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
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
            <ThemePicker />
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

      {/* Main Content (gracefully centered inside single viewport) */}
      <main className="flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-3.5">
        {/* ─── Compact Status & Resume Bar ─── */}
        <section className="flex flex-wrap items-center justify-between gap-2 animate-fade-up">
          <div className="flex flex-wrap items-center gap-2">
            {/* Compact AI Stats Pill */}
            <div
              className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-ink-elevated/90 border border-ink-border text-xs tabular-nums"
              title={`${t('lobby.stats.games')}: ${stats.totalGames} · ${t('lobby.stats.winRate')}: ${winRate}% · ${t('lobby.stats.cleared')}: ${levelsCleared}/6`}
            >
              <span className="font-mono font-bold text-ivory">
                {stats.totalGames}{' '}
                <span className="font-sans font-normal text-ivory-subtle text-[11px]">
                  {t('lobby.stats.gamesShort')}
                </span>
              </span>
              <span className="text-ink-border">·</span>
              <span className="font-mono font-bold text-jade">{winRate}%</span>
              <span className="text-ink-border">·</span>
              <span className="font-mono font-bold text-brass-light">{levelsCleared}/6</span>
            </div>

            {/* Compact Academy Progress Pill */}
            <div className="hidden md:inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-ink-elevated/80 border border-ink-border text-[11px] font-mono tabular-nums text-ivory-muted">
              <span className="inline-flex items-center gap-1">
                <span className="font-brush text-sm text-jade leading-none">殺</span>
                <span className="text-ivory">{solvedPuzzleIds.length}/{XIANGQI_PUZZLES.length}</span>
              </span>
              <span className="text-ink-border">·</span>
              <span className="inline-flex items-center gap-1">
                <span className="font-brush text-sm text-brass-light leading-none">譜</span>
                <span className="text-ivory">{masteredOpeningIds.length}/{XIANGQI_OPENINGS.length}</span>
              </span>
              <span className="text-ink-border">·</span>
              <span className="inline-flex items-center gap-1">
                <span className="font-brush text-sm text-cinnabar-bright leading-none">殘</span>
                <span className="text-ivory">{clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasSavedGame && (
              <button
                type="button"
                onClick={resumeSavedGame}
                className="px-3.5 py-1.5 rounded-full bg-cinnabar/20 hover:bg-cinnabar/35 border border-cinnabar/60 text-ivory text-xs font-semibold transition-all shadow-sm"
              >
                ↺ {t('lobby.resumeGame')}
              </button>
            )}
          </div>
        </section>

        {/* ─── 6 Illustrated Mode Launcher Cards (Click to Open Setup Modal) ─── */}
        <section aria-label={t('nav.modesAria')} className="space-y-3.5 animate-fade-up stagger-1">
          {/* Row 1: Three Play Modes (AI + 3D Battlefield + Local 2-Player) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Card 1: Play vs AI */}
            <button
              type="button"
              onClick={() => openModeModal('levels')}
              className="menu-art-card group relative overflow-hidden rounded-2xl h-[164px] sm:h-[184px] border border-ink-border/90 hover:border-brass/65 hover:-translate-y-0.5 text-left transition-all duration-300"
            >
              <img
                src="/images/menu/mode-ai.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/95 via-[#0E0D0B]/70 to-[#0E0D0B]/15" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/90 via-transparent to-[#0E0D0B]/15" />

              <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold backdrop-blur-sm border bg-[#0E0D0B]/75 text-brass-light border-brass/45">
                    {t('lobby.modeCards.levelsPill')}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E0D0B]/75 backdrop-blur-sm border border-brass/40 text-[9.5px] font-bold tracking-wider text-brass-light">
                    {t('premium.badge')}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl font-brush text-xl flex items-center justify-center flex-shrink-0 border shadow-md bg-cinnabar/25 border-cinnabar-bright/60 text-ivory group-hover:border-brass-light/80 transition-colors">
                      將
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-brass-light transition-colors leading-tight truncate">
                        {t('lobby.tabs.levels')}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-ivory-muted/95 truncate mt-0.5">
                        {t('lobby.modeCards.levelsShort')}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-ivory-muted group-hover:text-brass-light flex items-center gap-1 whitespace-nowrap flex-shrink-0 pb-0.5 transition-colors">
                    <span>{t('lobby.cardCta.choose')}</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </span>
                </div>
              </div>
            </button>

            {/* Card 2: 3D Battlefield */}
            <button
              type="button"
              onClick={() => openModeModal('battlefield3d')}
              className="menu-art-card group relative overflow-hidden rounded-2xl h-[164px] sm:h-[184px] border border-ink-border/90 hover:border-amber/70 hover:-translate-y-0.5 text-left transition-all duration-300"
            >
              <img
                src="/images/menu/mode-3d.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/95 via-[#0E0D0B]/70 to-[#0E0D0B]/15" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/90 via-transparent to-[#0E0D0B]/15" />

              <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold backdrop-blur-sm border bg-[#0E0D0B]/75 text-amber border-amber/45">
                    {t('lobby.modeCards.battlefield3dPill')}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E0D0B]/75 backdrop-blur-sm border border-amber/50 text-[9.5px] font-mono font-bold tracking-wider text-amber">
                    {t('lobby.modeCards.battlefield3dBadge')}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl font-brush text-xl flex items-center justify-center flex-shrink-0 border shadow-md bg-amber/20 border-amber/60 text-amber group-hover:border-brass-light/85 transition-colors">
                      戰
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-amber transition-colors leading-tight truncate">
                        {t('lobby.tabs.battlefield3d')}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-ivory-muted/95 truncate mt-0.5">
                        {t('lobby.modeCards.battlefield3dShort')}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-ivory-muted group-hover:text-amber flex items-center gap-1 whitespace-nowrap flex-shrink-0 pb-0.5 transition-colors">
                    <span>{t('lobby.cardCta.choose')}</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </span>
                </div>
              </div>
            </button>

            {/* Card 3: Local 2-Player */}
            <button
              type="button"
              onClick={() => openModeModal('pvp')}
              className="menu-art-card group relative overflow-hidden rounded-2xl h-[164px] sm:h-[184px] border border-ink-border/90 hover:border-brass/65 hover:-translate-y-0.5 text-left transition-all duration-300"
            >
              <img
                src="/images/menu/mode-pvp.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/95 via-[#0E0D0B]/70 to-[#0E0D0B]/15" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/90 via-transparent to-[#0E0D0B]/15" />

              <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold backdrop-blur-sm border bg-[#0E0D0B]/75 text-ivory-muted border-ink-border/80">
                    {t('lobby.modeCards.pvpPill')}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E0D0B]/75 backdrop-blur-sm border border-jade/45 text-[10px] font-mono font-bold text-jade">
                    180°
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl font-brush text-xl flex items-center justify-center flex-shrink-0 border shadow-md bg-[#0E0D0B]/80 border-brass/40 text-brass-light group-hover:border-brass-light/80 transition-colors">
                      友
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-brass-light transition-colors leading-tight truncate">
                        {t('lobby.tabs.pvp')}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-ivory-muted/95 truncate mt-0.5">
                        {t('lobby.modeCards.pvpShort')}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-ivory-muted group-hover:text-brass-light flex items-center gap-1 whitespace-nowrap flex-shrink-0 pb-0.5 transition-colors">
                    <span>{t('lobby.cardCta.choose')}</span>
                    <span className="group-hover:translate-x-1 transition-transform">→</span>
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Row 2: Three Academy / Training Modes (Puzzles + Openings + Endgames) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {/* Card 3: Tactical Puzzles */}
            <button
              type="button"
              onClick={() => openModeModal('puzzles')}
              className="menu-art-card group relative overflow-hidden rounded-2xl h-[144px] sm:h-[160px] border border-ink-border/90 hover:border-jade/65 hover:-translate-y-0.5 text-left transition-all duration-300"
            >
              <img
                src="/images/menu/mode-puzzles.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/95 via-[#0E0D0B]/70 to-[#0E0D0B]/15" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/90 via-transparent to-[#0E0D0B]/15" />

              <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-[#0E0D0B]/75 backdrop-blur-sm text-jade border border-jade/45">
                    {solvedPuzzleIds.length}/{XIANGQI_PUZZLES.length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E0D0B]/75 backdrop-blur-sm border border-ink-border/70 text-[10.5px] font-mono font-bold text-jade">
                    {puzzleProgressPct}%
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0 pb-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl font-brush text-lg flex items-center justify-center flex-shrink-0 border shadow-md bg-[#0E0D0B]/80 border-jade/40 text-jade group-hover:border-jade/80 transition-colors">
                      殺
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-jade transition-colors leading-tight truncate">
                        {t('lobby.tabs.puzzles')}
                      </h2>
                      <p className="text-[11px] text-ivory-muted/95 truncate mt-0.5">
                        {t('lobby.modeCards.puzzlesShort')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11.5px] font-semibold text-ivory-muted group-hover:text-jade flex items-center gap-0.5 whitespace-nowrap flex-shrink-0 pb-0.5 transition-colors">
                    <span>{t('lobby.cardCta.open')}</span>
                    <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                  </span>
                </div>
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-black/55">
                <div
                  className="h-full bg-jade transition-all duration-300"
                  style={{ width: `${puzzleProgressPct}%` }}
                />
              </div>
            </button>

            {/* Card 4: Opening Manuals */}
            <button
              type="button"
              onClick={() => openModeModal('openings')}
              className="menu-art-card group relative overflow-hidden rounded-2xl h-[144px] sm:h-[160px] border border-ink-border/90 hover:border-brass/65 hover:-translate-y-0.5 text-left transition-all duration-300"
            >
              <img
                src="/images/menu/mode-openings.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/95 via-[#0E0D0B]/70 to-[#0E0D0B]/15" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/90 via-transparent to-[#0E0D0B]/15" />

              <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold backdrop-blur-sm border bg-[#0E0D0B]/75 text-brass-light border-brass/40">
                    {masteredOpeningIds.length}/{XIANGQI_OPENINGS.length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E0D0B]/75 backdrop-blur-sm border border-ink-border/70 text-[10.5px] font-mono font-bold text-brass-light">
                    {openingProgressPct}%
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0 pb-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl font-brush text-lg flex items-center justify-center flex-shrink-0 border shadow-md bg-[#0E0D0B]/80 border-brass/40 text-brass-light group-hover:border-brass-light/80 transition-colors">
                      譜
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-brass-light transition-colors leading-tight truncate">
                        {t('lobby.tabs.openings')}
                      </h2>
                      <p className="text-[11px] text-ivory-muted/95 truncate mt-0.5">
                        {t('lobby.modeCards.openingsShort')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11.5px] font-semibold text-ivory-muted group-hover:text-brass-light flex items-center gap-0.5 whitespace-nowrap flex-shrink-0 pb-0.5 transition-colors">
                    <span>{t('lobby.cardCta.open')}</span>
                    <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                  </span>
                </div>
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-black/55">
                <div
                  className="h-full bg-brass-light transition-all duration-300"
                  style={{ width: `${openingProgressPct}%` }}
                />
              </div>
            </button>

            {/* Card 5: Live Endgames vs Pikafish */}
            <button
              type="button"
              onClick={() => openModeModal('endgames')}
              className="menu-art-card group relative overflow-hidden rounded-2xl h-[144px] sm:h-[160px] border border-ink-border/90 hover:border-cinnabar/65 hover:-translate-y-0.5 text-left transition-all duration-300"
            >
              <img
                src="/images/menu/mode-endgames.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right opacity-85 group-hover:opacity-100 group-hover:scale-[1.04] transition-all duration-500 ease-out"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B]/95 via-[#0E0D0B]/70 to-[#0E0D0B]/15" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/90 via-transparent to-[#0E0D0B]/15" />

              <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-[#0E0D0B]/75 backdrop-blur-sm text-cinnabar-bright border border-cinnabar/45">
                    {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#0E0D0B]/75 backdrop-blur-sm border border-ink-border/70 text-[10.5px] font-mono font-bold text-brass-light">
                    {endgameProgressPct}%
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2 min-w-0 pb-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl font-brush text-lg flex items-center justify-center flex-shrink-0 border shadow-md bg-[#0E0D0B]/80 border-cinnabar/45 text-ivory group-hover:border-cinnabar-bright/80 transition-colors">
                      殘
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-brass-light transition-colors leading-tight truncate">
                        {t('lobby.tabs.endgames')}
                      </h2>
                      <p className="text-[11px] text-ivory-muted/95 truncate mt-0.5">
                        {t('lobby.modeCards.endgamesShort')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11.5px] font-semibold text-ivory-muted group-hover:text-brass-light flex items-center gap-0.5 whitespace-nowrap flex-shrink-0 pb-0.5 transition-colors">
                    <span>{t('lobby.cardCta.open')}</span>
                    <span className="group-hover:translate-x-0.5 transition-transform">→</span>
                  </span>
                </div>
              </div>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-1 bg-black/55">
                <div
                  className="h-full bg-cinnabar-bright transition-all duration-300"
                  style={{ width: `${endgameProgressPct}%` }}
                />
              </div>
            </button>
          </div>
        </section>

        {/* ─── Row 3: Sleek Full-Width Sandbox Utility Bar ─── */}
        <section className="animate-fade-up stagger-2">
          <button
            type="button"
            onClick={() => {
              closeModeModal();
              useSandboxStore.getState().openSandbox();
            }}
            className="w-full rounded-2xl bg-ink-elevated/90 hover:bg-ink-card border border-ink-border hover:border-brass/55 px-4 py-3 flex items-center justify-between gap-3 transition-all group text-left shadow-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-brass/15 border border-brass/40 text-brass-light font-brush text-lg flex items-center justify-center flex-shrink-0">
                局
              </span>
              <div className="min-w-0">
                <div className="font-display text-base sm:text-lg font-bold text-ivory group-hover:text-brass-light leading-tight transition-colors truncate">
                  {t('nav.sandbox')}
                </div>
                <div className="text-[11px] sm:text-xs text-ivory-subtle truncate mt-0.5">
                  {t('lobby.sandboxBarDesc')}
                </div>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-brass/15 border border-brass/45 text-xs font-semibold text-brass-light group-hover:bg-brass group-hover:text-ink transition-colors whitespace-nowrap flex-shrink-0 flex items-center gap-1">
              <span>{t('lobby.cardCta.open')}</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </span>
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-3.5 px-4 text-center border-t border-ink-border/50 text-xs text-ivory-subtle">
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

      {/* Unified Mode Setup Popup Modal */}
      <ModeSetupModal />
    </div>
  );
};
