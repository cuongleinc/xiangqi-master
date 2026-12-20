import React from 'react';
import { colToX, rowToY } from './coords';

export type ArrowVariant = 'hint' | 'pv1' | 'pv2' | 'pv3';

interface HintHighlightProps {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  cellSize: number;
  padding: number;
  flipped: boolean;
  variant?: ArrowVariant;
  label?: string;
  highlighted?: boolean;
}

const VARIANT_PALETTE: Record<
  ArrowVariant,
  {
    stroke: string;
    tip: string;
    fillFrom: string;
    fillTo: string;
    badgeBg: string;
    badgeText: string;
    baseOpacity: number;
    widthScale: number;
  }
> = {
  hint: {
    stroke: '#4E9F76',
    tip: '#6CD19B',
    fillFrom: 'rgba(78, 159, 118, 0.22)',
    fillTo: 'rgba(78, 159, 118, 0.28)',
    badgeBg: '#4E9F76',
    badgeText: '#0E0D0B',
    baseOpacity: 0.92,
    widthScale: 0.095,
  },
  pv1: {
    stroke: '#4E9F76',
    tip: '#6CD19B',
    fillFrom: 'rgba(78, 159, 118, 0.20)',
    fillTo: 'rgba(78, 159, 118, 0.26)',
    badgeBg: '#3D8C65',
    badgeText: '#F8F5EE',
    baseOpacity: 0.9,
    widthScale: 0.1,
  },
  pv2: {
    stroke: '#C99D4A',
    tip: '#F0D59B',
    fillFrom: 'rgba(201, 157, 74, 0.14)',
    fillTo: 'rgba(201, 157, 74, 0.18)',
    badgeBg: '#9E7B3B',
    badgeText: '#F8F5EE',
    baseOpacity: 0.72,
    widthScale: 0.08,
  },
  pv3: {
    stroke: '#94A3B8',
    tip: '#CBD5E1',
    fillFrom: 'rgba(148, 163, 184, 0.12)',
    fillTo: 'rgba(148, 163, 184, 0.16)',
    badgeBg: '#475569',
    badgeText: '#F8FAFC',
    baseOpacity: 0.62,
    widthScale: 0.072,
  },
};

export const HintHighlight: React.FC<HintHighlightProps> = ({
  fromRow,
  fromCol,
  toRow,
  toCol,
  cellSize,
  padding,
  flipped,
  variant = 'hint',
  label,
  highlighted = false,
}) => {
  const pal = VARIANT_PALETTE[variant];
  const isHint = variant === 'hint';
  const opacity = highlighted ? 1 : pal.baseOpacity;

  const fromCx = colToX(fromCol, cellSize, padding, flipped);
  const fromCy = rowToY(fromRow, cellSize, padding, flipped);
  const toCx = colToX(toCol, cellSize, padding, flipped);
  const toCy = rowToY(toRow, cellSize, padding, flipped);

  const angle = Math.atan2(toCy - fromCy, toCx - fromCx);
  const arrowLen = cellSize * (highlighted ? 0.31 : 0.27);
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

  const badgeX = (shaftStartX + shaftEndX) * 0.5;
  const badgeY = (shaftStartY + shaftEndY) * 0.5;
  const badgeR = Math.max(8, cellSize * 0.175);

  return (
    <g style={{ pointerEvents: 'none' }} opacity={opacity}>
      {(isHint || highlighted) && (
        <>
          <circle
            cx={fromCx}
            cy={fromCy}
            r={cellSize * 0.45}
            fill={pal.fillFrom}
            stroke={pal.stroke}
            strokeWidth={cellSize * 0.04}
          >
            {isHint && (
              <animate attributeName="opacity" values="0.95;0.45;0.95" dur="1.1s" repeatCount="indefinite" />
            )}
          </circle>

          <circle
            cx={toCx}
            cy={toCy}
            r={cellSize * 0.46}
            fill={pal.fillTo}
            stroke={pal.tip}
            strokeWidth={cellSize * 0.045}
          >
            {isHint && (
              <animate attributeName="opacity" values="1;0.5;1" dur="1.1s" repeatCount="indefinite" />
            )}
          </circle>
        </>
      )}

      <line
        x1={shaftStartX}
        y1={shaftStartY}
        x2={shaftEndX}
        y2={shaftEndY}
        stroke={pal.stroke}
        strokeWidth={cellSize * (highlighted ? pal.widthScale * 1.18 : pal.widthScale)}
        strokeLinecap="round"
        opacity={0.9}
      />

      <polygon
        points={`${tipX},${tipY} ${leftX},${leftY} ${rightX},${rightY}`}
        fill={pal.tip}
        opacity={0.98}
      />

      {label && (
        <g>
          <circle
            cx={badgeX}
            cy={badgeY}
            r={badgeR}
            fill={pal.badgeBg}
            stroke="#0E0D0B"
            strokeWidth={1.5}
          />
          <text
            x={badgeX}
            y={badgeY + badgeR * 0.36}
            textAnchor="middle"
            fontSize={badgeR * 1.15}
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fill={pal.badgeText}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
};
