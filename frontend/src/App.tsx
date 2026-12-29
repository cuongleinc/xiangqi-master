import React, { Suspense, useEffect, useState } from 'react';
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

const Battlefield3DPage = React.lazy(
  () => import('./components/battlefield3d/Battlefield3DPage'),
);

function is3dLabUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.pathname === '/3d' ||
    new URLSearchParams(window.location.search).get('view') === '3d'
  );
}

const App: React.FC = () => {
  const [is3dRoute, setIs3dRoute] = useState<boolean>(is3dLabUrl);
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

  // Sync standalone /3d Battlefield route with browser history and internal navigation events
  useEffect(() => {
    const syncRoute = () => setIs3dRoute(is3dLabUrl());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('xiangqi:navigate', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('xiangqi:navigate', syncRoute);
    };
  }, []);

  // Hydrate shared ?fen= link directly into the Board Editor / Multi-PV Studio
  useEffect(() => {
    if (is3dLabUrl()) return;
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

  const handleExit3d = () => {
    useGameStore.getState().returnToLobby();
    useUiStore.getState().closeModeModal();
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new Event('xiangqi:navigate'));
  };

  if (is3dRoute) {
    return (
      <Suspense
        fallback={
          <div className="h-[100dvh] w-full flex items-center justify-center bg-[#1A140E] text-brass-light font-display text-xl">
            Đang tải Sa Bàn 3D…
          </div>
        }
      >
        <BackgroundMusic screen="main" />
        <Battlefield3DPage onExitTo2d={handleExit3d} />
      </Suspense>
    );
  }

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
