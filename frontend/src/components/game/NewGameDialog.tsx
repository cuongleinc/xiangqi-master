import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color } from '@repo/shared';
import { useGameStore } from '../../stores/game.store';
import { useUiStore } from '../../stores/ui.store';
import { usePuzzleStore } from '../../stores/puzzle.store';
import { useOpeningStore } from '../../stores/opening.store';
import {
  useLocalPvpStore,
  TIME_CONTROL_PRESETS,
} from '../../stores/local-pvp.store';
import { useEndgameStore } from '../../stores/endgame.store';
import { useSettingsStore } from '../../stores/settings.store';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';
import { isPremiumDifficulty } from '../../engine/engine-client';
import { XIANGQI_PUZZLES, type PuzzleDifficulty } from '../../data/puzzles';
import { XIANGQI_OPENINGS, type OpeningCategory } from '../../data/openings';
import { XIANGQI_ENDGAMES, type EndgameDifficulty } from '../../data/endgames';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';

interface NewGameDialogProps {
  isInitial?: boolean;
}

export const NewGameDialog: React.FC<NewGameDialogProps> = ({ isInitial }) => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';

  const lobbyTab = useUiStore((s) => s.lobbyTab);
  const setLobbyTab = useUiStore((s) => s.setLobbyTab);
  const [puzzleFilter, setPuzzleFilter] = useState<'all' | PuzzleDifficulty>('all');
  const [openingFilter, setOpeningFilter] = useState<'all' | OpeningCategory>('all');
  const [endgameFilter, setEndgameFilter] = useState<'all' | EndgameDifficulty>('all');

  const startNewGame = useGameStore((s) => s.startNewGame);
  const resumeSavedGame = useGameStore((s) => s.resumeSavedGame);
  const stats = useGameStore((s) => s.stats);
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);

  const closeDialog = useUiStore((s) => s.closeDialog);
  const openDialog = useUiStore((s) => s.openDialog);
  const openPuzzleMode = usePuzzleStore((s) => s.openPuzzleMode);
  const solvedPuzzleIds = usePuzzleStore((s) => s.solvedIds);
  const openOpeningStudy = useOpeningStore((s) => s.openOpeningStudy);
  const masteredOpeningIds = useOpeningStore((s) => s.masteredIds);

  const pvpTimePreset = useLocalPvpStore((s) => s.timePreset);
  const pvpTabletopRotate = useLocalPvpStore((s) => s.tabletopRotate);
  const pvpPikafishCoach = useLocalPvpStore((s) => s.pikafishCoach);
  const pvpRedName = useLocalPvpStore((s) => s.redName);
  const pvpBlackName = useLocalPvpStore((s) => s.blackName);
  const setPvpSetupConfig = useLocalPvpStore((s) => s.setSetupConfig);
  const startLocalPvp = useLocalPvpStore((s) => s.startLocalPvp);

  const openEndgameMode = useEndgameStore((s) => s.openEndgameMode);
  const clearedEndgameIds = useEndgameStore((s) => s.clearedIds);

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

  const filteredPuzzles =
    puzzleFilter === 'all'
      ? XIANGQI_PUZZLES
      : XIANGQI_PUZZLES.filter((p) => p.difficulty === puzzleFilter);

  const filteredOpenings =
    openingFilter === 'all'
      ? XIANGQI_OPENINGS
      : XIANGQI_OPENINGS.filter((o) => o.category === openingFilter);

  const filteredEndgames =
    endgameFilter === 'all'
      ? XIANGQI_ENDGAMES
      : XIANGQI_ENDGAMES.filter((e) => e.difficulty === endgameFilter);

  const puzzleProgressPct = Math.round((solvedPuzzleIds.length / XIANGQI_PUZZLES.length) * 100);
  const openingProgressPct = Math.round(
    (masteredOpeningIds.length / XIANGQI_OPENINGS.length) * 100,
  );
  const endgameProgressPct = Math.round(
    (clearedEndgameIds.length / XIANGQI_ENDGAMES.length) * 100,
  );

  // ═══════════════════════════════════════════════════════════════════
  // REDESIGNED EDITORIAL TRAINING HUB (Clear 3-Mode Discovery)
  // ═══════════════════════════════════════════════════════════════════
  return (
    <div className="atelier-bg min-h-[100dvh] flex flex-col">
      {/* Unified Header with Always-Visible Mode Switcher */}
      <header className="w-full border-b border-ink-border/80 bg-ink-elevated/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-cinnabar border border-brass/50 flex items-center justify-center font-brush text-ivory text-lg shadow-sm flex-shrink-0">
              帥
            </span>
            <div className="min-w-0">
              <span className="font-display text-lg sm:text-xl font-bold text-ivory tracking-tight block leading-none">
                {t('lobby.title')}
              </span>
              <span className="text-[11px] text-ivory-subtle hidden xl:block mt-0.5">
                {t('header.subtitle')}
              </span>
            </div>
          </div>

          <div className="hidden md:flex items-center justify-center">
            <ModeNav />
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
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-6">
        {/* ─── Compact Hero Identity + Inline Stats Capsule ─── */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 animate-fade-up">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-brass/10 border border-brass/30 text-[10.5px] font-semibold tracking-wider text-brass-light">
              <span className="w-1.5 h-1.5 rounded-full bg-cinnabar-bright" />
              {t('lobby.badge')}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-ivory tracking-tight leading-none">
              {t('lobby.title')}
            </h1>
            <p className="text-xs sm:text-sm text-ivory-muted max-w-2xl leading-relaxed">
              {t('lobby.subtitle')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Compact Stats Capsule */}
            <div className="inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-ink-elevated/90 border border-ink-border text-xs">
              <div className="flex items-baseline gap-1">
                <span className="font-mono font-bold text-ivory">{stats.totalGames}</span>
                <span className="text-ivory-subtle text-[11px]">{t('lobby.stats.games')}</span>
              </div>
              <span className="text-ink-border">·</span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono font-bold text-jade">{winRate}%</span>
                <span className="text-ivory-subtle text-[11px]">{t('lobby.stats.winRate')}</span>
              </div>
              <span className="text-ink-border">·</span>
              <div className="flex items-baseline gap-1">
                <span className="font-mono font-bold text-brass-light">{levelsCleared}/6</span>
                <span className="text-ivory-subtle text-[11px]">{t('lobby.stats.cleared')}</span>
              </div>
            </div>

            {hasSavedGame && (
              <button
                onClick={resumeSavedGame}
                className="px-3.5 py-2 rounded-xl bg-cinnabar/15 hover:bg-cinnabar/25 border border-cinnabar/55 text-ivory text-xs font-semibold transition-all shadow-sm"
              >
                ↺ {t('lobby.resumeGame')}
              </button>
            )}
          </div>
        </section>

        {/* ─── Prominent 5-Mode Feature Showcase (2 Play + 3 Academy) ─── */}
        <section aria-label={t('nav.modesAria')} className="space-y-3 animate-fade-up stagger-1">
          {/* Row 1: Two Play Modes (AI + Local 2-Player) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Play Card 1: Play vs AI */}
            <button
              type="button"
              onClick={() => setLobbyTab('levels')}
              className={`group relative overflow-hidden rounded-2xl p-4 sm:p-5 border text-left transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                lobbyTab === 'levels'
                  ? 'bg-gradient-to-br from-brass/18 via-ink-card to-ink-elevated border-brass-light shadow-xl ring-1 ring-brass/40'
                  : 'bg-ink-elevated/85 border-ink-border hover:border-brass/45 hover:bg-ink-card/75'
              }`}
            >
              {lobbyTab === 'levels' && (
                <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cinnabar-bright via-brass-light to-brass" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none select-none font-brush text-7xl text-ivory/[0.045] group-hover:text-brass/[0.08] transition-colors absolute -bottom-2 right-3 leading-none"
              >
                將
              </span>

              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                      lobbyTab === 'levels'
                        ? 'bg-brass/20 text-brass-light border-brass/50'
                        : 'bg-ink-card text-ivory-muted border-ink-border'
                    }`}
                  >
                    {t('lobby.modeCards.levelsBadge')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-brass/15 border border-brass/35 text-[9.5px] font-bold tracking-wider text-brass-light">
                    {t('premium.badge')}
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-ivory group-hover:text-brass-light transition-colors flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-cinnabar/20 border border-cinnabar/50 text-ivory font-brush text-base flex items-center justify-center flex-shrink-0">
                    將
                  </span>
                  <span>{t('lobby.tabs.levels')}</span>
                </h2>
                <p className="text-xs text-ivory-muted leading-relaxed pr-6">
                  {t('lobby.modeCards.levelsDesc')}
                </p>
              </div>
            </button>

            {/* Play Card 2: Local 2-Player Pass-and-Play */}
            <button
              type="button"
              onClick={() => setLobbyTab('pvp')}
              className={`group relative overflow-hidden rounded-2xl p-4 sm:p-5 border text-left transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                lobbyTab === 'pvp'
                  ? 'bg-gradient-to-br from-amber/18 via-ink-card to-ink-elevated border-brass-light shadow-xl ring-1 ring-brass/40'
                  : 'bg-ink-elevated/85 border-ink-border hover:border-brass/45 hover:bg-ink-card/75'
              }`}
            >
              {lobbyTab === 'pvp' && (
                <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brass-light via-jade to-brass" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none select-none font-brush text-7xl text-ivory/[0.045] group-hover:text-brass/[0.08] transition-colors absolute -bottom-2 right-3 leading-none"
              >
                友
              </span>

              <div className="relative z-10 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                      lobbyTab === 'pvp'
                        ? 'bg-brass/20 text-brass-light border-brass/50'
                        : 'bg-ink-card text-ivory-muted border-ink-border'
                    }`}
                  >
                    {t('lobby.modeCards.pvpBadge')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-jade/15 border border-jade/35 text-[9.5px] font-bold tracking-wider text-jade">
                    180°
                  </span>
                </div>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-ivory group-hover:text-brass-light transition-colors flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-brass/20 border border-brass/45 text-brass-light font-brush text-base flex items-center justify-center flex-shrink-0">
                    友
                  </span>
                  <span>{t('lobby.tabs.pvp')}</span>
                </h2>
                <p className="text-xs text-ivory-muted leading-relaxed pr-6">
                  {t('lobby.modeCards.pvpDesc')}
                </p>
              </div>
            </button>
          </div>

          {/* Row 2: Three Training Modes (Tactical Puzzles + Opening Manuals + Endgames vs Pikafish) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Training Card 1: Tactical Puzzles */}
            <button
              type="button"
              onClick={() => setLobbyTab('puzzles')}
              className={`group relative overflow-hidden rounded-2xl p-4 border text-left transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                lobbyTab === 'puzzles'
                  ? 'bg-gradient-to-br from-jade/18 via-ink-card to-ink-elevated border-jade shadow-xl ring-1 ring-jade/35'
                  : 'bg-ink-elevated/85 border-ink-border hover:border-jade/55 hover:bg-ink-card/75'
              }`}
            >
              {lobbyTab === 'puzzles' && (
                <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-jade via-brass-light to-jade" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none select-none font-brush text-6xl text-ivory/[0.045] group-hover:text-jade/[0.1] transition-colors absolute -bottom-2 right-3 leading-none"
              >
                殺
              </span>

              <div className="relative z-10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-jade/15 text-jade border border-jade/40">
                    {t('lobby.modeCards.puzzlesBadge', {
                      solved: solvedPuzzleIds.length,
                      total: XIANGQI_PUZZLES.length,
                    })}
                  </span>
                  <span className="text-[11px] font-mono text-jade font-bold">
                    {puzzleProgressPct}%
                  </span>
                </div>

                <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-jade transition-colors flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-jade/20 border border-jade/50 text-jade font-brush text-sm flex items-center justify-center flex-shrink-0">
                    殺
                  </span>
                  <span>{t('lobby.tabs.puzzles')}</span>
                </h2>
                <p className="text-xs text-ivory-muted leading-relaxed pr-5">
                  {t('lobby.modeCards.puzzlesDesc')}
                </p>
              </div>
            </button>

            {/* Training Card 2: Opening Manuals */}
            <button
              type="button"
              onClick={() => setLobbyTab('openings')}
              className={`group relative overflow-hidden rounded-2xl p-4 border text-left transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                lobbyTab === 'openings'
                  ? 'bg-gradient-to-br from-cinnabar/20 via-ink-card to-ink-elevated border-brass-light shadow-xl ring-1 ring-brass/40'
                  : 'bg-ink-elevated/85 border-ink-border hover:border-brass/45 hover:bg-ink-card/75'
              }`}
            >
              {lobbyTab === 'openings' && (
                <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brass via-cinnabar-bright to-brass-light" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none select-none font-brush text-6xl text-ivory/[0.045] group-hover:text-brass/[0.08] transition-colors absolute -bottom-2 right-3 leading-none"
              >
                譜
              </span>

              <div className="relative z-10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                      lobbyTab === 'openings'
                        ? 'bg-brass/20 text-brass-light border-brass/50'
                        : 'bg-ink-card text-ivory-muted border-ink-border'
                    }`}
                  >
                    {t('lobby.modeCards.openingsBadge', {
                      mastered: masteredOpeningIds.length,
                      total: XIANGQI_OPENINGS.length,
                    })}
                  </span>
                  <span className="text-[11px] font-mono text-brass-light font-bold">
                    {openingProgressPct}%
                  </span>
                </div>

                <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-brass-light transition-colors flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-brass/20 border border-brass/45 text-brass-light font-brush text-sm flex items-center justify-center flex-shrink-0">
                    譜
                  </span>
                  <span>{t('lobby.tabs.openings')}</span>
                </h2>
                <p className="text-xs text-ivory-muted leading-relaxed pr-5">
                  {t('lobby.modeCards.openingsDesc')}
                </p>
              </div>
            </button>

            {/* Training Card 3: Live Endgames vs Pikafish */}
            <button
              type="button"
              onClick={() => setLobbyTab('endgames')}
              className={`group relative overflow-hidden rounded-2xl p-4 border text-left transition-all duration-200 flex flex-col justify-between gap-2.5 ${
                lobbyTab === 'endgames'
                  ? 'bg-gradient-to-br from-cinnabar/22 via-ink-card to-ink-elevated border-cinnabar-bright shadow-xl ring-1 ring-cinnabar/45'
                  : 'bg-ink-elevated/85 border-ink-border hover:border-cinnabar/55 hover:bg-ink-card/75'
              }`}
            >
              {lobbyTab === 'endgames' && (
                <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cinnabar-bright via-brass-light to-cinnabar" />
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none select-none font-brush text-6xl text-ivory/[0.045] group-hover:text-cinnabar/[0.12] transition-colors absolute -bottom-2 right-3 leading-none"
              >
                殘
              </span>

              <div className="relative z-10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-cinnabar/20 text-cinnabar-bright border border-cinnabar/45">
                    {t('lobby.modeCards.endgamesBadge', {
                      cleared: clearedEndgameIds.length,
                      total: XIANGQI_ENDGAMES.length,
                    })}
                  </span>
                  <span className="text-[11px] font-mono text-brass-light font-bold">
                    {endgameProgressPct}%
                  </span>
                </div>

                <h2 className="font-display text-lg sm:text-xl font-bold text-ivory group-hover:text-brass-light transition-colors flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-cinnabar/25 border border-cinnabar/55 text-ivory font-brush text-sm flex items-center justify-center flex-shrink-0">
                    殘
                  </span>
                  <span>{t('lobby.tabs.endgames')}</span>
                </h2>
                <p className="text-xs text-ivory-muted leading-relaxed pr-5">
                  {t('lobby.modeCards.endgamesDesc')}
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 1: PLAY VS AI (6 LEVELS + LAUNCH BAR) */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'levels' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            {/* Unified Match Launch Bar */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-ink-elevated/95 border border-brass/35 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              {/* Side Selector */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-ivory-subtle mr-1">
                  {t('lobby.sideSection')}:
                </span>
                <div className="inline-flex p-1 rounded-xl bg-ink-card border border-ink-border gap-1">
                  <button
                    type="button"
                    onClick={() => setPlayerColor(Color.RED)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      playerColor === Color.RED
                        ? 'bg-cinnabar/25 border border-cinnabar text-ivory shadow-sm'
                        : 'text-ivory-muted hover:text-ivory border border-transparent'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-[#F8ECD4] text-[#B91C1C] font-brush text-xs font-bold flex items-center justify-center border border-[#9C5C2E]">
                      帥
                    </span>
                    <span>{t('lobby.sideRed')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlayerColor(Color.BLACK)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      playerColor === Color.BLACK
                        ? 'bg-brass/20 border border-brass text-ivory shadow-sm'
                        : 'text-ivory-muted hover:text-ivory border border-transparent'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-[#EADBBC] text-[#1A1E24] font-brush text-xs font-bold flex items-center justify-center border border-[#6A5233]">
                      將
                    </span>
                    <span>{t('lobby.sideBlack')}</span>
                  </button>
                </div>
              </div>

              {/* Premium Status + Primary CTA */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 lg:ml-auto">
                {isSelectedPremium && (
                  <div className="px-3 py-1.5 rounded-xl bg-brass/10 border border-brass/35 text-[11px] text-ivory-muted flex items-center gap-2">
                    <span className="font-bold text-brass-light">{t('premium.badge')}</span>
                    <span className="truncate">
                      {pikafishStatus.cached || pikafishStatus.phase === 'ready'
                        ? `✓ ${t('premium.cachedReady')}`
                        : t('premium.firstLoadHint')}
                    </span>
                  </div>
                )}

                <button
                  onClick={handleStart}
                  className={`py-2.5 px-5 rounded-xl font-semibold text-sm tracking-wide border shadow-lg transition-all flex items-center justify-center gap-3 flex-shrink-0 ${
                    isSelectedPremium
                      ? 'bg-gradient-to-r from-[#8E241E] via-[#B4342D] to-[#9E7B3B] hover:brightness-110 text-ivory border-brass-light/70'
                      : 'bg-gradient-to-r from-cinnabar-deep via-cinnabar to-cinnabar-deep hover:from-cinnabar hover:to-cinnabar-bright text-ivory border-brass/45'
                  }`}
                >
                  <span>
                    {isSelectedPremium ? `✦ ${t('premium.startCta')}` : t('lobby.startPractice')}
                  </span>
                  <span className="text-xs font-mono bg-black/30 px-2 py-0.5 rounded-md text-brass-light">
                    Lv.{selectedCfg.level} · {selectedCfg.elo}
                  </span>
                </button>
              </div>
            </div>

            {/* 6-Level Grid (3x2 on desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
                    className={`group p-4 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between gap-2.5 ${
                      active
                        ? isPrem
                          ? 'bg-gradient-to-br from-brass/20 via-ink-card to-ink-card border-brass-light shadow-lg ring-1 ring-brass-light/45'
                          : 'bg-ink-card border-brass shadow-lg ring-1 ring-brass/35'
                        : isPrem
                          ? 'bg-gradient-to-br from-brass/10 via-ink-elevated to-ink-elevated border-brass/40 hover:border-brass-light/70'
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
        )}

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 5: LIVE ENDGAMES VS PIKAFISH (10)     */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'endgames' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-ink-elevated/95 border border-cinnabar/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'basic', 'intermediate', 'advanced'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEndgameFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      endgameFilter === f
                        ? 'bg-cinnabar/25 text-ivory border-cinnabar-bright/60'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {t(`puzzles.filter.${f}`)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-ivory-muted">
                  <div className="w-24 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-cinnabar-bright transition-all duration-300"
                      style={{ width: `${endgameProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-brass-light font-semibold">
                    {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openEndgameMode()}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-[#8E241E] to-[#9E7B3B] hover:brightness-110 text-ivory text-xs sm:text-sm font-bold border border-brass-light/60 shadow-lg transition-all flex items-center gap-2"
                >
                  <span>✦ {t('endgames.startNextBtn')}</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredEndgames.map((e) => {
                const idx = XIANGQI_ENDGAMES.findIndex((x) => x.id === e.id) + 1;
                const cleared = clearedEndgameIds.includes(e.id);
                const diffCls =
                  e.difficulty === 'basic'
                    ? 'bg-jade/15 text-jade border-jade/40'
                    : e.difficulty === 'intermediate'
                      ? 'bg-amber/15 text-amber border-amber/40'
                      : 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45';
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => openEndgameMode(e.id)}
                    className={`group p-4 rounded-xl border text-left transition-all hover:border-brass/60 flex flex-col justify-between gap-2.5 ${
                      cleared
                        ? 'bg-ink-card/90 border-jade/45'
                        : 'bg-ink-elevated/90 border-ink-border hover:bg-ink-card/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-6 h-6 rounded-md bg-ink-card border border-ink-border text-[11px] font-mono font-bold text-brass-light flex items-center justify-center">
                            {idx}
                          </span>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${diffCls}`}>
                            {t(`puzzles.difficulty.${e.difficulty}`)} · {e.targetMoves}
                          </span>
                          {cleared && (
                            <span className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                              ✓
                            </span>
                          )}
                        </div>
                        <span className="font-brush text-base text-brass-light">
                          {e.chineseName}
                        </span>
                      </div>

                      <div className="text-sm font-bold text-ivory mt-2.5 group-hover:text-brass-light transition-colors">
                        {e.title[loc]}
                      </div>
                      <div className="text-[11px] text-brass-dim mt-0.5">
                        {e.technique[loc]}
                      </div>
                      <p className="text-xs text-ivory-muted mt-1.5 line-clamp-2 leading-relaxed">
                        {e.description[loc]}
                      </p>
                    </div>

                    <div className="text-[11px] text-brass-light font-semibold pt-2 border-t border-ink-border/60 flex items-center justify-between">
                      <span>⚔️ {t('endgames.cardPlayBtn')}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 2: LOCAL 2-PLAYER SETUP STUDIO        */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'pvp' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            <div className="p-4 sm:p-6 rounded-2xl bg-ink-elevated/95 border border-brass/35 shadow-xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-ink-border/80">
                <div>
                  <h2 className="font-display text-xl font-bold text-brass-light">
                    {t('pvp.setupTitle')}
                  </h2>
                  <p className="text-xs text-ivory-muted mt-0.5">
                    {t('pvp.setupDesc')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startLocalPvp()}
                  className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-cinnabar-deep via-cinnabar to-cinnabar-deep hover:from-cinnabar hover:to-cinnabar-bright text-ivory font-semibold text-sm border border-brass/45 shadow-lg transition-all flex-shrink-0"
                >
                  ✦ {t('pvp.startBtn')} →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Time Control Presets */}
                <div className="p-3.5 rounded-xl bg-ink-card border border-ink-border space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                    ⏱ {t('pvp.clockLabel')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TIME_CONTROL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPvpSetupConfig({ timePreset: preset })}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                          pvpTimePreset === preset
                            ? 'bg-brass text-ink border-brass-light font-bold shadow-sm'
                            : 'bg-ink-elevated text-ivory-muted border-ink-border hover:text-ivory'
                        }`}
                      >
                        {t(`pvp.presets.${preset}`)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tabletop 180 Rotation Toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setPvpSetupConfig({ tabletopRotate: !pvpTabletopRotate })
                  }
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                    pvpTabletopRotate
                      ? 'bg-jade/12 border-jade/55'
                      : 'bg-ink-card border-ink-border hover:border-brass/40'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-ivory flex items-center gap-1.5">
                      <span>🔄</span>
                      <span>{t('pvp.tabletopTitle')}</span>
                    </div>
                    <p className="text-[11px] text-ivory-muted leading-relaxed">
                      {t('pvp.tabletopDesc')}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                      pvpTabletopRotate
                        ? 'bg-jade text-ink'
                        : 'bg-ink-elevated text-ivory-subtle border border-ink-border'
                    }`}
                  >
                    {pvpTabletopRotate ? t('common.on') : t('common.off')}
                  </span>
                </button>
              </div>

              {/* Live Pikafish Coach Toggle */}
              <button
                type="button"
                onClick={() =>
                  setPvpSetupConfig({ pikafishCoach: !pvpPikafishCoach })
                }
                className={`w-full p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                  pvpPikafishCoach
                    ? 'bg-gradient-to-r from-[#8E241E]/20 via-ink-card to-ink-card border-brass-light/60'
                    : 'bg-ink-card border-ink-border hover:border-brass/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-bold text-brass-light flex items-center gap-1.5">
                    <span>✦</span>
                    <span>{t('pvp.coachSetupTitle')}</span>
                  </div>
                  <p className="text-[11px] text-ivory-muted leading-relaxed">
                    {t('pvp.coachSetupDesc')}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex-shrink-0 ${
                    pvpPikafishCoach
                      ? 'bg-brass text-ink'
                      : 'bg-ink-elevated text-ivory-subtle border border-ink-border'
                  }`}
                >
                  {pvpPikafishCoach ? t('common.on') : t('common.off')}
                </span>
              </button>

              {/* Optional Player Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-cinnabar-bright">
                    帥 {t('pvp.redNameLabel')}
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={pvpRedName}
                    onChange={(e) => setPvpSetupConfig({ redName: e.target.value })}
                    placeholder={t('pvp.defaultRedName')}
                    className="w-full px-3 py-2 rounded-lg bg-ink-card border border-ink-border text-xs text-ivory placeholder:text-ivory-subtle focus:outline-none focus:border-brass"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-ivory-muted">
                    將 {t('pvp.blackNameLabel')}
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={pvpBlackName}
                    onChange={(e) => setPvpSetupConfig({ blackName: e.target.value })}
                    placeholder={t('pvp.defaultBlackName')}
                    className="w-full px-3 py-2 rounded-lg bg-ink-card border border-ink-border text-xs text-ivory placeholder:text-ivory-subtle focus:outline-none focus:border-brass"
                  />
                </label>
              </div>
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 2: TACTICAL PUZZLES (12 MATES)        */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'puzzles' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-ink-elevated/95 border border-jade/35 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'basic', 'intermediate', 'advanced'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setPuzzleFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      puzzleFilter === f
                        ? 'bg-jade/20 text-jade border-jade/55'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {t(`puzzles.filter.${f}`)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-ivory-muted">
                  <div className="w-24 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-jade transition-all duration-300"
                      style={{ width: `${puzzleProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-jade font-semibold">
                    {solvedPuzzleIds.length}/{XIANGQI_PUZZLES.length}
                  </span>
                </div>

                <button
                  onClick={() => openPuzzleMode()}
                  className="py-2 px-4 rounded-xl bg-jade hover:brightness-110 text-ink text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center gap-2"
                >
                  <span>✦ {t('puzzles.startFirstUnsolved')}</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredPuzzles.map((p) => {
                const idx = XIANGQI_PUZZLES.findIndex((x) => x.id === p.id) + 1;
                const solved = solvedPuzzleIds.includes(p.id);
                const diffCls =
                  p.difficulty === 'basic'
                    ? 'bg-jade/15 text-jade border-jade/40'
                    : p.difficulty === 'intermediate'
                      ? 'bg-amber/15 text-amber border-amber/40'
                      : 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45';
                return (
                  <button
                    key={p.id}
                    onClick={() => openPuzzleMode(p.id)}
                    className={`group p-4 rounded-xl border text-left transition-all hover:border-brass/60 flex flex-col justify-between gap-2.5 ${
                      solved
                        ? 'bg-ink-card/90 border-jade/45'
                        : 'bg-ink-elevated/90 border-ink-border hover:bg-ink-card/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-ink-card border border-ink-border text-[11px] font-mono font-bold text-brass-light flex items-center justify-center">
                            {idx}
                          </span>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${diffCls}`}>
                            {t(`puzzles.difficulty.${p.difficulty}`)} · {p.movesToMate}
                          </span>
                        </div>
                        {solved && (
                          <span className="px-2 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10.5px] font-bold text-jade">
                            ✓ {t('puzzles.solvedBadge')}
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold text-ivory mt-2.5 group-hover:text-brass-light transition-colors">
                        {p.title[loc]}
                      </div>
                      <p className="text-xs text-ivory-muted mt-1 line-clamp-2 leading-relaxed">
                        {p.description[loc]}
                      </p>
                    </div>
                    <div className="text-[11px] text-brass-light font-medium pt-2 border-t border-ink-border/60 flex items-center justify-between">
                      <span className="truncate">{p.motif[loc]}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 5: LIVE ENDGAMES VS PIKAFISH (10)     */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'endgames' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-ink-elevated/95 border border-cinnabar/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'basic', 'intermediate', 'advanced'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEndgameFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      endgameFilter === f
                        ? 'bg-cinnabar/25 text-ivory border-cinnabar-bright/60'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {t(`puzzles.filter.${f}`)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-ivory-muted">
                  <div className="w-24 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-cinnabar-bright transition-all duration-300"
                      style={{ width: `${endgameProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-brass-light font-semibold">
                    {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openEndgameMode()}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-[#8E241E] to-[#9E7B3B] hover:brightness-110 text-ivory text-xs sm:text-sm font-bold border border-brass-light/60 shadow-lg transition-all flex items-center gap-2"
                >
                  <span>✦ {t('endgames.startNextBtn')}</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredEndgames.map((e) => {
                const idx = XIANGQI_ENDGAMES.findIndex((x) => x.id === e.id) + 1;
                const cleared = clearedEndgameIds.includes(e.id);
                const diffCls =
                  e.difficulty === 'basic'
                    ? 'bg-jade/15 text-jade border-jade/40'
                    : e.difficulty === 'intermediate'
                      ? 'bg-amber/15 text-amber border-amber/40'
                      : 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45';
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => openEndgameMode(e.id)}
                    className={`group p-4 rounded-xl border text-left transition-all hover:border-brass/60 flex flex-col justify-between gap-2.5 ${
                      cleared
                        ? 'bg-ink-card/90 border-jade/45'
                        : 'bg-ink-elevated/90 border-ink-border hover:bg-ink-card/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-6 h-6 rounded-md bg-ink-card border border-ink-border text-[11px] font-mono font-bold text-brass-light flex items-center justify-center">
                            {idx}
                          </span>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${diffCls}`}>
                            {t(`puzzles.difficulty.${e.difficulty}`)} · {e.targetMoves}
                          </span>
                          {cleared && (
                            <span className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                              ✓
                            </span>
                          )}
                        </div>
                        <span className="font-brush text-base text-brass-light">
                          {e.chineseName}
                        </span>
                      </div>

                      <div className="text-sm font-bold text-ivory mt-2.5 group-hover:text-brass-light transition-colors">
                        {e.title[loc]}
                      </div>
                      <div className="text-[11px] text-brass-dim mt-0.5">
                        {e.technique[loc]}
                      </div>
                      <p className="text-xs text-ivory-muted mt-1.5 line-clamp-2 leading-relaxed">
                        {e.description[loc]}
                      </p>
                    </div>

                    <div className="text-[11px] text-brass-light font-semibold pt-2 border-t border-ink-border/60 flex items-center justify-between">
                      <span>⚔️ {t('endgames.cardPlayBtn')}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 3: OPENING MANUALS LIBRARY (12 BOOKS) */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'openings' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-ink-elevated/95 border border-brass/35 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Style Filter Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'aggressive', 'balanced', 'positional'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setOpeningFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      openingFilter === cat
                        ? 'bg-brass/20 text-brass-light border-brass/50'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {cat === 'all' ? t('opening.filterAll') : t(`opening.category.${cat}`)}
                  </button>
                ))}
              </div>

              {/* Mastery Progress + Primary Launch Studio CTA */}
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-ivory-muted">
                  <div className="w-24 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-brass-light transition-all duration-300"
                      style={{ width: `${openingProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-brass-light font-semibold">
                    {masteredOpeningIds.length}/{XIANGQI_OPENINGS.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openOpeningStudy()}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-brass to-brass-light hover:brightness-110 text-ink text-xs sm:text-sm font-bold shadow-lg transition-all flex items-center gap-2"
                >
                  <span>✦ {t('opening.studyNextBtn')}</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredOpenings.map((op) => {
                const idx = XIANGQI_OPENINGS.findIndex((x) => x.id === op.id) + 1;
                const mastered = masteredOpeningIds.includes(op.id);
                const catCls: Record<OpeningCategory, string> = {
                  aggressive: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/40',
                  balanced: 'bg-brass/15 text-brass-light border-brass/40',
                  positional: 'bg-jade/15 text-jade border-jade/40',
                };
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => openOpeningStudy(op.id)}
                    className={`group p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 ${
                      mastered
                        ? 'bg-ink-card/90 border-brass/50 hover:border-brass-light'
                        : 'bg-ink-elevated/90 border-ink-border hover:border-brass/55 hover:bg-ink-card/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-6 h-6 rounded-md bg-ink-card border border-ink-border text-[11px] font-mono font-bold text-brass-light flex items-center justify-center">
                            {idx}
                          </span>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${catCls[op.category]}`}>
                            {t(`opening.category.${op.category}`)}
                          </span>
                          {mastered && (
                            <span className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                              ✓
                            </span>
                          )}
                        </div>
                        <span className="font-brush text-base text-brass-light">
                          {op.chineseName}
                        </span>
                      </div>

                      <div className="text-sm font-bold text-ivory mt-2.5 group-hover:text-brass-light transition-colors">
                        {op.name[loc]}
                      </div>
                      <div className="text-[11px] text-brass-dim mt-0.5">
                        {op.classicSource[loc]} · {t('opening.movesCount', { plies: op.canonicalMoves.length, rounds: Math.ceil(op.canonicalMoves.length / 2) })}
                      </div>
                      <p className="text-xs text-ivory-muted mt-1.5 line-clamp-2 leading-relaxed">
                        {op.summary[loc]}
                      </p>
                    </div>

                    <div className="text-[11px] text-brass-light font-semibold pt-2 border-t border-ink-border/60 flex items-center justify-between">
                      <span>📖 {t('opening.practiceBtn')}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════ */}
        {/* WORKSPACE 5: LIVE ENDGAMES VS PIKAFISH (10)     */}
        {/* ═══════════════════════════════════════════════ */}
        {lobbyTab === 'endgames' && (
          <section className="space-y-4 animate-fade-up stagger-2">
            <div className="p-3.5 sm:p-4 rounded-2xl bg-ink-elevated/95 border border-cinnabar/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'basic', 'intermediate', 'advanced'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setEndgameFilter(f)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      endgameFilter === f
                        ? 'bg-cinnabar/25 text-ivory border-cinnabar-bright/60'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {t(`puzzles.filter.${f}`)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-ivory-muted">
                  <div className="w-24 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-cinnabar-bright transition-all duration-300"
                      style={{ width: `${endgameProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-brass-light font-semibold">
                    {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => openEndgameMode()}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-[#8E241E] to-[#9E7B3B] hover:brightness-110 text-ivory text-xs sm:text-sm font-bold border border-brass-light/60 shadow-lg transition-all flex items-center gap-2"
                >
                  <span>✦ {t('endgames.startNextBtn')}</span>
                  <span>→</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredEndgames.map((e) => {
                const idx = XIANGQI_ENDGAMES.findIndex((x) => x.id === e.id) + 1;
                const cleared = clearedEndgameIds.includes(e.id);
                const diffCls =
                  e.difficulty === 'basic'
                    ? 'bg-jade/15 text-jade border-jade/40'
                    : e.difficulty === 'intermediate'
                      ? 'bg-amber/15 text-amber border-amber/40'
                      : 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45';
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => openEndgameMode(e.id)}
                    className={`group p-4 rounded-xl border text-left transition-all hover:border-brass/60 flex flex-col justify-between gap-2.5 ${
                      cleared
                        ? 'bg-ink-card/90 border-jade/45'
                        : 'bg-ink-elevated/90 border-ink-border hover:bg-ink-card/75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="w-6 h-6 rounded-md bg-ink-card border border-ink-border text-[11px] font-mono font-bold text-brass-light flex items-center justify-center">
                            {idx}
                          </span>
                          <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${diffCls}`}>
                            {t(`puzzles.difficulty.${e.difficulty}`)} · {e.targetMoves}
                          </span>
                          {cleared && (
                            <span className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                              ✓
                            </span>
                          )}
                        </div>
                        <span className="font-brush text-base text-brass-light">
                          {e.chineseName}
                        </span>
                      </div>

                      <div className="text-sm font-bold text-ivory mt-2.5 group-hover:text-brass-light transition-colors">
                        {e.title[loc]}
                      </div>
                      <div className="text-[11px] text-brass-dim mt-0.5">
                        {e.technique[loc]}
                      </div>
                      <p className="text-xs text-ivory-muted mt-1.5 line-clamp-2 leading-relaxed">
                        {e.description[loc]}
                      </p>
                    </div>

                    <div className="text-[11px] text-brass-light font-semibold pt-2 border-t border-ink-border/60 flex items-center justify-between">
                      <span>⚔️ {t('endgames.cardPlayBtn')}</span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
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
