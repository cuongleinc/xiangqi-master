import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Color, STARTING_FEN } from '@repo/shared';
import { useGameStore } from '../../stores/game.store';
import { useSettingsStore } from '../../stores/settings.store';
import { computeMaterialSummary } from '../../lib/material';
import { detectOpening } from '../../data/openings';
import { Board } from '../board/Board';
import { PlayerBanner } from '../game/PlayerBanner';
import { EvaluationBar } from '../analysis/EvaluationBar';
import { GameToolbar } from '../game/GameToolbar';
import { MoveList } from '../game/MoveList';
import { AnalysisPanel } from '../analysis/AnalysisPanel';
import { StatusBar } from './StatusBar';

export const GameLayout: React.FC = () => {
  const { t, i18n } = useTranslation();
  const loc = (i18n.language.startsWith('vi')
    ? 'vi'
    : i18n.language.startsWith('zh')
      ? 'zh'
      : 'en') as 'vi' | 'en' | 'zh';
  const [activeTab, setActiveTab] = useState<'moves' | 'coach'>('moves');
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);

  const fen = useGameStore((s) => s.fen);
  const turn = useGameStore((s) => s.turn);
  const playerColor = useGameStore((s) => s.playerColor);
  const difficulty = useGameStore((s) => s.difficulty);
  const status = useGameStore((s) => s.status);
  const isAiThinking = useGameStore((s) => s.isAiThinking);
  const moves = useGameStore((s) => s.moves);
  const lastMoveUci = useGameStore((s) => s.lastMoveUci);
  const viewMoveIndex = useGameStore((s) => s.viewMoveIndex);
  const setViewMoveIndex = useGameStore((s) => s.setViewMoveIndex);

  const flipBoard = useSettingsStore((s) => s.flipBoard);
  const showEvalBar = useSettingsStore((s) => s.showEvalBar);
  const coachMode = useSettingsStore((s) => s.coachMode);

  // If player plays Black, seat Black at bottom by default (toggleable with flipBoard)
  const effectiveFlipped = flipBoard !== (playerColor === Color.BLACK);

  // Compute displayed FEN / last move when stepping through move history
  const isViewingHistory = viewMoveIndex !== null && viewMoveIndex < moves.length;
  const displayedFen = useMemo(() => {
    if (!isViewingHistory) return fen;
    if (viewMoveIndex === 0) return moves[0]?.fenBefore ?? fen ?? STARTING_FEN;
    return moves[viewMoveIndex - 1]?.fenAfter ?? fen;
  }, [isViewingHistory, viewMoveIndex, moves, fen]);

  const displayedLastMoveUci = useMemo(() => {
    if (!isViewingHistory) return lastMoveUci;
    if (viewMoveIndex === 0) return null;
    return moves[viewMoveIndex - 1]?.uci ?? null;
  }, [isViewingHistory, viewMoveIndex, moves, lastMoveUci]);

  const displayedTurn: Color = displayedFen?.includes(' b ') ? Color.BLACK : Color.RED;
  const interactive =
    status === 'playing' &&
    !isAiThinking &&
    !isViewingHistory &&
    turn === playerColor;

  const detectedOpening = useMemo(
    () => detectOpening(moves.map((m) => m.uci)),
    [moves],
  );

  const material = useMemo(() => computeMaterialSummary(displayedFen), [displayedFen]);

  // Top side is Black when unflipped, Red when flipped
  const topSide: Color = effectiveFlipped ? Color.RED : Color.BLACK;
  const bottomSide: Color = effectiveFlipped ? Color.BLACK : Color.RED;

  const topLead =
    topSide === Color.RED
      ? Math.max(0, material.redAdvantage)
      : Math.max(0, -material.redAdvantage);
  const bottomLead =
    bottomSide === Color.RED
      ? Math.max(0, material.redAdvantage)
      : Math.max(0, -material.redAdvantage);

  return (
    <div className="atelier-bg min-h-[calc(100dvh-48px)] lg:h-[calc(100dvh-48px)] lg:overflow-hidden">
      <div className="max-w-[1320px] mx-auto h-full px-2.5 sm:px-5 py-3 flex flex-col lg:flex-row gap-4 lg:gap-5 items-stretch">
        {/* ─── Board Stage ─── */}
        <div className="flex-1 min-w-0 flex items-center justify-center gap-2.5 sm:gap-3">
          {/* Desktop Vertical Eval Bar */}
          {showEvalBar && coachMode && (
            <div className="hidden lg:flex self-stretch py-14">
              <EvaluationBar isThinking={isAiThinking} flipped={effectiveFlipped} />
            </div>
          )}

          {/* Stacked [Top Banner, Board, Bottom Banner] */}
          <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
            {/* Mobile Horizontal Eval Bar */}
            {showEvalBar && coachMode && (
              <div className="lg:hidden w-full" style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}>
                <EvaluationBar isThinking={isAiThinking} horizontal flipped={effectiveFlipped} />
              </div>
            )}

            <PlayerBanner
              side={topSide}
              isHuman={topSide === playerColor}
              isActiveTurn={!isViewingHistory && status === 'playing' && displayedTurn === topSide}
              isThinking={isAiThinking && topSide !== playerColor}
              difficulty={difficulty}
              capturedPieces={topSide === Color.RED ? material.capturedBlack : material.capturedRed}
              materialLead={topLead}
              widthPx={boardWidthPx}
            />

            <div className="w-full relative flex justify-center">
              <Board
                fen={displayedFen}
                turn={displayedTurn}
                flipped={effectiveFlipped}
                lastMoveUci={displayedLastMoveUci}
                interactive={interactive}
                onWidthChange={setBoardWidthPx}
              />

              {/* History Review Pill Overlay */}
              {isViewingHistory && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-ink/90 border border-brass/50 shadow-xl backdrop-blur-md text-xs">
                  <span className="text-brass-light font-medium">
                    {t('board.replayBanner', { current: viewMoveIndex, total: moves.length })}
                  </span>
                  <button
                    onClick={() => setViewMoveIndex(null)}
                    className="px-2 py-0.5 rounded-full bg-brass text-ink font-semibold hover:bg-brass-light transition-colors"
                  >
                    {t('board.backToLive')}
                  </button>
                </div>
              )}
            </div>

            <PlayerBanner
              side={bottomSide}
              isHuman={bottomSide === playerColor}
              isActiveTurn={!isViewingHistory && status === 'playing' && displayedTurn === bottomSide}
              isThinking={isAiThinking && bottomSide !== playerColor}
              difficulty={difficulty}
              capturedPieces={bottomSide === Color.RED ? material.capturedBlack : material.capturedRed}
              materialLead={bottomLead}
              widthPx={boardWidthPx}
            />
          </div>
        </div>

        {/* ─── Right Practice Sidebar ─── */}
        <aside className="w-full lg:w-[350px] xl:w-[370px] flex-shrink-0 flex flex-col gap-3 lg:h-full">
          {/* Action Toolbar */}
          <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border shadow-md">
            <GameToolbar />
          </div>

          {/* Live Opening Recognition Pill */}
          {detectedOpening && (
            <button
              onClick={() => setActiveTab('coach')}
              className="w-full px-3 py-2 rounded-xl bg-ink-elevated/95 border border-brass/35 hover:border-brass/65 flex items-center justify-between gap-2 text-left transition-colors shadow-sm"
            >
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-brass font-semibold">
                  {t('opening.detectedBadge')}
                </div>
                <div className="text-xs font-semibold text-ivory truncate">
                  {detectedOpening.name[loc]}
                </div>
              </div>
              <div className="flex items-center gap-1.5 flex-shrink-0">
                <span className="font-brush text-sm text-brass-light">
                  {detectedOpening.chineseName}
                </span>
                <span className="text-[11px] text-ivory-subtle">→</span>
              </div>
            </button>
          )}

          {/* Tabbed Moves / Coach Card */}
          <div className="flex-1 min-h-0 flex flex-col rounded-xl bg-ink-elevated/95 border border-ink-border shadow-md overflow-hidden">
            <div className="grid grid-cols-2 border-b border-ink-border bg-ink-card/50 p-1 gap-1">
              <button
                onClick={() => setActiveTab('moves')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'moves'
                    ? 'bg-ink-elevated text-brass-light border border-brass/35 shadow-sm'
                    : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                {t('game.tabs.moves')} {moves.length > 0 ? `(${moves.length})` : ''}
              </button>
              <button
                onClick={() => setActiveTab('coach')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'coach'
                    ? 'bg-ink-elevated text-brass-light border border-brass/35 shadow-sm'
                    : 'text-ivory-muted hover:text-ivory'
                }`}
              >
                {t('game.tabs.coach')}
              </button>
            </div>

            <div className="flex-1 min-h-0 p-3 overflow-y-auto">
              {activeTab === 'moves' ? (
                <MoveList />
              ) : (
                <AnalysisPanel fen={displayedFen} />
              )}
            </div>
          </div>
        </aside>
      </div>

      <StatusBar />
    </div>
  );
};
