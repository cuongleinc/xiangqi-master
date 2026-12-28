import React, { useEffect } from 'react';
import { useBattlefield3dStore } from '../../stores/battlefield3d.store';
import { BattlefieldStage3D } from './BattlefieldStage3D';
import { BattlefieldHud } from './BattlefieldHud';

interface Battlefield3DPageProps {
  onExitTo2d: () => void;
}

const Battlefield3DPage: React.FC<Battlefield3DPageProps> = ({ onExitTo2d }) => {
  const initMatch = useBattlefield3dStore((s) => s.initMatch);
  const cleanup = useBattlefield3dStore((s) => s.cleanup);

  useEffect(() => {
    initMatch();
    return () => {
      cleanup();
    };
  }, [initMatch, cleanup]);

  return (
    <div
      className="relative h-[100dvh] w-full overflow-hidden text-ivory"
      style={{
        backgroundColor: '#1E160F',
        backgroundImage:
          'radial-gradient(ellipse 90% 70% at 50% 48%, rgba(201, 164, 110, 0.22) 0%, rgba(36, 26, 17, 0.92) 72%, #120D08 100%)',
      }}
    >
      <div className="absolute inset-0 pt-16 pb-12 px-2 sm:px-14">
        <BattlefieldStage3D />
      </div>
      <BattlefieldHud onExitTo2d={onExitTo2d} />
    </div>
  );
};

export default Battlefield3DPage;
