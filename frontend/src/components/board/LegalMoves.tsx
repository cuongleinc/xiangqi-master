import React from 'react';
import { getPiece } from '@repo/xiangqi-core';
import { colToX, rowToY } from './coords';

interface LegalMovesProps {
  legalMoves: [number, number][];
  board: Uint8Array;
  cellSize: number;
  padding: number;
  flipped: boolean;
}

export const LegalMoves: React.FC<LegalMovesProps> = ({
  legalMoves,
  board,
  cellSize,
  padding,
  flipped,
}) => {
  const r = cellSize * 0.15;

  return (
    <g style={{ pointerEvents: 'none' }}>
      {legalMoves.map(([row, col]) => {
        const cx = colToX(col, cellSize, padding, flipped);
        const cy = rowToY(row, cellSize, padding, flipped);
        const piece = getPiece(board, row * 9 + col);

        if (piece !== 0) {
          return (
            <g key={`m-${row}-${col}`}>
              <circle
                cx={cx}
                cy={cy}
                r={cellSize * 0.455}
                fill="none"
                stroke="#C83E37"
                strokeWidth={Math.max(2, cellSize * 0.05)}
                opacity={0.92}
              />
              <circle
                cx={cx}
                cy={cy}
                r={cellSize * 0.455}
                fill="none"
                stroke="#ECD095"
                strokeWidth={Math.max(1, cellSize * 0.02)}
                strokeDasharray={`${cellSize * 0.14} ${cellSize * 0.1}`}
                opacity={0.9}
              />
            </g>
          );
        }

        return (
          <g key={`m-${row}-${col}`}>
            <circle
              cx={cx}
              cy={cy}
              r={r + cellSize * 0.025}
              fill="rgba(14, 13, 11, 0.25)"
            />
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="#4E9F76"
              stroke="rgba(250, 240, 218, 0.85)"
              strokeWidth={Math.max(1, cellSize * 0.022)}
            />
          </g>
        );
      })}
    </g>
  );
};
