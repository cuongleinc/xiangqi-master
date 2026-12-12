import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color } from '@repo/shared';
import {
  XIANGQI_PUZZLES,
  getPuzzleById,
  type PuzzleDifficulty,
} from '../../data/puzzles';
import {
  usePuzzleStore,
  formatWrongMove,
} from '../../stores/puzzle.store';
import { useSettingsStore } from '../../stores/settings.store';
import { uciToReadable, uciToVerbose } from '../../lib/notation';
import { Board } from '../board/Board';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';
import { ThemePicker } from '../layout/ThemePicker';

type FilterKind = 'all' | PuzzleDifficulty;

const DIFF_STYLE: Record<PuzzleDifficulty, string> = {
  basic: 'bg-jade/15 text-jade border-jade/40',
  intermediate: 'bg-amber/15 text-amber border-amber/40',
  advanced: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45',
};

export const PuzzleArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';

  const [filter, setFilter] = useState<FilterKind>('all');
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);

  const currentPuzzleId = usePuzzleStore((s) => s.currentPuzzleId);
  const fen = usePuzzleStore((s) => s.fen);
  const status = usePuzzleStore((s) => s.status);
  const lastMoveUci = usePuzzleStore((s) => s.lastMoveUci);
  const history = usePuzzleStore((s) => s.history);
  const hintLevel = usePuzzleStore((s) => s.hintLevel);
  const wrongFeedback = usePuzzleStore((s) => s.wrongFeedback);
  const solvedIds = usePuzzleStore((s) => s.solvedIds);
  const isAutoReplying = usePuzzleStore((s) => s.isAutoReplying);

  const closePuzzleMode = usePuzzleStore((s) => s.closePuzzleMode);
  const selectPuzzle = usePuzzleStore((s) => s.selectPuzzle);
  const tryMove = usePuzzleStore((s) => s.tryMove);
  const requestHint = usePuzzleStore((s) => s.requestHint);
  const playSolution = usePuzzleStore((s) => s.playSolution);
  const resetPuzzle = usePuzzleStore((s) => s.resetPuzzle);
  const nextPuzzle = usePuzzleStore((s) => s.nextPuzzle);

  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const toggleCoordinates = useSettingsStore((s) => s.toggleCoordinates);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);

  const puzzle = useMemo(
    () => getPuzzleById(currentPuzzleId) || XIANGQI_PUZZLES[0]!,
    [currentPuzzleId],
  );

  const filteredPuzzles = useMemo(
    () =>
      filter === 'all'
        ? XIANGQI_PUZZLES
        : XIANGQI_PUZZLES.filter((p) => p.difficulty === filter),
    [filter],
  );

  const turn: Color = fen.includes(' b ') ? Color.BLACK : Color.RED;
  const interactive = status !== 'solved' && !isAutoReplying && turn === Color.RED;

  const wrongInfo = useMemo(
    () => (wrongFeedback ? formatWrongMove(wrongFeedback, i18n.language) : null),
    [wrongFeedback, i18n.language],
  );

  const puzzleIdx = XIANGQI_PUZZLES.findIndex((p) => p.id === puzzle.id);
  const isSolved = solvedIds.includes(puzzle.id);

  return (
    <div className="min-h-[100dvh] bg-ink text-ivory flex flex-col">
      {/* Header */}
      <header className="bg-ink-elevated/95 backdrop-blur-md border-b border-ink-border sticky top-0 z-30">
        <div className="h-12 px-2.5 sm:px-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={closePuzzleMode}
            title={t('puzzles.backToLobby')}
            className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border hover:border-brass/40 text-xs font-medium text-ivory-muted hover:text-ivory transition-colors"
          >
            <span>←</span>
            <span className="hidden sm:inline">{t('puzzles.backToLobby')}</span>
          </button>

          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-display text-sm sm:text-base font-bold text-brass-light truncate">
              {t('puzzles.arenaTitle')}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-jade/15 border border-jade/40 text-[11px] font-mono font-semibold text-jade flex-shrink-0">
              {solvedIds.length}/{XIANGQI_PUZZLES.length}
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

      {/* Main Arena */}
      <div className="atelier-bg flex-1 lg:h-[calc(100dvh-48px)] lg:overflow-hidden">
        <div className="max-w-[1320px] mx-auto h-full px-2.5 sm:px-5 py-3 flex flex-col lg:flex-row gap-4 lg:gap-5 items-stretch">
          {/* Left: Board + Top Objective Strip */}
          <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
            {/* Objective Banner */}
            <div
              className="w-full rounded-xl px-3.5 py-2.5 bg-ink-elevated/95 border border-brass/35 flex items-center justify-between gap-3"
              style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-ivory truncate">
                    {puzzle.title[loc]}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${DIFF_STYLE[puzzle.difficulty]}`}
                  >
                    {t(`puzzles.difficulty.${puzzle.difficulty}`)}
                  </span>
                  {isSolved && (
                    <span className="px-2 py-0.5 rounded bg-jade/20 border border-jade/45 text-[10px] font-semibold text-jade">
                      ✓ {t('puzzles.solvedBadge')}
                    </span>
                  )}
                </div>
                <div className="text-xs text-ivory-muted mt-0.5 truncate">
                  {puzzle.motif[loc]}
                </div>
              </div>

              <div className="flex-shrink-0 text-right">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cinnabar/15 border border-cinnabar/40 text-xs font-semibold text-ivory">
                  <span className="w-2 h-2 rounded-full bg-cinnabar-bright" />
                  {t('puzzles.redToMate', { moves: puzzle.movesToMate })}
                </span>
              </div>
            </div>

            <div className="w-full flex justify-center">
              <Board
                fen={fen}
                turn={turn}
                flipped={false}
                lastMoveUci={lastMoveUci}
                interactive={interactive}
                playerColorOverride={Color.RED}
                onMove={tryMove}
                onWidthChange={setBoardWidthPx}
              />
            </div>
          </div>

          {/* Right: Puzzle Selector + Controls + Step-by-Step Analysis */}
          <aside className="w-full lg:w-[360px] xl:w-[385px] flex-shrink-0 flex flex-col gap-3 lg:h-full">
            {/* Selector & Filter */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                  {t('puzzles.selectTitle')}
                </span>
                <span className="text-[11px] font-mono text-ivory-subtle">
                  #{puzzleIdx + 1}/{XIANGQI_PUZZLES.length}
                </span>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(['all', 'basic', 'intermediate', 'advanced'] as FilterKind[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                      filter === f
                        ? 'bg-brass/20 text-brass-light border-brass/50'
                        : 'bg-ink-card text-ivory-muted border-ink-border hover:text-ivory'
                    }`}
                  >
                    {t(`puzzles.filter.${f}`)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {filteredPuzzles.map((p) => {
                  const num = XIANGQI_PUZZLES.findIndex((x) => x.id === p.id) + 1;
                  const active = p.id === puzzle.id;
                  const done = solvedIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => selectPuzzle(p.id)}
                      title={p.title[loc]}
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

            {/* Action Toolbar */}
            <div className="p-2.5 rounded-xl bg-ink-elevated/95 border border-ink-border grid grid-cols-4 gap-1.5">
              <button
                onClick={requestHint}
                disabled={status === 'solved' || isAutoReplying}
                className="py-2 px-2 rounded-lg bg-ink-card border border-brass/35 text-xs font-medium text-brass-light hover:bg-brass/15 disabled:opacity-40 transition-colors"
              >
                {hintLevel >= 1 ? t('puzzles.actions.hintArrow') : t('puzzles.actions.hint')}
              </button>
              <button
                onClick={resetPuzzle}
                className="py-2 px-2 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory hover:bg-ink-hover transition-colors"
              >
                {t('puzzles.actions.reset')}
              </button>
              <button
                onClick={playSolution}
                disabled={isAutoReplying}
                className="py-2 px-2 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory-muted hover:text-ivory disabled:opacity-40 transition-colors"
              >
                {t('puzzles.actions.solution')}
              </button>
              <button
                onClick={nextPuzzle}
                className="py-2 px-2 rounded-lg bg-cinnabar/85 hover:bg-cinnabar text-xs font-semibold text-ivory border border-brass/35 transition-colors"
              >
                {t('puzzles.actions.next')} →
              </button>
            </div>

            {/* Feedback + Detailed Tactical Walkthrough */}
            <div className="flex-1 min-h-0 rounded-xl bg-ink-elevated/95 border border-ink-border p-3.5 overflow-y-auto space-y-3">
              {/* Goal / Description */}
              <div className="p-2.5 rounded-lg bg-ink-card border border-ink-border text-xs text-ivory leading-relaxed">
                {puzzle.description[loc]}
              </div>

              {/* Status Feedback Banner */}
              {status === 'solved' && (
                <div className="p-3 rounded-lg bg-jade/15 border border-jade/45 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-jade">
                      ✓ {t('puzzles.solvedTitle')}
                    </span>
                    <button
                      onClick={nextPuzzle}
                      className="px-2.5 py-1 rounded-md bg-jade text-ink text-[11px] font-bold hover:brightness-110 transition-all"
                    >
                      {t('puzzles.actions.next')} →
                    </button>
                  </div>
                  <p className="text-xs text-ivory-muted leading-relaxed">
                    {t('puzzles.solvedDesc')}
                  </p>
                </div>
              )}

              {status === 'wrong' && wrongInfo && (
                <div className="p-3 rounded-lg bg-cinnabar/15 border border-cinnabar/45 space-y-1">
                  <div className="text-xs font-bold text-cinnabar-bright">
                    ✕ {t('puzzles.wrongMove', { move: `${wrongInfo.readable} (${wrongInfo.verbose})` })}
                  </div>
                  <p className="text-[11px] text-ivory-muted leading-relaxed">
                    {t('puzzles.wrongHint')}
                  </p>
                </div>
              )}

              {hintLevel >= 1 && status !== 'solved' && (
                <div className="p-3 rounded-lg bg-brass/15 border border-brass/45 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-brass-light">
                    ✦ {t('puzzles.hintTitle')}
                  </div>
                  <p className="text-xs text-ivory leading-relaxed">
                    {puzzle.hintText[loc]}
                  </p>
                </div>
              )}

              {/* Step-by-step Tactical Explanation */}
              <div className="space-y-2">
                <div className="text-[11px] uppercase tracking-wider font-semibold text-ivory-subtle">
                  {t('puzzles.analysisTitle')}
                </div>

                {history.length === 0 ? (
                  <p className="text-xs text-ivory-subtle italic leading-relaxed">
                    {t('puzzles.analysisEmpty')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {history.map((item) => {
                      const readable = uciToReadable(item.uci, item.fenBefore, i18n.language);
                      const verbose = uciToVerbose(item.uci, item.fenBefore, i18n.language);
                      const note = puzzle.stepNotes[loc][item.noteIndex];
                      const isRedStep = item.side === Color.RED;
                      return (
                        <div
                          key={item.ply}
                          className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                            isRedStep
                              ? 'bg-ink-card border-brass/35'
                              : 'bg-ink-card/60 border-ink-border/80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  isRedStep
                                    ? 'bg-cinnabar/25 text-ivory'
                                    : 'bg-ink-hover text-ivory-muted'
                                }`}
                              >
                                {isRedStep ? t('moves.columnRed') : t('moves.columnBlack')} #{item.ply}
                              </span>
                              <span className="font-mono font-bold text-brass-light">
                                {readable}
                              </span>
                            </div>
                            {verbose !== readable && (
                              <span className="text-[11px] text-ivory-muted">{verbose}</span>
                            )}
                          </div>
                          {note && (
                            <p className="text-[11px] text-ivory-muted leading-relaxed">
                              {note}
                            </p>
                          )}
                        </div>
                      );
                    })}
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
