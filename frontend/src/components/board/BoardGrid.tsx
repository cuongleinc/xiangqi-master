import React from 'react';
import { useTranslation } from 'react-i18next';
import { colToX, rowToY } from './coords';
import type { BoardThemeConfig } from '../../data/themes';

interface BoardGridProps {
  cellSize: number;
  padding: number;
  showCoordinates: boolean;
  flipped: boolean;
  theme: BoardThemeConfig;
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

const ZH_FILE_NUMERALS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'] as const;

export const BoardGrid: React.FC<BoardGridProps> = ({
  cellSize,
  padding,
  showCoordinates,
  flipped,
  theme,
}) => {
  const { t, i18n } = useTranslation();
  const lines: React.ReactElement[] = [];
  const lineColor = theme.lineColor;
  const palaceColor = theme.palaceColor;
  const riverColor = theme.riverColor;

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

  // Standard Xiangqi file numbers (1-9 from each side's right to left)
  if (showCoordinates) {
    const labelSize = Math.max(10, Math.min(12, Math.round(cellSize * 0.2)));
    const isZh = i18n.language.startsWith('zh');
    const edgeOffset = padding * 0.24;

    const colTopY = edgeOffset;
    const colBotY = gridBottom + padding * 0.76;
    const redEdgeY = flipped ? colTopY : colBotY;
    const blackEdgeY = flipped ? colBotY : colTopY;

    for (let col = 0; col < 9; col++) {
      const x = colToX(col, cellSize, padding, flipped);
      const redNum = 9 - col;
      const blackNum = col + 1;
      const redLabel = isZh ? (ZH_FILE_NUMERALS[redNum] ?? String(redNum)) : String(redNum);
      const blackLabel = String(blackNum);

      lines.push(
        <text
          key={`red-file-${col}`}
          x={x}
          y={redEdgeY}
          fontSize={labelSize}
          fill={theme.redCoordColor}
          opacity={0.85}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Be Vietnam Pro, Noto Serif SC, system-ui, sans-serif"
          fontWeight={700}
          style={{ userSelect: 'none' }}
        >
          {redLabel}
        </text>,
        <text
          key={`black-file-${col}`}
          x={x}
          y={blackEdgeY}
          fontSize={labelSize}
          fill={theme.blackCoordColor}
          opacity={0.78}
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily="Be Vietnam Pro, system-ui, sans-serif"
          fontWeight={700}
          style={{ userSelect: 'none' }}
        >
          {blackLabel}
        </text>,
      );
    }
  }

  return <g>{lines}</g>;
};
