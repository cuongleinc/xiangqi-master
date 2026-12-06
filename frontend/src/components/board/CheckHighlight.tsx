import React from 'react';
import { parseFen, findKing, isInCheck } from '@repo/xiangqi-core';
import { colToX, rowToY } from './coords';

interface CheckHighlightProps {
  fen: string | null;
  cellSize: number;
  padding: number;
  flipped: boolean;
}

export const CheckHighlight: React.FC<CheckHighlightProps> = ({
  fen,
  cellSize,
  padding,
  flipped,
}) => {
  if (!fen) return null;

  let parsed;
  try {
    parsed = parseFen(fen);
  } catch {
    return null;
  }

  const turn = parsed.turn;
  if (!isInCheck(parsed.board, turn)) return null;

  const kingPos = findKing(parsed.board, turn);
  if (kingPos === null) return null;

  const row = Math.floor(kingPos / 9);
  const col = kingPos % 9;
  const cx = colToX(col, cellSize, padding, flipped);
  const cy = rowToY(row, cellSize, padding, flipped);

  return (
    <g style={{ pointerEvents: 'none' }}>
      <circle
        cx={cx}
        cy={cy}
        r={cellSize * 0.54}
        fill="rgba(224, 82, 72, 0.25)"
        stroke="#E05248"
        strokeWidth={Math.max(2, cellSize * 0.05)}
      >
        <animate attributeName="opacity" values="0.95;0.35;0.95" dur="0.75s" repeatCount="indefinite" />
      </circle>
    </g>
  );
};
