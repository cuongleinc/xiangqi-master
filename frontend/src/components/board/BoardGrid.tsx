import React from 'react';
import { useTranslation } from 'react-i18next';
import { colToX, rowToY } from './coords';

interface BoardGridProps {
  cellSize: number;
  padding: number;
  showCoordinates: boolean;
  flipped: boolean;
}

// Traditional Xiangqi star-point positions (Cannon + Soldier starting intersections)
const STAR_POINTS: readonly [number, number][] = [
  // Red side (rows 2 & 3)
  [2, 1], [2, 7],
  [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
  // Black side (rows 6 & 7)
  [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
  [7, 1], [7, 7],
];

export const BoardGrid: React.FC<BoardGridProps> = ({
  cellSize,
  padding,
  showCoordinates,
  flipped,
}) => {
  const { t } = useTranslation();
  const lines: React.ReactElement[] = [];
  const lineColor = '#4A3118';
  const palaceColor = '#6B4823';
  const riverColor = '#4E341A';

  const gridLeft = padding;
  const gridRight = padding + 8 * cellSize;
  const gridTop = padding;
  const gridBottom = padding + 9 * cellSize;

  // Outer perimeter double-weight border
  lines.push(
    <rect
      key="outer-frame"
      x={gridLeft}
      y={gridTop}
      width={8 * cellSize}
      height={9 * cellSize}
      fill="none"
      stroke={lineColor}
      strokeWidth={1.8}
    />,
  );

  // Inner horizontal lines (rows 1..8)
  for (let i = 1; i < 9; i++) {
    const y = padding + i * cellSize;
    lines.push(
      <line
        key={`h${i}`}
        x1={gridLeft}
        y1={y}
        x2={gridRight}
        y2={y}
        stroke={lineColor}
        strokeWidth={1}
      />,
    );
  }

  // Inner vertical lines (cols 1..7), split at the river
  for (let col = 1; col < 8; col++) {
    const x = padding + col * cellSize;
    lines.push(
      <line
        key={`v${col}t`}
        x1={x}
        y1={gridTop}
        x2={x}
        y2={padding + 4 * cellSize}
        stroke={lineColor}
        strokeWidth={1}
      />,
      <line
        key={`v${col}b`}
        x1={x}
        y1={padding + 5 * cellSize}
        x2={x}
        y2={gridBottom}
        stroke={lineColor}
        strokeWidth={1}
      />,
    );
  }

  // Palace diagonals
  const pLeft = padding + 3 * cellSize;
  const pRight = padding + 5 * cellSize;
  lines.push(
    <line key="pald1" x1={pLeft} y1={padding} x2={pRight} y2={padding + 2 * cellSize} stroke={palaceColor} strokeWidth={1.05} />,
    <line key="pald2" x1={pRight} y1={padding} x2={pLeft} y2={padding + 2 * cellSize} stroke={palaceColor} strokeWidth={1.05} />,
    <line key="pald3" x1={pLeft} y1={padding + 7 * cellSize} x2={pRight} y2={padding + 9 * cellSize} stroke={palaceColor} strokeWidth={1.05} />,
    <line key="pald4" x1={pRight} y1={padding + 7 * cellSize} x2={pLeft} y2={padding + 9 * cellSize} stroke={palaceColor} strokeWidth={1.05} />,
  );

  // Traditional Star-Point Crosshair L-brackets
  const gap = Math.max(2.5, cellSize * 0.08);
  const arm = Math.max(4, cellSize * 0.14);
  const starStroke = Math.max(1, cellSize * 0.018);

  for (const [r, c] of STAR_POINTS) {
    const cx = colToX(c, cellSize, padding, flipped);
    const cy = rowToY(r, cellSize, padding, flipped);
    // Determine screen edge clipping (screen col 0 has no left marks, screen col 8 has no right marks)
    const screenCol = flipped ? 8 - c : c;
    const drawLeft = screenCol > 0;
    const drawRight = screenCol < 8;

    const dirs: [number, number][] = [];
    if (drawLeft) dirs.push([-1, -1], [-1, 1]);
    if (drawRight) dirs.push([1, -1], [1, 1]);

    for (const [sx, sy] of dirs) {
      const gx = cx + sx * gap;
      const gy = cy + sy * gap;
      lines.push(
        <path
          key={`sp-${r}-${c}-${sx}-${sy}`}
          d={`M ${gx + sx * arm} ${gy} H ${gx} V ${gy + sy * arm}`}
          fill="none"
          stroke={lineColor}
          strokeWidth={starStroke}
          strokeLinecap="square"
          opacity={0.78}
        />,
      );
    }
  }

  // River calligraphy (楚河 漢界)
  const riverY = padding + 4.5 * cellSize;
  const riverFontSize = cellSize * 0.46;
  lines.push(
    <text
      key="river-left"
      x={padding + 1.85 * cellSize}
      y={riverY}
      fontSize={riverFontSize}
      fill={riverColor}
      opacity={0.82}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily="Ma Shan Zheng, Noto Serif SC, serif"
      letterSpacing={cellSize * 0.16}
      style={{ userSelect: 'none' }}
    >
      {t('board.river.chu')}
    </text>,
    <text
      key="river-right"
      x={padding + 6.15 * cellSize}
      y={riverY}
      fontSize={riverFontSize}
      fill={riverColor}
      opacity={0.82}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily="Ma Shan Zheng, Noto Serif SC, serif"
      letterSpacing={cellSize * 0.16}
      style={{ userSelect: 'none' }}
    >
      {t('board.river.han')}
    </text>,
  );

  // Coordinates routed through colToX / rowToY so flipping stays 100% accurate
  if (showCoordinates) {
    const labelSize = Math.max(9, Math.min(11, Math.round(cellSize * 0.18)));
    const labelColor = '#5C3E1E';
    const labelOpacity = 0.78;
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
    const edgeOffset = padding * 0.24;

    const colTopY = edgeOffset;
    const colBotY = gridBottom + padding * 0.76;
    for (let col = 0; col < 9; col++) {
      const x = colToX(col, cellSize, padding, flipped);
      lines.push(
        <text
          key={`ct${col}`}
          x={x}
          y={colTopY}
          fontSize={labelSize}
          fill={labelColor}
          opacity={labelOpacity}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Be Vietnam Pro, system-ui, sans-serif"
          fontWeight={600}
          style={{ userSelect: 'none' }}
        >
          {files[col]}
        </text>,
        <text
          key={`cb${col}`}
          x={x}
          y={colBotY}
          fontSize={labelSize}
          fill={labelColor}
          opacity={labelOpacity}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Be Vietnam Pro, system-ui, sans-serif"
          fontWeight={600}
          style={{ userSelect: 'none' }}
        >
          {files[col]}
        </text>,
      );
    }

    const rowLeftX = edgeOffset;
    const rowRightX = gridRight + padding * 0.76;
    for (let row = 0; row < 10; row++) {
      const y = rowToY(row, cellSize, padding, flipped);
      lines.push(
        <text
          key={`rl${row}`}
          x={rowLeftX}
          y={y}
          fontSize={labelSize}
          fill={labelColor}
          opacity={labelOpacity}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Be Vietnam Pro, system-ui, sans-serif"
          fontWeight={600}
          style={{ userSelect: 'none' }}
        >
          {row}
        </text>,
        <text
          key={`rr${row}`}
          x={rowRightX}
          y={y}
          fontSize={labelSize}
          fill={labelColor}
          opacity={labelOpacity}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Be Vietnam Pro, system-ui, sans-serif"
          fontWeight={600}
          style={{ userSelect: 'none' }}
        >
          {row}
        </text>,
      );
    }
  }

  return <g>{lines}</g>;
};
