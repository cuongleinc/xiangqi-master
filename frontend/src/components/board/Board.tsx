import React, { useMemo, useRef, useEffect, useState } from 'react';
import { parseFen, indexFromRowCol, getPiece } from '@repo/xiangqi-core';
import { Color, FILE_MAP } from '@repo/shared';
import { BoardGrid } from './BoardGrid';
import { colToX, rowToY } from './coords';
import { Piece } from './Piece';
import { LegalMoves } from './LegalMoves';
import { CheckHighlight } from './CheckHighlight';
import { LastMoveHighlight } from './LastMoveHighlight';
import { HintHighlight } from './HintHighlight';
import { useUiStore } from '../../stores/ui.store';
import { useGameStore } from '../../stores/game.store';
import { useSettingsStore } from '../../stores/settings.store';
import { BOARD_THEMES, PIECE_THEMES } from '../../data/themes';

export interface BoardMultiArrow {
  from: [number, number];
  to: [number, number];
  rank: 1 | 2 | 3;
  highlighted?: boolean;
}

interface BoardProps {
  fen: string | null;
  turn: Color;
  flipped: boolean;
  lastMoveUci: string | null;
  interactive: boolean;
  onWidthChange?: (width: number) => void;
  playerColorOverride?: Color;
  onMove?: (uci: string) => void;
  rotateTopPieces?: boolean;
  onSquareClick?: (row: number, col: number) => void;
  multiArrows?: BoardMultiArrow[];
}

interface TrackedPiece {
  pieceCode: number;
  row: number;
  col: number;
  id: string;
}

export const Board: React.FC<BoardProps> = ({
  fen,
  turn,
  flipped,
  lastMoveUci,
  interactive,
  onWidthChange,
  playerColorOverride,
  onMove,
  rotateTopPieces = false,
  onSquareClick,
  multiArrows,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [availWidth, setAvailWidth] = useState(640);
  const [availHeight, setAvailHeight] = useState(760);

  const selectedSquare = useUiStore((s) => s.selectedSquare);
  const legalMoves = useUiStore((s) => s.legalMoves);
  const selectSquare = useUiStore((s) => s.selectSquare);
  const hintMove = useUiStore((s) => s.hintMove);
  const clearHint = useUiStore((s) => s.clearHint);
  const consumePendingMove = useUiStore((s) => s.consumePendingMove);
  const showCoordinates = useSettingsStore((s) => s.showCoordinates);
  const showLegalMoves = useSettingsStore((s) => s.showLegalMoves);
  const boardThemeId = useSettingsStore((s) => s.boardTheme);
  const pieceThemeId = useSettingsStore((s) => s.pieceTheme);
  const boardTheme = BOARD_THEMES[boardThemeId];
  const pieceTheme = PIECE_THEMES[pieceThemeId];
  const storePlayerColor = useGameStore((s) => s.playerColor);
  const effectivePlayerColor = playerColorOverride ?? storePlayerColor;
  const makePlayerMove = useGameStore((s) => s.makePlayerMove);

  useEffect(() => {
    const measure = () => {
      const parent = containerRef.current?.parentElement;
      if (parent) {
        setAvailWidth(parent.clientWidth);
      }
      // On desktop, reserve vertical space for header (~48px) + top/bottom player banners (~112px) + padding
      const isDesktop = window.innerWidth >= 1024;
      const maxH = isDesktop ? Math.max(420, window.innerHeight - 178) : window.innerHeight * 0.72;
      setAvailHeight(maxH);
    };

    measure();
    const el = containerRef.current?.parentElement;
    const observer = el ? new ResizeObserver(measure) : null;
    if (el && observer) observer.observe(el);
    window.addEventListener('resize', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  // Compute optimal cellSize bounded by both width and height
  const MIN_CELL = 32;
  const MAX_CELL = 74;
  const estCell = Math.max(
    MIN_CELL,
    Math.min((availWidth - 72) / 8, (availHeight - 72) / 9, MAX_CELL),
  );
  const padding = Math.max(28, Math.min(54, Math.round(estCell * 0.76)));
  const cellSize = Math.max(
    MIN_CELL,
    Math.min((availWidth - padding * 2 - 8) / 8, (availHeight - padding * 2 - 8) / 9, MAX_CELL),
  );
  const svgWidth = Math.round(padding * 2 + 8 * cellSize);
  const svgHeight = Math.round(padding * 2 + 9 * cellSize);

  useEffect(() => {
    onWidthChange?.(svgWidth + 8); // include outer frame border
  }, [svgWidth, onWidthChange]);

  const board = useMemo(() => {
    if (!fen) return null;
    try {
      return parseFen(fen).board;
    } catch {
      return null;
    }
  }, [fen]);

  const lastMove = useMemo(() => {
    if (!lastMoveUci || lastMoveUci.length !== 4) return null;
    const fromFile = FILE_MAP[lastMoveUci[0]!];
    const fromRank = parseInt(lastMoveUci[1]!, 10);
    const toFile = FILE_MAP[lastMoveUci[2]!];
    const toRank = parseInt(lastMoveUci[3]!, 10);
    if (
      fromFile === undefined ||
      toFile === undefined ||
      isNaN(fromRank) ||
      isNaN(toRank)
    ) {
      return null;
    }
    return { fromRow: fromRank, fromCol: fromFile, toRow: toRank, toCol: toFile };
  }, [lastMoveUci]);

  // Maintain stable piece IDs across moves so pieces glide smoothly instead of snapping
  const prevPiecesRef = useRef<TrackedPiece[]>([]);
  const nextUidRef = useRef(1);

  const pieces = useMemo(() => {
    if (!board) return [];

    const current: Array<{ pieceCode: number; row: number; col: number }> = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const piece = getPiece(board, indexFromRowCol(r, c));
        if (piece !== 0) {
          current.push({ pieceCode: piece, row: r, col: c });
        }
      }
    }

    const prev = prevPiecesRef.current;
    const usedPrev = new Set<number>();
    const assigned = new Array<TrackedPiece>(current.length);

    // Pass 1: exact same pieceCode at exact same square
    for (let i = 0; i < current.length; i++) {
      const cur = current[i]!;
      const matchIdx = prev.findIndex(
        (p, pi) => !usedPrev.has(pi) && p.pieceCode === cur.pieceCode && p.row === cur.row && p.col === cur.col,
      );
      if (matchIdx !== -1) {
        usedPrev.add(matchIdx);
        assigned[i] = { ...cur, id: prev[matchIdx]!.id };
      }
    }

    // Pass 2: moved piece (same pieceCode, closest previous square)
    for (let i = 0; i < current.length; i++) {
      if (assigned[i]) continue;
      const cur = current[i]!;
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let pi = 0; pi < prev.length; pi++) {
        if (usedPrev.has(pi)) continue;
        const p = prev[pi]!;
        if (p.pieceCode !== cur.pieceCode) continue;
        const dist = Math.abs(p.row - cur.row) + Math.abs(p.col - cur.col);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = pi;
        }
      }
      if (bestIdx !== -1) {
        usedPrev.add(bestIdx);
        assigned[i] = { ...cur, id: prev[bestIdx]!.id };
      } else {
        assigned[i] = { ...cur, id: `pc-${nextUidRef.current++}` };
      }
    }

    prevPiecesRef.current = assigned;
    return assigned;
  }, [board]);

  const handleClick = (row: number, col: number) => {
    if (onSquareClick) {
      onSquareClick(row, col);
      return;
    }
    if (!fen || !interactive) return;
    clearHint();
    selectSquare(row, col, fen, turn, effectivePlayerColor, interactive);
    const pending = consumePendingMove();
    if (pending) {
      if (onMove) {
        onMove(pending);
      } else {
        makePlayerMove(pending);
      }
    }
  };

  const sortedMultiArrows = useMemo(() => {
    if (!multiArrows || multiArrows.length === 0) return [];
    return [...multiArrows].sort((a, b) => {
      if (Boolean(a.highlighted) !== Boolean(b.highlighted)) {
        return a.highlighted ? 1 : -1;
      }
      return b.rank - a.rank;
    });
  }, [multiArrows]);

  return (
    <div
      ref={containerRef}
      className="mx-auto select-none"
      style={{ width: `min(100%, ${svgWidth + 8}px)`, touchAction: 'manipulation' }}
    >
      <div
        className="rounded-xl overflow-hidden transition-shadow duration-300"
        style={{
          border: `4px solid ${boardTheme.outerBorderColor}`,
          boxShadow: boardTheme.outerGlow,
        }}
      >
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          width="100%"
          height="100%"
          style={{ display: 'block' }}
        >
          <defs>
            {/* Dynamic Board Surface Gradient */}
            <linearGradient id="boardSurfaceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={boardTheme.surfaceStops[0]} />
              <stop offset="50%" stopColor={boardTheme.surfaceStops[1]} />
              <stop offset="100%" stopColor={boardTheme.surfaceStops[2]} />
            </linearGradient>

            {/* Subtle organic wood / mineral fiber grain */}
            <pattern id="boardGrain" width="120" height="28" patternUnits="userSpaceOnUse">
              <path
                d="M0 7 Q30 4 60 7 T120 7 M0 19 Q40 22 80 19 T120 19"
                fill="none"
                stroke={boardTheme.grainStroke}
                strokeWidth="0.6"
                opacity={boardTheme.grainOpacity}
              />
            </pattern>
          </defs>

          {/* Board surface */}
          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="url(#boardSurfaceGrad)" />
          <rect x={0} y={0} width={svgWidth} height={svgHeight} fill="url(#boardGrain)" />

          {/* Subtle inner framing line wrapping grid */}
          <rect
            x={padding - 4}
            y={padding - 4}
            width={8 * cellSize + 8}
            height={9 * cellSize + 8}
            rx={2}
            fill="none"
            stroke={boardTheme.innerFrameStroke}
            strokeWidth={Math.max(1.2, cellSize * 0.025)}
            opacity={0.7}
          />

          <BoardGrid
            cellSize={cellSize}
            padding={padding}
            showCoordinates={showCoordinates}
            flipped={flipped}
            theme={boardTheme}
          />

          {lastMove && (
            <LastMoveHighlight
              fromRow={lastMove.fromRow}
              fromCol={lastMove.fromCol}
              toRow={lastMove.toRow}
              toCol={lastMove.toCol}
              cellSize={cellSize}
              padding={padding}
              flipped={flipped}
            />
          )}

          {hintMove && (
            <HintHighlight
              fromRow={hintMove.from[0]}
              fromCol={hintMove.from[1]}
              toRow={hintMove.to[0]}
              toCol={hintMove.to[1]}
              cellSize={cellSize}
              padding={padding}
              flipped={flipped}
            />
          )}

          <CheckHighlight
            fen={fen}
            cellSize={cellSize}
            padding={padding}
            flipped={flipped}
          />

          {pieces.map((p) => {
            const isRedPiece = p.pieceCode >= 1 && p.pieceCode <= 7;
            const isTopSide = flipped ? isRedPiece : !isRedPiece;
            return (
              <Piece
                key={p.id}
                pieceId={p.id}
                pieceCode={p.pieceCode}
                row={p.row}
                col={p.col}
                cellSize={cellSize}
                padding={padding}
                flipped={flipped}
                canInteract={interactive}
                rotate180={Boolean(rotateTopPieces && isTopSide)}
                pieceTheme={pieceTheme}
                isSelected={
                  selectedSquare?.[0] === p.row && selectedSquare?.[1] === p.col
                }
              />
            );
          })}

          {showLegalMoves && interactive && (
            <LegalMoves
              legalMoves={legalMoves}
              board={board || new Uint8Array(90)}
              cellSize={cellSize}
              padding={padding}
              flipped={flipped}
            />
          )}

          {/* Render Multi-PV ranked arrows above pieces so short moves stay clearly visible */}
          {sortedMultiArrows.map((arrow) => (
            <HintHighlight
              key={`pv-${arrow.rank}-${arrow.from[0]}${arrow.from[1]}-${arrow.to[0]}${arrow.to[1]}`}
              fromRow={arrow.from[0]}
              fromCol={arrow.from[1]}
              toRow={arrow.to[0]}
              toCol={arrow.to[1]}
              cellSize={cellSize}
              padding={padding}
              flipped={flipped}
              variant={`pv${arrow.rank}`}
              label={String(arrow.rank)}
              highlighted={arrow.highlighted}
            />
          ))}

          {/* Hit targets */}
          {Array.from({ length: 10 }, (_, r) =>
            Array.from({ length: 9 }, (_, c) => (
              <rect
                key={`hit-${r}-${c}`}
                x={colToX(c, cellSize, padding, flipped) - cellSize * 0.48}
                y={rowToY(r, cellSize, padding, flipped) - cellSize * 0.48}
                width={cellSize * 0.96}
                height={cellSize * 0.96}
                fill="transparent"
                style={{ cursor: interactive || Boolean(onSquareClick) ? 'pointer' : 'default' }}
                onClick={() => handleClick(r, c)}
              />
            )),
          )}
        </svg>
      </div>
    </div>
  );
};
