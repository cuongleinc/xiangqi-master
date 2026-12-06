import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameStore } from '../../stores/game.store';
import { uciToReadable, uciToVerbose } from '../../lib/notation';
import { downloadPgn } from '../../lib/pgn';

const CLASS_DOT: Record<string, string> = {
  BEST: 'bg-jade',
  EXCELLENT: 'bg-jade/80',
  GOOD: 'bg-brass',
  INACCURACY: 'bg-amber',
  MISTAKE: 'bg-orange-500',
  BLUNDER: 'bg-cinnabar-bright',
};

const CLASS_ANNOTATION: Record<string, string> = {
  BEST: '!!',
  EXCELLENT: '!',
  GOOD: '',
  INACCURACY: '?!',
  MISTAKE: '?',
  BLUNDER: '??',
};

export const MoveList: React.FC = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const gameId = useGameStore((s) => s.gameId);
  const fen = useGameStore((s) => s.fen);
  const status = useGameStore((s) => s.status);
  const difficulty = useGameStore((s) => s.difficulty);
  const playerColor = useGameStore((s) => s.playerColor);
  const moves = useGameStore((s) => s.moves);
  const viewMoveIndex = useGameStore((s) => s.viewMoveIndex);
  const setViewMoveIndex = useGameStore((s) => s.setViewMoveIndex);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current && viewMoveIndex === null) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [moves.length, viewMoveIndex]);

  // Keyboard navigation (Left/Right arrows) for move history review
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (moves.length === 0) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const cur = viewMoveIndex === null ? moves.length : viewMoveIndex;
        setViewMoveIndex(Math.max(0, cur - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (viewMoveIndex === null) return;
        const next = viewMoveIndex + 1;
        setViewMoveIndex(next >= moves.length ? null : next);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moves.length, viewMoveIndex, setViewMoveIndex]);

  const currentPos = viewMoveIndex === null ? moves.length : viewMoveIndex;

  const rows: Array<{
    moveNum: number;
    red: (typeof moves)[0] | null;
    black: (typeof moves)[0] | null;
  }> = [];

  for (let i = 0; i < moves.length; i += 2) {
    rows.push({
      moveNum: Math.floor(i / 2) + 1,
      red: moves[i] || null,
      black: moves[i + 1] || null,
    });
  }

  const renderCell = (move: (typeof moves)[0] | null, moveIdx: number) => {
    if (!move) return <div className="flex-1 min-w-0" />;

    const stepIndex = moveIdx + 1;
    const isSelected = currentPos === stepIndex;
    const readable = uciToReadable(move.uci, move.fenBefore, locale);
    const verbose = uciToVerbose(move.uci, move.fenBefore, locale);
    const cls = move.classification;
    const dotColor = cls ? CLASS_DOT[cls] || 'bg-ivory-subtle' : 'bg-ivory-subtle/40';
    const ann = cls ? CLASS_ANNOTATION[cls] || '' : '';

    return (
      <button
        key={moveIdx}
        onClick={() => setViewMoveIndex(stepIndex === moves.length ? null : stepIndex)}
        title={verbose}
        className={`flex-1 min-w-0 flex items-center gap-1.5 px-2 py-1.5 rounded-md text-left transition-colors ${
          isSelected
            ? 'bg-brass/20 text-brass-light ring-1 ring-brass/40 font-semibold'
            : 'text-ivory/85 hover:bg-ink-hover'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotColor}`} />
        <span className="font-mono text-xs truncate">
          {readable}
          {move.isCheck ? t('moves.indicator.check') : ''}
          {move.isCapture ? t('moves.indicator.capture') : ''}
        </span>
        {ann && (
          <span className="text-[10px] font-bold text-brass ml-auto flex-shrink-0">
            {ann}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Scrollable moves list */}
      <div ref={scrollRef} className="flex-1 min-h-[180px] max-h-[340px] lg:max-h-none overflow-y-auto pr-1">
        {moves.length === 0 ? (
          <div className="h-full flex items-center justify-center py-8 px-4 text-center">
            <p className="text-xs text-ivory-subtle leading-relaxed">{t('moves.empty')}</p>
          </div>
        ) : (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1 pb-1.5 mb-1 border-b border-ink-border text-[10px] text-ivory-subtle font-semibold uppercase tracking-wider">
              <span className="w-7 text-center">{t('moves.columnNumber')}</span>
              <span className="flex-1 px-2">{t('moves.columnRed')}</span>
              <span className="flex-1 px-2">{t('moves.columnBlack')}</span>
            </div>

            {rows.map((row) => {
              const redIdx = (row.moveNum - 1) * 2;
              const blackIdx = redIdx + 1;
              return (
                <div key={row.moveNum} className="flex items-center gap-1">
                  <span className="w-7 text-right text-[11px] text-ivory-subtle font-mono pr-1 flex-shrink-0">
                    {row.moveNum}.
                  </span>
                  {renderCell(row.red, redIdx)}
                  {renderCell(row.black, blackIdx)}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Transport / Replay Controls + PGN Export */}
      <div className="pt-2.5 mt-2 border-t border-ink-border flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setViewMoveIndex(0)}
            disabled={moves.length === 0 || currentPos === 0}
            className="px-2 py-1.5 rounded-md bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-30"
            aria-label="Start"
          >
            |&lt;
          </button>
          <button
            onClick={() => setViewMoveIndex(Math.max(0, currentPos - 1))}
            disabled={moves.length === 0 || currentPos === 0}
            className="px-2.5 py-1.5 rounded-md bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-30"
            aria-label="Previous"
          >
            &lt;
          </button>
          <button
            onClick={() => {
              const next = currentPos + 1;
              setViewMoveIndex(next >= moves.length ? null : next);
            }}
            disabled={moves.length === 0 || viewMoveIndex === null}
            className="px-2.5 py-1.5 rounded-md bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-30"
            aria-label="Next"
          >
            &gt;
          </button>
          <button
            onClick={() => setViewMoveIndex(null)}
            disabled={moves.length === 0 || viewMoveIndex === null}
            className="px-2 py-1.5 rounded-md bg-ink-card border border-ink-border text-xs font-mono text-ivory-muted hover:text-ivory disabled:opacity-30"
            aria-label="Live"
          >
            &gt;|
          </button>
        </div>

        <button
          onClick={() => {
            if (!gameId || !fen) return;
            downloadPgn({ gameId, fen, status, difficulty, playerColor, moves });
          }}
          disabled={!gameId || moves.length === 0}
          className="px-2.5 py-1.5 rounded-md bg-ink-card border border-ink-border text-[11px] font-medium text-ivory-muted hover:text-brass-light hover:border-brass/40 disabled:opacity-30 transition-colors"
        >
          {t('game.exportPgn')}
        </button>
      </div>
    </div>
  );
};
