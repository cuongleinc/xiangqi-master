import React, { useState } from 'react';
import { getPieceInfo } from '@repo/xiangqi-core';
import { Color, PIECE_CHARS } from '@repo/shared';
import { colToX, rowToY } from './coords';
import type { PieceThemeConfig } from '../../data/themes';

interface PieceProps {
  pieceCode: number;
  pieceId: string;
  row: number;
  col: number;
  cellSize: number;
  padding: number;
  flipped: boolean;
  isSelected: boolean;
  canInteract: boolean;
  rotate180?: boolean;
  pieceTheme: PieceThemeConfig;
}

const MOVE_EASING = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
const HOVER_EASING = 'transform 0.14s ease-out';

export const Piece: React.FC<PieceProps> = ({
  pieceCode,
  pieceId,
  row,
  col,
  cellSize,
  padding,
  flipped,
  isSelected,
  canInteract,
  rotate180 = false,
  pieceTheme,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const info = getPieceInfo(pieceCode);
  if (!info) return null;

  const isRed = info.color === Color.RED;
  const char = PIECE_CHARS[info.color]?.[info.type] || '?';

  const radius = cellSize * 0.43;
  const cx = colToX(col, cellSize, padding, flipped);
  const cy = rowToY(row, cellSize, padding, flipped);
  const fontSize = cellSize * 0.49;

  const gradId = `piece-grad-${pieceId}`;
  const shadowId = `piece-shadow-${pieceId}`;

  const sideStyle = isRed ? pieceTheme.red : pieceTheme.black;
  const {
    gradTop,
    gradMid,
    gradEdge,
    baseRim,
    rimStroke,
    specularStroke,
    engravedRing,
    charFill,
    selectionHaloFill,
    selectionHaloStroke,
    shadowColor,
  } = sideStyle;

  const scale = isSelected ? 1.07 : isHovered && canInteract ? 1.04 : 1;

  return (
    <g
      style={{
        transition: MOVE_EASING,
        cursor: canInteract ? 'pointer' : 'default',
        pointerEvents: 'none',
      }}
      transform={`translate(${cx}, ${cy})`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={gradTop} />
          <stop offset="62%" stopColor={gradMid} />
          <stop offset="100%" stopColor={gradEdge} />
        </radialGradient>

        <filter id={shadowId} x="-35%" y="-25%" width="175%" height="185%">
          <feDropShadow
            dx={1.2}
            dy={isSelected ? 5 : 2.8}
            stdDeviation={isSelected ? 3.5 : 2.1}
            floodColor={shadowColor}
          />
        </filter>
      </defs>

      <g
        style={{ transition: HOVER_EASING, transformOrigin: '0px 0px' }}
        transform={`scale(${scale})`}
      >
        {/* Selection halo */}
        {isSelected && (
          <circle
            cx={0}
            cy={0}
            r={radius + cellSize * 0.06}
            fill={selectionHaloFill}
            stroke={selectionHaloStroke}
            strokeWidth={Math.max(2, cellSize * 0.04)}
          />
        )}

        {/* Carved wooden disc */}
        <g filter={`url(#${shadowId})`}>
          {/* Base thickness rim */}
          <circle
            cx={0}
            cy={cellSize * 0.025}
            r={radius}
            fill={baseRim}
          />
          {/* Top face */}
          <circle
            cx={0}
            cy={0}
            r={radius}
            fill={`url(#${gradId})`}
            stroke={rimStroke}
            strokeWidth={Math.max(1, cellSize * 0.022)}
          />
          {/* Subtle top specular bevel */}
          <circle
            cx={0}
            cy={0}
            r={radius * 0.91}
            fill="none"
            stroke={specularStroke}
            strokeWidth={Math.max(0.8, cellSize * 0.015)}
          />
          {/* Concentric engraved ink ring */}
          <circle
            cx={0}
            cy={0}
            r={radius * 0.8}
            fill="none"
            stroke={engravedRing}
            strokeWidth={Math.max(1.1, cellSize * 0.024)}
            opacity={0.78}
          />
        </g>

        {/* Calligraphy piece glyph */}
        <text
          x={0}
          y={cellSize * 0.015}
          fontSize={fontSize}
          fill={charFill}
          textAnchor="middle"
          dominantBaseline="central"
          fontWeight={700}
          fontFamily="Ma Shan Zheng, Noto Serif SC, serif"
          transform={rotate180 ? 'rotate(180)' : undefined}
          style={{ userSelect: 'none' }}
        >
          {char}
        </text>
      </g>
    </g>
  );
};
