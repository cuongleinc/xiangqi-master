import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color, MoveClassification } from '@repo/shared';
import { useLocalPvpStore } from '../../stores/local-pvp.store';
import { useReviewStore } from '../../stores/review.store';
import { useSettingsStore } from '../../stores/settings.store';
import { useUiStore } from '../../stores/ui.store';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';
import { computeMaterialSummary } from '../../lib/material';
import { explainMove } from '../../lib/move-explainer';
import { detectOpening } from '../../data/openings';
import {
  pvToReadable,
  uciToCoords,
  uciToReadable,
  uciToVerbose,
} from '../../lib/notation';
import { Board } from '../board/Board';
import { EvaluationBar } from '../analysis/EvaluationBar';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';
import { ThemePicker } from '../layout/ThemePicker';

function formatClock(ms: number): string {
  const safe = Math.max(0, ms);
  if (safe < 10_000 && safe > 0) {
    return `${(safe / 1000).toFixed(1)}s`;
  }
  const totalSec = Math.ceil(safe / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatScoreCp(cp: number | null, na: string): string {
  if (cp === null) return na;
  if (Math.abs(cp) > 25000) return cp > 0 ? '+Mate' : '-Mate';
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.00';
  return pawns > 0 ? `+${pawns.toFixed(2)}` : pawns.toFixed(2);
}

function advantageKey(cp: number): string {
  if (cp >= 350) return 'analysis.advantage.redWinning';
  if (cp >= 130) return 'analysis.advantage.redBetter';
  if (cp >= 45) return 'analysis.advantage.redSlight';
  if (cp <= -350) return 'analysis.advantage.blackWinning';
  if (cp <= -130) return 'analysis.advantage.blackBetter';
  if (cp <= -45) return 'analysis.advantage.blackSlight';
  return 'analysis.advantage.equal';
}

const CLASS_BADGE: Record<string, string> = {
  BEST: 'bg-jade/20 text-jade border-jade/40',
  EXCELLENT: 'bg-jade/15 text-jade border-jade/30',
  GOOD: 'bg-brass/15 text-brass-light border-brass/30',
  INACCURACY: 'bg-amber/15 text-amber border-amber/35',
  MISTAKE: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  BLUNDER: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45',
};

const CLS_SYMBOL: Record<string, { sym: string; cls: string }> = {
  [MoveClassification.BEST]: { sym: '!!', cls: 'text-jade' },
  [MoveClassification.EXCELLENT]: { sym: '!', cls: 'text-jade' },
  [MoveClassification.GOOD]: { sym: '', cls: 'text-brass-light' },
  [MoveClassification.INACCURACY]: { sym: '?!', cls: 'text-amber' },
  [MoveClassification.MISTAKE]: { sym: '?', cls: 'text-orange-300' },
  [MoveClassification.BLUNDER]: { sym: '??', cls: 'text-cinnabar-bright' },
};

export const LocalPvpArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const loc = (locale.startsWith('vi') ? 'vi' : locale.startsWith('zh') ? 'zh' : 'en') as
    | 'vi'
    | 'en'
    | 'zh';

  const [activeTab, setActiveTab] = useState<'coach' | 'moves'>('coach');
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);
  const moveListEndRef = useRef<HTMLDivElement>(null);
  const previewingRef = useRef(false);

  const fen = useLocalPvpStore((s) => s.fen);
  const turn = useLocalPvpStore((s) => s.turn);
  const status = useLocalPvpStore((s) => s.status);
  const resultReason = useLocalPvpStore((s) => s.resultReason);
  const moves = useLocalPvpStore((s) => s.moves);
  const lastMoveUci = useLocalPvpStore((s) => s.lastMoveUci);
  const timePreset = useLocalPvpStore((s) => s.timePreset);
  const redTimeMs = useLocalPvpStore((s) => s.redTimeMs);
  const blackTimeMs = useLocalPvpStore((s) => s.blackTimeMs);
  const isClockPaused = useLocalPvpStore((s) => s.isClockPaused);
  const tabletopRotate = useLocalPvpStore((s) => s.tabletopRotate);
  const flipped = useLocalPvpStore((s) => s.flipped);
  const redName = useLocalPvpStore((s) => s.redName);
  const blackName = useLocalPvpStore((s) => s.blackName);

  const pikafishCoach = useLocalPvpStore((s) => s.pikafishCoach);
  const autoShowArrow = useLocalPvpStore((s) => s.autoShowArrow);
  const isAnalyzing = useLocalPvpStore((s) => s.isAnalyzing);
  const scoreRedCp = useLocalPvpStore((s) => s.scoreRedCp);
  const bestMove = useLocalPvpStore((s) => s.bestMove);
  const pv = useLocalPvpStore((s) => s.pv);
  const depth = useLocalPvpStore((s) => s.depth);
  const nps = useLocalPvpStore((s) => s.nps);
  const engineSource = useLocalPvpStore((s) => s.engineSource);

  const closeLocalPvp = useLocalPvpStore((s) => s.closeLocalPvp);
  const makeMove = useLocalPvpStore((s) => s.makeMove);
  const tickClock = useLocalPvpStore((s) => s.tickClock);
  const togglePauseClock = useLocalPvpStore((s) => s.togglePauseClock);
  const toggleTabletopRotate = useLocalPvpStore((s) => s.toggleTabletopRotate);
  const toggleFlip = useLocalPvpStore((s) => s.toggleFlip);
  const togglePikafishCoach = useLocalPvpStore((s) => s.togglePikafishCoach);
  const toggleAutoShowArrow = useLocalPvpStore((s) => s.toggleAutoShowArrow);
  const undoMove = useLocalPvpStore((s) => s.undoMove);
  const resignCurrent = useLocalPvpStore((s) => s.resignCurrent);
  const agreeDraw = useLocalPvpStore((s) => s.agreeDraw);
  const rematch = useLocalPvpStore((s) => s.rematch);

  const showConfirm = useUiStore((s) => s.showConfirm);
  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const toggleCoordinates = useSettingsStore((s) => s.toggleCoordinates);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);
  const pikafishStatus = usePikafishStatus();

  // Clock ticker (100ms precision)
  useEffect(() => {
    if (
      status !== 'playing' ||
      isClockPaused ||
      timePreset === 'unlimited' ||
      moves.length === 0
    ) {
      return;
    }
    const id = window.setInterval(() => {
      tickClock(100);
    }, 100);
    return () => window.clearInterval(id);
  }, [status, isClockPaused, timePreset, moves.length, tickClock]);

  useEffect(() => {
    if (activeTab === 'moves') {
      moveListEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [moves.length, activeTab]);

  useEffect(() => {
    return () => {
      if (previewingRef.current) {
        previewingRef.current = false;
        useUiStore.getState().clearHint();
      }
    };
  }, [bestMove]);

  const material = useMemo(() => computeMaterialSummary(fen), [fen]);
  const detectedOpening = useMemo(
    () => detectOpening(moves.map((m) => m.uci)),
    [moves],
  );

  const readableBest = useMemo(
    () => (bestMove ? uciToReadable(bestMove, fen, locale) : null),
    [bestMove, fen, locale],
  );
  const verboseBest = useMemo(
    () => (bestMove ? uciToVerbose(bestMove, fen, locale) : null),
    [bestMove, fen, locale],
  );
  const readablePv = useMemo(
    () => (pv.length > 0 ? pvToReadable(pv, fen, locale) : []),
    [pv, fen, locale],
  );

  const lastMove = moves.length > 0 ? moves[moves.length - 1]! : null;
  const lastMoveDetail = useMemo(() => {
    if (!lastMove) return null;
    return explainMove({
      uci: lastMove.uci,
      fenBefore: lastMove.fenBefore,
      fenAfter: lastMove.fenAfter,
      classification: lastMove.classification,
      evaluationBefore: lastMove.evaluationBefore,
      evaluationAfter: lastMove.evaluationAfter,
      bestMoveBefore: lastMove.bestMoveBefore,
      isCheck: lastMove.isCheck,
      isCapture: lastMove.isCapture,
      capturedPiece: lastMove.capturedPiece,
      locale,
    });
  }, [lastMove, locale]);

  const pairedRows = useMemo(() => {
    const rows: Array<{
      round: number;
      red?: { ply: number; label: string; isCheck: boolean; cls?: MoveClassification };
      black?: { ply: number; label: string; isCheck: boolean; cls?: MoveClassification };
    }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      const rMove = moves[i];
      const bMove = moves[i + 1];
      rows.push({
        round: i / 2 + 1,
        red: rMove
          ? {
              ply: rMove.moveNumber,
              label: uciToReadable(rMove.uci, rMove.fenBefore, locale),
              isCheck: rMove.isCheck,
              cls: rMove.classification,
            }
          : undefined,
        black: bMove
          ? {
              ply: bMove.moveNumber,
              label: uciToReadable(bMove.uci, bMove.fenBefore, locale),
              isCheck: bMove.isCheck,
              cls: bMove.classification,
            }
          : undefined,
      });
    }
    return rows;
  }, [moves, locale]);

  const handleBestPreviewStart = () => {
    if (!bestMove || useUiStore.getState().hintMove) return;
    const coords = uciToCoords(bestMove);
    if (!coords) return;
    previewingRef.current = true;
    useUiStore.getState().showHint(coords.from, coords.to);
  };

  const handleBestPreviewEnd = () => {
    if (!previewingRef.current) return;
    previewingRef.current = false;
    useUiStore.getState().clearHint();
  };

  const na = t('common.notAvailable');
  const knps = nps ? Math.round(nps / 1000) : null;
  const speedTooltip =
    knps !== null ? t('analysis.speed.tooltip', { knps }) : t('analysis.speed.tooltipEmpty');
  const depthTooltip =
    depth !== null ? t('analysis.depth.tooltip', { depth }) : t('analysis.depth.tooltipEmpty');

  const classLabels: Record<string, string> = {
    BEST: t('analysis.classification.best'),
    EXCELLENT: t('analysis.classification.excellent'),
    GOOD: t('analysis.classification.good'),
    INACCURACY: t('analysis.classification.inaccuracy'),
    MISTAKE: t('analysis.classification.mistake'),
    BLUNDER: t('analysis.classification.blunder'),
  };

  const topSide: Color = flipped ? Color.RED : Color.BLACK;
  const bottomSide: Color = flipped ? Color.BLACK : Color.RED;

  const renderPlayerStrip = (side: Color, isTopBanner: boolean) => {
    const isRed = side === Color.RED;
    const isActive = status === 'playing' && turn === side;
    const ms = isRed ? redTimeMs : blackTimeMs;
    const displayName = isRed
      ? redName.trim() || t('pvp.defaultRedName')
      : blackName.trim() || t('pvp.defaultBlackName');
    const lead = isRed
      ? Math.max(0, material.redAdvantage)
      : Math.max(0, -material.redAdvantage);
    const isLow = timePreset !== 'unlimited' && ms > 0 && ms <= 30_000;
    const isCrit = timePreset !== 'unlimited' && ms > 0 && ms <= 10_000;

    return (
      <div
        className={`w-full rounded-xl px-3.5 py-2 border transition-all flex items-center justify-between gap-2.5 ${
          isTopBanner && tabletopRotate ? 'rotate-180' : ''
        } ${
          isActive
            ? 'bg-ink-card border-brass shadow-lg ring-1 ring-brass/35'
            : 'bg-ink-elevated/90 border-ink-border opacity-85'
        }`}
        style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-full font-brush text-lg font-bold flex items-center justify-center flex-shrink-0 border shadow-sm ${
              isRed
                ? 'bg-[#F8ECD4] text-[#B91C1C] border-[#9C5C2E]'
                : 'bg-[#EADBBC] text-[#1A1E24] border-[#6A5233]'
            }`}
          >
            {isRed ? '帥' : '將'}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs sm:text-sm font-bold text-ivory truncate">
                {displayName}
              </span>
              {lead > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-jade/15 border border-jade/40 text-[10px] font-mono font-bold text-jade">
                  +{lead}
                </span>
              )}
              {isActive && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-brass/20 text-[10px] font-semibold text-brass-light">
                  <span className="w-1.5 h-1.5 rounded-full bg-brass-light animate-pulse" />
                  {t('pvp.turnBadge')}
                </span>
              )}
            </div>
            <div className="text-[10.5px] text-ivory-subtle">
              {isRed ? t('pvp.redSubLabel') : t('pvp.blackSubLabel')}
            </div>
          </div>
        </div>

        <div
          className={`px-3 py-1 rounded-lg border font-mono text-sm sm:text-base font-bold tabular-nums flex-shrink-0 ${
            timePreset === 'unlimited'
              ? 'bg-ink-elevated border-ink-border text-ivory-muted'
              : isCrit
                ? 'bg-cinnabar/25 border-cinnabar text-cinnabar-bright animate-pulse'
                : isLow
                  ? 'bg-amber/20 border-amber/50 text-amber'
                  : isActive
                    ? 'bg-brass/20 border-brass/50 text-brass-light'
                    : 'bg-ink-elevated border-ink-border text-ivory-muted'
          }`}
        >
          {timePreset === 'unlimited' ? '∞' : formatClock(ms)}
        </div>
      </div>
    );
  };

  const handleExit = () => {
    if (status === 'playing' && moves.length > 0) {
      showConfirm(t('pvp.confirmExit'), closeLocalPvp);
    } else {
      closeLocalPvp();
    }
  };

  const handleResign = () => {
    const sideLabel = turn === Color.RED ? t('common.red') : t('common.black');
    showConfirm(t('pvp.confirmResign', { side: sideLabel }), resignCurrent);
  };

  const winnerHeading =
    status === 'red_wins'
      ? t('pvp.resultRedWins')
      : status === 'black_wins'
        ? t('pvp.resultBlackWins')
        : t('pvp.resultDraw');

  return (
    <div className="min-h-[100dvh] bg-ink text-ivory flex flex-col">
      {/* Unified Header */}
      <header className="bg-ink-elevated/95 backdrop-blur-md border-b border-ink-border sticky top-0 z-30">
        <div className="h-12 px-2.5 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={handleExit}
              title={t('puzzles.backToLobby')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border hover:border-brass/40 text-xs font-medium text-ivory-muted hover:text-ivory transition-colors"
            >
              <span>←</span>
              <span className="hidden sm:inline">{t('puzzles.backToLobby')}</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-sm sm:text-base font-bold text-brass-light truncate">
                {t('pvp.arenaTitle')}
              </span>
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-brass/15 border border-brass/35 text-[10.5px] font-mono font-semibold text-brass-light">
                {timePreset === 'unlimited' ? '∞' : timePreset}
              </span>
            </div>
          </div>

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

      {/* Main Arena */}
      <div className="atelier-bg flex-1 lg:h-[calc(100dvh-48px)] lg:overflow-hidden">
        <div className="max-w-[1320px] mx-auto h-full px-2.5 sm:px-5 py-2.5 flex flex-col lg:flex-row gap-3.5 lg:gap-5 items-stretch">
          {/* Left: Eval Bar + Board Stage */}
          <div className="flex-1 min-w-0 flex items-center justify-center gap-2.5 sm:gap-3">
            {pikafishCoach && (
              <div className="hidden lg:flex h-[min(78dvh,680px)] py-8">
                <EvaluationBar
                  isThinking={isAnalyzing}
                  flipped={flipped}
                  scoreRedCpOverride={scoreRedCp}
                />
              </div>
            )}

            <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
              {pikafishCoach && (
                <div
                  className="lg:hidden w-full"
                  style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
                >
                  <EvaluationBar
                    horizontal
                    isThinking={isAnalyzing}
                    scoreRedCpOverride={scoreRedCp}
                  />
                </div>
              )}

              {pikafishCoach &&
                (pikafishStatus.phase === 'downloading' ||
                  pikafishStatus.phase === 'initializing') && (
                  <div
                    className="w-full rounded-lg px-3 py-1 bg-brass/10 border border-brass/35 text-[11px] text-brass-light flex items-center justify-between gap-2"
                    style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
                  >
                    <span>✦ {t('endgames.pikafishLoading')}</span>
                    <span className="font-mono font-bold">{pikafishStatus.percent}%</span>
                  </div>
                )}

              {renderPlayerStrip(topSide, true)}

              <div className="w-full flex justify-center">
                <Board
                  fen={fen}
                  turn={turn}
                  flipped={flipped}
                  lastMoveUci={lastMoveUci}
                  interactive={status === 'playing' && !isClockPaused}
                  playerColorOverride={turn}
                  rotateTopPieces={tabletopRotate}
                  onMove={makeMove}
                  onWidthChange={setBoardWidthPx}
                />
              </div>

              {renderPlayerStrip(bottomSide, false)}
            </div>
          </div>

          {/* Right Sidebar: Controls + Tabbed Pikafish Coach & Biên Bản */}
          <aside className="w-full lg:w-[365px] xl:w-[395px] flex-shrink-0 flex flex-col gap-2.5 lg:h-full">
            {/* Game Over Summary Card */}
            {status !== 'playing' && (
              <div className="p-3.5 rounded-xl bg-gradient-to-br from-brass/20 via-ink-elevated to-ink-card border border-brass-light/60 shadow-lg space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-brass-light">
                    🏆 {winnerHeading}
                  </span>
                  {resultReason && (
                    <span className="px-2 py-0.5 rounded bg-ink-card border border-ink-border text-[10.5px] font-medium text-ivory-muted">
                      {t(`pvp.reasons.${resultReason}`, { defaultValue: resultReason })}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => rematch(false)}
                    className="py-2 px-3 rounded-lg bg-cinnabar hover:bg-cinnabar-bright text-ivory text-xs font-semibold border border-brass/40 transition-colors"
                  >
                    {t('pvp.rematchSame')}
                  </button>
                  <button
                    type="button"
                    onClick={() => rematch(true)}
                    className="py-2 px-3 rounded-lg bg-brass hover:brightness-110 text-ink text-xs font-bold transition-all"
                  >
                    ⇄ {t('pvp.rematchSwap')}
                  </button>
                </div>
                {moves.length > 0 && (
                  <button
                    type="button"
                    onClick={() => useReviewStore.getState().openReviewFromPvp()}
                    className="w-full py-2 px-3 rounded-lg bg-brass/15 hover:bg-brass/25 border border-brass/50 text-brass-light text-xs font-bold transition-colors"
                  >
                    📊 {t('review.openCta')}
                  </button>
                )}
              </div>
            )}

            {/* Tabletop & Clock Controls */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={togglePikafishCoach}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-all flex items-center justify-center gap-1 ${
                    pikafishCoach
                      ? 'bg-gradient-to-r from-[#8E241E]/85 to-[#9E7B3B]/85 border-brass-light text-ivory'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory'
                  }`}
                >
                  <span>✦</span>
                  <span className="truncate">{t('pvp.coachToggleBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleTabletopRotate}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-all flex items-center justify-center gap-1 ${
                    tabletopRotate
                      ? 'bg-brass/20 border-brass-light text-brass-light'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory'
                  }`}
                >
                  <span>🔄</span>
                  <span className="truncate">{t('pvp.rotate180Btn')}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleFlip}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-all flex items-center justify-center gap-1 ${
                    flipped
                      ? 'bg-brass/20 border-brass/50 text-brass-light'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory'
                  }`}
                >
                  <span>⇅</span>
                  <span className="truncate">{t('pvp.flipBoardBtn')}</span>
                </button>
              </div>

              {timePreset !== 'unlimited' && status === 'playing' && moves.length > 0 && (
                <button
                  type="button"
                  onClick={togglePauseClock}
                  className={`w-full py-1.5 px-3 rounded-lg border text-xs font-semibold transition-all ${
                    isClockPaused
                      ? 'bg-jade/20 border-jade text-jade'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory'
                  }`}
                >
                  {isClockPaused ? `▶ ${t('pvp.resumeClock')}` : `⏸ ${t('pvp.pauseClock')}`}
                </button>
              )}

              {status === 'playing' && moves.length >= 2 && (
                <button
                  type="button"
                  onClick={() => useReviewStore.getState().openReviewFromPvp()}
                  className="w-full py-1.5 px-3 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border hover:border-brass/40 text-xs font-semibold text-ivory-muted hover:text-brass-light transition-colors"
                >
                  📊 {t('review.openCtaShort')}
                </button>
              )}

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={undoMove}
                  disabled={moves.length === 0}
                  className="py-1.5 px-1.5 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory hover:bg-ink-hover disabled:opacity-40 transition-colors"
                >
                  {t('game.undo')}
                </button>
                <button
                  type="button"
                  onClick={agreeDraw}
                  disabled={status !== 'playing'}
                  className="py-1.5 px-1.5 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory-muted hover:text-ivory disabled:opacity-40 transition-colors"
                >
                  {t('pvp.drawBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleResign}
                  disabled={status !== 'playing'}
                  className="py-1.5 px-1.5 rounded-lg bg-ink-card border border-cinnabar/40 text-xs font-medium text-cinnabar-bright hover:bg-cinnabar/15 disabled:opacity-40 transition-colors"
                >
                  {t('game.resign')}
                </button>
                <button
                  type="button"
                  onClick={() => rematch(false)}
                  className="py-1.5 px-1.5 rounded-lg bg-ink-card border border-brass/35 text-xs font-semibold text-brass-light hover:bg-brass/15 transition-colors"
                >
                  {t('pvp.resetBtn')}
                </button>
              </div>
            </div>

            {/* Tabbed Bottom Panel: Pikafish Analysis vs Biên Bản */}
            <div className="flex-1 min-h-0 rounded-xl bg-ink-elevated/95 border border-ink-border flex flex-col overflow-hidden">
              <div className="grid grid-cols-2 border-b border-ink-border flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('coach')}
                  className={`py-2.5 text-xs font-semibold transition-colors border-b-2 ${
                    activeTab === 'coach'
                      ? 'border-brass text-brass-light bg-ink-card/50'
                      : 'border-transparent text-ivory-muted hover:text-ivory'
                  }`}
                >
                  ✦ {t('pvp.coachTab')}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('moves')}
                  className={`py-2.5 text-xs font-semibold transition-colors border-b-2 ${
                    activeTab === 'moves'
                      ? 'border-brass text-brass-light bg-ink-card/50'
                      : 'border-transparent text-ivory-muted hover:text-ivory'
                  }`}
                >
                  {t('game.tabs.moves')} ({moves.length})
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
                {activeTab === 'coach' ? (
                  !pikafishCoach ? (
                    <div className="p-4 rounded-xl bg-ink-card border border-ink-border text-center space-y-2.5">
                      <p className="text-xs text-ivory-muted leading-relaxed">
                        {t('pvp.coachDisabledHint')}
                      </p>
                      <button
                        type="button"
                        onClick={togglePikafishCoach}
                        className="px-4 py-2 rounded-lg bg-brass text-ink text-xs font-bold hover:brightness-110 transition-all"
                      >
                        ✦ {t('pvp.coachEnableBtn')}
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* 1. Score & Active Engine Telemetry */}
                      <div className="p-2.5 rounded-lg bg-ink-card border border-ink-border space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-[10.5px] uppercase tracking-wider text-ivory-subtle">
                              {t('analysis.evaluation')}
                            </div>
                            <div className="text-xs font-semibold text-ivory">
                              {scoreRedCp !== null
                                ? t(advantageKey(scoreRedCp))
                                : t('analysis.evaluating')}
                            </div>
                          </div>
                          <span
                            className={`font-mono text-lg font-bold ${
                              (scoreRedCp ?? 0) > 25
                                ? 'text-cinnabar-bright'
                                : (scoreRedCp ?? 0) < -25
                                  ? 'text-ivory-muted'
                                  : 'text-brass-light'
                            }`}
                          >
                            {isAnalyzing ? '...' : formatScoreCp(scoreRedCp, na)}
                          </span>
                        </div>

                        <div className="pt-1.5 border-t border-ink-border/70 flex items-center justify-between text-[11px] text-ivory-subtle">
                          <span
                            className={`font-medium ${
                              engineSource === 'pikafish' ? 'text-brass-light' : 'text-ivory-muted'
                            }`}
                          >
                            {engineSource === 'pikafish'
                              ? t('analysis.enginePikafish')
                              : t('analysis.engineStandard')}
                          </span>
                          <div className="flex items-center gap-2 font-mono">
                            <span title={depthTooltip} className="cursor-help">
                              d={depth ?? na}
                            </span>
                            <span title={speedTooltip} className="cursor-help">
                              {knps !== null ? `${knps}k/s` : na}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 2. Next Move Suggestion for Current Turn */}
                      {status === 'playing' && (
                        <div className="p-3 rounded-lg bg-ink-card border border-brass/40 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                                  turn === Color.RED ? 'bg-cinnabar-bright' : 'bg-ivory'
                                }`}
                              />
                              <span className="text-[11px] font-bold text-brass-light truncate">
                                {t('pvp.nextMoveFor', {
                                  side:
                                    turn === Color.RED ? t('common.red') : t('common.black'),
                                })}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={toggleAutoShowArrow}
                              className={`px-2 py-0.5 rounded border text-[10px] font-semibold transition-colors flex-shrink-0 ${
                                autoShowArrow
                                  ? 'bg-jade/20 border-jade/45 text-jade'
                                  : 'bg-ink-elevated border-ink-border text-ivory-subtle hover:text-ivory'
                              }`}
                            >
                              ↗ {t('pvp.autoArrowLabel')}
                            </button>
                          </div>

                          {isAnalyzing && !bestMove ? (
                            <div className="px-3 py-2 rounded-lg bg-ink-elevated border border-ink-border text-xs text-ivory-subtle animate-pulse">
                              {t('pvp.analyzingLabel')}
                            </div>
                          ) : readableBest && bestMove ? (
                            <button
                              type="button"
                              onClick={() => makeMove(bestMove)}
                              onMouseEnter={handleBestPreviewStart}
                              onMouseLeave={handleBestPreviewEnd}
                              className="w-full px-3 py-2 rounded-lg bg-brass/15 hover:bg-brass/25 border border-brass/45 text-left transition-all flex items-center justify-between gap-2"
                            >
                              <div>
                                <div className="font-mono text-base font-bold text-brass-light leading-tight">
                                  {readableBest}
                                </div>
                                {verboseBest && verboseBest !== readableBest && (
                                  <div className="text-[11px] text-ivory-muted">
                                    {verboseBest}
                                  </div>
                                )}
                              </div>
                              <span className="text-[11px] font-semibold text-brass-light">
                                ▸
                              </span>
                            </button>
                          ) : null}

                          {readablePv.length > 0 && (
                            <div className="pt-1 border-t border-ink-border/60 text-[11px] text-ivory-muted">
                              <span className="text-ivory-subtle mr-1">
                                {t('analysis.pv')}:
                              </span>
                              <span className="font-mono text-ivory">
                                {readablePv.slice(0, 5).join(' → ')}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 3. Last Move Classification & Tactical Breakdown */}
                      <div className="p-3 rounded-lg bg-ink-card border border-ink-border space-y-1.5">
                        <div className="text-[10.5px] uppercase tracking-wider font-semibold text-ivory-subtle">
                          {t('pvp.lastMoveTitle')}
                        </div>

                        {!lastMove || !lastMoveDetail ? (
                          <p className="text-xs text-ivory-subtle italic leading-relaxed">
                            {t('pvp.noMoveYetCoach')}
                          </p>
                        ) : (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                    lastMove.side === Color.RED
                                      ? 'bg-cinnabar/25 text-ivory'
                                      : 'bg-ink-hover text-ivory-muted'
                                  }`}
                                >
                                  {lastMove.side === Color.RED
                                    ? t('moves.columnRed')
                                    : t('moves.columnBlack')}{' '}
                                  #{lastMove.moveNumber}
                                </span>
                                <span className="font-mono text-xs font-bold text-brass-light">
                                  {lastMoveDetail.readable}
                                </span>
                              </div>
                              {lastMove.classification && (
                                <span
                                  className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                                    CLASS_BADGE[lastMove.classification] || ''
                                  }`}
                                >
                                  {classLabels[lastMove.classification] ||
                                    lastMove.classification}
                                </span>
                              )}
                            </div>

                            <div className="text-xs font-semibold text-ivory">
                              {lastMoveDetail.headline}
                            </div>

                            <ul className="space-y-1 text-[11px] text-ivory-muted leading-relaxed">
                              {lastMoveDetail.reasons.map((r, idx) => (
                                <li key={idx} className="flex items-start gap-1.5">
                                  <span className="text-brass mt-0.5">•</span>
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>

                            {lastMoveDetail.alternative && (
                              <div className="pt-1 border-t border-ink-border/60 text-[11px] text-brass-light">
                                ✦ {t('analysis.moveBreakdown.betterMove')}:{' '}
                                <span className="font-mono font-bold">
                                  {lastMoveDetail.alternative.readable}
                                </span>{' '}
                                ({lastMoveDetail.alternative.verbose})
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 4. Live Opening Recognition */}
                      {detectedOpening && (
                        <div className="px-3 py-2 rounded-lg bg-ink-card border border-brass/30 flex items-center justify-between gap-2 text-xs">
                          <span className="text-ivory-subtle">
                            {t('opening.detectedBadge')}:
                          </span>
                          <span className="font-semibold text-brass-light truncate">
                            {detectedOpening.name[loc]}
                          </span>
                        </div>
                      )}
                    </>
                  )
                ) : (
                  <div className="space-y-1">
                    {pairedRows.length === 0 ? (
                      <p className="text-xs text-ivory-subtle italic px-1 py-2 leading-relaxed">
                        {t('pvp.emptyMoves')}
                      </p>
                    ) : (
                      pairedRows.map((row) => {
                        const rSym = row.red?.cls ? CLS_SYMBOL[row.red.cls] : null;
                        const bSym = row.black?.cls ? CLS_SYMBOL[row.black.cls] : null;
                        return (
                          <div
                            key={row.round}
                            className="grid grid-cols-[26px_1fr_1fr] items-center gap-1.5 text-xs px-1.5 py-1 rounded hover:bg-ink-card/60"
                          >
                            <span className="text-[11px] font-mono text-ivory-subtle text-center">
                              {row.round}.
                            </span>
                            <span className="font-mono font-semibold text-cinnabar-bright flex items-center gap-1">
                              <span>
                                {row.red?.label}
                                {row.red?.isCheck ? '+' : ''}
                              </span>
                              {rSym?.sym && (
                                <span className={`text-[10px] ${rSym.cls}`}>{rSym.sym}</span>
                              )}
                            </span>
                            <span className="font-mono font-semibold text-ivory flex items-center gap-1">
                              {row.black && (
                                <>
                                  <span>
                                    {row.black.label}
                                    {row.black.isCheck ? '+' : ''}
                                  </span>
                                  {bSym?.sym && (
                                    <span className={`text-[10px] ${bSym.cls}`}>
                                      {bSym.sym}
                                    </span>
                                  )}
                                </>
                              )}
                            </span>
                          </div>
                        );
                      })
                    )}
                    <div ref={moveListEndRef} />
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
