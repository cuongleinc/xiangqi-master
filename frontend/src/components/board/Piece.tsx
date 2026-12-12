import React, { useState } from 'react';
import { getPieceInfo } from '@repo/xiangqi-core';
import { Color, PIECE_CHARS } from '@repo/shared';
import { colToX, rowToY } from './coords';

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

  // Tournament Boxwood / Ivory carved discs — crystal clear contrast on warm sandalwood board
  const gradTop = isRed ? '#FDF5E4' : '#F4EAD2';
  const gradMid = isRed ? '#EAD6AC' : '#DFC99B';
  const gradEdge = isRed ? '#C6A76F' : '#B99862';

  const rimStroke = isRed ? '#8A5226' : '#5F492C';
  const engravedRing = isRed ? '#B92020' : '#1E242B';
  const charFill = isRed ? '#B91C1C' : '#181C22';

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
            floodColor="rgba(16, 10, 4, 0.52)"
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
            fill="rgba(236, 208, 149, 0.25)"
            stroke="#ECD095"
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
            fill={isRed ? '#8B693B' : '#735731'}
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
            stroke="rgba(255, 252, 240, 0.55)"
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
