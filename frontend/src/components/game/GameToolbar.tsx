import React from 'react';
import { useTranslation } from 'react-i18next';
import { Color } from '@repo/shared';
import { useGameStore } from '../../stores/game.store';
import { useUiStore } from '../../stores/ui.store';
import { useReviewStore } from '../../stores/review.store';

export const GameToolbar: React.FC = () => {
  const { t } = useTranslation();
  const hintsRemaining = useGameStore((s) => s.hintsRemaining);
  const isAiThinking = useGameStore((s) => s.isAiThinking);
  const moveCount = useGameStore((s) => s.moveCount);
  const status = useGameStore((s) => s.status);
  const turn = useGameStore((s) => s.turn);
  const playerColor = useGameStore((s) => s.playerColor);
  const requestHint = useGameStore((s) => s.requestHint);
  const undoMove = useGameStore((s) => s.undoMove);
  const resign = useGameStore((s) => s.resign);

  const openDialog = useUiStore((s) => s.openDialog);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const showHint = useUiStore((s) => s.showHint);
  const showConfirm = useUiStore((s) => s.showConfirm);

  const canHint =
    status === 'playing' &&
    !isAiThinking &&
    turn === playerColor &&
    hintsRemaining > 0;

  const canUndo =
    status === 'playing' &&
    moveCount > 0 &&
    !(playerColor === Color.BLACK && moveCount === 1);

  const canResign = status === 'playing';

  const handleHint = async () => {
    if (!canHint) return;
    const hint = await requestHint();
    if (hint) {
      clearSelection();
      showHint(hint.from, hint.to);
    }
  };

  const handleNewGame = () => {
    if (status === 'playing' && moveCount > 0) {
      showConfirm(t('confirm.newGame'), () => openDialog('newGame'));
    } else {
      openDialog('newGame');
    }
  };

  const handleResign = () => {
    if (!canResign) return;
    showConfirm(t('confirm.resign'), resign);
  };

  return (
    <div className="grid grid-cols-2 gap-2">
      {/* Hint */}
      <button
        onClick={handleHint}
        disabled={!canHint}
        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-brass/40 bg-brass/15 text-brass-light hover:bg-brass/25 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold transition-all"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.3 1 2.3h6c0-1 .3-1.7 1-2.3A7 7 0 0 0 12 2z" />
        </svg>
        <span>{t('game.hint')} ({hintsRemaining})</span>
      </button>

      {/* Undo */}
      <button
        onClick={undoMove}
        disabled={!canUndo}
        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-ink-border bg-ink-card text-ivory hover:bg-ink-hover hover:border-brass/40 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold transition-all"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 14L4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11" />
        </svg>
        <span>{t('game.undo')}</span>
      </button>

      {/* New / Change Level */}
      <button
        onClick={handleNewGame}
        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-ink-border bg-ink-card text-ivory hover:bg-ink-hover hover:border-brass/40 text-xs font-semibold transition-all"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>{t('game.newGame')}</span>
      </button>

      {/* Resign */}
      <button
        onClick={handleResign}
        disabled={!canResign}
        className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg border border-cinnabar/35 bg-cinnabar/10 text-cinnabar-bright hover:bg-cinnabar/20 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-semibold transition-all"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
        <span>{t('game.resign')}</span>
      </button>

      {/* Post-game / Live Review & Retry Mistakes */}
      {moveCount >= 2 && (
        <button
          onClick={() => useReviewStore.getState().openReviewFromPvc()}
          className={`col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-all ${
            status !== 'playing'
              ? 'border-brass-light/65 bg-brass/20 text-brass-light hover:bg-brass/30'
              : 'border-ink-border bg-ink-card text-ivory-muted hover:text-brass-light hover:border-brass/40'
          }`}
        >
          <span>📊</span>
          <span>{t('review.openCtaShort')}</span>
        </button>
      )}
    </div>
  );
};
