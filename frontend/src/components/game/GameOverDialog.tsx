import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { calculateAccuracyFromClassifications } from '@repo/xiangqi-core';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color, MoveClassification } from '@repo/shared';
import { useGameStore } from '../../stores/game.store';
import { useReviewStore } from '../../stores/review.store';

interface GameOverDialogProps {
  onDismiss: () => void;
}

export const GameOverDialog: React.FC<GameOverDialogProps> = ({ onDismiss }) => {
  const { t } = useTranslation();
  const status = useGameStore((s) => s.status);
  const resultReason = useGameStore((s) => s.resultReason);
  const playerColor = useGameStore((s) => s.playerColor);
  const difficulty = useGameStore((s) => s.difficulty);
  const moves = useGameStore((s) => s.moves);
  const stats = useGameStore((s) => s.stats);
  const justBeatNewLevel = useGameStore((s) => s.justBeatNewLevel);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const returnToLobby = useGameStore((s) => s.returnToLobby);

  const playerWon =
    (status === 'red_wins' && playerColor === Color.RED) ||
    (status === 'black_wins' && playerColor === Color.BLACK);
  const isDraw = status === 'draw';

  const titleText = playerWon
    ? t('gameOver.playerWins')
    : isDraw
      ? t('gameOver.draw')
      : t('gameOver.aiWins');

  const reasonText = resultReason ? t(`gameOver.reason.${resultReason}`, { defaultValue: resultReason }) : '';

  const review = useMemo(() => {
    const counts: Record<MoveClassification, number> = {
      [MoveClassification.BEST]: 0,
      [MoveClassification.EXCELLENT]: 0,
      [MoveClassification.GOOD]: 0,
      [MoveClassification.INACCURACY]: 0,
      [MoveClassification.MISTAKE]: 0,
      [MoveClassification.BLUNDER]: 0,
    };
    let counted = 0;

    for (let i = 0; i < moves.length; i++) {
      const isRedMove = i % 2 === 0;
      const isPlayerMove =
        (playerColor === Color.RED && isRedMove) ||
        (playerColor === Color.BLACK && !isRedMove);
      if (!isPlayerMove) continue;

      const cls = moves[i]?.classification as MoveClassification | undefined;
      if (cls && cls in counts) {
        counts[cls]++;
        counted++;
      }
    }

    const accuracy =
      counted > 0 ? calculateAccuracyFromClassifications(counts, counted) : null;
    return { counts, accuracy };
  }, [moves, playerColor]);

  const currentLvlCfg = AI_LEVEL_CONFIG[difficulty];
  const nextLvlIdx = AI_LEVELS.indexOf(difficulty) + 1;
  const nextDifficulty = nextLvlIdx < AI_LEVELS.length ? AI_LEVELS[nextLvlIdx] : null;
  const lvlStats = stats.byLevel[difficulty];

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onDismiss}
    >
      <div
        className="animate-modal-in w-full max-w-md rounded-2xl bg-ink-elevated border border-brass/40 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner */}
        <div
          className={`px-6 py-5 text-center border-b border-ink-border ${
            playerWon
              ? 'bg-gradient-to-b from-jade/20 to-transparent'
              : isDraw
                ? 'bg-gradient-to-b from-brass/15 to-transparent'
                : 'bg-gradient-to-b from-cinnabar/20 to-transparent'
          }`}
        >
          <h2 className="font-display text-3xl font-bold text-ivory">{titleText}</h2>
          {reasonText && (
            <p className="text-xs text-ivory-muted mt-1 font-medium">
              {reasonText} · Lv.{currentLvlCfg.level} {t(`levels.${difficulty}.name`)}
            </p>
          )}
          {justBeatNewLevel && (
            <div className="inline-block mt-2.5 px-3 py-1 rounded-full bg-jade/20 border border-jade/45 text-jade text-xs font-semibold">
              ★ {t('gameOver.firstClear', { level: currentLvlCfg.level })}
            </div>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Accuracy + Total Moves */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-ink-card border border-ink-border text-center">
              <div className="text-[11px] text-ivory-subtle">{t('gameOver.accuracy')}</div>
              <div className="font-mono text-2xl font-bold text-brass-light mt-0.5">
                {review.accuracy !== null ? `${review.accuracy}%` : t('common.notAvailable')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-ink-card border border-ink-border text-center">
              <div className="text-[11px] text-ivory-subtle">{t('gameOver.totalMoves')}</div>
              <div className="font-mono text-2xl font-bold text-ivory mt-0.5">
                {moves.length}
              </div>
            </div>
          </div>

          {/* Classification Breakdown */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="p-2 rounded-lg bg-ink-card/80 border border-ink-border/70">
              <div className="font-mono font-bold text-jade">
                {review.counts[MoveClassification.BEST] + review.counts[MoveClassification.EXCELLENT]}
              </div>
              <div className="text-[10px] text-ivory-subtle mt-0.5">
                {t('analysis.classification.best')}
              </div>
            </div>
            <div className="p-2 rounded-lg bg-ink-card/80 border border-ink-border/70">
              <div className="font-mono font-bold text-amber">
                {review.counts[MoveClassification.INACCURACY]}
              </div>
              <div className="text-[10px] text-ivory-subtle mt-0.5">
                {t('analysis.classification.inaccuracy')}
              </div>
            </div>
            <div className="p-2 rounded-lg bg-ink-card/80 border border-ink-border/70">
              <div className="font-mono font-bold text-cinnabar-bright">
                {review.counts[MoveClassification.MISTAKE] + review.counts[MoveClassification.BLUNDER]}
              </div>
              <div className="text-[10px] text-ivory-subtle mt-0.5">
                {t('analysis.classification.mistake')} / ??
              </div>
            </div>
          </div>

          {/* Level Record */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-ink-card/60 border border-ink-border/70 text-xs">
            <span className="text-ivory-subtle">{t('gameOver.levelRecord')}</span>
            <span className="font-mono font-semibold text-ivory">
              {t('lobby.stats.record', {
                wins: lvlStats?.wins || 0,
                draws: lvlStats?.draws || 0,
                losses: lvlStats?.losses || 0,
              })}
            </span>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-1">
            {moves.length > 0 && (
              <button
                onClick={() => {
                  onDismiss();
                  useReviewStore.getState().openReviewFromPvc();
                }}
                className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-brass/25 via-brass/20 to-brass/25 hover:from-brass/35 hover:to-brass/35 text-brass-light font-bold text-xs sm:text-sm border border-brass/55 transition-all shadow-sm"
              >
                📊 {t('review.openCta')}
              </button>
            )}

            {playerWon && nextDifficulty && (
              <button
                onClick={() => startNewGame(nextDifficulty, playerColor)}
                className="w-full py-3 rounded-xl bg-jade hover:bg-jade/90 text-ink font-bold text-sm transition-colors shadow-md"
              >
                {t('gameOver.nextLevel', { level: AI_LEVEL_CONFIG[nextDifficulty].level })} →
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => startNewGame(difficulty, playerColor)}
                className="py-2.5 px-3 rounded-xl bg-cinnabar hover:bg-cinnabar-bright text-ivory font-semibold text-xs sm:text-sm border border-brass/35 transition-colors"
              >
                {t('gameOver.playAgain')}
              </button>
              <button
                onClick={onDismiss}
                className="py-2.5 px-3 rounded-xl bg-ink-card hover:bg-ink-hover text-ivory font-semibold text-xs sm:text-sm border border-ink-border transition-colors"
              >
                {t('gameOver.reviewBoard')}
              </button>
            </div>

            <button
              onClick={returnToLobby}
              className="w-full py-2 text-xs text-ivory-muted hover:text-brass-light transition-colors"
            >
              {t('gameOver.backLobby')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
