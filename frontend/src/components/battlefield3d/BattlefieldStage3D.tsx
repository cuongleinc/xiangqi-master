import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getPiece, indexFromRowCol, parseFen } from '@repo/xiangqi-core';
import { Color } from '@repo/shared';
import { useBattlefield3dStore } from '../../stores/battlefield3d.store';
import { CAMERA_PRESET_CONFIG, type TrackedPiece3D } from './types';
import { useBattlefieldSprites } from './sprite-loader';
import { TerrainCanvas } from './TerrainCanvas';
import { PieceFigurine3D } from './PieceFigurine3D';
import { CombatFxOverlay } from './CombatFxOverlay';

export const BattlefieldStage3D: React.FC = () => {
  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 960, h: 760 });
  const [parallax, setParallax] = useState({ rx: 0, ry: 0 });
  const [shaking, setShaking] = useState(false);
  const [cannonAdvancing, setCannonAdvancing] = useState(false);

  const { sprites, terrainImg, terrainMissing } = useBattlefieldSprites();

  const fen = useBattlefield3dStore((s) => s.fen);
  const turn = useBattlefield3dStore((s) => s.turn);
  const playerColor = useBattlefield3dStore((s) => s.playerColor);
  const status = useBattlefield3dStore((s) => s.status);
  const isAiThinking = useBattlefield3dStore((s) => s.isAiThinking);
  const flipped = useBattlefield3dStore((s) => s.flipped);
  const lastMoveUci = useBattlefield3dStore((s) => s.lastMoveUci);
  const selectedSquare = useBattlefield3dStore((s) => s.selectedSquare);
  const legalMoves = useBattlefield3dStore((s) => s.legalMoves);
  const hintArrow = useBattlefield3dStore((s) => s.hintArrow);
  const checkedKingColor = useBattlefield3dStore((s) => s.checkedKingColor);
  const checkBannerText = useBattlefield3dStore((s) => s.checkBannerText);
  const cameraPreset = useBattlefield3dStore((s) => s.cameraPreset);
  const fxEvents = useBattlefield3dStore((s) => s.fxEvents);
  const activeCombat = useBattlefield3dStore((s) => s.activeCombat);
  const shakeTick = useBattlefield3dStore((s) => s.shakeTick);
  const selectOrMoveSquare = useBattlefield3dStore((s) => s.selectOrMoveSquare);

  useEffect(() => {
    const measure = () => {
      const el = stageRef.current;
      if (!el) return;
      setBox({ w: el.clientWidth, h: el.clientHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    if (!activeCombat || activeCombat.skill !== 'cannon') {
      setCannonAdvancing(true);
      return;
    }
    setCannonAdvancing(false);
    const id = window.setTimeout(() => setCannonAdvancing(true), 600);
    return () => window.clearTimeout(id);
  }, [activeCombat]);

  useEffect(() => {
    if (shakeTick === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setShaking(true);
    const id = window.setTimeout(() => setShaking(false), 210);
    return () => window.clearTimeout(id);
  }, [shakeTick]);

  const cam = CAMERA_PRESET_CONFIG[cameraPreset];
  const isInteractive = status === 'playing' && !isAiThinking && turn === playerColor;

  // Match 3:4 war-camp battlefield framing around the 9x10 grid so tents, palisades & daises shine!
  const padXCells = 1.55;
  const padYCells = 1.75;
  const maxBoardW = Math.max(280, box.w - 48);
  const maxBoardH = Math.max(340, box.h - (cam.pitchDeg > 25 ? 84 : 76));

  const cellSize = Math.max(
    28,
    Math.min(
      64,
      Math.floor(
        Math.min(
          maxBoardW / (8 + padXCells * 2),
          maxBoardH / (9 + padYCells * 2),
        ),
      ),
    ),
  );
  const padX = Math.round(cellSize * padXCells);
  const padY = Math.round(cellSize * padYCells);
  const boardW = Math.round(8 * cellSize + padX * 2);
  const boardH = Math.round(9 * cellSize + padY * 2);
  const slabThickness = 26;

  // Stable piece UID tracking for smooth marching glide
  const prevPiecesRef = useRef<TrackedPiece3D[]>([]);
  const nextUidRef = useRef(1);

  const pieces = useMemo<TrackedPiece3D[]>(() => {
    let board: Uint8Array;
    try {
      board = parseFen(fen).board;
    } catch {
      return [];
    }

    const current: Array<{ pieceCode: number; row: number; col: number }> = [];
    for (let r = 0; r < 10; r++) {
      for (let c = 0; c < 9; c++) {
        const p = getPiece(board, indexFromRowCol(r, c));
        if (p !== 0) current.push({ pieceCode: p, row: r, col: c });
      }
    }

    const prev = prevPiecesRef.current;
    const used = new Set<number>();
    const assigned = new Array<TrackedPiece3D>(current.length);

    for (let i = 0; i < current.length; i++) {
      const cur = current[i]!;
      const idx = prev.findIndex(
        (p, pi) => !used.has(pi) && p.pieceCode === cur.pieceCode && p.row === cur.row && p.col === cur.col,
      );
      if (idx !== -1) {
        used.add(idx);
        assigned[i] = { ...cur, id: prev[idx]!.id };
      }
    }

    for (let i = 0; i < current.length; i++) {
      if (assigned[i]) continue;
      const cur = current[i]!;
      let bestIdx = -1;
      let bestDist = Infinity;
      for (let pi = 0; pi < prev.length; pi++) {
        if (used.has(pi) || prev[pi]!.pieceCode !== cur.pieceCode) continue;
        const d = Math.abs(prev[pi]!.row - cur.row) + Math.abs(prev[pi]!.col - cur.col);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = pi;
        }
      }
      if (bestIdx !== -1) {
        used.add(bestIdx);
        assigned[i] = { ...cur, id: prev[bestIdx]!.id };
      } else {
        assigned[i] = { ...cur, id: `b3d-${nextUidRef.current++}` };
      }
    }

    prevPiecesRef.current = assigned;
    return assigned;
  }, [fen]);

  const toScreenX = (col: number) => padX + (flipped ? 8 - col : col) * cellSize;
  const toScreenY = (row: number) => padY + (flipped ? row : 9 - row) * cellSize;

  const lastMoveTo = useMemo(() => {
    if (!lastMoveUci || lastMoveUci.length !== 4) return null;
    const c = lastMoveUci.charCodeAt(2) - 97;
    const r = parseInt(lastMoveUci[3]!, 10);
    return Number.isNaN(r) ? null : [r, c];
  }, [lastMoveUci]);

  const combatVector = useMemo(() => {
    if (!activeCombat) return null;
    const fx = toScreenX(activeCombat.fromCol);
    const fy = toScreenY(activeCombat.fromRow);
    const tx = toScreenX(activeCombat.toCol);
    const ty = toScreenY(activeCombat.toRow);
    const len = Math.max(1, Math.hypot(tx - fx, ty - fy));
    return { dx: (tx - fx) / len, dy: (ty - fy) / len };
  }, [activeCombat, cellSize, padX, padY, flipped]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (selectedSquare || cameraPreset === 'overhead') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setParallax({ rx: -ny * 4, ry: nx * 4.5 });
  };

  const handleMouseLeave = () => setParallax({ rx: 0, ry: 0 });

  const shakeOffsetX = shaking ? 4 : 0;
  const shakeOffsetY = shaking ? -3 : 0;

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
      style={{
        perspective: '1080px',
        perspectiveOrigin: '50% 42%',
      }}
    >
      {/* Non-blocking Check Alert Banner */}
      {checkBannerText && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-50 animate-modal-in">
          <div className="px-5 py-1.5 rounded-full bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#7F1D1D] border border-brass-light/80 text-ivory font-display text-lg font-bold tracking-widest shadow-[0_0_28px_rgba(220,38,38,0.85)]">
            ⚔ {checkBannerText}
          </div>
        </div>
      )}

      {/* Subtle hint if user hasn't synced the generated AAA assets into public/images/battlefield3d yet */}
      {terrainMissing && (
        <div className="pointer-events-none fixed bottom-14 left-3 z-40 px-3 py-1.5 rounded-lg bg-[#16120D]/90 border border-amber/45 text-[10.5px] font-mono text-amber">
          Chưa copy ảnh 3D vào public/images/battlefield3d/ (đang hiển thị chế độ dự phòng)
        </div>
      )}

      {/* True Extruded 3D War-Table Diorama Rig */}
      <div
        className="relative"
        style={{
          width: `${boardW}px`,
          height: `${boardH}px`,
          transformStyle: 'preserve-3d',
          transform: `translate3d(${shakeOffsetX}px, ${shakeOffsetY}px, 0) scale(${cam.scale}) rotateX(${cam.pitchDeg + parallax.rx}deg) rotateY(${parallax.ry}deg)`,
          transition: shaking
            ? 'transform 55ms linear'
            : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* 3D Extruded Stone & Bronze Front Slab Thickness */}
        {cam.pitchDeg > 0 && (
          <div
            className="pointer-events-none absolute left-0 right-0 rounded-b-xl"
            style={{
              bottom: `${-slabThickness}px`,
              height: `${slabThickness}px`,
              background:
                'linear-gradient(180deg, #5C4326 0%, #3A2916 55%, #1E140B 100%)',
              borderBottom: '2px solid #8A6838',
              borderLeft: '2px solid #4A351D',
              borderRight: '2px solid #4A351D',
              transformOrigin: '50% 0%',
              transform: 'rotateX(-90deg)',
              boxShadow: '0 24px 48px rgba(0, 0, 0, 0.85)',
            }}
          >
            {/* Carved bronze corner rivets & horizontal trim */}
            <div className="w-full h-[3px] mt-1.5 bg-gradient-to-r from-[#5C4326] via-[#C99B4C] to-[#5C4326] opacity-75" />
          </div>
        )}

        {/* Ground Plane: High-DPI War-Camp Battlefield + Animated River + Combat VFX */}
        <TerrainCanvas
          width={boardW}
          height={boardH}
          padX={padX}
          padY={padY}
          cellSize={cellSize}
          flipped={flipped}
          terrainImg={terrainImg}
          pieces={pieces}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          lastMoveUci={lastMoveUci}
          checkedKingColor={checkedKingColor}
          hintArrow={hintArrow}
          fxEvents={fxEvents}
        />

        {/* Upright Counter-Tilted AAA 3D Figurines + High-Contrast Medallions */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Temporary Defender Ghost Figurine for directional hit / knockback / elimination */}
          {activeCombat && (
            <PieceFigurine3D
              key={`def-ghost-${activeCombat.id}`}
              pieceCode={activeCombat.defenderCode}
              spriteUrl={sprites[activeCombat.defenderCode]}
              xPx={toScreenX(activeCombat.toCol)}
              yPx={toScreenY(activeCombat.toRow)}
              cellSize={cellSize}
              pitchDeg={cam.pitchDeg}
              zIndex={445}
              isSelected={false}
              isChecked={false}
              isLastMove={false}
              isInteractive={false}
              combatRole="defender"
              combatSkill={activeCombat.skill}
              combatVector={combatVector}
            />
          )}

          {pieces.map((p) => {
            const isAttacker =
              activeCombat !== null &&
              activeCombat.toRow === p.row &&
              activeCombat.toCol === p.col &&
              activeCombat.attackerCode === p.pieceCode;

            // Keep Cannon standing at its firing square while the flaming cannonball flies, then advance!
            const holdCannonBack =
              isAttacker && activeCombat?.skill === 'cannon' && !cannonAdvancing;
            const displayRow = holdCannonBack ? activeCombat.fromRow : p.row;
            const displayCol = holdCannonBack ? activeCombat.fromCol : p.col;
            const xPx = toScreenX(displayCol);
            const yPx = toScreenY(displayRow);
            const isSel =
              selectedSquare?.[0] === p.row && selectedSquare?.[1] === p.col;
            const isChecked =
              (checkedKingColor === Color.RED && p.pieceCode === 1) ||
              (checkedKingColor === Color.BLACK && p.pieceCode === 8);
            const isLast =
              lastMoveTo !== null && lastMoveTo[0] === p.row && lastMoveTo[1] === p.col;

            const visualRow = flipped ? displayRow : 9 - displayRow;
            const zIndex = 20 + visualRow * 10 + (displayCol === 4 ? 1 : 0);

            return (
              <PieceFigurine3D
                key={p.id}
                pieceCode={p.pieceCode}
                spriteUrl={sprites[p.pieceCode]}
                xPx={xPx}
                yPx={yPx}
                cellSize={cellSize}
                pitchDeg={cam.pitchDeg}
                zIndex={zIndex}
                isSelected={isSel}
                isChecked={isChecked}
                isLastMove={isLast}
                isInteractive={isInteractive}
                combatRole={isAttacker ? 'attacker' : null}
                combatSkill={isAttacker ? activeCombat.skill : null}
                combatVector={isAttacker ? combatVector : null}
              />
            );
          })}
        </div>

        {/* Dedicated Foreground 60fps Combat FX Canvas (ALWAYS ABOVE ALL PIECES!) */}
        <CombatFxOverlay
          width={boardW}
          height={boardH}
          padX={padX}
          padY={padY}
          cellSize={cellSize}
          flipped={flipped}
          activeCombat={activeCombat}
        />

        {/* Native Perspective-Projected Pointer Hit Targets */}
        <div
          className="absolute inset-0"
          style={{ zIndex: 520, transform: 'translateZ(18px)' }}
        >
          {Array.from({ length: 10 }, (_, r) =>
            Array.from({ length: 9 }, (_, c) => {
              const cx = toScreenX(c);
              const cy = toScreenY(r);
              return (
                <button
                  key={`hit3d-${r}-${c}`}
                  type="button"
                  aria-label={`${String.fromCharCode(97 + c)}${r}`}
                  onClick={() => selectOrMoveSquare(r, c)}
                  style={{
                    position: 'absolute',
                    left: `${cx - cellSize * 0.46}px`,
                    top: `${cy - cellSize * 0.46}px`,
                    width: `${cellSize * 0.92}px`,
                    height: `${cellSize * 0.92}px`,
                    background: 'transparent',
                    border: 'none',
                    cursor: isInteractive ? 'pointer' : 'default',
                  }}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
};
