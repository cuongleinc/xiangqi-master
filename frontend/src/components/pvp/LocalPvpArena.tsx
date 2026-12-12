import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color } from '@repo/shared';
import { useLocalPvpStore } from '../../stores/local-pvp.store';
import { useSettingsStore } from '../../stores/settings.store';
import { useUiStore } from '../../stores/ui.store';
import { computeMaterialSummary } from '../../lib/material';
import { uciToReadable } from '../../lib/notation';
import { Board } from '../board/Board';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';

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

export const LocalPvpArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);
  const moveListEndRef = useRef<HTMLDivElement>(null);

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

  const closeLocalPvp = useLocalPvpStore((s) => s.closeLocalPvp);
  const makeMove = useLocalPvpStore((s) => s.makeMove);
  const tickClock = useLocalPvpStore((s) => s.tickClock);
  const togglePauseClock = useLocalPvpStore((s) => s.togglePauseClock);
  const toggleTabletopRotate = useLocalPvpStore((s) => s.toggleTabletopRotate);
  const toggleFlip = useLocalPvpStore((s) => s.toggleFlip);
  const undoMove = useLocalPvpStore((s) => s.undoMove);
  const resignCurrent = useLocalPvpStore((s) => s.resignCurrent);
  const agreeDraw = useLocalPvpStore((s) => s.agreeDraw);
  const rematch = useLocalPvpStore((s) => s.rematch);

  const showConfirm = useUiStore((s) => s.showConfirm);
  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const toggleCoordinates = useSettingsStore((s) => s.toggleCoordinates);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);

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
    moveListEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [moves.length]);

  const material = useMemo(() => computeMaterialSummary(fen), [fen]);

  const pairedRows = useMemo(() => {
    const rows: Array<{
      round: number;
      red?: { ply: number; label: string; isCheck: boolean; isCapture: boolean };
      black?: { ply: number; label: string; isCheck: boolean; isCapture: boolean };
    }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      const rMove = moves[i];
      const bMove = moves[i + 1];
      rows.push({
        round: i / 2 + 1,
        red: rMove
          ? {
              ply: rMove.moveNumber,
              label: uciToReadable(rMove.uci, rMove.fenBefore, i18n.language),
              isCheck: rMove.isCheck,
              isCapture: rMove.isCapture,
            }
          : undefined,
        black: bMove
          ? {
              ply: bMove.moveNumber,
              label: uciToReadable(bMove.uci, bMove.fenBefore, i18n.language),
              isCheck: bMove.isCheck,
              isCapture: bMove.isCapture,
            }
          : undefined,
      });
    }
    return rows;
  }, [moves, i18n.language]);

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
          {/* Left: Top Banner + Board + Bottom Banner */}
          <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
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

          {/* Right Sidebar: Match Controls & Live Biên Bản */}
          <aside className="w-full lg:w-[360px] xl:w-[390px] flex-shrink-0 flex flex-col gap-2.5 lg:h-full">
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
              </div>
            )}

            {/* Tabletop & Clock Controls */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2.5">
              <div className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                {t('pvp.controlsTitle')}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={toggleTabletopRotate}
                  className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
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
                  className={`py-2 px-2.5 rounded-lg border text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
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
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-semibold transition-all ${
                    isClockPaused
                      ? 'bg-jade/20 border-jade text-jade'
                      : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory'
                  }`}
                >
                  {isClockPaused ? `▶ ${t('pvp.resumeClock')}` : `⏸ ${t('pvp.pauseClock')}`}
                </button>
              )}

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={undoMove}
                  disabled={moves.length === 0}
                  className="py-2 px-1.5 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory hover:bg-ink-hover disabled:opacity-40 transition-colors"
                >
                  {t('game.undo')}
                </button>
                <button
                  type="button"
                  onClick={agreeDraw}
                  disabled={status !== 'playing'}
                  className="py-2 px-1.5 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory-muted hover:text-ivory disabled:opacity-40 transition-colors"
                >
                  {t('pvp.drawBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleResign}
                  disabled={status !== 'playing'}
                  className="py-2 px-1.5 rounded-lg bg-ink-card border border-cinnabar/40 text-xs font-medium text-cinnabar-bright hover:bg-cinnabar/15 disabled:opacity-40 transition-colors"
                >
                  {t('game.resign')}
                </button>
                <button
                  type="button"
                  onClick={() => rematch(false)}
                  className="py-2 px-1.5 rounded-lg bg-ink-card border border-brass/35 text-xs font-semibold text-brass-light hover:bg-brass/15 transition-colors"
                >
                  {t('pvp.resetBtn')}
                </button>
              </div>
            </div>

            {/* Live Biên Bản */}
            <div className="flex-1 min-h-0 rounded-xl bg-ink-elevated/95 border border-ink-border flex flex-col overflow-hidden">
              <div className="px-3.5 py-2 border-b border-ink-border flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                  {t('game.tabs.moves')}
                </span>
                <span className="text-[11px] font-mono text-ivory-subtle">
                  {moves.length} ply
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
                {pairedRows.length === 0 ? (
                  <p className="text-xs text-ivory-subtle italic px-1 py-2 leading-relaxed">
                    {t('pvp.emptyMoves')}
                  </p>
                ) : (
                  pairedRows.map((row) => (
                    <div
                      key={row.round}
                      className="grid grid-cols-[26px_1fr_1fr] items-center gap-1.5 text-xs px-1 py-0.5 rounded hover:bg-ink-card/50"
                    >
                      <span className="text-[11px] font-mono text-ivory-subtle text-center">
                        {row.round}.
                      </span>
                      <span className="font-mono font-semibold text-cinnabar-bright">
                        {row.red?.label}
                        {row.red?.isCheck ? '+' : ''}
                      </span>
                      <span className="font-mono font-semibold text-ivory">
                        {row.black ? `${row.black.label}${row.black.isCheck ? '+' : ''}` : ''}
                      </span>
                    </div>
                  ))
                )}
                <div ref={moveListEndRef} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
