import React from 'react';
import { useTranslation } from 'react-i18next';
import { XIANGQI_PUZZLES } from '../../data/puzzles';
import { XIANGQI_OPENINGS } from '../../data/openings';
import { XIANGQI_ENDGAMES } from '../../data/endgames';
import { useGameStore } from '../../stores/game.store';
import { usePuzzleStore } from '../../stores/puzzle.store';
import { useOpeningStore } from '../../stores/opening.store';
import { useLocalPvpStore } from '../../stores/local-pvp.store';
import { useEndgameStore } from '../../stores/endgame.store';
import { useReviewStore } from '../../stores/review.store';
import { useSandboxStore } from '../../stores/sandbox.store';
import { useUiStore, type LobbyTab } from '../../stores/ui.store';

interface ModeNavProps {
  compact?: boolean;
}

export const ModeNav: React.FC<ModeNavProps> = ({ compact = false }) => {
  const { t } = useTranslation();

  const gameId = useGameStore((s) => s.gameId);
  const status = useGameStore((s) => s.status);
  const moveCount = useGameStore((s) => s.moveCount);

  const isPuzzleOpen = usePuzzleStore((s) => s.isOpen);
  const solvedIds = usePuzzleStore((s) => s.solvedIds);
  const openPuzzleMode = usePuzzleStore((s) => s.openPuzzleMode);
  const closePuzzleMode = usePuzzleStore((s) => s.closePuzzleMode);

  const isOpeningOpen = useOpeningStore((s) => s.isOpen);
  const masteredOpeningIds = useOpeningStore((s) => s.masteredIds);
  const openOpeningStudy = useOpeningStore((s) => s.openOpeningStudy);
  const closeOpeningStudy = useOpeningStore((s) => s.closeOpeningStudy);

  const isLocalPvpOpen = useLocalPvpStore((s) => s.isOpen);
  const pvpStatus = useLocalPvpStore((s) => s.status);
  const pvpMoves = useLocalPvpStore((s) => s.moves);
  const startLocalPvp = useLocalPvpStore((s) => s.startLocalPvp);
  const closeLocalPvp = useLocalPvpStore((s) => s.closeLocalPvp);

  const isEndgameOpen = useEndgameStore((s) => s.isOpen);
  const clearedEndgameIds = useEndgameStore((s) => s.clearedIds);
  const openEndgameMode = useEndgameStore((s) => s.openEndgameMode);
  const closeEndgameMode = useEndgameStore((s) => s.closeEndgameMode);

  const isReviewOpen = useReviewStore((s) => s.isOpen);
  const closeReview = useReviewStore((s) => s.closeReview);

  const isSandboxOpen = useSandboxStore((s) => s.isOpen);
  const openSandbox = useSandboxStore((s) => s.openSandbox);
  const closeSandbox = useSandboxStore((s) => s.closeSandbox);

  const lobbyTab = useUiStore((s) => s.lobbyTab);
  const setLobbyTab = useUiStore((s) => s.setLobbyTab);
  const openModeModal = useUiStore((s) => s.openModeModal);
  const closeModeModal = useUiStore((s) => s.closeModeModal);
  const showConfirm = useUiStore((s) => s.showConfirm);
  const closeDialog = useUiStore((s) => s.closeDialog);

  const isInLobby =
    !gameId &&
    !isPuzzleOpen &&
    !isOpeningOpen &&
    !isLocalPvpOpen &&
    !isEndgameOpen &&
    !isReviewOpen &&
    !isSandboxOpen;

  const activeMode: LobbyTab | 'sandbox' = isSandboxOpen
    ? 'sandbox'
    : isPuzzleOpen
      ? 'puzzles'
      : isOpeningOpen
        ? 'openings'
        : isLocalPvpOpen
          ? 'pvp'
          : isEndgameOpen
            ? 'endgames'
            : gameId
              ? 'levels'
              : lobbyTab;

  const runWithActiveMatchGuard = (action: () => void) => {
    const hasActivePvc =
      Boolean(gameId) &&
      !isPuzzleOpen &&
      !isOpeningOpen &&
      !isLocalPvpOpen &&
      !isEndgameOpen &&
      !isReviewOpen &&
      !isSandboxOpen &&
      status === 'playing' &&
      moveCount > 0;
    const hasActivePvp =
      isLocalPvpOpen && pvpStatus === 'playing' && pvpMoves.length > 0;

    if (hasActivePvc) {
      showConfirm(t('confirm.lobby'), action);
    } else if (hasActivePvp) {
      showConfirm(t('pvp.confirmExit'), action);
    } else {
      action();
    }
  };

  const closeAllArenas = () => {
    closeModeModal();
    if (isReviewOpen) closeReview();
    if (isSandboxOpen) closeSandbox();
    if (isPuzzleOpen) closePuzzleMode();
    if (isOpeningOpen) closeOpeningStudy();
    if (isLocalPvpOpen) closeLocalPvp();
    if (isEndgameOpen) closeEndgameMode();
  };

  const goLevels = () => {
    closeDialog();
    if (isLocalPvpOpen && pvpStatus === 'playing' && pvpMoves.length > 0) {
      showConfirm(t('pvp.confirmExit'), () => {
        closeAllArenas();
        setLobbyTab('levels');
      });
      return;
    }
    closeAllArenas();
    setLobbyTab('levels');
  };

  const go3d = () => {
    closeDialog();
    if (isInLobby) {
      openModeModal('battlefield3d');
      return;
    }
    runWithActiveMatchGuard(() => {
      closeAllArenas();
      useGameStore.getState().returnToLobby();
      window.history.pushState({}, '', '/3d');
      window.dispatchEvent(new Event('xiangqi:navigate'));
    });
  };

  const goPvp = () => {
    closeDialog();
    if (isInLobby) {
      openModeModal('pvp');
      return;
    }
    if (isLocalPvpOpen) return;
    runWithActiveMatchGuard(() => {
      closeAllArenas();
      startLocalPvp();
    });
  };

  const goPuzzles = () => {
    closeDialog();
    if (isInLobby) {
      openModeModal('puzzles');
      return;
    }
    if (isPuzzleOpen) return;
    runWithActiveMatchGuard(() => {
      closeModeModal();
      if (isReviewOpen) closeReview();
      if (isSandboxOpen) closeSandbox();
      if (isOpeningOpen) closeOpeningStudy();
      if (isLocalPvpOpen) closeLocalPvp();
      if (isEndgameOpen) closeEndgameMode();
      openPuzzleMode();
    });
  };

  const goOpenings = () => {
    closeDialog();
    if (isInLobby) {
      openModeModal('openings');
      return;
    }
    if (isOpeningOpen) return;
    runWithActiveMatchGuard(() => {
      closeModeModal();
      if (isReviewOpen) closeReview();
      if (isSandboxOpen) closeSandbox();
      if (isPuzzleOpen) closePuzzleMode();
      if (isLocalPvpOpen) closeLocalPvp();
      if (isEndgameOpen) closeEndgameMode();
      openOpeningStudy();
    });
  };

  const goEndgames = () => {
    closeDialog();
    if (isInLobby) {
      openModeModal('endgames');
      return;
    }
    if (isEndgameOpen) return;
    runWithActiveMatchGuard(() => {
      closeModeModal();
      if (isReviewOpen) closeReview();
      if (isSandboxOpen) closeSandbox();
      if (isPuzzleOpen) closePuzzleMode();
      if (isOpeningOpen) closeOpeningStudy();
      if (isLocalPvpOpen) closeLocalPvp();
      openEndgameMode();
    });
  };

  const goSandbox = () => {
    closeDialog();
    if (isSandboxOpen) return;
    runWithActiveMatchGuard(() => {
      closeModeModal();
      if (isReviewOpen) closeReview();
      if (isPuzzleOpen) closePuzzleMode();
      if (isOpeningOpen) closeOpeningStudy();
      if (isLocalPvpOpen) closeLocalPvp();
      if (isEndgameOpen) closeEndgameMode();
      openSandbox();
    });
  };

  const btnBase = compact
    ? 'px-2 py-1 rounded-lg text-[11px] font-semibold transition-all flex items-center gap-1 whitespace-nowrap flex-shrink-0'
    : 'px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap flex-shrink-0';

  return (
    <nav
      aria-label={t('nav.modesAria')}
      className="inline-flex max-w-full overflow-x-auto items-center p-1 rounded-xl bg-ink-card/95 border border-ink-border shadow-inner gap-0.5 sm:gap-1"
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
        <span>{t('nav.ai')}</span>
      </button>

      <button
        type="button"
        onClick={go3d}
        aria-current={activeMode === 'battlefield3d' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'battlefield3d'
            ? 'bg-amber text-ink shadow-sm'
            : 'text-amber/90 hover:text-amber hover:bg-amber/10'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          戰
        </span>
        <span>{t('nav.battlefield3d')}</span>
      </button>

      <button
        type="button"
        onClick={goPvp}
        aria-current={activeMode === 'pvp' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'pvp'
            ? 'bg-brass text-ink shadow-sm'
            : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/60'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          友
        </span>
        <span>{t('nav.pvp')}</span>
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
        <span>{t('nav.puzzles')}</span>
        {!compact && (
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono leading-tight ${
              activeMode === 'puzzles'
                ? 'bg-ink/20 text-ink font-bold'
                : 'bg-jade/15 text-jade border border-jade/30'
            }`}
          >
            {solvedIds.length}/{XIANGQI_PUZZLES.length}
          </span>
        )}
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
        <span>{t('nav.openings')}</span>
        {!compact && (
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono leading-tight ${
              activeMode === 'openings'
                ? 'bg-ink/20 text-ink font-bold'
                : 'bg-brass/15 text-brass-light border border-brass/30'
            }`}
          >
            {masteredOpeningIds.length}/{XIANGQI_OPENINGS.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={goEndgames}
        aria-current={activeMode === 'endgames' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'endgames'
            ? 'bg-brass text-ink shadow-sm'
            : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/60'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          殘
        </span>
        <span>{t('nav.endgames')}</span>
        {!compact && (
          <span
            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono leading-tight ${
              activeMode === 'endgames'
                ? 'bg-ink/20 text-ink font-bold'
                : 'bg-cinnabar/20 text-cinnabar-bright border border-cinnabar/35'
            }`}
          >
            {clearedEndgameIds.length}/{XIANGQI_ENDGAMES.length}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={goSandbox}
        aria-current={activeMode === 'sandbox' ? 'page' : undefined}
        className={`${btnBase} ${
          activeMode === 'sandbox'
            ? 'bg-brass text-ink shadow-sm'
            : 'text-ivory-muted hover:text-ivory hover:bg-ink-hover/60'
        }`}
      >
        <span aria-hidden="true" className="font-brush text-sm leading-none">
          局
        </span>
        <span>{t('nav.sandbox')}</span>
      </button>
    </nav>
  );
};
