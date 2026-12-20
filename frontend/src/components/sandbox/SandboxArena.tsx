import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AI_LEVELS, AI_LEVEL_CONFIG, Color, PieceCode } from '@repo/shared';
import type { Difficulty } from '@repo/shared';
import { useSandboxStore, loadPikafishForSandbox } from '../../stores/sandbox.store';
import { useGameStore } from '../../stores/game.store';
import { useLocalPvpStore } from '../../stores/local-pvp.store';
import { useSettingsStore } from '../../stores/settings.store';
import { usePikafishStatus } from '../../hooks/usePikafishStatus';
import { buildShareUrl } from '../../lib/fen-validator';
import { pvToReadable, uciToCoords, uciToReadable, uciToVerbose } from '../../lib/notation';
import { Board, type BoardMultiArrow } from '../board/Board';
import { EvaluationBar } from '../analysis/EvaluationBar';
import { LanguageSwitcher } from '../layout/LanguageSwitcher';
import { MusicToggle } from '../layout/MusicToggle';
import { ModeNav } from '../layout/ModeNav';
import { ThemePicker } from '../layout/ThemePicker';

type PieceCodeValue = (typeof PieceCode)[keyof typeof PieceCode];

const RED_PALETTE: Array<{ code: PieceCodeValue; char: string }> = [
  { code: PieceCode.RED_KING, char: '帥' },
  { code: PieceCode.RED_ADVISOR, char: '仕' },
  { code: PieceCode.RED_ELEPHANT, char: '相' },
  { code: PieceCode.RED_HORSE, char: '傌' },
  { code: PieceCode.RED_CHARIOT, char: '俥' },
  { code: PieceCode.RED_CANNON, char: '炮' },
  { code: PieceCode.RED_SOLDIER, char: '兵' },
];

const BLACK_PALETTE: Array<{ code: PieceCodeValue; char: string }> = [
  { code: PieceCode.BLACK_KING, char: '將' },
  { code: PieceCode.BLACK_ADVISOR, char: '士' },
  { code: PieceCode.BLACK_ELEPHANT, char: '象' },
  { code: PieceCode.BLACK_HORSE, char: '馬' },
  { code: PieceCode.BLACK_CHARIOT, char: '車' },
  { code: PieceCode.BLACK_CANNON, char: '砲' },
  { code: PieceCode.BLACK_SOLDIER, char: '卒' },
];

const RANK_BADGE_CLS: Record<1 | 2 | 3, string> = {
  1: 'bg-jade text-ink border-jade',
  2: 'bg-brass text-ink border-brass-light',
  3: 'bg-slate-500 text-ivory border-slate-400',
};

function formatScoreCp(cp: number): string {
  if (Math.abs(cp) > 25000) return cp > 0 ? '+Mate' : '-Mate';
  const pawns = cp / 100;
  if (Math.abs(pawns) < 0.05) return '0.00';
  return pawns > 0 ? `+${pawns.toFixed(2)}` : pawns.toFixed(2);
}

export const SandboxArena: React.FC = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;

  const mode = useSandboxStore((s) => s.mode);
  const fen = useSandboxStore((s) => s.fen);
  const turn = useSandboxStore((s) => s.turn);
  const flipped = useSandboxStore((s) => s.flipped);
  const selectedBrush = useSandboxStore((s) => s.selectedBrush);
  const validation = useSandboxStore((s) => s.validation);
  const isAnalyzing = useSandboxStore((s) => s.isAnalyzing);
  const multiPvLines = useSandboxStore((s) => s.multiPvLines);
  const hoveredRank = useSandboxStore((s) => s.hoveredRank);
  const depth = useSandboxStore((s) => s.depth);
  const nps = useSandboxStore((s) => s.nps);
  const engineSource = useSandboxStore((s) => s.engineSource);
  const moveStack = useSandboxStore((s) => s.moveStack);
  const lastMoveUci = useSandboxStore((s) => s.lastMoveUci);

  const closeSandbox = useSandboxStore((s) => s.closeSandbox);
  const setMode = useSandboxStore((s) => s.setMode);
  const setBrush = useSandboxStore((s) => s.setBrush);
  const placePieceAt = useSandboxStore((s) => s.placePieceAt);
  const setTurn = useSandboxStore((s) => s.setTurn);
  const loadFenInput = useSandboxStore((s) => s.loadFenInput);
  const resetStartingBoard = useSandboxStore((s) => s.resetStartingBoard);
  const clearToKingsOnly = useSandboxStore((s) => s.clearToKingsOnly);
  const makeSandboxMove = useSandboxStore((s) => s.makeSandboxMove);
  const undoSandboxMove = useSandboxStore((s) => s.undoSandboxMove);
  const runMultiPvAnalysis = useSandboxStore((s) => s.runMultiPvAnalysis);
  const setHoveredRank = useSandboxStore((s) => s.setHoveredRank);
  const toggleFlip = useSandboxStore((s) => s.toggleFlip);

  const defaultDifficulty = useSettingsStore((s) => s.difficulty);
  const defaultColor = useSettingsStore((s) => s.playerColor);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const startLocalPvp = useLocalPvpStore((s) => s.startLocalPvp);
  const pikafishStatus = usePikafishStatus();

  const [fenDraft, setFenDraft] = useState(fen);
  const [fenInputError, setFenInputError] = useState(false);
  const [copiedType, setCopiedType] = useState<'fen' | 'link' | null>(null);
  const [playLevel, setPlayLevel] = useState<Difficulty>(defaultDifficulty);
  const [playSide, setPlaySide] = useState<Color>(defaultColor);
  const [boardWidthPx, setBoardWidthPx] = useState<number | undefined>(undefined);

  useEffect(() => {
    setFenDraft(fen);
    setFenInputError(false);
  }, [fen]);

  // Re-run Multi-PV automatically once Pikafish NNUE finishes warming up
  useEffect(() => {
    if (
      mode === 'analyze' &&
      validation.valid &&
      pikafishStatus.phase === 'ready' &&
      engineSource !== 'pikafish' &&
      !isAnalyzing
    ) {
      runMultiPvAnalysis();
    }
  }, [
    mode,
    validation.valid,
    pikafishStatus.phase,
    engineSource,
    isAnalyzing,
    runMultiPvAnalysis,
  ]);

  const multiArrows = useMemo<BoardMultiArrow[]>(() => {
    if (mode !== 'analyze' || multiPvLines.length === 0) return [];
    const arrows: BoardMultiArrow[] = [];
    for (const line of multiPvLines) {
      const coords = uciToCoords(line.move);
      if (!coords) continue;
      arrows.push({
        from: coords.from,
        to: coords.to,
        rank: line.rank,
        highlighted: hoveredRank === line.rank,
      });
    }
    return arrows;
  }, [mode, multiPvLines, hoveredRank]);

  const topScoreRedCp = multiPvLines[0]?.scoreRedCp ?? null;

  const handleCopy = async (kind: 'fen' | 'link') => {
    const text = kind === 'fen' ? fen : buildShareUrl(fen);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedType(kind);
    window.setTimeout(() => setCopiedType(null), 2000);
  };

  const handleApplyFen = () => {
    const ok = loadFenInput(fenDraft);
    setFenInputError(!ok);
  };

  const handlePlayVsAi = () => {
    if (!validation.valid) return;
    const targetFen = fen;
    closeSandbox();
    startNewGame(playLevel, playSide, undefined, undefined, targetFen);
  };

  const handlePlayLocalPvp = () => {
    if (!validation.valid) return;
    const targetFen = fen;
    closeSandbox();
    startLocalPvp({ customFen: targetFen });
  };

  const handleLoadPikafish = () => {
    loadPikafishForSandbox().catch(() => {});
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-ink text-ivory">
      {/* Sticky Header */}
      <header className="w-full border-b border-ink-border bg-ink-elevated/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1320px] mx-auto px-3 sm:px-5 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={closeSandbox}
              className="px-2.5 py-1.5 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border text-xs font-semibold text-ivory transition-colors flex-shrink-0"
            >
              ← <span className="hidden sm:inline">{t('sandbox.backLobby')}</span>
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-brass-light truncate">
              {t('sandbox.title')}
            </h1>
          </div>

          <div className="hidden lg:flex">
            <ModeNav compact />
          </div>

          <div className="flex items-center gap-1 flex-shrink-0">
            <MusicToggle />
            <ThemePicker />
            <LanguageSwitcher />
          </div>
        </div>
        <div className="lg:hidden px-2.5 py-1.5 border-t border-ink-border/60 flex justify-center">
          <ModeNav compact />
        </div>
      </header>

      {/* Main Arena */}
      <div className="atelier-bg flex-1 lg:h-[calc(100dvh-48px)] lg:overflow-hidden">
        <div className="max-w-[1320px] mx-auto h-full px-2.5 sm:px-5 py-3 flex flex-col lg:flex-row gap-4 lg:gap-5 items-stretch">
          {/* Left: Eval Bar + Mode Toggle + Board */}
          <div className="flex-1 min-w-0 flex items-center justify-center gap-2.5 sm:gap-3">
            <div className="hidden lg:flex h-[min(78dvh,680px)] py-10">
              <EvaluationBar
                scoreRedCpOverride={mode === 'analyze' ? topScoreRedCp : null}
                isThinking={isAnalyzing}
                flipped={flipped}
              />
            </div>

            <div className="flex-1 min-w-0 flex flex-col items-center justify-center gap-2">
              {/* Top Mode Segmented Switcher */}
              <div
                className="w-full flex flex-wrap items-center justify-between gap-2"
                style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
              >
                <div className="inline-flex p-1 rounded-xl bg-ink-elevated/95 border border-ink-border gap-1">
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      mode === 'edit'
                        ? 'bg-brass text-ink shadow-sm'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    ✏ {t('sandbox.modeEdit')}
                  </button>
                  <button
                    type="button"
                    disabled={!validation.valid}
                    onClick={() => setMode('analyze')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                      mode === 'analyze'
                        ? 'bg-jade text-ink shadow-sm'
                        : 'text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    ✦ {t('sandbox.modeAnalyze')}
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={toggleFlip}
                    className="px-2.5 py-1.5 rounded-lg bg-ink-elevated hover:bg-ink-hover border border-ink-border text-ivory-muted hover:text-ivory transition-colors"
                  >
                    ⇅ {t('header.flipBoard')}
                  </button>
                  {mode === 'analyze' && moveStack.length > 0 && (
                    <button
                      type="button"
                      onClick={undoSandboxMove}
                      className="px-2.5 py-1.5 rounded-lg bg-ink-elevated hover:bg-ink-hover border border-ink-border text-ivory transition-colors"
                    >
                      ↺ {t('game.undo')}
                    </button>
                  )}
                </div>
              </div>

              <div
                className="lg:hidden w-full"
                style={boardWidthPx ? { maxWidth: `${boardWidthPx}px` } : undefined}
              >
                <EvaluationBar
                  horizontal
                  scoreRedCpOverride={mode === 'analyze' ? topScoreRedCp : null}
                  isThinking={isAnalyzing}
                />
              </div>

              <Board
                fen={fen}
                turn={turn}
                flipped={flipped}
                lastMoveUci={mode === 'analyze' ? lastMoveUci : null}
                interactive={mode === 'analyze' && validation.valid}
                playerColorOverride={turn}
                onMove={makeSandboxMove}
                onSquareClick={mode === 'edit' ? placePieceAt : undefined}
                multiArrows={multiArrows}
                onWidthChange={setBoardWidthPx}
              />

              <p className="text-[11px] text-ivory-subtle text-center">
                {mode === 'edit' ? t('sandbox.editBoardHint') : t('sandbox.analyzeBoardHint')}
              </p>
            </div>
          </div>

          {/* Right Panel: Validation + Editor Palette / Multi-PV + FEN/Share + Play From Here */}
          <aside className="w-full lg:w-[375px] xl:w-[400px] flex-shrink-0 flex flex-col gap-3 lg:h-full lg:overflow-y-auto pb-2">
            {/* Live Legality Status Banner */}
            <div
              className={`p-2.5 rounded-xl border text-xs ${
                validation.valid
                  ? 'bg-jade/12 border-jade/45 text-jade'
                  : 'bg-cinnabar/15 border-cinnabar/55 text-cinnabar-bright'
              }`}
            >
              {validation.valid ? (
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>✓ {t('sandbox.validPosition')}</span>
                  <span className="font-mono text-[11px]">
                    {turn === Color.RED ? t('review.redSide') : t('review.blackSide')}
                  </span>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="font-bold">⚠ {t('sandbox.invalidPosition')}</div>
                  <ul className="list-disc pl-4 text-[11px] space-y-0.5 text-ivory">
                    {validation.errors.map((code) => (
                      <li key={code}>{t(`sandbox.errors.${code}`)}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Panel A: Piece Palette (Edit Mode) */}
            {mode === 'edit' && (
              <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-3">
                {/* Red Pieces */}
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-cinnabar-bright mb-1.5">
                    {t('sandbox.redPalette')}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {RED_PALETTE.map((p) => {
                      const active = selectedBrush === p.code;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          onClick={() => setBrush(p.code)}
                          className={`aspect-square rounded-full font-brush text-lg font-bold flex items-center justify-center transition-all border-2 ${
                            active
                              ? 'bg-[#FBF0DA] text-[#B91C1C] border-brass-light ring-2 ring-brass/60 scale-105 shadow-md'
                              : 'bg-[#F0DFBE] text-[#991B1B] border-[#8B5A2B]/80 hover:scale-105'
                          }`}
                        >
                          {p.char}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Black Pieces */}
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-ivory-subtle mb-1.5">
                    {t('sandbox.blackPalette')}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {BLACK_PALETTE.map((p) => {
                      const active = selectedBrush === p.code;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          onClick={() => setBrush(p.code)}
                          className={`aspect-square rounded-full font-brush text-lg font-bold flex items-center justify-center transition-all border-2 ${
                            active
                              ? 'bg-[#F5E6C8] text-[#111827] border-brass-light ring-2 ring-brass/60 scale-105 shadow-md'
                              : 'bg-[#DFCEA9] text-[#1F2937] border-[#6A5233] hover:scale-105'
                          }`}
                        >
                          {p.char}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Eraser + Quick Tools */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setBrush('erase')}
                    className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-all ${
                      selectedBrush === 'erase'
                        ? 'bg-cinnabar/25 border-cinnabar-bright text-ivory'
                        : 'bg-ink-card border-ink-border text-ivory-muted hover:text-ivory'
                    }`}
                  >
                    ✕ {t('sandbox.eraser')}
                  </button>
                  <button
                    type="button"
                    onClick={resetStartingBoard}
                    className="py-2 px-2 rounded-lg border border-ink-border bg-ink-card hover:bg-ink-hover text-xs font-semibold text-ivory transition-colors"
                  >
                    ↺ {t('sandbox.resetStart')}
                  </button>
                  <button
                    type="button"
                    onClick={clearToKingsOnly}
                    className="py-2 px-2 rounded-lg border border-ink-border bg-ink-card hover:bg-ink-hover text-xs font-semibold text-ivory-muted hover:text-ivory transition-colors"
                  >
                    ⊘ {t('sandbox.clearKings')}
                  </button>
                </div>

                {/* Side to Move Toggle */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-ink-border/70">
                  <span className="text-[11px] font-semibold text-ivory-subtle">
                    {t('sandbox.turnLabel')}
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-ink-card border border-ink-border gap-0.5">
                    <button
                      type="button"
                      onClick={() => setTurn(Color.RED)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        turn === Color.RED
                          ? 'bg-cinnabar text-ivory'
                          : 'text-ivory-muted hover:text-ivory'
                      }`}
                    >
                      {t('review.redSide')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTurn(Color.BLACK)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        turn === Color.BLACK
                          ? 'bg-brass text-ink'
                          : 'text-ivory-muted hover:text-ivory'
                      }`}
                    >
                      {t('review.blackSide')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Panel B: Multi-PV Top 3 Lines (Analyze Mode) */}
            {mode === 'analyze' && (
              <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-brass-light flex items-center gap-1.5">
                      <span>✦ {t('sandbox.multiPvTitle')}</span>
                      {engineSource === 'pikafish' && (
                        <span className="px-1.5 py-0.5 rounded bg-brass/20 border border-brass/50 text-[9px] font-mono text-brass-light">
                          NNUE
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-ivory-subtle font-mono mt-0.5">
                      {isAnalyzing
                        ? t('sandbox.analyzing')
                        : depth
                          ? `D${depth}${nps ? ` · ${Math.round(nps / 1000)}k/s` : ''} · ${
                              engineSource === 'pikafish' ? 'Pikafish NNUE' : 'Standard AI'
                            }`
                          : t('sandbox.readyToAnalyze')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={runMultiPvAnalysis}
                    disabled={isAnalyzing || !validation.valid}
                    className="px-2.5 py-1.5 rounded-lg bg-brass/15 hover:bg-brass/25 border border-brass/45 text-[11px] font-semibold text-brass-light disabled:opacity-40 flex-shrink-0"
                  >
                    ↻ {t('sandbox.reanalyze')}
                  </button>
                </div>

                {/* Load Pikafish NNUE CTA if not ready yet */}
                {pikafishStatus.phase !== 'ready' && (
                  <div className="p-2 rounded-lg bg-brass/10 border border-brass/35 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-ivory-muted truncate min-w-0">
                      {pikafishStatus.phase === 'downloading' ||
                      pikafishStatus.phase === 'initializing'
                        ? `✦ ${t('endgames.pikafishLoading')} ${pikafishStatus.percent}%`
                        : t('sandbox.pikafishPrompt')}
                    </span>
                    {pikafishStatus.phase !== 'downloading' &&
                      pikafishStatus.phase !== 'initializing' && (
                        <button
                          type="button"
                          onClick={handleLoadPikafish}
                          className="px-2 py-1 rounded bg-brass text-ink font-bold text-[10.5px] whitespace-nowrap flex-shrink-0"
                        >
                          ✦ {t('sandbox.loadPikafish')}
                        </button>
                      )}
                  </div>
                )}

                {/* Candidate Lines */}
                <div className="space-y-2">
                  {multiPvLines.length === 0 ? (
                    <div className="p-4 rounded-xl bg-ink-card/70 border border-ink-border/60 text-center text-xs text-ivory-subtle">
                      {isAnalyzing ? t('sandbox.analyzing') : t('sandbox.noLinesYet')}
                    </div>
                  ) : (
                    multiPvLines.map((line) => {
                      const readable = uciToReadable(line.move, fen, locale);
                      const verbose = uciToVerbose(line.move, fen, locale);
                      const tail = pvToReadable(line.pv.slice(1, 5), fen, locale);
                      const isHovered = hoveredRank === line.rank;
                      return (
                        <button
                          key={line.rank}
                          type="button"
                          onMouseEnter={() => setHoveredRank(line.rank)}
                          onMouseLeave={() => setHoveredRank(null)}
                          onClick={() => makeSandboxMove(line.move)}
                          className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                            isHovered
                              ? 'bg-ink-hover border-brass-light shadow-md'
                              : 'bg-ink-card border-ink-border hover:border-brass/45'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`w-5 h-5 rounded-full text-[11px] font-mono font-bold border flex items-center justify-center flex-shrink-0 ${RANK_BADGE_CLS[line.rank]}`}
                              >
                                {line.rank}
                              </span>
                              <span className="font-mono text-sm font-bold text-ivory">
                                {readable}
                              </span>
                              <span className="text-[11px] text-ivory-muted truncate">
                                {verbose}
                              </span>
                            </div>
                            <span
                              className={`font-mono text-xs font-bold flex-shrink-0 ${
                                line.scoreRedCp >= 50
                                  ? 'text-cinnabar-bright'
                                  : line.scoreRedCp <= -50
                                    ? 'text-slate-300'
                                    : 'text-brass-light'
                              }`}
                            >
                              {formatScoreCp(line.scoreRedCp)}
                            </span>
                          </div>
                          {tail.length > 0 && (
                            <div className="mt-1 pl-7 text-[10.5px] font-mono text-ivory-subtle truncate">
                              {tail.join(' → ')}
                            </div>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Quick Turn Switch in Analyze Mode */}
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                  <span className="text-ivory-subtle">{t('sandbox.turnLabel')}</span>
                  <div className="inline-flex p-0.5 rounded-lg bg-ink-card border border-ink-border gap-0.5">
                    <button
                      type="button"
                      onClick={() => setTurn(Color.RED)}
                      className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                        turn === Color.RED
                          ? 'bg-cinnabar text-ivory'
                          : 'text-ivory-muted hover:text-ivory'
                      }`}
                    >
                      {t('review.redSide')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTurn(Color.BLACK)}
                      className={`px-2.5 py-0.5 rounded text-[11px] font-semibold ${
                        turn === Color.BLACK
                          ? 'bg-brass text-ink'
                          : 'text-ivory-muted hover:text-ivory'
                      }`}
                    >
                      {t('review.blackSide')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* FEN & Share Link Card */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-ink-border space-y-2">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-ivory-subtle">
                {t('sandbox.fenAndShare')}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={fenDraft}
                  onChange={(e) => {
                    setFenDraft(e.target.value);
                    setFenInputError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleApplyFen();
                  }}
                  spellCheck={false}
                  className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-ink-card border text-[11px] font-mono text-ivory focus:outline-none ${
                    fenInputError
                      ? 'border-cinnabar-bright'
                      : 'border-ink-border focus:border-brass'
                  }`}
                />
                <button
                  type="button"
                  onClick={handleApplyFen}
                  className="px-2.5 py-1.5 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border text-[11px] font-semibold text-brass-light flex-shrink-0"
                >
                  {t('sandbox.applyFen')}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy('fen')}
                  className="py-1.5 px-2.5 rounded-lg bg-ink-card hover:bg-ink-hover border border-ink-border text-xs font-semibold text-ivory-muted hover:text-ivory transition-colors"
                >
                  {copiedType === 'fen' ? `✓ ${t('sandbox.copied')}` : `📋 ${t('sandbox.copyFen')}`}
                </button>
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={() => handleCopy('link')}
                  className="py-1.5 px-2.5 rounded-lg bg-brass/20 hover:bg-brass/30 border border-brass/50 text-xs font-bold text-brass-light disabled:opacity-40 transition-colors"
                >
                  {copiedType === 'link'
                    ? `✓ ${t('sandbox.linkCopied')}`
                    : `🔗 ${t('sandbox.copyShareLink')}`}
                </button>
              </div>
            </div>

            {/* Play From This Position Card */}
            <div className="p-3 rounded-xl bg-ink-elevated/95 border border-brass/30 space-y-2.5">
              <div className="text-[10.5px] font-semibold uppercase tracking-wider text-brass-light">
                {t('sandbox.playFromHere')}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={playLevel}
                  onChange={(e) => setPlayLevel(e.target.value as Difficulty)}
                  className="px-2 py-1.5 rounded-lg bg-ink-card border border-ink-border text-xs text-ivory font-medium focus:outline-none focus:border-brass"
                >
                  {AI_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Lv.{AI_LEVEL_CONFIG[lvl].level} · {t(`levels.${lvl}.name`)}
                    </option>
                  ))}
                </select>
                <select
                  value={playSide}
                  onChange={(e) => setPlaySide(e.target.value as Color)}
                  className="px-2 py-1.5 rounded-lg bg-ink-card border border-ink-border text-xs text-ivory font-medium focus:outline-none focus:border-brass"
                >
                  <option value={Color.RED}>{t('lobby.sideRed')}</option>
                  <option value={Color.BLACK}>{t('lobby.sideBlack')}</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={handlePlayVsAi}
                  className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cinnabar-deep via-cinnabar to-cinnabar-deep hover:from-cinnabar hover:to-cinnabar-bright border border-brass/45 text-ivory text-xs font-bold disabled:opacity-40 transition-all shadow-md"
                >
                  ⚔ {t('sandbox.playVsAiBtn')} →
                </button>
                <button
                  type="button"
                  disabled={!validation.valid}
                  onClick={handlePlayLocalPvp}
                  className="w-full py-2 px-3 rounded-xl bg-ink-card hover:bg-ink-hover border border-brass/35 text-brass-light text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  👥 {t('sandbox.playPvpBtn')} →
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
