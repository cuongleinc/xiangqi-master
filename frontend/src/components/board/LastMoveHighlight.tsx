import React from 'react';
import { colToX, rowToY } from './coords';

interface LastMoveHighlightProps {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  cellSize: number;
  padding: number;
  flipped: boolean;
}

export const LastMoveHighlight: React.FC<LastMoveHighlightProps> = ({
  fromRow,
  fromCol,
  toRow,
  toCol,
  cellSize,
  padding,
  flipped,
}) => {
  const cxFrom = colToX(fromCol, cellSize, padding, flipped);
  const cyFrom = rowToY(fromRow, cellSize, padding, flipped);
  const cxTo = colToX(toCol, cellSize, padding, flipped);
  const cyTo = rowToY(toRow, cellSize, padding, flipped);

  const half = cellSize * 0.44;
  const corner = cellSize * 0.16;
  const strokeW = Math.max(1.5, cellSize * 0.032);

  const renderBrackets = (cx: number, cy: number, color: string) => (
    <g stroke={color} strokeWidth={strokeW} fill="none" strokeLinecap="round">
      <path d={`M ${cx - half} ${cy - half + corner} V ${cy - half} H ${cx - half + corner}`} />
      <path d={`M ${cx + half - corner} ${cy - half} H ${cx + half} V ${cy - half + corner}`} />
      <path d={`M ${cx - half} ${cy + half - corner} V ${cy + half} H ${cx - half + corner}`} />
      <path d={`M ${cx + half - corner} ${cy + half} H ${cx + half} V ${cy + half - corner}`} />
    </g>
  );

  return (
    <g style={{ pointerEvents: 'none' }}>
      {/* Subtle origin marker */}
      <circle
        cx={cxFrom}
        cy={cyFrom}
        r={cellSize * 0.12}
        fill="rgba(78, 159, 118, 0.55)"
      />
      {renderBrackets(cxFrom, cyFrom, 'rgba(78, 159, 118, 0.72)')}

      {/* Destination glow behind piece */}
      <circle
        cx={cxTo}
        cy={cyTo}
        r={cellSize * 0.47}
        fill="rgba(212, 175, 106, 0.34)"
      />
      {renderBrackets(cxTo, cyTo, 'rgba(180, 128, 36, 0.85)')}
    </g>
  );
};
