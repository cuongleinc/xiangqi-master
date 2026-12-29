import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color } from '@repo/shared';
import { useUiStore, type LobbyTab } from '../../stores/ui.store';
import { useGameStore } from '../../stores/game.store';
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

interface ModeMeta {
  img: string;
  seal: string;
  titleKey: string;
  subtitleKey: string;
  topAccent: string;
  sealClass: string;
}

const MODE_META: Record<LobbyTab, ModeMeta> = {
  levels: {
    img: '/images/menu/mode-ai.webp',
    seal: '將',
    titleKey: 'lobby.tabs.levels',
    subtitleKey: 'lobby.modeCards.levelsShort',
    topAccent: 'bg-gradient-to-r from-cinnabar-bright via-brass-light to-brass',
    sealClass: 'bg-cinnabar/30 border-cinnabar-bright/70 text-ivory',
  },
  battlefield3d: {
    img: '/images/menu/mode-3d.webp',
    seal: '戰',
    titleKey: 'lobby.tabs.battlefield3d',
    subtitleKey: 'lobby.modeCards.battlefield3dShort',
    topAccent: 'bg-gradient-to-r from-amber via-cinnabar-bright to-brass-light',
    sealClass: 'bg-amber/25 border-amber/70 text-amber',
  },
  pvp: {
    img: '/images/menu/mode-pvp.webp',
    seal: '友',
    titleKey: 'lobby.tabs.pvp',
    subtitleKey: 'lobby.modeCards.pvpShort',
    topAccent: 'bg-gradient-to-r from-brass-light via-jade to-brass',
    sealClass: 'bg-brass/25 border-brass-light/70 text-brass-light',
  },
  puzzles: {
    img: '/images/menu/mode-puzzles.webp',
    seal: '殺',
    titleKey: 'lobby.tabs.puzzles',
    subtitleKey: 'lobby.modeCards.puzzlesShort',
    topAccent: 'bg-gradient-to-r from-jade via-brass-light to-jade',
    sealClass: 'bg-jade/25 border-jade/70 text-jade',
  },
  openings: {
    img: '/images/menu/mode-openings.webp',
    seal: '譜',
    titleKey: 'lobby.tabs.openings',
    subtitleKey: 'lobby.modeCards.openingsShort',
    topAccent: 'bg-gradient-to-r from-brass via-cinnabar-bright to-brass-light',
    sealClass: 'bg-brass/25 border-brass-light/70 text-brass-light',
  },
  endgames: {
    img: '/images/menu/mode-endgames.webp',
    seal: '殘',
    titleKey: 'lobby.tabs.endgames',
    subtitleKey: 'lobby.modeCards.endgamesShort',
    topAccent: 'bg-gradient-to-r from-cinnabar-bright via-brass-light to-cinnabar',
    sealClass: 'bg-cinnabar/30 border-cinnabar-bright/70 text-ivory',
  },
};

export const ModeSetupModal: React.FC = () => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';

  const openModalMode = useUiStore((s) => s.openModalMode);
  const closeModeModal = useUiStore((s) => s.closeModeModal);
  const closeDialog = useUiStore((s) => s.closeDialog);

  const [puzzleFilter, setPuzzleFilter] = useState<'all' | PuzzleDifficulty>('all');
  const [openingFilter, setOpeningFilter] = useState<'all' | OpeningCategory>('all');
  const [endgameFilter, setEndgameFilter] = useState<'all' | EndgameDifficulty>('all');

  const startNewGame = useGameStore((s) => s.startNewGame);
  const stats = useGameStore((s) => s.stats);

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
  const pikafishStatus = usePikafishStatus();

  // Close on Escape and lock background scrolling while open
  useEffect(() => {
    if (!openModalMode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openModalMode, closeModeModal]);

  if (!openModalMode) return null;

  const meta = MODE_META[openModalMode];
  const widthClass = openModalMode === 'pvp' ? 'max-w-2xl' : 'max-w-3xl';

  const selectedCfg = AI_LEVEL_CONFIG[difficulty];
  const isSelectedPremium = selectedCfg.engineTier === 'pikafish-premium';

  const puzzleProgressPct = Math.round(
    (solvedPuzzleIds.length / XIANGQI_PUZZLES.length) * 100,
  );
  const openingProgressPct = Math.round(
    (masteredOpeningIds.length / XIANGQI_OPENINGS.length) * 100,
  );
  const endgameProgressPct = Math.round(
    (clearedEndgameIds.length / XIANGQI_ENDGAMES.length) * 100,
  );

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

  const handleLaunchAi = () => {
    startNewGame(difficulty, playerColor);
    closeModeModal();
    closeDialog();
  };

  const handleLaunch3d = () => {
    closeModeModal();
    closeDialog();
    window.history.pushState({}, '', '/3d');
    window.dispatchEvent(new Event('xiangqi:navigate'));
  };

  const handleLaunchPvp = () => {
    closeModeModal();
    startLocalPvp();
  };

  const handleLaunchPuzzle = (id?: string) => {
    closeModeModal();
    openPuzzleMode(id);
  };

  const handleLaunchOpening = (id?: string) => {
    closeModeModal();
    openOpeningStudy(id);
  };

  const handleLaunchEndgame = (id?: string) => {
    closeModeModal();
    openEndgameMode(id);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={closeModeModal}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mode-modal-title"
        className={`animate-modal-in w-full ${widthClass} max-h-[90dvh] rounded-2xl bg-ink-elevated border border-brass/35 shadow-2xl overflow-hidden flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ─── Zone 1: Artwork Header Strip ─── */}
        <div className="relative h-24 sm:h-28 overflow-hidden flex-shrink-0 border-b border-ink-border">
          <img
            src={meta.img}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right opacity-85"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0E0D0B] via-[#0E0D0B]/75 to-[#0E0D0B]/30" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0D0B]/80 via-transparent to-transparent" />
          <span className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${meta.topAccent}`} />

          <div className="relative z-10 h-full px-4 sm:px-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-11 h-11 rounded-xl font-brush text-2xl flex items-center justify-center flex-shrink-0 border shadow-md ${meta.sealClass}`}
              >
                {meta.seal}
              </span>
              <div className="min-w-0">
                <h2
                  id="mode-modal-title"
                  className="font-display text-xl sm:text-2xl font-bold text-ivory leading-tight truncate"
                >
                  {t(meta.titleKey)}
                </h2>
                <p className="text-xs text-ivory-muted truncate mt-0.5">
                  {t(meta.subtitleKey)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeModeModal}
              aria-label={t('common.close')}
              className="w-9 h-9 rounded-xl bg-[#0E0D0B]/75 hover:bg-ink-hover border border-ink-border text-ivory-muted hover:text-ivory backdrop-blur-sm flex items-center justify-center transition-colors flex-shrink-0"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ─── Zone 2: Scrollable Mode Body ─── */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* PLAY VS AI & 3D BATTLEFIELD */}
          {(openModalMode === 'levels' || openModalMode === 'battlefield3d') && (
            <>
              {openModalMode === 'battlefield3d' && (
                <div className="px-3 py-2 rounded-xl bg-amber/10 border border-amber/35 text-xs text-ivory-muted flex items-center gap-2">
                  <span className="text-amber flex-shrink-0">⚔</span>
                  <span className="min-w-0">{t('lobby.modeCards.battlefield3dFeatures')}</span>
                </div>
              )}

              {/* Side Selector */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ivory-subtle mb-2">
                  {t('lobby.sideSection')}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPlayerColor(Color.RED)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                      playerColor === Color.RED
                        ? 'bg-cinnabar/20 border-cinnabar text-ivory shadow-sm'
                        : 'bg-ink-card border-ink-border text-ivory-muted hover:border-brass/35'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#F8ECD4] text-[#B91C1C] font-brush text-lg font-bold flex items-center justify-center flex-shrink-0 border border-[#9C5C2E]">
                      帥
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug truncate">
                        {t('lobby.sideRed')}
                      </div>
                      <div className="text-[11px] text-ivory-subtle leading-snug truncate">
                        {t('lobby.sideRedDesc')}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlayerColor(Color.BLACK)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all ${
                      playerColor === Color.BLACK
                        ? 'bg-brass/20 border-brass text-ivory shadow-sm'
                        : 'bg-ink-card border-ink-border text-ivory-muted hover:border-brass/35'
                    }`}
                  >
                    <span className="w-8 h-8 rounded-full bg-[#EADBBC] text-[#1A1E24] font-brush text-lg font-bold flex items-center justify-center flex-shrink-0 border border-[#6A5233]">
                      將
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-snug truncate">
                        {t('lobby.sideBlack')}
                      </div>
                      <div className="text-[11px] text-ivory-subtle leading-snug truncate">
                        {t('lobby.sideBlackDesc')}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* 6-Level Grid */}
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ivory-subtle mb-2">
                  {t('lobby.levelSection')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {AI_LEVELS.map((lvl) => {
                    const cfg = AI_LEVEL_CONFIG[lvl];
                    const active = difficulty === lvl;
                    const isPrem = isPremiumDifficulty(lvl);
                    const lvlStats = stats.byLevel[lvl];
                    const totalLvlGames =
                      (lvlStats?.wins || 0) +
                      (lvlStats?.draws || 0) +
                      (lvlStats?.losses || 0);
                    const cleared = (lvlStats?.wins || 0) > 0;

                    return (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setDifficulty(lvl)}
                        title={t(`levels.${lvl}.desc`)}
                        className={`group p-3 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between gap-2 ${
                          active
                            ? isPrem
                              ? 'bg-gradient-to-br from-brass/25 via-ink-card to-ink-card border-brass-light shadow-md ring-1 ring-brass-light/45'
                              : 'bg-ink-card border-brass shadow-md ring-1 ring-brass/40'
                            : isPrem
                              ? 'bg-gradient-to-br from-brass/10 via-ink-card/80 to-ink-card/80 border-brass/35 hover:border-brass-light/70'
                              : 'bg-ink-card/80 border-ink-border hover:border-brass/40 hover:bg-ink-card'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10.5px] font-mono font-bold flex-shrink-0 ${
                                  active
                                    ? 'bg-brass text-ink'
                                    : isPrem
                                      ? 'bg-brass/20 text-brass-light border border-brass/45'
                                      : 'bg-ink-elevated text-brass border border-ink-border'
                                }`}
                              >
                                LV.{cfg.level}
                              </span>
                              <span className="font-brush text-sm text-ivory-muted truncate">
                                {t(`levels.${lvl}.chinese`)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {cleared && (
                                <span
                                  className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-jade text-[10px] font-bold"
                                  title={t('lobby.stats.beaten')}
                                >
                                  ✓
                                </span>
                              )}
                              <span className="px-1.5 py-0.5 rounded bg-ink-elevated border border-ink-border font-mono text-[10.5px] font-semibold text-ivory-muted">
                                {cfg.elo}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-ivory group-hover:text-brass-light transition-colors truncate">
                              {t(`levels.${lvl}.name`)}
                            </span>
                            {isPrem ? (
                              <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-cinnabar/25 text-brass-light border border-brass/35 flex-shrink-0">
                                ✦ Pikafish
                              </span>
                            ) : (
                              <span className="text-[10px] text-ivory-subtle flex-shrink-0">
                                {t('premium.standardShort')}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-ink-border/60 flex items-center justify-between text-[10.5px] font-mono text-ivory-subtle">
                          <span>
                            {t('lobby.stats.record', {
                              wins: totalLvlGames > 0 ? lvlStats?.wins || 0 : 0,
                              draws: totalLvlGames > 0 ? lvlStats?.draws || 0 : 0,
                              losses: totalLvlGames > 0 ? lvlStats?.losses || 0 : 0,
                            })}
                          </span>
                          {lvlStats?.bestAccuracy !== null &&
                            lvlStats?.bestAccuracy !== undefined && (
                              <span className="text-brass-dim">{lvlStats.bestAccuracy}%</span>
                            )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Conditional Pikafish Cache Hint */}
              {isSelectedPremium && (
                <div className="px-3 py-2 rounded-xl bg-brass/10 border border-brass/35 text-xs text-ivory-muted flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-brass/20 border border-brass/45 text-[10px] font-bold text-brass-light whitespace-nowrap flex-shrink-0">
                    ✦ {t('premium.badge')}
                  </span>
                  <span className="truncate min-w-0">
                    {pikafishStatus.cached || pikafishStatus.phase === 'ready'
                      ? `✓ ${t('premium.cachedShort')}`
                      : t('premium.firstLoadShort')}
                  </span>
                </div>
              )}
            </>
          )}

          {/* LOCAL 2-PLAYER */}
          {openModalMode === 'pvp' && (
            <>
              {/* Clock Preset Chips */}
              <div className="p-3.5 rounded-xl bg-ink-card border border-ink-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-ivory-muted flex-shrink-0">
                  ⏱ {t('pvp.clockLabel')}
                </span>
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

              {/* 2 Toggle Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setPvpSetupConfig({ tabletopRotate: !pvpTabletopRotate })
                  }
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                    pvpTabletopRotate
                      ? 'bg-jade/15 border-jade/55'
                      : 'bg-ink-card border-ink-border hover:border-brass/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-ivory flex items-center gap-1.5">
                      <span>🔄</span>
                      <span className="truncate">{t('pvp.tabletopTitle')}</span>
                    </div>
                    <div className="text-[11px] text-ivory-muted truncate mt-0.5">
                      {t('pvp.tabletopShort')}
                    </div>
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

                <button
                  type="button"
                  onClick={() =>
                    setPvpSetupConfig({ pikafishCoach: !pvpPikafishCoach })
                  }
                  className={`p-3.5 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                    pvpPikafishCoach
                      ? 'bg-gradient-to-r from-[#8E241E]/20 via-ink-card to-ink-card border-brass-light/60'
                      : 'bg-ink-card border-ink-border hover:border-brass/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brass-light flex items-center gap-1.5">
                      <span>✦</span>
                      <span className="truncate">{t('pvp.coachShortTitle')}</span>
                    </div>
                    <div className="text-[11px] text-ivory-muted truncate mt-0.5">
                      {t('pvp.coachSetupShort')}
                    </div>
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
              </div>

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
            </>
          )}

          {/* TACTICAL PUZZLES */}
          {openModalMode === 'puzzles' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'basic', 'intermediate', 'advanced'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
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
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-20 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-jade transition-all duration-300"
                      style={{ width: `${puzzleProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-jade font-semibold">
                    {solvedPuzzleIds.length}/{XIANGQI_PUZZLES.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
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
                      type="button"
                      onClick={() => handleLaunchPuzzle(p.id)}
                      title={p.description[loc]}
                      className={`group p-3 rounded-xl border text-left transition-all hover:border-jade/60 flex flex-col justify-between gap-2 ${
                        solved
                          ? 'bg-ink-card border-jade/45'
                          : 'bg-ink-card/75 border-ink-border hover:bg-ink-card'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded bg-ink-elevated border border-ink-border text-[10px] font-mono font-bold text-brass-light flex items-center justify-center">
                              #{idx}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${diffCls}`}>
                              {t(`puzzles.difficulty.${p.difficulty}`)} · {p.movesToMate}
                            </span>
                          </div>
                          {solved && (
                            <span className="px-1.5 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                              ✓
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-ivory mt-2 group-hover:text-jade transition-colors truncate">
                          {p.title[loc]}
                        </div>
                      </div>
                      <div className="text-[10.5px] text-ivory-subtle pt-1.5 border-t border-ink-border/60 flex items-center justify-between gap-2">
                        <span className="truncate">{p.motif[loc]}</span>
                        <span className="text-jade flex-shrink-0 group-hover:translate-x-0.5 transition-transform">→</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* OPENING MANUALS */}
          {openModalMode === 'openings' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['all', 'aggressive', 'balanced', 'positional'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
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
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-20 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-brass-light transition-all duration-300"
                      style={{ width: `${openingProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-brass-light font-semibold">
                    {masteredOpeningIds.length}/{XIANGQI_OPENINGS.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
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
                      onClick={() => handleLaunchOpening(op.id)}
                      title={op.summary[loc]}
                      className={`group p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-2 ${
                        mastered
                          ? 'bg-ink-card border-brass/50 hover:border-brass-light'
                          : 'bg-ink-card/75 border-ink-border hover:border-brass/55 hover:bg-ink-card'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            <span className="w-5 h-5 rounded bg-ink-elevated border border-ink-border text-[10px] font-mono font-bold text-brass-light flex items-center justify-center">
                              #{idx}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${catCls[op.category]}`}>
                              {t(`opening.category.${op.category}`)}
                            </span>
                            {mastered && (
                              <span className="px-1 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                                ✓
                              </span>
                            )}
                          </div>
                          <span className="font-brush text-xs text-brass-light truncate max-w-[38%]">
                            {op.chineseName}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-ivory mt-2 group-hover:text-brass-light transition-colors truncate">
                          {op.name[loc]}
                        </div>
                      </div>
                      <div className="text-[10.5px] text-brass-dim pt-1.5 border-t border-ink-border/60 flex items-center justify-between gap-2">
                        <span className="truncate">{op.classicSource[loc]}</span>
                        <span className="text-brass-light flex-shrink-0 group-hover:translate-x-0.5 transition-transform">→</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* LIVE ENDGAMES */}
          {openModalMode === 'endgames' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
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
                <div className="flex items-center gap-2 text-xs">
                  <div className="w-20 h-1.5 rounded-full bg-ink-card border border-ink-border overflow-hidden">
                    <div
                      className="h-full bg-cinnabar-bright transition-all duration-300"
                      style={{ width: `${endgameProgressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-brass-light font-semibold">
                    {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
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
                      onClick={() => handleLaunchEndgame(e.id)}
                      title={e.description[loc]}
                      className={`group p-3 rounded-xl border text-left transition-all hover:border-cinnabar-bright/60 flex flex-col justify-between gap-2 ${
                        cleared
                          ? 'bg-ink-card border-jade/45'
                          : 'bg-ink-card/75 border-ink-border hover:bg-ink-card'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1">
                            <span className="w-5 h-5 rounded bg-ink-elevated border border-ink-border text-[10px] font-mono font-bold text-brass-light flex items-center justify-center">
                              #{idx}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${diffCls}`}>
                              {t(`puzzles.difficulty.${e.difficulty}`)} · {e.targetMoves}
                            </span>
                            {cleared && (
                              <span className="px-1 py-0.5 rounded bg-jade/15 border border-jade/40 text-[10px] font-bold text-jade">
                                ✓
                              </span>
                            )}
                          </div>
                          <span className="font-brush text-xs text-brass-light truncate max-w-[36%]">
                            {e.chineseName}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-ivory mt-2 group-hover:text-brass-light transition-colors truncate">
                          {e.title[loc]}
                        </div>
                      </div>
                      <div className="text-[10.5px] text-brass-dim pt-1.5 border-t border-ink-border/60 flex items-center justify-between gap-2">
                        <span className="truncate">{e.technique[loc]}</span>
                        <span className="text-brass-light flex-shrink-0 group-hover:translate-x-0.5 transition-transform">→</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* ─── Zone 3: Pinned Sticky Footer ─── */}
        <div className="flex-shrink-0 px-4 sm:px-5 py-3.5 border-t border-ink-border bg-ink-card/95 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="text-xs text-ivory-muted truncate min-w-0">
            {(openModalMode === 'levels' || openModalMode === 'battlefield3d') && (
              <span>
                <strong className="text-brass-light font-mono">Lv.{selectedCfg.level}</strong>{' '}
                {t(`levels.${difficulty}.name`)} ·{' '}
                <span className="font-mono">{selectedCfg.elo} Elo</span> ·{' '}
                {playerColor === Color.RED ? t('lobby.sideRed') : t('lobby.sideBlack')}
                {openModalMode === 'battlefield3d' && (
                  <span className="text-amber font-mono font-bold"> · 3D</span>
                )}
              </span>
            )}
            {openModalMode === 'pvp' && (
              <span>
                ⏱ <strong className="text-ivory">{t(`pvp.presets.${pvpTimePreset}`)}</strong> ·{' '}
                180° {pvpTabletopRotate ? t('common.on') : t('common.off')} ·{' '}
                Coach {pvpPikafishCoach ? t('common.on') : t('common.off')}
              </span>
            )}
            {openModalMode === 'puzzles' && (
              <span>
                {t('lobby.stats.cleared')}:{' '}
                <strong className="font-mono text-jade">
                  {solvedPuzzleIds.length}/{XIANGQI_PUZZLES.length} ({puzzleProgressPct}%)
                </strong>
              </span>
            )}
            {openModalMode === 'openings' && (
              <span>
                {t('lobby.stats.cleared')}:{' '}
                <strong className="font-mono text-brass-light">
                  {masteredOpeningIds.length}/{XIANGQI_OPENINGS.length} ({openingProgressPct}%)
                </strong>
              </span>
            )}
            {openModalMode === 'endgames' && (
              <span>
                {t('lobby.stats.cleared')}:{' '}
                <strong className="font-mono text-cinnabar-bright">
                  {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length} ({endgameProgressPct}%)
                </strong>
              </span>
            )}
          </div>

          {openModalMode === 'levels' && (
            <button
              type="button"
              onClick={handleLaunchAi}
              className={`w-full sm:w-auto py-2.5 px-5 rounded-xl font-bold text-sm tracking-wide border shadow-lg transition-all whitespace-nowrap flex-shrink-0 ${
                isSelectedPremium
                  ? 'bg-gradient-to-r from-[#8E241E] via-[#B4342D] to-[#9E7B3B] hover:brightness-110 text-ivory border-brass-light/70'
                  : 'bg-gradient-to-r from-cinnabar-deep via-cinnabar to-cinnabar-deep hover:from-cinnabar hover:to-cinnabar-bright text-ivory border-brass/45'
              }`}
            >
              {isSelectedPremium ? `✦ ${t('premium.startCta')} →` : `${t('lobby.aiStartCta')} →`}
            </button>
          )}

          {openModalMode === 'battlefield3d' && (
            <button
              type="button"
              onClick={handleLaunch3d}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#8E241E] via-cinnabar to-[#B8862D] hover:brightness-110 text-ivory font-bold text-sm tracking-wide border border-brass-light/70 shadow-lg transition-all whitespace-nowrap flex-shrink-0"
            >
              ⚔ {t('lobby.battlefield3dStartCta')} →
            </button>
          )}

          {openModalMode === 'pvp' && (
            <button
              type="button"
              onClick={handleLaunchPvp}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-gradient-to-r from-cinnabar-deep via-cinnabar to-cinnabar-deep hover:from-cinnabar hover:to-cinnabar-bright text-ivory font-bold text-sm border border-brass/45 shadow-lg transition-all whitespace-nowrap flex-shrink-0"
            >
              ✦ {t('pvp.startBtn')} →
            </button>
          )}

          {openModalMode === 'puzzles' && (
            <button
              type="button"
              onClick={() => handleLaunchPuzzle()}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-jade hover:brightness-110 text-ink font-bold text-sm shadow-lg transition-all whitespace-nowrap flex-shrink-0"
            >
              ✦ {t('puzzles.startFirstUnsolved')} →
            </button>
          )}

          {openModalMode === 'openings' && (
            <button
              type="button"
              onClick={() => handleLaunchOpening()}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-gradient-to-r from-brass to-brass-light hover:brightness-110 text-ink font-bold text-sm shadow-lg transition-all whitespace-nowrap flex-shrink-0"
            >
              ✦ {t('opening.studyNextBtn')} →
            </button>
          )}

          {openModalMode === 'endgames' && (
            <button
              type="button"
              onClick={() => handleLaunchEndgame()}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#8E241E] to-[#9E7B3B] hover:brightness-110 text-ivory font-bold text-sm border border-brass-light/60 shadow-lg transition-all whitespace-nowrap flex-shrink-0"
            >
              ✦ {t('endgames.startNextBtn')} →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
