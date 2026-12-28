import React from 'react';
import { PieceArt } from './PieceArt';
import type { UnitSkillKind } from './types';

interface PieceFigurine3DProps {
  pieceCode: number;
  spriteUrl?: string;
  xPx: number;
  yPx: number;
  cellSize: number;
  pitchDeg: number;
  zIndex: number;
  isSelected: boolean;
  isChecked: boolean;
  isLastMove: boolean;
  isInteractive: boolean;
  combatRole?: 'attacker' | 'defender' | null;
  combatSkill?: UnitSkillKind | null;
  combatVector?: { dx: number; dy: number } | null;
}

const PIECE_CHARS: Record<number, string> = {
  1: '帥',
  2: '仕',
  3: '相',
  4: '傌',
  5: '俥',
  6: '炮',
  7: '兵',
  8: '將',
  9: '士',
  10: '象',
  11: '馬',
  12: '車',
  13: '砲',
  14: '卒',
};

function attackerClassForSkill(skill?: UnitSkillKind | null): string {
  switch (skill) {
    case 'soldier':
      return 'b3d-atk-thrust';
    case 'advisor':
      return 'b3d-atk-slash';
    case 'horse':
      return 'b3d-atk-leap';
    case 'chariot':
      return 'b3d-atk-ram';
    case 'elephant':
      return 'b3d-atk-stomp';
    case 'cannon':
      return 'b3d-atk-recoil';
    case 'king':
      return 'b3d-atk-king';
    default:
      return 'b3d-atk-slash';
  }
}

export const PieceFigurine3D: React.FC<PieceFigurine3DProps> = ({
  pieceCode,
  spriteUrl,
  xPx,
  yPx,
  cellSize,
  pitchDeg,
  zIndex,
  isSelected,
  isChecked,
  isLastMove,
  isInteractive,
  combatRole = null,
  combatSkill = null,
  combatVector = null,
}) => {
  const isRed = pieceCode >= 1 && pieceCode <= 7;
  const isKing = pieceCode === 1 || pieceCode === 8;
  const unitType = isRed ? pieceCode : pieceCode - 7;
  const char = PIECE_CHARS[pieceCode] || '';

  const discSize = Math.max(24, Math.round(cellSize * 0.56));
  const sizeScale = isKing
    ? 1.38
    : unitType === 3
      ? 1.3
      : unitType === 5
        ? 1.26
        : unitType === 4
          ? 1.22
          : unitType === 6
            ? 1.18
            : 1.14;
  const spriteSize = Math.max(40, Math.round(cellSize * sizeScale));

  const counterPitch = -(pitchDeg * 0.92);
  const liftPx = isSelected ? 14 : 0;

  const rimColor = isRed ? '#A61C1C' : '#1B3F8B';
  const textColor = isRed ? '#9E1414' : '#143375';
  const discBackground = isKing
    ? 'radial-gradient(circle at 32% 28%, #FFF0A6 0%, #F5C542 52%, #C98614 100%)'
    : 'radial-gradient(circle at 34% 28%, #FFFDF8 0%, #F6ECD6 65%, #E3D3B3 100%)';

  const combatAnimClass =
    combatRole === 'defender'
      ? combatSkill === 'cannon'
        ? 'b3d-def-cannon-eliminate'
        : 'b3d-def-eliminate'
      : combatRole === 'attacker'
        ? attackerClassForSkill(combatSkill)
        : '';

  const vx = combatVector?.dx ?? 0;
  const vy = combatVector?.dy ?? -1;
  const animCssVars = {
    '--atk-x': `${Math.round(vx * 18)}px`,
    '--atk-y': `${Math.round(vy * 14)}px`,
    '--kb-x': `${Math.round(vx * 26)}px`,
    '--kb-y': `${Math.round(vy * 16)}px`,
  } as React.CSSProperties;

  return (
    <div
      className="pointer-events-none select-none"
      style={{
        position: 'absolute',
        left: `${xPx}px`,
        top: `${yPx}px`,
        zIndex:
          combatRole === 'attacker'
            ? 460
            : combatRole === 'defender'
              ? 440
              : isSelected
                ? 420
                : zIndex,
        transform: `translate(-50%, -86%) translateZ(${isSelected ? 22 : 10}px)`,
        transformStyle: 'preserve-3d',
        transition:
          'left 320ms cubic-bezier(0.22, 1, 0.36, 1), top 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms ease-out',
      }}
    >
      {/* Counter-tilt wrapper (keeps upright angle intact while inner combat wrapper animates!) */}
      <div
        style={{
          transformOrigin: '50% 94%',
          transform: `translateY(${-liftPx}px) rotateX(${counterPitch}deg) scale(${isSelected ? 1.09 : 1})`,
          transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          className={`relative flex flex-col items-center justify-end ${combatAnimClass}`}
          style={animCssVars}
        >
          {/* Sculpted AAA 3D Miniature Figurine */}
          <div
            className="relative z-10 flex items-end justify-center"
            style={{
              marginBottom: `${-Math.round(discSize * 0.44)}px`,
            }}
          >
            {spriteUrl ? (
              <img
                src={spriteUrl}
                alt=""
                draggable={false}
                style={{
                  width: `${spriteSize}px`,
                  height: `${spriteSize}px`,
                  objectFit: 'contain',
                  objectPosition: 'center bottom',
                  filter: isSelected
                    ? 'drop-shadow(0 0 8px rgba(255, 225, 125, 0.85)) drop-shadow(2px 6px 6px rgba(24, 16, 8, 0.65))'
                    : 'drop-shadow(2px 5px 5px rgba(24, 16, 8, 0.62))',
                }}
              />
            ) : (
              <PieceArt unitType={unitType} isRed={isRed} size={Math.round(cellSize * 0.84)} />
            )}
          </div>

          {/* High-Contrast Xiangqi Character Medallion Disc */}
          <div
            className="relative z-20 rounded-full flex items-center justify-center font-brush font-bold"
            style={{
              width: `${discSize}px`,
              height: `${discSize}px`,
              background: discBackground,
              border: `${Math.max(2.5, Math.round(discSize * 0.085))}px solid ${rimColor}`,
              boxShadow: isChecked
                ? '0 0 0 3px rgba(239, 68, 68, 0.95), 0 0 22px rgba(239, 68, 68, 0.95), 0 5px 10px rgba(0, 0, 0, 0.65)'
                : isSelected
                  ? '0 0 0 3px #FFE17D, 0 0 20px rgba(255, 225, 125, 0.9), 0 8px 16px rgba(0, 0, 0, 0.65)'
                  : isLastMove
                    ? '0 0 0 2px rgba(255, 225, 125, 0.88), 0 5px 10px rgba(0, 0, 0, 0.58)'
                    : 'inset 0 2px 3px rgba(255, 255, 255, 0.82), inset 0 -2px 4px rgba(0, 0, 0, 0.2), 0 4px 9px rgba(0, 0, 0, 0.62)',
              color: isKing ? (isRed ? '#7F0F0F' : '#0E2457') : textColor,
              fontSize: `${Math.round(discSize * 0.64)}px`,
              lineHeight: 1,
              cursor: isInteractive ? 'pointer' : 'default',
            }}
          >
            <span
              className="pointer-events-none absolute inset-[2px] rounded-full"
              style={{
                border: `1px solid ${isKing ? 'rgba(126, 87, 24, 0.55)' : 'rgba(110, 90, 62, 0.35)'}`,
              }}
            />
            <span className="relative z-10 -mt-[1px]">{char}</span>

            {/* Crisp Defeat Slash Mark when defender is eliminated */}
            {combatRole === 'defender' && (
              <span
                className="b3d-defeat-mark pointer-events-none absolute inset-0 rounded-full flex items-center justify-center font-sans font-black text-red-600"
                style={{
                  fontSize: `${Math.round(discSize * 0.9)}px`,
                  textShadow: '0 0 6px #FFFFFF, 0 0 10px #EF4444',
                }}
              >
                ✕
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
