import React from 'react';
import { useGameStore } from '../../stores/game.store';

export const StatusBar: React.FC = () => {
  const error = useGameStore((s) => s.error);
  const setError = useGameStore((s) => s.setError);

  if (!error) return null;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 px-4 py-2 rounded-xl bg-cinnabar-deep/95 border border-cinnabar-bright/60 text-ivory text-xs shadow-xl">
      <span>{error}</span>
      <button
        onClick={() => setError(null)}
        className="text-ivory/80 hover:text-ivory font-bold"
      >
        ✕
      </button>
    </div>
  );
};
