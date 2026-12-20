import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color, MoveClassification } from '@repo/shared';
import { useReviewStore } from '../../stores/review.store';
import { useSandboxStore } from '../../stores/sandbox.store';
import { buildGameReviewSummary } from '../../lib/game-review';
import { explainMove } from '../../lib/move-explainer';
import { uciToReadable, uciToVerbose } from '../../lib/notation';
import { Board } from '../board/Board';
import { EvaluationBar } from '../analysis/EvaluationBar';
import { EvalGraph } from './EvalGraph';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { ThemePicker } from '../layout/ThemePicker';

const CLS_SYMBOL: Record<string, { sym: string; cls: string; badge: string }> = {
  [MoveClassification.BEST]: {
    sym: '!!',
    cls: 'text-jade',
    badge: 'bg-jade/20 text-jade border-jade/40',
  },
  [MoveClassification.EXCELLENT]: {
    sym: '!',
    cls: 'text-jade',
    badge: 'bg-jade/15 text-jade border-jade/30',
  },
  [MoveClassification.GOOD]: {
    sym: '',
    cls: 'text-brass-light',
    badge: 'bg-brass/15 text-brass-light border-brass/30',
  },
  [MoveClassification.INACCURACY]: {
    sym: '?!',
    cls: 'text-amber',
    badge: 'bg-amber/15 text-amber border-amber/35',
  },
  [MoveClassification.MISTAKE]: {
    sym: '?',
    cls: 'text-orange-300',
    badge: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  },
  [MoveClassification.BLUNDER]: {
    sym: '??',
    cls: 'text-cinnabar-bright',
    badge: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45',
  },
};

function formatCpDelta(cp: number): string {
  const pawns = cp / 100;
  return `-${pawns.toFixed(2)}`;
}

export const GameReviewArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  const [activeTab, setActiveTab] = useState<'mistakes' | 'analysis'>('mistakes');
  const [sideFilter, setSideFilter] = useState<'all' | 'red' | 'black'>('all');
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);

  const source = useReviewStore((s) => s.source);
  const redLabel = useReviewStore((s) => s.redLabel);
  const blackLabel = useReviewStore((s) => s.blackLabel);
  const initialFen = useReviewStore((s) => s.initialFen);
  const flipped = useReviewStore((s) => s.flipped);
  const moves = useReviewStore((s) => s.moves);
  const plyIndex = useReviewStore((s) => s.plyIndex);
  const isBackfilling = useReviewStore((s) => s.isBackfilling);
  const backfillProgress = useReviewStore((s) => s.backfillProgress);

  const retryMistake = useReviewStore((s) => s.retryMistake);
  const retryStatus = useReviewStore((s) => s.retryStatus);
  const retryPlayedUci = useReviewStore((s) => s.retryPlayedUci);
  const retryLossCp = useReviewStore((s) => s.retryLossCp);
  const retryBoardFen = useReviewStore((s) => s.retryBoardFen);
  const solvedMistakePlies = useReviewStore((s) => s.solvedMistakePlies);
  const retryHintShown = useReviewStore((s) => s.retryHintShown);

  const closeReview = useReviewStore((s) => s.closeReview);
  const setPlyIndex = useReviewStore((s) => s.setPlyIndex);
  const toggleFlip = useReviewStore((s) => s.toggleFlip);
  const startRetryMistake = useReviewStore((s) => s.startRetryMistake);
  const exitRetryMistake = useReviewStore((s) => s.exitRetryMistake);
  const showRetryHint = useReviewStore((s) => s.showRetryHint);
  const retryCurrentAgain = useReviewStore((s) => s.retryCurrentAgain);
  const submitRetryMove = useReviewStore((s) => s.submitRetryMove);

  const openSandbox = useSandboxStore((s) => s.openSandbox);

  const summary = useMemo(() => buildGameReviewSummary(moves), [moves]);

  // Keyboard arrow stepping when not retrying
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (retryMistake) return;
      if (e.key === 'ArrowLeft') {
        setPlyIndex(plyIndex - 1);
      } else if (e.key === 'ArrowRight') {
        setPlyIndex(plyIndex + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [plyIndex, retryMistake, setPlyIndex]);

  const currentMove = plyIndex > 0 ? moves[plyIndex - 1]! : null;
  const displayedFen = retryMistake
    ? retryBoardFen || retryMistake.fenBefore
    : plyIndex === 0
      ? initialFen
      : currentMove?.fenAfter ?? initialFen;

  const displayedTurn: Color = displayedFen.includes(' b ') ? Color.BLACK : Color.RED;
  const displayedLastMove = retryMistake
    ? retryPlayedUci
    : currentMove?.uci ?? null;

  const currentEvalScore = useMemo(() => {
    if (retryMistake) return retryMistake.evalBeforeRedCp;
    return summary.evalPoints[plyIndex]?.scoreRedCp ?? 0;
  }, [retryMistake, summary.evalPoints, plyIndex]);

  const currentDetail = useMemo(() => {
    if (!currentMove) return null;
    return explainMove({
      uci: currentMove.uci,
      fenBefore: currentMove.fenBefore,
      fenAfter: currentMove.fenAfter,
      classification: currentMove.classification,
      evaluationBefore: currentMove.evaluationBefore,
      evaluationAfter: currentMove.evaluationAfter,
      bestMoveBefore: currentMove.bestMoveBefore,
      isCheck: currentMove.isCheck,
      isCapture: currentMove.isCapture,
      capturedPiece: currentMove.capturedPiece,
      locale,
    });
  }, [currentMove, locale]);

  const filteredMistakes = useMemo(() => {
    if (sideFilter === 'all') return summary.mistakes;
    const targetSide = sideFilter === 'red' ? Color.RED : Color.BLACK;
    return summary.mistakes.filter((m) => m.side === targetSide);
  }, [summary.mistakes, sideFilter]);

  const pairedRows = useMemo(() => {
    const rows: Array<{
      round: number;
      red?: { idx: number; label: string; cls?: MoveClassification };
      black?: { idx: number; label: string; cls?: MoveClassification };
    }> = [];
    for (let i = 0; i < moves.length; i += 2) {
      const r = moves[i];
      const b = moves[i + 1];
      rows.push({
        round: i / 2 + 1,
        red: r
          ? {
              idx: i + 1,
              label: uciToReadable(r.uci, r.fenBefore, locale),
              cls: r.classification,
            }
          : undefined,
        black: b
          ? {
              idx: i + 2,
              label: uciToReadable(b.uci, b.fenBefore, locale),
              cls: b.classification,
            }
          : undefined,
      });
    }
    return rows;
  }, [moves, locale]);

  const handleOpenInSandbox = () => {
    const targetFen = displayedFen;
    closeReview();
    openSandbox(targetFen, 'analyze');
  };

  const renderSideCard = (
    side: Color,
    label: string,
    stats: typeof summary.red,
  ) => {
    const isRed = side === Color.RED;
    const goodCount =
      stats.counts[MoveClassification.BEST] + stats.counts[MoveClassification.EXCELLENT];
    const inaccCount = stats.counts[MoveClassification.INACCURACY];
    const errCount =
      stats.counts[MoveClassification.MISTAKE] + stats.counts[MoveClassification.BLUNDER];

    return (
      <div
        className={`rounded-xl p-2.5 border ${
          isRed
            ? 'bg-cinnabar/10 border-cinnabar/35'
            : 'bg-ink-card border-ink-border'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`w-5 h-5 rounded-full font-brush text-xs font-bold flex items-center justify-center flex-shrink-0 ${
                isRed
                  ? 'bg-[#F8ECD4] text-[#B91C1C] border border-[#9C5C2E]'
                  : 'bg-[#EADBBC] text-[#1A1E24] border border-[#6A5233]'
              }`}
            >
              {isRed ? '帥' : '將'}
            </span>
            <span className="text-xs font-semibold text-ivory truncate">{label}</span>
          </div>
          <span className="font-mono text-sm font-bold text-brass-light flex-shrink-0">
            {stats.accuracy !== null ? `${stats.accuracy}%` : '—'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1 mt-2 text-center text-[10px] font-mono">
          <div className="rounded bg-black/25 py-0.5 text-jade" title={t('analysis.classification.best')}>
            !! {goodCount}
          </div>
          <div className="rounded bg-black/25 py-0.5 text-amber" title={t('analysis.classification.inaccuracy')}>
            ?! {inaccCount}
          </div>
          <div className="rounded bg-black/25 py-0.5 text-cinnabar-bright" title={t('analysis.classification.blunder')}>
            ?? {errCount}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-ink text-ivory">
      {/* Header */}
      <header className="w-full border-b border-ink-border bg-ink-elevated/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1320px] mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={closeReview}
              className="px-2.5 py-1.5 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border text-xs font-semibold text-ivory flex items-center gap-1 transition-colors flex-shrink-0"
            >
              ← <span>{t('review.backBtn')}</span>
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-brass-light truncate">
              {t('review.title')}
            </h1>
            <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-ink-card border border-ink-border text-[10px] font-mono text-ivory-subtle">
              {source === 'pvc' ? t('review.sourcePvc') : t('review.sourcePvp')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <ThemePicker />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="atelier-bg flex-1 lg:h-[calc(100dvh-48px)] lg:overflow-hidden">
        <div className="max-w-[1320px] mx-auto h-full px-2.5 sm:px-5 py-3 flex flex-col lg:flex-row gap-4 lg:gap-5 items-stretch">
          {/* Left Stage: Eval Bar + Board + Playback / Retry Controls */}
          <div className="flex-1 min-w-0 flex items-center justify-center gap-2.5 sm:gap-3">
            <div className="hidden lg:flex h-[min(78dvh,680px)] py-8">
              <EvaluationBar
                scoreRedCpOverride={currentEvalScore}
                flipped={flipped}
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
              <div
                className="lg:hidden w-full"
                style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
              >
                <EvaluationBar
                  horizontal
                  scoreRedCpOverride={currentEvalScore}
                />
              </div>

              {/* Retry Mistake Active Banner */}
              {retryMistake && (
                <div
                  className={`w-full rounded-xl px-3.5 py-2 border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    retryStatus === 'solved'
                      ? 'bg-jade/20 border-jade/60 text-jade'
                      : retryStatus === 'wrong'
                        ? 'bg-cinnabar/20 border-cinnabar/60 text-cinnabar-bright'
                        : 'bg-brass/15 border-brass/50 text-ivory'
                  }`}
                  style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
                >
                  <div className="min-w-0 flex-1">
                    {retryStatus === 'playing' && (
                      <span>
                        🎯{' '}
                        {t('review.retryPrompt', {
                          move: uciToReadable(
                            retryMistake.playedUci,
                            retryMistake.fenBefore,
                            locale,
                          ),
                          side:
                            retryMistake.side === Color.RED
                              ? t('review.redSide')
                              : t('review.blackSide'),
                        })}
                      </span>
                    )}
                    {retryStatus === 'evaluating' && (
                      <span className="text-brass-light">
                        ⏳ {t('review.retryEvaluating')}
                      </span>
                    )}
                    {retryStatus === 'solved' && (
                      <span className="font-semibold">
                        ✓ {t('review.retrySolved')}
                        {retryMistake.bestMoveUci && (
                          <span className="ml-1.5 font-mono text-ivory">
                            ({uciToReadable(retryMistake.bestMoveUci, retryMistake.fenBefore, locale)})
                          </span>
                        )}
                      </span>
                    )}
                    {retryStatus === 'wrong' && (
                      <span>
                        ✕{' '}
                        {retryPlayedUci === retryMistake.playedUci
                          ? t('review.retrySameBlunder')
                          : retryLossCp !== null
                            ? t('review.retryStillWeak', { loss: (retryLossCp / 100).toFixed(2) })
                            : t('review.retryTryAgain')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {retryStatus === 'wrong' && (
                      <button
                        type="button"
                        onClick={retryCurrentAgain}
                        className="px-2.5 py-1 rounded-lg bg-ink-card hover:bg-ink-hover border border-brass/40 text-brass-light font-semibold"
                      >
                        ↺ {t('review.retryAgainBtn')}
                      </button>
                    )}
                    {retryMistake.bestMoveUci && retryStatus !== 'solved' && (
                      <button
                        type="button"
                        onClick={showRetryHint}
                        disabled={retryHintShown}
                        className="px-2.5 py-1 rounded-lg bg-brass/20 hover:bg-brass/30 border border-brass/45 text-brass-light font-semibold disabled:opacity-45"
                      >
                        💡 {t('review.retryHintBtn')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={exitRetryMistake}
                      className="px-2 py-1 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border text-ivory-muted"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}

              <Board
                fen={displayedFen}
                turn={displayedTurn}
                flipped={flipped}
                lastMoveUci={displayedLastMove}
                interactive={Boolean(retryMistake && retryStatus === 'playing')}
                playerColorOverride={retryMistake?.side}
                onMove={submitRetryMove}
                onWidthChange={setBoardWidthPx}
              />

              {/* Playback & Bridge Toolbar */}
              <div
                className="w-full flex flex-wrap items-center justify-between gap-2 px-1"
                style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
              >
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-ink-elevated/95 border border-ink-border">
                  <button
                    type="button"
                    onClick={() => setPlyIndex(0)}
                    disabled={plyIndex === 0}
                    className="w-8 h-7 rounded-lg hover:bg-ink-hover disabled:opacity-35 text-xs font-mono"
                    aria-label={t('review.firstMove')}
                  >
                    |◀
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlyIndex(plyIndex - 1)}
                    disabled={plyIndex === 0}
                    className="w-8 h-7 rounded-lg hover:bg-ink-hover disabled:opacity-35 text-xs font-mono"
                    aria-label={t('review.prevMove')}
                  >
                    ◀
                  </button>
                  <span className="px-2.5 text-xs font-mono text-brass-light min-w-[60px] text-center">
                    {plyIndex} / {moves.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlyIndex(plyIndex + 1)}
                    disabled={plyIndex >= moves.length}
                    className="w-8 h-7 rounded-lg hover:bg-ink-hover disabled:opacity-35 text-xs font-mono"
                    aria-label={t('review.nextMove')}
                  >
                    ▶
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlyIndex(moves.length)}
                    disabled={plyIndex >= moves.length}
                    className="w-8 h-7 rounded-lg hover:bg-ink-hover disabled:opacity-35 text-xs font-mono"
                    aria-label={t('review.lastMove')}
                  >
                    ▶|
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleFlip}
                    className="px-2.5 py-1.5 rounded-lg bg-ink-elevated hover:bg-ink-hover border border-ink-border text-xs font-semibold text-ivory-muted hover:text-ivory transition-colors"
                  >
                    ⇅ {t('header.flipBoard')}
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenInSandbox}
                    className="px-2.5 py-1.5 rounded-lg bg-brass/15 hover:bg-brass/25 border border-brass/45 text-xs font-semibold text-brass-light transition-colors"
                  >
                    🧩 {t('review.openInSandbox')}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Review Sidebar */}
          <aside className="w-full lg:w-[375px] xl:w-[400px] flex-shrink-0 flex flex-col gap-3 lg:h-full lg:overflow-hidden">
            {isBackfilling && (
              <div className="px-3 py-2 rounded-xl bg-brass/10 border border-brass/35 text-[11px] text-brass-light flex items-center justify-between gap-2">
                <span>⏳ {t('review.backfilling')}</span>
                <span className="font-mono font-bold">
                  {backfillProgress.done}/{backfillProgress.total}
                </span>
              </div>
            )}

            {/* Side Accuracy Cards */}
            <div className="grid grid-cols-2 gap-2.5">
              {renderSideCard(Color.RED, redLabel, summary.red)}
              {renderSideCard(Color.BLACK, blackLabel, summary.black)}
            </div>

            {/* Interactive Evaluation Curve */}
            <EvalGraph
              points={summary.evalPoints}
              activePly={plyIndex}
              onSelectPly={setPlyIndex}
            />

            {/* Tab Switcher */}
            <div className="flex-1 min-h-[260px] flex flex-col rounded-xl bg-ink-elevated/95 border border-ink-border overflow-hidden">
              <div className="flex border-b border-ink-border flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('mistakes')}
                  className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
                    activeTab === 'mistakes'
                      ? 'bg-ink-card text-brass-light border-b-2 border-brass'
                      : 'text-ivory-subtle hover:text-ivory'
                  }`}
                >
                  🎯 {t('review.tabMistakes', { count: summary.mistakes.length })}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('analysis')}
                  className={`flex-1 py-2.5 text-xs font-semibold transition-colors ${
                    activeTab === 'analysis'
                      ? 'bg-ink-card text-brass-light border-b-2 border-brass'
                      : 'text-ivory-subtle hover:text-ivory'
                  }`}
                >
                  📋 {t('review.tabAnalysis')}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {activeTab === 'mistakes' ? (
                  <>
                    {/* Side filter */}
                    <div className="flex items-center gap-1.5">
                      {(['all', 'red', 'black'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setSideFilter(f)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                            sideFilter === f
                              ? 'bg-brass/20 border-brass/50 text-brass-light'
                              : 'bg-ink-card border-ink-border text-ivory-subtle hover:text-ivory'
                          }`}
                        >
                          {f === 'all'
                            ? t('review.filterAll')
                            : f === 'red'
                              ? t('review.redSide')
                              : t('review.blackSide')}
                        </button>
                      ))}
                    </div>

                    {filteredMistakes.length === 0 ? (
                      <div className="p-5 rounded-xl bg-ink-card/70 border border-ink-border/70 text-center space-y-1">
                        <div className="text-lg">✨</div>
                        <div className="text-xs font-semibold text-jade">
                          {isBackfilling
                            ? t('review.backfilling')
                            : t('review.noMistakes')}
                        </div>
                      </div>
                    ) : (
                      filteredMistakes.map((m) => {
                        const meta = CLS_SYMBOL[m.classification] ?? CLS_SYMBOL.MISTAKE!;
                        const isSolved = solvedMistakePlies.includes(m.plyIndex);
                        const isCurrentRetry = retryMistake?.plyIndex === m.plyIndex;

                        return (
                          <div
                            key={m.plyIndex}
                            className={`p-3 rounded-xl border transition-all space-y-2 ${
                              isCurrentRetry
                                ? 'bg-brass/15 border-brass-light'
                                : isSolved
                                  ? 'bg-jade/10 border-jade/45'
                                  : 'bg-ink-card border-ink-border hover:border-brass/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-mono text-[11px] text-ivory-subtle">
                                  #{m.moveNumber}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${meta.badge}`}
                                >
                                  {meta.sym} {t(`analysis.classification.${m.classification.toLowerCase()}`)}
                                </span>
                                <span className="font-mono text-xs font-semibold text-ivory truncate">
                                  {uciToReadable(m.playedUci, m.fenBefore, locale)}
                                </span>
                              </div>
                              <span className="font-mono text-[11px] font-bold text-cinnabar-bright flex-shrink-0">
                                {formatCpDelta(m.cpLoss)}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-ivory-subtle truncate">
                                {m.side === Color.RED
                                  ? t('review.redSide')
                                  : t('review.blackSide')}
                                {m.bestMoveUci && isSolved
                                  ? ` · ${t('review.bestWas')}: ${uciToVerbose(m.bestMoveUci, m.fenBefore, locale)}`
                                  : ''}
                              </span>

                              <button
                                type="button"
                                onClick={() => startRetryMistake(m)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all flex-shrink-0 ${
                                  isSolved
                                    ? 'bg-jade/20 border-jade/45 text-jade hover:bg-jade/30'
                                    : 'bg-cinnabar/85 hover:bg-cinnabar-bright border-brass/45 text-ivory'
                                }`}
                              >
                                {isSolved
                                  ? `✓ ${t('review.solvedBadge')}`
                                  : `🎯 ${t('review.retryMoveBtn')}`}
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </>
                ) : (
                  <>
                    {/* Current Move Explanation */}
                    {currentDetail ? (
                      <div className="p-3 rounded-xl bg-ink-card border border-ink-border space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-brass-light">
                            #{plyIndex} · {currentDetail.readable}
                          </span>
                          {currentMove?.classification && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                CLS_SYMBOL[currentMove.classification]?.badge ?? ''
                              }`}
                            >
                              {t(
                                `analysis.classification.${currentMove.classification.toLowerCase()}`,
                              )}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-ivory">
                          {currentDetail.verbose} — {currentDetail.headline}
                        </div>
                        <ul className="space-y-1 text-[11px] text-ivory-muted list-disc pl-4">
                          {currentDetail.reasons.map((r, idx) => (
                            <li key={idx}>{r}</li>
                          ))}
                        </ul>
                        {currentDetail.alternative && (
                          <div className="pt-1 text-[11px] text-jade font-medium">
                            💡 {t('review.bestWas')}: {currentDetail.alternative.readable} ({currentDetail.alternative.verbose})
                            {currentDetail.alternative.reason ? ` — ${currentDetail.alternative.reason}` : ''}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-ink-card/70 border border-ink-border/70 text-xs text-ivory-subtle text-center">
                        {t('review.selectPlyHint')}
                      </div>
                    )}

                    {/* Compact Two-Column Move List */}
                    <div className="rounded-xl bg-ink-card border border-ink-border overflow-hidden">
                      <div className="grid grid-cols-[36px_1fr_1fr] bg-[#16130F] px-2 py-1 text-[10px] font-semibold text-ivory-subtle border-b border-ink-border/60">
                        <span>#</span>
                        <span>{t('review.redSide')}</span>
                        <span>{t('review.blackSide')}</span>
                      </div>
                      <div className="divide-y divide-ink-border/40 text-xs font-mono">
                        {pairedRows.map((row) => (
                          <div
                            key={row.round}
                            className="grid grid-cols-[36px_1fr_1fr] items-center"
                          >
                            <span className="px-2 py-1 text-[10px] text-ivory-subtle">
                              {row.round}.
                            </span>
                            <button
                              type="button"
                              onClick={() => row.red && setPlyIndex(row.red.idx)}
                              className={`px-2 py-1 text-left flex items-center gap-1 transition-colors ${
                                plyIndex === row.red?.idx
                                  ? 'bg-brass/25 text-brass-light font-bold'
                                  : 'hover:bg-ink-hover text-ivory'
                              }`}
                            >
                              <span>{row.red?.label ?? ''}</span>
                              {row.red?.cls && CLS_SYMBOL[row.red.cls]?.sym && (
                                <span className={`text-[10px] ${CLS_SYMBOL[row.red.cls]!.cls}`}>
                                  {CLS_SYMBOL[row.red.cls]!.sym}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={!row.black}
                              onClick={() => row.black && setPlyIndex(row.black.idx)}
                              className={`px-2 py-1 text-left flex items-center gap-1 transition-colors disabled:pointer-events-none ${
                                plyIndex === row.black?.idx
                                  ? 'bg-brass/25 text-brass-light font-bold'
                                  : 'hover:bg-ink-hover text-ivory'
                              }`}
                            >
                              <span>{row.black?.label ?? ''}</span>
                              {row.black?.cls && CLS_SYMBOL[row.black.cls]?.sym && (
                                <span className={`text-[10px] ${CLS_SYMBOL[row.black.cls]!.cls}`}>
                                  {CLS_SYMBOL[row.black.cls]!.sym}
                                </span>
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
