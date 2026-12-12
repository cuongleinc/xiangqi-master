import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color } from '@repo/shared';
import {
  XIANGQI_ENDGAMES,
  getEndgameById,
  type EndgameDifficulty,
} from '../../data/endgames';
import { useEndgameStore } from '../../stores/endgame.store';
import { useSettingsStore } from '../../stores/settings.store';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';
import { uciToReadable } from '../../lib/notation';
import { Board } from '../board/Board';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';
import { ThemePicker } from '../layout/ThemePicker';

type FilterKind = 'all' | EndgameDifficulty;

const DIFF_STYLE: Record<EndgameDifficulty, string> = {
  basic: 'bg-jade/15 text-jade border-jade/40',
  intermediate: 'bg-amber/15 text-amber border-amber/40',
  advanced: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45',
};

export const EndgameArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';

  const [filter, setFilter] = useState<FilterKind>('all');
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);

  const currentEndgameId = useEndgameStore((s) => s.currentEndgameId);
  const engineMode = useEndgameStore((s) => s.engineMode);
  const fen = useEndgameStore((s) => s.fen);
  const turn = useEndgameStore((s) => s.turn);
  const status = useEndgameStore((s) => s.status);
  const moves = useEndgameStore((s) => s.moves);
  const lastMoveUci = useEndgameStore((s) => s.lastMoveUci);
  const isAiThinking = useEndgameStore((s) => s.isAiThinking);
  const isHintLoading = useEndgameStore((s) => s.isHintLoading);
  const hintLevel = useEndgameStore((s) => s.hintLevel);
  const evalScoreRedCp = useEndgameStore((s) => s.evalScoreRedCp);
  const activeEngineSource = useEndgameStore((s) => s.activeEngineSource);
  const clearedIds = useEndgameStore((s) => s.clearedIds);

  const closeEndgameMode = useEndgameStore((s) => s.closeEndgameMode);
  const selectEndgame = useEndgameStore((s) => s.selectEndgame);
  const setEngineMode = useEndgameStore((s) => s.setEngineMode);
  const makePlayerMove = useEndgameStore((s) => s.makePlayerMove);
  const undoTurn = useEndgameStore((s) => s.undoTurn);
  const requestHint = useEndgameStore((s) => s.requestHint);
  const resetEndgame = useEndgameStore((s) => s.resetEndgame);
  const nextEndgame = useEndgameStore((s) => s.nextEndgame);

  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const toggleCoordinates = useSettingsStore((s) => s.toggleCoordinates);
  const sfxEnabled = useSettingsStore((s) => s.sfxEnabled);
  const toggleSfx = useSettingsStore((s) => s.toggleSfx);
  const pikafishStatus = usePikafishStatus();

  const endgame = useMemo(
    () => getEndgameById(currentEndgameId) || XIANGQI_ENDGAMES[0]!,
    [currentEndgameId],
  );

  const filteredEndgames = useMemo(
    () =>
      filter === 'all'
        ? XIANGQI_ENDGAMES
        : XIANGQI_ENDGAMES.filter((e) => e.difficulty === filter),
    [filter],
  );

  const redMovesPlayed = moves.filter((m) => m.side === Color.RED).length;
  const movesRemaining = Math.max(0, endgame.targetMoves - redMovesPlayed);
  const interactive = status === 'playing' && !isAiThinking && turn === Color.RED;
  const endgameIdx = XIANGQI_ENDGAMES.findIndex((e) => e.id === endgame.id);
  const isCleared = clearedIds.includes(endgame.id);

  const pairedRows = useMemo(() => {
    const rows: Array<{ round: number; red?: string; black?: string }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      const r = moves[i];
      const b = moves[i + 1];
      rows.push({
        round: i / 2 + 1,
        red: r ? uciToReadable(r.uci, r.fenBefore, i18n.language) : undefined,
        black: b ? uciToReadable(b.uci, b.fenBefore, i18n.language) : undefined,
      });
    }
    return rows;
  }, [moves, i18n.language]);

  const evalDisplay = useMemo(() => {
    if (evalScoreRedCp === null) return null;
    if (evalScoreRedCp >= 9000) return t('endgames.evalMateWin');
    if (evalScoreRedCp <= -9000) return t('endgames.evalMateLoss');
    const pawns = (evalScoreRedCp / 100).toFixed(1);
    return evalScoreRedCp >= 0 ? `+${pawns}` : pawns;
  }, [evalScoreRedCp, t]);

  return (
    <div className="min-h-[100dvh] bg-ink text-ivory flex flex-col">
      {/* Header */}
      <header className="bg-ink-elevated/95 backdrop-blur-md border-b border-ink-border sticky top-0 z-30">
        <div className="h-12 px-2.5 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={closeEndgameMode}
              title={t('puzzles.backToLobby')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-card border border-ink-border hover:border-brass/40 text-xs font-medium text-ivory-muted hover:text-ivory transition-colors"
            >
              <span>←</span>
              <span className="hidden sm:inline">{t('puzzles.backToLobby')}</span>
            </button>

            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-sm sm:text-base font-bold text-brass-light truncate">
                {t('endgames.arenaTitle')}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-cinnabar/20 border border-cinnabar/45 text-[11px] font-mono font-semibold text-brass-light flex-shrink-0">
                {clearedIds.length}/{XIANGQI_ENDGAMES.length}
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
          {/* Left: Objective Banner + Board */}
          <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
            <div
              className="w-full rounded-xl px-3.5 py-2 bg-ink-elevated/95 border border-brass/35 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
            >
              <div className="min-w-0 sm:flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-brush text-base text-brass-light leading-none">
                    {endgame.chineseName}
                  </span>
                  <span className="text-sm font-bold text-ivory truncate">
                    {endgame.title[loc]}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${DIFF_STYLE[endgame.difficulty]}`}
                  >
                    {t(`puzzles.difficulty.${endgame.difficulty}`)}
                  </span>
                  {isCleared && (
                    <span className="px-1.5 py-0.5 rounded bg-jade/20 border border-jade/45 text-[10px] font-semibold text-jade">
                      ✓ {t('endgames.clearedBadge')}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-ivory-muted mt-0.5 truncate">
                  {endgame.technique[loc]}
                </div>
              </div>

              {/* Right: Move Budget + Engine Tier Selector */}
              <div className="flex items-center gap-1.5 flex-shrink-0 flex-wrap">
                <span
                  className={`px-2.5 py-1 rounded-full border text-xs font-mono font-bold ${
                    movesRemaining <= 3
                      ? 'bg-cinnabar/25 border-cinnabar text-cinnabar-bright'
                      : 'bg-ink-card border-brass/35 text-brass-light'
                  }`}
                >
                  {t('endgames.movesBudget', {
                    left: movesRemaining,
                    max: endgame.targetMoves,
                  })}
                </span>

                <div className="inline-flex p-0.5 rounded-lg bg-ink-card border border-ink-border gap-0.5">
                  <button
                    type="button"
                    onClick={() => setEngineMode('pikafish')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      engineMode === 'pikafish'
                        ? 'bg-gradient-to-r from-[#8E241E] to-[#9E7B3B] text-ivory border border-brass-light/50'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    ✦ Pikafish
                  </button>
                  <button
                    type="button"
                    onClick={() => setEngineMode('standard')}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                      engineMode === 'standard'
                        ? 'bg-brass text-ink font-bold'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    Standard
                  </button>
                </div>
              </div>
            </div>

            {engineMode === 'pikafish' &&
              (pikafishStatus.phase === 'downloading' ||
                pikafishStatus.phase === 'initializing') && (
                <div
                  className="w-full rounded-lg px-3 py-1.5 bg-brass/10 border border-brass/35 text-[11px] text-brass-light flex items-center justify-between gap-2"
                  style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
                >
                  <span>✦ {t('endgames.pikafishLoading')}</span>
                  <span className="font-mono font-bold">
                    {pikafishStatus.percent}%
                  </span>
                </div>
              )}

            <div className="w-full flex justify-center">
              <Board
                fen={fen}
                turn={turn}
                flipped={false}
                lastMoveUci={lastMoveUci}
                interactive={interactive}
                playerColorOverride={Color.RED}
                onMove={makePlayerMove}
                onWidthChange={setBoardWidthPx}
              />
            </div>
          </div>

          {/* Right Sidebar: Endgame Selector + Controls + Live Coaching */}
          <aside className="w-full lg:w-[360px] xl:w-[390px] flex-shrink-0 flex flex-col gap-2.5 lg:h-full">
            {/* Selector & Difficulty Filter */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-ivory-muted">
                  {t('endgames.selectTitle')}
                </span>
                <span className="text-[11px] font-mono text-ivory-subtle">
                  #{endgameIdx + 1}/{XIANGQI_ENDGAMES.length}
                </span>
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(['all', 'basic', 'intermediate', 'advanced'] as FilterKind[]).map((f) => (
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
                    {t(`puzzles.filter.${f}`)}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {filteredEndgames.map((e) => {
                  const num = XIANGQI_ENDGAMES.findIndex((x) => x.id === e.id) + 1;
                  const active = e.id === endgame.id;
                  const done = clearedIds.includes(e.id);
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => selectEndgame(e.id)}
                      title={`${num}. ${e.title[loc]}`}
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
            <div className="p-2 rounded-xl bg-ink-elevated/95 border border-ink-border grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={requestHint}
                disabled={status !== 'playing' || isAiThinking || isHintLoading}
                className="py-2 px-1.5 rounded-lg bg-ink-card border border-brass/35 text-xs font-medium text-brass-light hover:bg-brass/15 disabled:opacity-40 transition-colors"
              >
                {isHintLoading
                  ? '...'
                  : hintLevel >= 1
                    ? t('puzzles.actions.hintArrow')
                    : t('puzzles.actions.hint')}
              </button>
              <button
                type="button"
                onClick={undoTurn}
                disabled={moves.length === 0}
                className="py-2 px-1.5 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory hover:bg-ink-hover disabled:opacity-40 transition-colors"
              >
                {t('game.undo')}
              </button>
              <button
                type="button"
                onClick={resetEndgame}
                className="py-2 px-1.5 rounded-lg bg-ink-card border border-ink-border text-xs font-medium text-ivory-muted hover:text-ivory transition-colors"
              >
                {t('puzzles.actions.reset')}
              </button>
              <button
                type="button"
                onClick={nextEndgame}
                className="py-2 px-1.5 rounded-lg bg-cinnabar/85 hover:bg-cinnabar text-xs font-semibold text-ivory border border-brass/35 transition-colors"
              >
                {t('puzzles.actions.next')} →
              </button>
            </div>

            {/* Scrollable Status, Coach & Move Log */}
            <div className="flex-1 min-h-0 rounded-xl bg-ink-elevated/95 border border-ink-border p-3 overflow-y-auto space-y-2.5">
              {/* Win Banner */}
              {status === 'won' && (
                <div className="p-3 rounded-lg bg-jade/15 border border-jade/45 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-jade">
                      ✓ {t('endgames.wonTitle', { moves: redMovesPlayed })}
                    </span>
                    <button
                      type="button"
                      onClick={nextEndgame}
                      className="px-2.5 py-1 rounded-md bg-jade text-ink text-[11px] font-bold hover:brightness-110 transition-all"
                    >
                      {t('puzzles.actions.next')} →
                    </button>
                  </div>
                  <p className="text-xs text-ivory-muted leading-relaxed">
                    {t('endgames.wonDesc')}
                  </p>
                </div>
              )}

              {/* Out-of-moves / Lost / Draw Banner */}
              {(status === 'out_of_moves' || status === 'lost' || status === 'draw') && (
                <div className="p-3 rounded-lg bg-cinnabar/15 border border-cinnabar/45 space-y-2">
                  <div className="text-xs font-bold text-cinnabar-bright">
                    {status === 'out_of_moves'
                      ? t('endgames.outOfMovesTitle', { max: endgame.targetMoves })
                      : status === 'draw'
                        ? t('endgames.drawTitle')
                        : t('endgames.lostTitle')}
                  </div>
                  <p className="text-[11px] text-ivory-muted leading-relaxed">
                    {t('endgames.retryDesc')}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={undoTurn}
                      className="px-2.5 py-1 rounded-md bg-ink-card border border-brass/40 text-[11px] font-semibold text-brass-light hover:bg-brass/15"
                    >
                      ↺ {t('game.undo')}
                    </button>
                    <button
                      type="button"
                      onClick={resetEndgame}
                      className="px-2.5 py-1 rounded-md bg-cinnabar text-ivory text-[11px] font-semibold hover:bg-cinnabar-bright"
                    >
                      {t('puzzles.actions.reset')}
                    </button>
                  </div>
                </div>
              )}

              {/* Live Engine Evaluation Bar */}
              <div className="px-2.5 py-2 rounded-lg bg-ink-card border border-ink-border flex items-center justify-between gap-2 text-xs">
                <span className="text-ivory-muted truncate">
                  {isAiThinking
                    ? t('endgames.aiDefending', {
                        engine: engineMode === 'pikafish' ? 'Pikafish' : 'AI',
                      })
                    : status === 'playing'
                      ? t('endgames.yourTurnPrompt')
                      : t('endgames.finishedLabel')}
                </span>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {activeEngineSource && (
                    <span className="text-[10px] text-brass-dim">
                      {activeEngineSource === 'pikafish' ? '✦ PF' : 'Std'}
                    </span>
                  )}
                  {evalDisplay && (
                    <span className="px-1.5 py-0.5 rounded bg-ink-elevated border border-brass/35 font-mono text-[11px] font-bold text-brass-light">
                      {evalDisplay}
                    </span>
                  )}
                </div>
              </div>

              {/* Hint Level 1 */}
              {hintLevel >= 1 && status === 'playing' && (
                <div className="p-2.5 rounded-lg bg-brass/15 border border-brass/45 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-brass-light">
                    ✦ {t('endgames.hintTitle')}
                  </div>
                  <p className="text-xs text-ivory leading-relaxed">
                    {endgame.hintText[loc]}
                  </p>
                </div>
              )}

              {/* Endgame Strategy Brief */}
              <div className="p-2.5 rounded-lg bg-ink-card border border-ink-border text-xs text-ivory-muted leading-relaxed">
                {endgame.description[loc]}
              </div>

              {/* Move History */}
              <div className="rounded-lg bg-ink-card border border-ink-border overflow-hidden">
                <div className="px-3 py-1.5 border-b border-ink-border/80 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ivory-muted">
                    {t('endgames.movesPlayedTitle')}
                  </span>
                  <span className="text-[10px] font-mono text-ivory-subtle">
                    {redMovesPlayed}/{endgame.targetMoves}
                  </span>
                </div>
                <div className="p-2 space-y-1">
                  {pairedRows.length === 0 ? (
                    <p className="text-[11px] text-ivory-subtle italic px-1 py-1">
                      {t('endgames.movesEmpty')}
                    </p>
                  ) : (
                    pairedRows.map((row) => (
                      <div
                        key={row.round}
                        className="grid grid-cols-[26px_1fr_1fr] items-center gap-1 text-xs"
                      >
                        <span className="text-[11px] font-mono text-ivory-subtle text-center">
                          {row.round}.
                        </span>
                        <span className="font-mono font-semibold text-cinnabar-bright">
                          {row.red}
                        </span>
                        <span className="font-mono font-semibold text-ivory">
                          {row.black ?? ''}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
