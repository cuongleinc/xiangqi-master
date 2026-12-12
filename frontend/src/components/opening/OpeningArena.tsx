import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color } from '@repo/shared';
import {
  XIANGQI_OPENINGS,
  getOpeningById,
  type OpeningCategory,
} from '../../data/openings';
import {
  useOpeningStore,
  formatOpeningWrongMove,
} from '../../stores/opening.store';
import { useGameStore } from '../../stores/game.store';
import { useSettingsStore } from '../../stores/settings.store';
import { uciToReadable, uciToVerbose } from '../../lib/notation';
import { Board } from '../board/Board';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';
import { ThemePicker } from '../layout/ThemePicker';

type FilterKind = 'all' | OpeningCategory;

const CAT_STYLE: Record<OpeningCategory, string> = {
  aggressive: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45',
  balanced: 'bg-brass/15 text-brass-light border-brass/40',
  positional: 'bg-jade/15 text-jade border-jade/40',
};

export const OpeningArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';

  const [filter, setFilter] = useState<FilterKind>('all');
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);

  const currentOpeningId = useOpeningStore((s) => s.currentOpeningId);
  const studyMode = useOpeningStore((s) => s.studyMode);
  const drillSide = useOpeningStore((s) => s.drillSide);
  const plyIndex = useOpeningStore((s) => s.plyIndex);
  const frames = useOpeningStore((s) => s.frames);
  const fen = useOpeningStore((s) => s.fen);
  const lastMoveUci = useOpeningStore((s) => s.lastMoveUci);
  const isAutoPlaying = useOpeningStore((s) => s.isAutoPlaying);
  const isAutoReplying = useOpeningStore((s) => s.isAutoReplying);
  const drillStatus = useOpeningStore((s) => s.drillStatus);
  const hintLevel = useOpeningStore((s) => s.hintLevel);
  const wrongFeedback = useOpeningStore((s) => s.wrongFeedback);
  const masteredIds = useOpeningStore((s) => s.masteredIds);

  const closeOpeningStudy = useOpeningStore((s) => s.closeOpeningStudy);
  const selectOpening = useOpeningStore((s) => s.selectOpening);
  const setStudyMode = useOpeningStore((s) => s.setStudyMode);
  const setDrillSide = useOpeningStore((s) => s.setDrillSide);
  const stepTo = useOpeningStore((s) => s.stepTo);
  const stepStart = useOpeningStore((s) => s.stepStart);
  const stepPrev = useOpeningStore((s) => s.stepPrev);
  const stepNext = useOpeningStore((s) => s.stepNext);
  const stepEnd = useOpeningStore((s) => s.stepEnd);
  const toggleAutoPlay = useOpeningStore((s) => s.toggleAutoPlay);
  const tryDrillMove = useOpeningStore((s) => s.tryDrillMove);
  const requestDrillHint = useOpeningStore((s) => s.requestDrillHint);
  const resetDrill = useOpeningStore((s) => s.resetDrill);
  const nextOpening = useOpeningStore((s) => s.nextOpening);

  const startNewGame = useGameStore((s) => s.startNewGame);

  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const toggleCoordinates = useSettingsStore((s) => s.toggleCoordinates);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);
  const difficulty = useSettingsStore((s) => s.difficulty);

  const opening = useMemo(
    () => getOpeningById(currentOpeningId) || XIANGQI_OPENINGS[0]!,
    [currentOpeningId],
  );

  const filteredOpenings = useMemo(
    () =>
      filter === 'all'
        ? XIANGQI_OPENINGS
        : XIANGQI_OPENINGS.filter((o) => o.category === filter),
    [filter],
  );

  // Keyboard navigation in Study mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (studyMode !== 'study') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepNext();
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleAutoPlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [studyMode, stepPrev, stepNext, toggleAutoPlay]);

  const turn: Color = fen.includes(' b ') ? Color.BLACK : Color.RED;
  const flipped = studyMode === 'drill' && drillSide === Color.BLACK;
  const interactive =
    studyMode === 'drill' &&
    drillStatus !== 'completed' &&
    !isAutoReplying &&
    turn === drillSide;

  const wrongInfo = useMemo(
    () => (wrongFeedback ? formatOpeningWrongMove(wrongFeedback, i18n.language) : null),
    [wrongFeedback, i18n.language],
  );

  const openingIdx = XIANGQI_OPENINGS.findIndex((o) => o.id === opening.id);
  const isMastered = masteredIds.includes(opening.id);
  const activeFrame = plyIndex > 0 ? frames[plyIndex - 1] ?? null : null;
  const activeNote = plyIndex > 0 ? opening.moveNotes[loc][plyIndex - 1] : undefined;
  const activeReadable = activeFrame
    ? uciToReadable(activeFrame.uci, activeFrame.fenBefore, i18n.language)
    : null;
  const activeVerbose = activeFrame
    ? uciToVerbose(activeFrame.uci, activeFrame.fenBefore, i18n.language)
    : null;

  // Pair frames into full rounds [Red, Black] for clean 2-column Kỳ Phổ notation table
  const pairedRows = useMemo(() => {
    const rows: Array<{
      round: number;
      red?: { ply: number; label: string };
      black?: { ply: number; label: string };
    }> = [];
    for (let i = 0; i < frames.length; i += 2) {
      const rFrame = frames[i];
      const bFrame = frames[i + 1];
      rows.push({
        round: i / 2 + 1,
        red: rFrame
          ? { ply: rFrame.ply, label: uciToReadable(rFrame.uci, rFrame.fenBefore, i18n.language) }
          : undefined,
        black: bFrame
          ? { ply: bFrame.ply, label: uciToReadable(bFrame.uci, bFrame.fenBefore, i18n.language) }
          : undefined,
      });
    }
    return rows;
  }, [frames, i18n.language]);

  const handlePlayAiFromHere = () => {
    const targetSide = studyMode === 'drill' ? drillSide : Color.RED;
    const pliesToPlay = plyIndex > 0 ? plyIndex : frames.length;
    closeOpeningStudy();
    startNewGame(difficulty, targetSide, opening.id, pliesToPlay);
  };

  return (
    <div className="min-h-[100dvh] bg-ink text-ivory flex flex-col">
      {/* Header */}
      <header className="bg-ink-elevated/95 backdrop-blur-md border-b border-ink-border sticky top-0 z-30">
        <div className="h-12 px-2.5 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={closeOpeningStudy}
              title={t('puzzles.backToLobby')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border hover:border-brass/40 text-xs font-medium text-ivory-muted hover:text-ivory transition-colors"
            >
              <span>←</span>
              <span className="hidden sm:inline">{t('puzzles.backToLobby')}</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-sm sm:text-base font-bold text-brass-light truncate">
                {t('opening.arenaTitle')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-brass/15 border border-brass/40 text-[11px] font-mono font-semibold text-brass-light flex-shrink-0">
                {masteredIds.length}/{XIANGQI_OPENINGS.length}
              </span>
            </div>
          </div>

          {/* Center: Unified Mode Navigation */}
          <div className="hidden lg:flex items-center justify-center">
            <ModeNav compact />
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 flex-shrink-0">
            <button
              onClick={toggleCoordinates}
              title={t('header.coordsToggle')}
              className={`hidden sm:inline-flex p-2 rounded-lg border transition-all text-xs font-mono font-bold ${
                showCoordinates
                  ? 'bg-brass/15 text-brass-light border-brass/50'
                  : 'bg-ink-card/80 text-ivory-muted border-ink-border hover:text-ivory'
              }`}
            >
              1-9
            </button>
            <button
              onClick={toggleSfx}
              title={sfxEnabled ? t('header.sfxOn') : t('header.sfxOff')}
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
          </div>
        </div>
        <div className="lg:hidden px-2.5 py-1.5 border-t border-ink-border/60 flex justify-center">
          <ModeNav compact />
        </div>
      </header>

      {/* Main Studio */}
      <div className="atelier-bg flex-1 lg:h-[calc(100dvh-48px)] lg:overflow-hidden">
        <div className="max-w-[1320px] mx-auto h-full px-2.5 sm:px-5 py-2.5 flex flex-col lg:flex-row gap-3.5 lg:gap-5 items-stretch">
          {/* Left: Manual Header Banner + Board + Study Playback Strip */}
          <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
            {/* Opening Title & Mode Switch Banner */}
            <div
              className="w-full rounded-xl px-3.5 py-2 bg-ink-elevated/95 border border-brass/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
            >
              <div className="min-w-0 sm:flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-brush text-base text-brass-light leading-none">
                    {opening.chineseName}
                  </span>
                  <span className="text-sm font-bold text-ivory truncate">
                    {opening.name[loc]}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${CAT_STYLE[opening.category]}`}
                  >
                    {t(`opening.category.${opening.category}`)}
                  </span>
                  {isMastered && (
                    <span className="px-1.5 py-0.5 rounded bg-jade/20 border border-jade/45 text-[10px] font-semibold text-jade">
                      ✓ {t('opening.masteredBadge')}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-ivory-muted mt-0.5 truncate">
                  {opening.classicSource[loc]}
                </div>
              </div>

              {/* Study vs Drill Toggle + Drill Side Switcher */}
              <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap">
                <div className="inline-flex p-0.5 rounded-lg bg-ink-card border border-ink-border gap-0.5">
                  <button
                    type="button"
                    onClick={() => setStudyMode('study')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                      studyMode === 'study'
                        ? 'bg-brass text-ink shadow-sm'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    📖 {t('opening.mode.study')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudyMode('drill')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                      studyMode === 'drill'
                        ? 'bg-jade text-ink shadow-sm font-bold'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    🎯 {t('opening.mode.drill')}
                  </button>
                </div>

                {studyMode === 'drill' && (
                  <div className="inline-flex p-0.5 rounded-lg bg-ink-card border border-ink-border gap-0.5">
                    <button
                      type="button"
                      onClick={() => setDrillSide(Color.RED)}
                      title={t('opening.drillAsRed')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        drillSide === Color.RED
                          ? 'bg-cinnabar/30 text-ivory border border-cinnabar/60'
                          : 'text-ivory-muted hover:text-ivory border border-transparent'
                      }`}
                    >
                      帥 {t('common.red')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrillSide(Color.BLACK)}
                      title={t('opening.drillAsBlack')}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        drillSide === Color.BLACK
                          ? 'bg-brass/25 text-brass-light border border-brass/50'
                          : 'text-ivory-muted hover:text-ivory border border-transparent'
                      }`}
                    >
                      將 {t('common.black')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Reusable SVG Board */}
            <div className="w-full flex justify-center">
              <Board
                fen={fen}
                turn={turn}
                flipped={flipped}
                lastMoveUci={lastMoveUci}
                interactive={interactive}
                playerColorOverride={drillSide}
                onMove={tryDrillMove}
                onWidthChange={setBoardWidthPx}
              />
            </div>

            {/* Study Mode Transport Controls */}
            {studyMode === 'study' && (
              <div
                className="w-full rounded-xl px-3 py-1.5 bg-ink-elevated/95 border border-ink-border flex items-center justify-between gap-2"
                style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={stepStart}
                    disabled={plyIndex === 0}
                    title={t('opening.transport.start')}
                    className="px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-35 transition-colors"
                  >
                    |&lt;
                  </button>
                  <button
                    type="button"
                    onClick={stepPrev}
                    disabled={plyIndex === 0}
                    title={t('opening.transport.prev')}
                    className="px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-35 transition-colors"
                  >
                    &lt;
                  </button>
                  <button
                    type="button"
                    onClick={toggleAutoPlay}
                    className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${
                      isAutoPlaying
                        ? 'bg-cinnabar/25 border-cinnabar text-ivory'
                        : 'bg-brass/20 border-brass/50 text-brass-light hover:bg-brass/30'
                    }`}
                  >
                    {isAutoPlaying
                      ? `⏸ ${t('opening.transport.pause')}`
                      : `▶ ${t('opening.transport.play')}`}
                  </button>
                  <button
                    type="button"
                    onClick={stepNext}
                    disabled={plyIndex >= frames.length}
                    title={t('opening.transport.next')}
                    className="px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-35 transition-colors"
                  >
                    &gt;
                  </button>
                  <button
                    type="button"
                    onClick={stepEnd}
                    disabled={plyIndex >= frames.length}
                    title={t('opening.transport.end')}
                    className="px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-35 transition-colors"
                  >
                    &gt;|
                  </button>
                </div>

                <div className="text-[11px] font-mono text-ivory-muted flex items-center gap-2">
                  <span className="hidden sm:inline text-ivory-subtle">
                    {t('opening.transport.plyLabel')}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-ink-card border border-ink-border text-brass-light font-bold">
                    {plyIndex}/{frames.length}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar: Collection Selector + Annotated Commentary + Biên Bản + Plans */}
          <aside className="w-full lg:w-[360px] xl:w-[390px] flex-shrink-0 flex flex-col gap-2.5 lg:h-full">
            {/* 1. Kỳ Phổ Selector Card */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                  {t('opening.collectionTitle')}
                </span>
                <span className="text-[11px] font-mono text-ivory-subtle">
                  #{openingIdx + 1}/{XIANGQI_OPENINGS.length}
                </span>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(['all', 'aggressive', 'balanced', 'positional'] as FilterKind[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors ${
                      filter === f
                        ? 'bg-brass/20 text-brass-light border-brass/50'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {f === 'all' ? t('opening.filterAll') : t(`opening.category.${f}`)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {filteredOpenings.map((o) => {
                  const num = XIANGQI_OPENINGS.findIndex((x) => x.id === o.id) + 1;
                  const active = o.id === opening.id;
                  const done = masteredIds.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => selectOpening(o.id)}
                      title={`${num}. ${o.name[loc]}`}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-semibold flex items-center justify-center gap-0.5 transition-all ${
                        active
                          ? 'bg-brass/25 border-brass-light text-brass-light ring-1 ring-brass/40'
                          : done
                            ? 'bg-jade/15 border-jade/40 text-jade hover:bg-jade/25'
                            : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory hover:border-brass/35'
                      }`}
                    >
                      <span>{num}</span>
                      {done && <span className="text-[9px]">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Drill Toolbar (only in Drill mode) */}
            {studyMode === 'drill' && (
              <div className="p-2 rounded-xl bg-ink-elevated/95 border border-ink-border grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={requestDrillHint}
                  disabled={drillStatus === 'completed' || isAutoReplying}
                  className="py-1.5 px-2 rounded-lg bg-ink-card border border-brass/35 text-xs font-medium text-brass-light hover:bg-brass/15 disabled:opacity-40 transition-colors"
                >
                  {hintLevel >= 1 ? t('puzzles.actions.hintArrow') : t('puzzles.actions.hint')}
                </button>
                <button
                  type="button"
                  onClick={resetDrill}
                  className="py-1.5 px-2 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory hover:bg-ink-hover transition-colors"
                >
                  {t('opening.drillReset')}
                </button>
                <button
                  type="button"
                  onClick={nextOpening}
                  className="py-1.5 px-2 rounded-lg bg-cinnabar/85 hover:bg-cinnabar text-xs font-semibold text-ivory border border-brass/35 transition-colors"
                >
                  {t('opening.nextManual')} →
                </button>
              </div>
            )}

            {/* 3. Scrollable Commentary + Biên Bản + Strategic Overview */}
            <div className="flex-1 min-h-0 rounded-xl bg-ink-elevated/95 border border-ink-border p-3 overflow-y-auto space-y-2.5">
              {/* Drill Status Banners */}
              {studyMode === 'drill' && drillStatus === 'completed' && (
                <div className="p-3 rounded-lg bg-jade/15 border border-jade/45 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-jade">
                      ✓ {t('opening.drillCompletedTitle')}
                    </span>
                    <button
                      type="button"
                      onClick={nextOpening}
                      className="px-2.5 py-1 rounded-md bg-jade text-ink text-[11px] font-bold hover:brightness-110 transition-all"
                    >
                      {t('opening.nextManual')} →
                    </button>
                  </div>
                  <p className="text-xs text-ivory-muted leading-relaxed">
                    {t('opening.drillCompletedDesc')}
                  </p>
                </div>
              )}

              {studyMode === 'drill' && drillStatus === 'wrong' && wrongInfo && (
                <div className="p-2.5 rounded-lg bg-cinnabar/15 border border-cinnabar/45 space-y-1">
                  <div className="text-xs font-bold text-cinnabar-bright">
                    ✕{' '}
                    {t('opening.drillWrongMove', {
                      move: `${wrongInfo.readable} (${wrongInfo.verbose})`,
                    })}
                  </div>
                  <p className="text-[11px] text-ivory-muted leading-relaxed">
                    {t('opening.drillWrongHint')}
                  </p>
                </div>
              )}

              {studyMode === 'drill' && hintLevel >= 1 && drillStatus !== 'completed' && (
                <div className="p-2.5 rounded-lg bg-brass/15 border border-brass/45 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-brass-light">
                    ✦ {t('opening.drillHintTitle')}
                  </div>
                  <p className="text-xs text-ivory leading-relaxed">
                    {opening.moveNotes[loc][plyIndex]}
                  </p>
                </div>
              )}

              {studyMode === 'drill' && drillStatus === 'ready' && (
                <div className="px-2.5 py-2 rounded-lg bg-ink-card border border-brass/30 text-xs text-ivory-muted flex items-center justify-between gap-2">
                  <span>
                    {isAutoReplying
                      ? t('opening.drillOpponentThinking')
                      : t('opening.drillPrompt', {
                          side: drillSide === Color.RED ? t('common.red') : t('common.black'),
                        })}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-brass-light flex-shrink-0">
                    {plyIndex}/{frames.length}
                  </span>
                </div>
              )}

              {/* Active Move Commentary Card (Bình chú nước đi hiện tại) */}
              <div className="p-3 rounded-lg bg-ink-card border border-brass/35 space-y-1.5">
                <div className="text-[10.5px] uppercase tracking-wider font-semibold text-brass-light">
                  {t('opening.commentaryHeading')}
                </div>

                {plyIndex === 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs text-ivory leading-relaxed">
                      {opening.summary[loc]}
                    </p>
                    <p className="text-[11px] text-ivory-subtle italic">
                      {studyMode === 'study'
                        ? t('opening.commentaryStartPrompt')
                        : t('opening.drillStartNote')}
                    </p>
                  </div>
                ) : (
                  activeFrame && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              activeFrame.side === Color.RED
                                ? 'bg-cinnabar/25 text-ivory'
                                : 'bg-ink-hover text-ivory-muted'
                            }`}
                          >
                            {activeFrame.side === Color.RED
                              ? t('moves.columnRed')
                              : t('moves.columnBlack')}{' '}
                            #{activeFrame.ply}
                          </span>
                          <span className="font-mono text-sm font-bold text-brass-light">
                            {activeReadable}
                          </span>
                        </div>
                        {activeVerbose && activeVerbose !== activeReadable && (
                          <span className="text-[11px] text-ivory-muted">{activeVerbose}</span>
                        )}
                      </div>
                      {activeNote && (
                        <p className="text-xs text-ivory leading-relaxed">{activeNote}</p>
                      )}
                    </div>
                  )
                )}
              </div>

              {/* Biên Bản Kỳ Phổ (Annotated 2-Column Move Table) */}
              <div className="rounded-lg bg-ink-card border border-ink-border overflow-hidden">
                <div className="px-3 py-1.5 border-b border-ink-border/80 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ivory-muted">
                    {t('opening.recordTitle')}
                  </span>
                  {studyMode === 'study' && (
                    <span className="text-[10px] text-ivory-subtle">
                      {t('opening.clickToJump')}
                    </span>
                  )}
                </div>

                <div className="p-2 space-y-1">
                  {pairedRows.map((row) => {
                    const renderCell = (cell?: { ply: number; label: string }) => {
                      if (!cell) return <span className="text-ivory-subtle">—</span>;
                      const isHiddenInDrill =
                        studyMode === 'drill' && cell.ply > plyIndex;
                      if (isHiddenInDrill) {
                        return (
                          <span className="px-2 py-1 rounded text-xs font-mono text-ivory-subtle/50 block text-center">
                            •••
                          </span>
                        );
                      }
                      const isActive = plyIndex === cell.ply;
                      return (
                        <button
                          type="button"
                          disabled={studyMode === 'drill'}
                          onClick={() => stepTo(cell.ply, false)}
                          className={`w-full px-2 py-1 rounded text-xs font-mono font-semibold text-left transition-colors ${
                            isActive
                              ? 'bg-brass text-ink font-bold'
                              : studyMode === 'study'
                                ? 'text-ivory hover:bg-ink-hover'
                                : 'text-ivory-muted'
                          }`}
                        >
                          {cell.label}
                        </button>
                      );
                    };

                    return (
                      <div
                        key={row.round}
                        className="grid grid-cols-[26px_1fr_1fr] items-center gap-1 text-xs"
                      >
                        <span className="text-[11px] font-mono text-ivory-subtle text-center">
                          {row.round}.
                        </span>
                        {renderCell(row.red)}
                        {renderCell(row.black)}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Strategic Summary Card: Red Plan, Black Plan & Core Lesson */}
              <div className="p-3 rounded-lg bg-ink-card border border-ink-border space-y-2 text-xs">
                <div className="text-[10.5px] uppercase tracking-wider font-semibold text-ivory-subtle">
                  {t('opening.strategySummaryTitle')}
                </div>
                <div className="space-y-1.5 leading-relaxed">
                  <div>
                    <span className="font-semibold text-cinnabar-bright">
                      {t('opening.redPlan')}:{' '}
                    </span>
                    <span className="text-ivory-muted">{opening.redPlan[loc]}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-ivory">
                      {t('opening.blackPlan')}:{' '}
                    </span>
                    <span className="text-ivory-muted">{opening.blackPlan[loc]}</span>
                  </div>
                  <div className="pt-1.5 border-t border-ink-border/70">
                    <span className="font-semibold text-brass-light">
                      ✦ {t('opening.keyLessonLabel')}:{' '}
                    </span>
                    <span className="text-ivory">{opening.keyLesson[loc]}</span>
                  </div>
                </div>

                {/* Optional Secondary CTA: Spar vs AI from this position */}
                <button
                  type="button"
                  onClick={handlePlayAiFromHere}
                  className="w-full mt-1 py-1.5 px-2.5 rounded-lg bg-ink-elevated hover:bg-brass/15 border border-ink-border hover:border-brass/40 text-[11px] font-medium text-ivory-muted hover:text-brass-light transition-colors flex items-center justify-between"
                >
                  <span>{t('opening.continueVsAi')}</span>
                  <span>→</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
