import React from 'react';
import { useAnalysisStore } from '../../stores/analysis.store';

interface EvaluationBarProps {
  isThinking?: boolean;
  horizontal?: boolean;
  flipped?: boolean;
  scoreRedCpOverride?: number | null;
}

export const EvaluationBar: React.FC<EvaluationBarProps> = ({
  isThinking,
  horizontal = false,
  flipped = false,
  scoreRedCpOverride,
}) => {
  const storeScoreRedCp = useAnalysisStore((s) => s.scoreRedCp);
  const isEvaluating = useAnalysisStore((s) => s.isEvaluating);

  const scoreRedCp =
    scoreRedCpOverride !== undefined ? scoreRedCpOverride : storeScoreRedCp;
  const cp = scoreRedCp ?? 0;
  // Smooth sigmoid curve so +/-1.5 pawns shows meaningfully and +/-10 doesn't saturate flat early
  const redShare = 50 + 48 * Math.tanh(cp / 480);
  const redPercent = Math.max(4, Math.min(96, redShare));
  const blackPercent = 100 - redPercent;

  const formatScore = (valCp: number) => {
    if (Math.abs(valCp) > 25000) {
      return valCp > 0 ? '+M' : '-M';
    }
    const pawns = valCp / 100;
    if (Math.abs(pawns) < 0.05) return '0.0';
    return pawns > 0 ? `+${pawns.toFixed(1)}` : pawns.toFixed(1);
  };

  const loading = Boolean(isThinking || isEvaluating);
  const label = formatScore(cp);
  const redLeading = cp >= 0;

  if (horizontal) {
    return (
      <div className="w-full flex items-center gap-2.5 px-1">
        <span
          className={`text-[11px] font-mono font-semibold w-12 text-right flex-shrink-0 ${
            redLeading ? 'text-cinnabar-bright' : 'text-ivory-muted'
          }`}
        >
          {loading ? '...' : label}
        </span>
        <div className="flex-1 h-2.5 rounded-full overflow-hidden flex border border-ink-border bg-[#201D19]">
          <div
            className="h-full bg-cinnabar transition-all duration-500 ease-out"
            style={{ width: `${redPercent}%` }}
          />
          <div
            className="h-full bg-[#2B2823] transition-all duration-500 ease-out"
            style={{ width: `${blackPercent}%` }}
          />
        </div>
      </div>
    );
  }

  // Vertical: when unflipped, Red is at BOTTOM and Black is at TOP.
  // When flipped, Black is at BOTTOM and Red is at TOP.
  return (
    <div className="flex flex-col items-center w-8 flex-shrink-0 select-none">
      <span
        className={`text-[11px] font-mono font-semibold mb-1.5 ${
          redLeading ? 'text-cinnabar-bright' : 'text-ivory-muted'
        }`}
      >
        {loading ? '...' : label}
      </span>
      <div className="flex-1 w-4 rounded-full overflow-hidden flex flex-col border border-ink-border bg-[#201D19] min-h-[260px] shadow-inner">
        {flipped ? (
          <>
            <div
              className="w-full bg-cinnabar transition-all duration-500 ease-out"
              style={{ height: `${redPercent}%` }}
            />
            <div
              className="w-full bg-[#2B2823] transition-all duration-500 ease-out"
              style={{ height: `${blackPercent}%` }}
            />
          </>
        ) : (
          <>
            <div
              className="w-full bg-[#2B2823] transition-all duration-500 ease-out"
              style={{ height: `${blackPercent}%` }}
            />
            <div
              className="w-full bg-cinnabar transition-all duration-500 ease-out"
              style={{ height: `${redPercent}%` }}
            />
          </>
        )}
      </div>
    </div>
  );
};
