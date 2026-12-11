import React from 'react';
import { useTranslation } from 'react-i18next';
import { XIANGQI_PUZZLES } from '../../data/puzzles';
import { XIANGQI_OPENINGS } from '../../data/openings';
import { useGameStore } from '../../stores/game.store';
import { usePuzzleStore } from '../../stores/puzzle.store';
import { useUiStore, type LobbyTab } from '../../stores/ui.store';

interface ModeNavProps {
  compact?: boolean;
}

export const ModeNav: React.FC<ModeNavProps> = ({ compact = false }) => {
  const { t } = useTranslation();

  const gameId = useGameStore((s) => s.gameId);
  const status = useGameStore((s) => s.status);
  const moveCount = useGameStore((s) => s.moveCount);
  const returnToLobby = useGameStore((s) => s.returnToLobby);

  const isPuzzleOpen = usePuzzleStore((s) => s.isOpen);
  const solvedIds = usePuzzleStore((s) => s.solvedIds);
  const openPuzzleMode = usePuzzleStore((s) => s.openPuzzleMode);
  const closePuzzleMode = usePuzzleStore((s) => s.closePuzzleMode);

  const lobbyTab = useUiStore((s) => s.lobbyTab);
  const setLobbyTab = useUiStore((s) => s.setLobbyTab);
  const showConfirm = useUiStore((s) => s.showConfirm);
  const closeDialog = useUiStore((s) => s.closeDialog);

  const activeMode: LobbyTab = isPuzzleOpen
    ? 'puzzles'
    : gameId
      ? 'levels'
      : lobbyTab;

  const goLevels = () => {
    closeDialog();
    setLobbyTab('levels');
    if (isPuzzleOpen) {
      closePuzzleMode();
    }
  };

  const goPuzzles = () => {
    closeDialog();
    if (!gameId && !isPuzzleOpen) {
      setLobbyTab('puzzles');
      return;
    }
    openPuzzleMode();
  };

  const goOpenings = () => {
    closeDialog();
    const switchAction = () => {
      setLobbyTab('openings');
      if (isPuzzleOpen) closePuzzleMode();
      if (gameId) returnToLobby();
    };

    if (gameId && !isPuzzleOpen && status === 'playing' && moveCount > 0) {
      showConfirm(t('confirm.lobby'), switchAction);
    } else {
      switchAction();
    }
  };

  const btnBase = compact
    ? 'px-2 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1 whitespace-nowrap'
    : 'px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap';

  return (
    <nav
      aria-label={t('nav.modesAria')}
      className="inline-flex items-center p-1 rounded-xl bg-ink-card/95 border border-ink-border shadow-inner gap-0.5 sm:gap-1"
    >
      <button
        type="button"
        onClick={goLevels}
        aria-current={activeMode === 'levels' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'levels'
            ? 'bg-brass text-ink shadow-sm'
            : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/60'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          將
        </span>
        <span>{t('lobby.tabs.levels')}</span>
      </button>

      <button
        type="button"
        onClick={goPuzzles}
        aria-current={activeMode === 'puzzles' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'puzzles'
            ? 'bg-brass text-ink shadow-sm'
            : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/60'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          殺
        </span>
        <span>{t('lobby.tabs.puzzles')}</span>
        <span
          className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono leading-tight ${
            activeMode === 'puzzles'
              ? 'bg-ink/20 text-ink font-bold'
              : 'bg-jade/15 text-jade border border-jade/30'
          }`}
        >
          {solvedIds.length}/{XIANGQI_PUZZLES.length}
        </span>
      </button>

      <button
        type="button"
        onClick={goOpenings}
        aria-current={activeMode === 'openings' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'openings'
            ? 'bg-brass text-ink shadow-sm'
            : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/60'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          譜
        </span>
        <span>{t('lobby.tabs.openings')}</span>
        {!compact && (
          <span
            className={`hidden sm:inline-block px-1.5 py-0.2 rounded-full text-[10px] font-mono leading-tight ${
              activeMode === 'openings'
                ? 'bg-ink/20 text-ink font-bold'
                : 'bg-ink-elevated text-ivory-subtle border border-ink-border'
            }`}
          >
            {XIANGQI_OPENINGS.length}
          </span>
        )}
      </button>
    </nav>
  );
};
