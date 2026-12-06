import React from 'react';
import { colToX, rowToY } from './coords';

interface HintHighlightProps {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  cellSize: number;
  padding: number;
  flipped: boolean;
}

export const HintHighlight: React.FC<HintHighlightProps> = ({
  fromRow,
  fromCol,
  toRow,
  toCol,
  cellSize,
  padding,
  flipped,
}) => {
  const fromCx = colToX(fromCol, cellSize, padding, flipped);
  const fromCy = rowToY(fromRow, cellSize, padding, flipped);
  const toCx = colToX(toCol, cellSize, padding, flipped);
  const toCy = rowToY(toRow, cellSize, padding, flipped);

  const angle = Math.atan2(toCy - fromCy, toCx - fromCx);
  const arrowLen = cellSize * 0.28;
  const tipInset = cellSize * 0.22;
  const tipX = toCx - tipInset * Math.cos(angle);
  const tipY = toCy - tipInset * Math.sin(angle);
  const leftX = tipX - arrowLen * Math.cos(angle - 0.52);
  const leftY = tipY - arrowLen * Math.sin(angle - 0.52);
  const rightX = tipX - arrowLen * Math.cos(angle + 0.52);
  const rightY = tipY - arrowLen * Math.sin(angle + 0.52);

  const shaftStartX = fromCx + cellSize * 0.16 * Math.cos(angle);
  const shaftStartY = fromCy + cellSize * 0.16 * Math.sin(angle);
  const shaftEndX = tipX - arrowLen * 0.65 * Math.cos(angle);
  const shaftEndY = tipY - arrowLen * 0.65 * Math.sin(angle);

  return (
    <g style={{ pointerEvents: 'none' }}>
      <circle
        cx={fromCx}
        cy={fromCy}
        r={cellSize * 0.45}
        fill="rgba(78, 159, 118, 0.22)"
        stroke="#4E9F76"
        strokeWidth={cellSize * 0.04}
      >
        <animate attributeName="opacity" values="0.95;0.45;0.95" dur="1.1s" repeatCount="indefinite" />
      </circle>

      <circle
        cx={toCx}
        cy={toCy}
        r={cellSize * 0.46}
        fill="rgba(78, 159, 118, 0.28)"
        stroke="#6CD19B"
        strokeWidth={cellSize * 0.045}
      >
        <animate attributeName="opacity" values="1;0.5;1" dur="1.1s" repeatCount="indefinite" />
      </circle>

      <line
        x1={shaftStartX}
        y1={shaftStartY}
        x2={shaftEndX}
        y2={shaftEndY}
        stroke="#4E9F76"
        strokeWidth={cellSize * 0.095}
        strokeLinecap="round"
        opacity={0.85}
      />

      <polygon
        points={`${tipX},${tipY} ${leftX},${leftY} ${rightX},${rightY}`}
        fill="#6CD19B"
        opacity={0.95}
      />
    </g>
  );
};
