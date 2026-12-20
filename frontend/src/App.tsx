import React, { useEffect, useState } from 'react';
import { useGameStore } from './stores/game.store';
import { useUiStore } from './stores/ui.store';
import { usePuzzleStore } from './stores/puzzle.store';
import { useOpeningStore } from './stores/opening.store';
import { useLocalPvpStore } from './stores/local-pvp.store';
import { useEndgameStore } from './stores/endgame.store';
import { useReviewStore } from './stores/review.store';
import { useSandboxStore } from './stores/sandbox.store';
import { useSettingsStore } from './stores/settings.store';
import { parseSharedFenFromUrl } from './lib/fen-validator';
import { Header } from './components/layout/Header';
import { GameLayout } from './components/layout/GameLayout';
import { PuzzleArena } from './components/puzzle/PuzzleArena';
import { OpeningArena } from './components/opening/OpeningArena';
import { LocalPvpArena } from './components/pvp/LocalPvpArena';
import { EndgameArena } from './components/endgame/EndgameArena';
import { GameReviewArena } from './components/review/GameReviewArena';
import { SandboxArena } from './components/sandbox/SandboxArena';
import { NewGameDialog } from './components/game/NewGameDialog';
import { GameOverDialog } from './components/game/GameOverDialog';
import { AboutDialog } from './components/layout/AboutDialog';
import { ConfirmDialog } from './components/layout/ConfirmDialog';
import { BackgroundMusic } from './components/layout/BackgroundMusic';

const App: React.FC = () => {
  const gameId = useGameStore((s) => s.gameId);
  const status = useGameStore((s) => s.status);
  const moveCount = useGameStore((s) => s.moveCount);
  const activeDialog = useUiStore((s) => s.activeDialog);
  const isPuzzleOpen = usePuzzleStore((s) => s.isOpen);
  const isOpeningOpen = useOpeningStore((s) => s.isOpen);
  const isLocalPvpOpen = useLocalPvpStore((s) => s.isOpen);
  const isEndgameOpen = useEndgameStore((s) => s.isOpen);
  const isReviewOpen = useReviewStore((s) => s.isOpen);
  const isSandboxOpen = useSandboxStore((s) => s.isOpen);
  const atmosphere = useSettingsStore((s) => s.atmosphere);
  const [dismissedGameOverId, setDismissedGameOverId] = useState<string | null>(null);

  // Hydrate shared ?fen= link directly into the Board Editor / Multi-PV Studio
  useEffect(() => {
    const sharedFen = parseSharedFenFromUrl(window.location.search);
    if (sharedFen) {
      useSandboxStore.getState().openSandbox(sharedFen, 'analyze');
    }
  }, []);

  // Apply global stage atmosphere preset
  useEffect(() => {
    document.documentElement.dataset.atmosphere = atmosphere;
  }, [atmosphere]);

  // Reset dismissed state whenever a new game starts
  useEffect(() => {
    setDismissedGameOverId(null);
  }, [gameId]);

  useEffect(() => {
    if (!gameId || status !== 'playing' || moveCount === 0) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [gameId, status, moveCount]);

  if (isReviewOpen) {
    return (
      <>
        <BackgroundMusic screen="main" />
        <GameReviewArena />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  if (isSandboxOpen) {
    return (
      <>
        <BackgroundMusic screen="main" />
        <SandboxArena />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  if (isPuzzleOpen) {
    return (
      <>
        <BackgroundMusic screen="main" />
        <PuzzleArena />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  if (isOpeningOpen) {
    return (
      <>
        <BackgroundMusic screen="main" />
        <OpeningArena />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  if (isLocalPvpOpen) {
    return (
      <>
        <BackgroundMusic screen="main" />
        <LocalPvpArena />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  if (isEndgameOpen) {
    return (
      <>
        <BackgroundMusic screen="main" />
        <EndgameArena />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  if (!gameId) {
    return (
      <>
        <BackgroundMusic screen="welcome" />
        <NewGameDialog isInitial />
        {activeDialog === 'about' && <AboutDialog />}
        <ConfirmDialog />
      </>
    );
  }

  const showGameOver = status !== 'playing' && dismissedGameOverId !== gameId;

  return (
    <div className="min-h-[100dvh] bg-ink text-ivory">
      <BackgroundMusic screen="main" />
      <Header />
      <GameLayout />
      {showGameOver && (
        <GameOverDialog onDismiss={() => setDismissedGameOverId(gameId)} />
      )}
      {activeDialog === 'about' && <AboutDialog />}
      {activeDialog === 'newGame' && <NewGameDialog />}
      <ConfirmDialog />
    </div>
  );
};

export default App;
