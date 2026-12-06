import React, { useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAnalysisStore } from '../../stores/analysis.store';
import { useGameStore } from '../../stores/game.store';
import { useSettingsStore } from '../../stores/settings.store';
import { useUiStore } from '../../stores/ui.store';
import { pvToReadable, uciToCoords, uciToReadable, uciToVerbose } from '../../lib/notation';
import { explainMove } from '../../lib/move-explainer';
import { detectOpening } from '../../data/openings';
import { Color } from '@repo/shared';

interface AnalysisPanelProps {
  fen: string | null;
}

const CLASS_BADGE: Record<string, string> = {
  BEST: 'bg-jade/20 text-jade border-jade/40',
  EXCELLENT: 'bg-jade/15 text-jade border-jade/30',
  GOOD: 'bg-brass/15 text-brass-light border-brass/30',
  INACCURACY: 'bg-amber/15 text-amber border-amber/35',
  MISTAKE: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  BLUNDER: 'bg-cinnabar/20 text-cinnabar-bright border-cinnabar/45',
};

function advantageKey(cp: number): string {
  if (cp >= 350) return 'analysis.advantage.redWinning';
  if (cp >= 130) return 'analysis.advantage.redBetter';
  if (cp >= 45) return 'analysis.advantage.redSlight';
  if (cp <= -350) return 'analysis.advantage.blackWinning';
  if (cp <= -130) return 'analysis.advantage.blackBetter';
  if (cp <= -45) return 'analysis.advantage.blackSlight';
  return 'analysis.advantage.equal';
}

function formatScoreCp(cp: number | null, na: string): string {
  if (cp === null) return na;
  if (Math.abs(cp) > 25000) return cp > 0 ? '+Mate' : '-Mate';
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.00';
  return pawns > 0 ? `+${pawns.toFixed(2)}` : pawns.toFixed(2);
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({ fen }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const previewingBestRef = useRef(false);
  const scoreRedCp = useAnalysisStore((s) => s.scoreRedCp);
  const bestMove = useAnalysisStore((s) => s.bestMove);
  const depth = useAnalysisStore((s) => s.depth);
  const nps = useAnalysisStore((s) => s.nps);
  const pv = useAnalysisStore((s) => s.pv);
  const engineSource = useAnalysisStore((s) => s.engineSource);
  const isEvaluating = useAnalysisStore((s) => s.isEvaluating);
  const storeClassification = useAnalysisStore((s) => s.lastClassification);

  const moves = useGameStore((s) => s.moves);
  const makePlayerMove = useGameStore((s) => s.makePlayerMove);
  const isAiThinking = useGameStore((s) => s.isAiThinking);
  const turn = useGameStore((s) => s.turn);
  const playerColor = useGameStore((s) => s.playerColor);
  const status = useGameStore((s) => s.status);
  const viewMoveIndex = useGameStore((s) => s.viewMoveIndex);

  const coachMode = useSettingsStore((s) => s.coachMode);
  const toggleCoachMode = useSettingsStore((s) => s.toggleCoachMode);

  const na = t('common.notAvailable');
  const loc = (locale.startsWith('vi') ? 'vi' : locale.startsWith('zh') ? 'zh' : 'en') as 'vi' | 'en' | 'zh';
  const knps = nps ? Math.round(nps / 1000) : null;
  const speedTooltip =
    knps !== null ? t('analysis.speed.tooltip', { knps }) : t('analysis.speed.tooltipEmpty');
  const depthTooltip =
    depth !== null ? t('analysis.depth.tooltip', { depth }) : t('analysis.depth.tooltipEmpty');

  const detectedOpening = useMemo(
    () => detectOpening(moves.map((m) => m.uci)),
    [moves],
  );

  const activeMove = useMemo(() => {
    if (moves.length === 0) return null;
    if (viewMoveIndex !== null) {
      if (viewMoveIndex <= 0) return null;
      return moves[viewMoveIndex - 1] || null;
    }
    return moves[moves.length - 1] || null;
  }, [moves, viewMoveIndex]);

  const moveDetail = useMemo(() => {
    if (!activeMove) return null;
    return explainMove({
      uci: activeMove.uci,
      fenBefore: activeMove.fenBefore,
      fenAfter: activeMove.fenAfter,
      classification: activeMove.classification,
      evaluationBefore: activeMove.evaluationBefore,
      evaluationAfter: activeMove.evaluationAfter,
      bestMoveBefore: activeMove.bestMoveBefore,
      isCheck: activeMove.isCheck,
      isCapture: activeMove.isCapture,
      capturedPiece: activeMove.capturedPiece,
      locale,
    });
  }, [activeMove, locale]);

  const lastClassification = useMemo(() => {
    if (moves.length === 0) return storeClassification;
    return moves[moves.length - 1]?.classification || storeClassification;
  }, [moves, storeClassification]);

  const readableBest = useMemo(() => {
    if (!bestMove || !fen) return null;
    return uciToReadable(bestMove, fen, locale);
  }, [bestMove, fen, locale]);

  const verboseBest = useMemo(() => {
    if (!bestMove || !fen) return null;
    return uciToVerbose(bestMove, fen, locale);
  }, [bestMove, fen, locale]);

  const readablePv = useMemo(() => {
    if (!fen || pv.length === 0) return [];
    return pvToReadable(pv, fen, locale);
  }, [fen, pv, locale]);

  useEffect(() => {
    return () => {
      if (previewingBestRef.current) {
        previewingBestRef.current = false;
        useUiStore.getState().clearHint();
      }
    };
  }, [bestMove]);

  const handleBestPreviewStart = (targetUci?: string | null) => {
    const uciToShow = targetUci ?? (canClickBest ? bestMove : null);
    if (!uciToShow) return;
    if (useUiStore.getState().hintMove) return;
    const coords = uciToCoords(uciToShow);
    if (!coords) return;
    previewingBestRef.current = true;
    useUiStore.getState().showHint(coords.from, coords.to);
  };

  const handleBestPreviewEnd = () => {
    if (!previewingBestRef.current) return;
    previewingBestRef.current = false;
    useUiStore.getState().clearHint();
  };

  const canClickBest =
    Boolean(bestMove) &&
    status === 'playing' &&
    !isAiThinking &&
    turn === playerColor &&
    viewMoveIndex === null;

  const classLabels: Record<string, string> = {
    BEST: t('analysis.classification.best'),
    EXCELLENT: t('analysis.classification.excellent'),
    GOOD: t('analysis.classification.good'),
    INACCURACY: t('analysis.classification.inaccuracy'),
    MISTAKE: t('analysis.classification.mistake'),
    BLUNDER: t('analysis.classification.blunder'),
  };

  return (
    <div className="space-y-3 text-sm">
      {/* Coach Mode Toggle */}
      <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-ink-card border border-ink-border">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-ivory">{t('analysis.coachMode')}</div>
          <div className="text-[11px] text-ivory-subtle leading-snug mt-0.5">
            {t('analysis.coachModeDesc')}
          </div>
        </div>
        <button
          onClick={toggleCoachMode}
          role="switch"
          aria-checked={coachMode}
          className={`w-10 h-5.5 rounded-full p-0.5 transition-colors flex-shrink-0 ${
            coachMode ? 'bg-jade' : 'bg-ink-hover border border-ink-border'
          }`}
        >
          <span
            className={`block w-4 h-4 rounded-full bg-ivory transition-transform ${
              coachMode ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {!coachMode ? (
        <div className="p-4 rounded-lg bg-ink-card/60 border border-ink-border/70 text-center">
          <p className="text-xs text-ivory-muted leading-relaxed">{t('analysis.coachHidden')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Advantage & Score Card */}
          <div className="p-3 rounded-lg bg-ink-card border border-ink-border">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] uppercase tracking-wider text-ivory-subtle font-semibold">
                {t('analysis.evaluation')}
              </span>
              <span className="font-mono text-lg font-bold text-brass-light">
                {isEvaluating ? t('analysis.evaluating') : formatScoreCp(scoreRedCp, na)}
              </span>
            </div>
            <div className="text-xs text-ivory mt-1 font-medium">
              {t(advantageKey(scoreRedCp ?? 0))}
            </div>
          </div>

          {/* Last Move Quality + Best Move */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-lg bg-ink-card border border-ink-border">
              <div className="text-[10px] uppercase tracking-wider text-ivory-subtle font-semibold">
                {t('analysis.classification')}
              </div>
              <div className="mt-1.5">
                {lastClassification ? (
                  <span
                    className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                      CLASS_BADGE[lastClassification] || 'bg-ink-hover text-ivory border-ink-border'
                    }`}
                  >
                    {classLabels[lastClassification] || lastClassification}
                  </span>
                ) : (
                  <span className="text-xs text-ivory-subtle">{na}</span>
                )}
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-ink-card border border-ink-border">
              <div className="text-[10px] uppercase tracking-wider text-ivory-subtle font-semibold">
                {t('analysis.bestMove')}
              </div>
              <div className="mt-1">
                {canClickBest && bestMove ? (
                  <button
                    onClick={() => {
                      handleBestPreviewEnd();
                      makePlayerMove(bestMove);
                    }}
                    onMouseEnter={() => handleBestPreviewStart()}
                    onMouseLeave={handleBestPreviewEnd}
                    onFocus={() => handleBestPreviewStart()}
                    onBlur={handleBestPreviewEnd}
                    title={t('analysis.bestMove.tooltip')}
                    className="text-left group"
                  >
                    <div className="font-mono text-sm font-semibold text-jade group-hover:text-brass-light group-hover:underline transition-colors">
                      {readableBest}
                    </div>
                    {verboseBest && verboseBest !== readableBest && (
                      <div className="text-[11px] text-ivory-muted leading-tight mt-0.5">
                        {verboseBest}
                      </div>
                    )}
                  </button>
                ) : (
                  <div>
                    <div className="font-mono text-sm text-ivory-muted">
                      {readableBest ?? na}
                    </div>
                    {verboseBest && verboseBest !== readableBest && (
                      <div className="text-[11px] text-ivory-subtle leading-tight mt-0.5">
                        {verboseBest}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Detailed Move Breakdown Card */}
          {moveDetail && (
            <div className="p-3 rounded-lg bg-ink-card border border-ink-border space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] uppercase tracking-wider text-ivory-subtle font-semibold">
                  {t('analysis.moveBreakdown.title')}
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                      moveDetail.moverColor === Color.RED
                        ? 'bg-cinnabar/20 text-ivory'
                        : 'bg-ink-hover text-ivory-muted'
                    }`}
                  >
                    {moveDetail.moverColor === Color.RED
                      ? t('moves.columnRed')
                      : t('moves.columnBlack')}
                  </span>
                  {moveDetail.deltaCp !== null && (
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        moveDetail.deltaCp >= -15
                          ? 'text-jade'
                          : moveDetail.deltaCp >= -80
                            ? 'text-amber'
                            : 'text-cinnabar-bright'
                      }`}
                    >
                      {moveDetail.deltaCp >= 0
                        ? `+${(moveDetail.deltaCp / 100).toFixed(2)}`
                        : (moveDetail.deltaCp / 100).toFixed(2)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-mono text-sm font-bold text-brass-light">
                  {moveDetail.readable}
                </span>
                {moveDetail.verbose !== moveDetail.readable && (
                  <span className="text-xs text-ivory-muted">
                    ({moveDetail.verbose})
                  </span>
                )}
              </div>

              <p className="text-xs text-ivory leading-relaxed">
                {moveDetail.headline}
              </p>

              <ul className="space-y-1 text-[11px] text-ivory-muted">
                {moveDetail.reasons.map((reason, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 leading-relaxed">
                    <span className="text-brass mt-0.5">•</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>

              {moveDetail.alternative && (
                <div
                  onMouseEnter={() => handleBestPreviewStart(moveDetail.alternative!.uci)}
                  onMouseLeave={handleBestPreviewEnd}
                  className="p-2 rounded-md bg-ink-hover/80 border border-brass/30 space-y-0.5 cursor-default"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-brass-light">
                      {t('analysis.moveBreakdown.betterMove')}:{' '}
                      <span className="font-mono">{moveDetail.alternative.readable}</span>
                    </span>
                    {moveDetail.alternative.verbose !== moveDetail.alternative.readable && (
                      <span className="text-ivory-subtle">{moveDetail.alternative.verbose}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-ivory-muted leading-snug">
                    {moveDetail.alternative.reason}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Opening Recognition Card */}
          {detectedOpening && (
            <div className="p-3 rounded-lg bg-ink-card border border-brass/35 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-brass font-semibold">
                    {t('opening.detectedBadge')}
                  </div>
                  <div className="text-xs font-bold text-ivory mt-0.5">
                    {detectedOpening.name[loc]}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-brass/15 border border-brass/35 text-[10px] font-semibold text-brass-light flex-shrink-0">
                  {t(`opening.category.${detectedOpening.category}`)}
                </span>
              </div>

              <p className="text-[11px] text-ivory-muted leading-relaxed">
                {detectedOpening.summary[loc]}
              </p>

              <div className="space-y-1 text-[11px] pt-1 border-t border-ink-border/70">
                <div>
                  <span className="font-semibold text-cinnabar-bright">{t('opening.redPlan')}: </span>
                  <span className="text-ivory-muted">{detectedOpening.redPlan[loc]}</span>
                </div>
                <div>
                  <span className="font-semibold text-brass-light">{t('opening.blackPlan')}: </span>
                  <span className="text-ivory-muted">{detectedOpening.blackPlan[loc]}</span>
                </div>
              </div>
            </div>
          )}

          {/* Engine Telemetry */}
          <div className="p-2.5 rounded-lg bg-ink-card/70 border border-ink-border/70 text-[11px] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ivory-subtle">{t('analysis.engineSource')}</span>
              <span
                className={`px-2 py-0.5 rounded font-semibold ${
                  engineSource === 'pikafish'
                    ? 'bg-brass/20 text-brass-light border border-brass/45'
                    : 'bg-ink-hover text-ivory-muted'
                }`}
              >
                {engineSource === 'pikafish'
                  ? t('analysis.enginePikafish')
                  : t('analysis.engineStandard')}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div
                tabIndex={0}
                title={depthTooltip}
                className="group relative inline-flex items-center gap-1 cursor-help focus:outline-none"
              >
                <span className="text-ivory-subtle">{t('analysis.depth')}: </span>
                <span className="font-mono text-ivory font-semibold border-b border-dotted border-ivory-subtle/60">
                  {depth !== null ? depth : na}
                </span>
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity absolute left-0 bottom-full mb-1.5 w-56 p-2 rounded-lg bg-ink border border-brass/45 shadow-xl text-[11px] text-ivory leading-relaxed z-30"
                >
                  {depthTooltip}
                </div>
              </div>
              <div
                tabIndex={0}
                title={speedTooltip}
                className="group relative inline-flex items-center gap-1 cursor-help focus:outline-none"
              >
                <span className="text-ivory-subtle">{t('analysis.speed')}: </span>
                <span className="font-mono text-ivory font-semibold border-b border-dotted border-ivory-subtle/60">
                  {knps !== null ? `${knps}k/s` : na}
                </span>
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus:opacity-100 transition-opacity absolute right-0 bottom-full mb-1.5 w-56 p-2 rounded-lg bg-ink border border-brass/45 shadow-xl text-[11px] text-ivory leading-relaxed z-30"
                >
                  {speedTooltip}
                </div>
              </div>
            </div>
          </div>

          {/* Principal Variation */}
          {readablePv.length > 0 && (
            <div className="p-2.5 rounded-lg bg-ink-card border border-ink-border">
              <div className="text-[10px] uppercase tracking-wider text-ivory-subtle font-semibold mb-1">
                {t('analysis.pv')}
              </div>
              <div className="font-mono text-xs text-ivory-muted leading-relaxed break-words">
                {readablePv.join(' → ')}
              </div>
            </div>
          )}

          {/* Collapsible Analysis & Notation Reading Guide */}
          <details className="rounded-lg bg-ink-card/60 border border-ink-border/70 px-2.5 py-2">
            <summary className="text-[11px] font-semibold text-brass-light cursor-pointer select-none">
              ? {t('analysis.guide.title')}
            </summary>
            <div className="mt-2 space-y-2 text-[11px] text-ivory-muted leading-relaxed">
              <div>
                <div className="font-semibold text-ivory">{t('analysis.guide.scoreTitle')}</div>
                <p>{t('analysis.guide.scoreDesc')}</p>
              </div>
              <div>
                <div className="font-semibold text-ivory">{t('analysis.guide.notationTitle')}</div>
                <p>{t('analysis.guide.notationDesc')}</p>
              </div>
              <div>
                <div className="font-semibold text-ivory">{t('analysis.guide.badgesTitle')}</div>
                <p>{t('analysis.guide.badgesDesc')}</p>
              </div>
            </div>
          </details>

          {/* Collapsible FEN */}
          {fen && (
            <details className="rounded-lg bg-ink-card/50 border border-ink-border/60 px-2.5 py-1.5">
              <summary className="text-[10px] uppercase tracking-wider text-ivory-subtle cursor-pointer select-none font-semibold">
                {t('analysis.fen')}
              </summary>
              <div className="font-mono text-[10px] text-ivory-subtle break-all mt-1.5 select-all">
                {fen}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
};
