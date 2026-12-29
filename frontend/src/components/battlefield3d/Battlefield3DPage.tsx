import React, { useEffect } from 'react';
import { useBattlefield3dStore } from '../../stores/battlefield3d.store';
import { useSettingsStore } from '../../stores/settings.store';
import { BattlefieldScene3D } from './BattlefieldScene3D';
import { BattlefieldHud } from './BattlefieldHud';

interface Battlefield3DPageProps {
  onExitTo2d: () => void;
}

const Battlefield3DPage: React.FC<Battlefield3DPageProps> = ({ onExitTo2d }) => {
  const initMatch = useBattlefield3dStore((s) => s.initMatch);
  const cleanup = useBattlefield3dStore((s) => s.cleanup);

  useEffect(() => {
    const { difficulty, playerColor } = useSettingsStore.getState();
    initMatch(difficulty, playerColor);
    return () => {
      cleanup();
    };
  }, [initMatch, cleanup]);

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden text-ivory"
      style={{ backgroundColor: '#1E160F' }}
    >
      <div className="absolute inset-0">
        <BattlefieldScene3D />
      </div>
      <BattlefieldHud onExitTo2d={onExitTo2d} />
    </div>
  );
};

export default Battlefield3DPage;
