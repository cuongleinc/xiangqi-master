import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MoveClassification } from '@repo/shared';
import type { EvalPoint } from '../../lib/game-review';

interface EvalGraphProps {
  points: EvalPoint[];
  activePly: number;
  onSelectPly: (ply: number) => void;
}

const WIDTH = 360;
const HEIGHT = 124;
const PAD_X = 12;
const PAD_Y = 12;

function scoreToY(cp: number): number {
  // Smooth tanh curve so both small opening edges and huge blunders remain readable
  const norm = Math.tanh(cp / 450); // -1 .. +1
  const midY = HEIGHT / 2;
  const usableHalf = HEIGHT / 2 - PAD_Y;
  return midY - norm * usableHalf;
}

function formatShortScore(cp: number): string {
  if (Math.abs(cp) > 25000) return cp > 0 ? '+M' : '-M';
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return pawns > 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
}

function dotColor(cls?: MoveClassification): string | null {
  switch (cls) {
    case MoveClassification.BEST:
      return '#4E9F76';
    case MoveClassification.INACCURACY:
      return '#EAB308';
    case MoveClassification.MISTAKE:
      return '#FB923C';
    case MoveClassification.BLUNDER:
      return '#E05248';
    default:
      return null;
  }
}

export const EvalGraph: React.FC<EvalGraphProps> = ({
  points,
  activePly,
  onSelectPly,
}) => {
  const { t } = useTranslation();
  const [hoverPly, setHoverPly] = useState<number | null>(null);

  const count = Math.max(1, points.length - 1);
  const xForPly = (ply: number) => PAD_X + (ply / count) * (WIDTH - PAD_X * 2);

  const { linePath, redAreaPath, blackAreaPath } = useMemo(() => {
    if (points.length === 0) {
      return { linePath: '', redAreaPath: '', blackAreaPath: '' };
    }
    const midY = HEIGHT / 2;
    const coords = points.map((pt) => ({
      x: xForPly(pt.ply),
      y: scoreToY(pt.scoreRedCp),
    }));

    const lPath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
      .join(' ');

    const first = coords[0]!;
    const last = coords[coords.length - 1]!;
    const closed = `${lPath} L${last.x.toFixed(1)},${midY} L${first.x.toFixed(1)},${midY} Z`;

    return { linePath: lPath, redAreaPath: closed, blackAreaPath: closed };
  }, [points, count]);

  const handlePointer = (e: React.MouseEvent<SVGSVGElement>, commit: boolean) => {
    if (points.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * WIDTH;
    const ratio = (relX - PAD_X) / Math.max(1, WIDTH - PAD_X * 2);
    const snapped = Math.max(0, Math.min(count, Math.round(ratio * count)));
    setHoverPly(snapped);
    if (commit) onSelectPly(snapped);
  };

  const activePt = points[activePly] ?? points[0];
  const hoverPt = hoverPly !== null ? points[hoverPly] : null;
  const readoutPt = hoverPt ?? activePt;

  return (
    <div className="rounded-xl bg-ink-card border border-ink-border p-2.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2 px-0.5 text-[11px]">
        <span className="font-semibold uppercase tracking-wider text-ivory-subtle">
          {t('review.evalGraphTitle')}
        </span>
        {readoutPt && (
          <span className="font-mono font-semibold text-brass-light">
            #{readoutPt.ply} · {formatShortScore(readoutPt.scoreRedCp)}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full h-[112px] cursor-pointer select-none rounded-lg bg-[#14110E] border border-ink-border/60"
        onClick={(e) => handlePointer(e, true)}
        onMouseMove={(e) => handlePointer(e, false)}
        onMouseLeave={() => setHoverPly(null)}
        role="img"
        aria-label={t('review.evalGraphTitle')}
      >
        <defs>
          <clipPath id="evalClipRed">
            <rect x={0} y={0} width={WIDTH} height={HEIGHT / 2} />
          </clipPath>
          <clipPath id="evalClipBlack">
            <rect x={0} y={HEIGHT / 2} width={WIDTH} height={HEIGHT / 2} />
          </clipPath>
        </defs>

        {/* Zero midline */}
        <line
          x1={PAD_X}
          y1={HEIGHT / 2}
          x2={WIDTH - PAD_X}
          y2={HEIGHT / 2}
          stroke="rgba(212,175,106,0.28)"
          strokeDasharray="3 3"
          strokeWidth={1}
        />

        {/* Subtle area fills split at 0.0 */}
        <path d={redAreaPath} fill="rgba(201,60,52,0.28)" clipPath="url(#evalClipRed)" />
        <path d={blackAreaPath} fill="rgba(100,116,139,0.28)" clipPath="url(#evalClipBlack)" />

        {/* Evaluation curve */}
        <path
          d={linePath}
          fill="none"
          stroke="#E5D5B2"
          strokeWidth={1.75}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Active ply vertical line */}
        {activePt && (
          <line
            x1={xForPly(activePt.ply)}
            y1={PAD_Y - 2}
            x2={xForPly(activePt.ply)}
            y2={HEIGHT - PAD_Y + 2}
            stroke="#D4AF6A"
            strokeWidth={1.25}
            opacity={0.85}
          />
        )}

        {/* Classification markers */}
        {points.map((pt) => {
          const col = dotColor(pt.classification);
          if (!col || pt.ply === 0) return null;
          const isMistake =
            pt.classification === MoveClassification.BLUNDER ||
            pt.classification === MoveClassification.MISTAKE;
          return (
            <circle
              key={pt.ply}
              cx={xForPly(pt.ply)}
              cy={scoreToY(pt.scoreRedCp)}
              r={isMistake ? 3.5 : 2.3}
              fill={col}
              stroke="#0E0D0B"
              strokeWidth={1}
            />
          );
        })}

        {/* Active ply knob */}
        {activePt && (
          <circle
            cx={xForPly(activePt.ply)}
            cy={scoreToY(activePt.scoreRedCp)}
            r={4.5}
            fill="#F0D59B"
            stroke="#0E0D0B"
            strokeWidth={1.5}
          />
        )}
      </svg>

      <div className="flex items-center justify-between px-0.5 text-[10px] text-ivory-subtle">
        <span>{t('review.evalClickHint')}</span>
        <span className="flex items-center gap-2 font-mono">
          <span className="inline-flex items-center gap-1">
            <i className="w-1.5 h-1.5 rounded-full bg-jade inline-block" />!!
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="w-1.5 h-1.5 rounded-full bg-amber inline-block" />?!
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" />?
          </span>
          <span className="inline-flex items-center gap-1">
            <i className="w-1.5 h-1.5 rounded-full bg-cinnabar-bright inline-block" />??
          </span>
        </span>
      </div>
    </div>
  );
};
