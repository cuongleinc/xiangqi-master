import React, { useEffect, useRef } from 'react';
import { Color } from '@repo/shared';
import type {
  FxEvent3D,
  HintArrow3D,
  LegalMoveTarget3D,
  TrackedPiece3D,
} from './types';
import { uciToCoords } from '../../lib/notation';

interface TerrainCanvasProps {
  width: number;
  height: number;
  padX: number;
  padY: number;
  cellSize: number;
  flipped: boolean;
  terrainImg: HTMLImageElement | null;
  pieces: TrackedPiece3D[];
  selectedSquare: [number, number] | null;
  legalMoves: LegalMoveTarget3D[];
  lastMoveUci: string | null;
  checkedKingColor: Color | null;
  hintArrow: HintArrow3D | null;
  fxEvents: FxEvent3D[];
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface RingParticle {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  maxR: number;
  color: string;
  lineWidth: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gridX(col: number, padX: number, cellSize: number, flipped: boolean): number {
  const dc = flipped ? 8 - col : col;
  return padX + dc * cellSize;
}

function gridY(row: number, padY: number, cellSize: number, flipped: boolean): number {
  const dr = flipped ? row : 9 - row;
  return padY + dr * cellSize;
}

const CANNON_SOLDIER_POSTS: Array<[number, number]> = [
  [2, 1], [2, 7], [7, 1], [7, 7],
  [3, 0], [3, 2], [3, 4], [3, 6], [3, 8],
  [6, 0], [6, 2], [6, 4], [6, 6], [6, 8],
];

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dw: number,
  dh: number,
  flipped: boolean,
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstRatio = dw / Math.max(1, dh);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.save();
  if (flipped) {
    ctx.translate(dw, dh);
    ctx.rotate(Math.PI);
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  ctx.restore();
}

function drawStaticTerrain(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  padX: number,
  padY: number,
  cellSize: number,
  flipped: boolean,
  terrainImg: HTMLImageElement | null,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const boardLeft = padX;
  const boardRight = padX + 8 * cellSize;
  const boardTop = padY;
  const boardBot = padY + 9 * cellSize;
  const riverTop = padY + 4 * cellSize;
  const riverBot = padY + 5 * cellSize;

  if (terrainImg) {
    drawCoverImage(ctx, terrainImg, width, height, flipped);
    // Subtle warm sunlit grade so ivory grid pops cleanly across the camp clearing
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.25,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    grad.addColorStop(0, 'rgba(255, 232, 180, 0.06)');
    grad.addColorStop(1, 'rgba(34, 22, 12, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else {
    // Fallback procedural sandy battlefield (only used before camp-battlefield.jpg is copied)
    const rng = mulberry32(42917);
    const baseGrad = ctx.createLinearGradient(0, height, width, 0);
    baseGrad.addColorStop(0, '#A67E4A');
    baseGrad.addColorStop(0.5, '#D8B782');
    baseGrad.addColorStop(1, '#8D693E');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < 320; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(90,66,36,0.14)' : 'rgba(255,240,208,0.14)';
      ctx.fillRect(rng() * width, rng() * height, 2, 2);
    }
  }

  // Luminous Ivory-Gold Etched Battlefield Grid
  const drawGridLines = (strokeStyle: string, lineWidth: number, offsetY: number) => {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();

    for (let r = 0; r < 10; r++) {
      const y = gridY(r, padY, cellSize, flipped) + offsetY;
      ctx.moveTo(boardLeft, y);
      ctx.lineTo(boardRight, y);
    }

    for (let c = 0; c < 9; c++) {
      const x = gridX(c, padX, cellSize, flipped);
      if (c === 0 || c === 8) {
        ctx.moveTo(x, boardTop + offsetY);
        ctx.lineTo(x, boardBot + offsetY);
      } else {
        ctx.moveTo(x, boardTop + offsetY);
        ctx.lineTo(x, riverTop + offsetY);
        ctx.moveTo(x, riverBot + offsetY);
        ctx.lineTo(x, boardBot + offsetY);
      }
    }

    const palaces: Array<[number, number]> = [
      [0, 2],
      [7, 9],
    ];
    for (const [r1, r2] of palaces) {
      ctx.moveTo(gridX(3, padX, cellSize, flipped), gridY(r1, padY, cellSize, flipped) + offsetY);
      ctx.lineTo(gridX(5, padX, cellSize, flipped), gridY(r2, padY, cellSize, flipped) + offsetY);
      ctx.moveTo(gridX(5, padX, cellSize, flipped), gridY(r1, padY, cellSize, flipped) + offsetY);
      ctx.lineTo(gridX(3, padX, cellSize, flipped), gridY(r2, padY, cellSize, flipped) + offsetY);
    }
    ctx.stroke();
  };

  drawGridLines('rgba(58, 38, 16, 0.72)', Math.max(3.6, cellSize * 0.068), 1.6);
  drawGridLines('#FFF5DE', Math.max(1.8, cellSize * 0.036), 0);

  // Double-ring ornate compass medallions at intersections
  const ringR = cellSize * 0.14;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const ix = gridX(c, padX, cellSize, flipped);
      const iy = gridY(r, padY, cellSize, flipped);

      ctx.strokeStyle = 'rgba(255, 245, 222, 0.68)';
      ctx.lineWidth = Math.max(1, cellSize * 0.02);
      ctx.beginPath();
      ctx.arc(ix, iy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(72, 48, 22, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(ix, iy, ringR * 0.56, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Cannon & Soldier L-shaped corner markers
  const gap = cellSize * 0.12;
  const arm = cellSize * 0.13;
  ctx.strokeStyle = '#FFF7E6';
  ctx.lineWidth = Math.max(1.6, cellSize * 0.032);
  for (const [r, c] of CANNON_SOLDIER_POSTS) {
    const ix = gridX(c, padX, cellSize, flipped);
    const iy = gridY(r, padY, cellSize, flipped);
    const showLeft = flipped ? c < 8 : c > 0;
    const showRight = flipped ? c > 0 : c < 8;

    const corners: Array<[number, number]> = [];
    if (showLeft) corners.push([-1, -1], [-1, 1]);
    if (showRight) corners.push([1, -1], [1, 1]);

    for (const [sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(ix + sx * (gap + arm), iy + sy * gap);
      ctx.lineTo(ix + sx * gap, iy + sy * gap);
      ctx.lineTo(ix + sx * gap, iy + sy * (gap + arm));
      ctx.stroke();
    }
  }
}

export const TerrainCanvas: React.FC<TerrainCanvasProps> = ({
  width,
  height,
  padX,
  padY,
  cellSize,
  flipped,
  terrainImg,
  pieces,
  selectedSquare,
  legalMoves,
  lastMoveUci,
  checkedKingColor,
  hintArrow,
  fxEvents,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const staticCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dynamicRef = useRef({
    pieces,
    selectedSquare,
    legalMoves,
    lastMoveUci,
    checkedKingColor,
    hintArrow,
    hasTerrainImg: Boolean(terrainImg),
  });
  const sparksRef = useRef<SparkParticle[]>([]);
  const ringsRef = useRef<RingParticle[]>([]);
  const seenFxRef = useRef<Set<number>>(new Set());

  dynamicRef.current = {
    pieces,
    selectedSquare,
    legalMoves,
    lastMoveUci,
    checkedKingColor,
    hintArrow,
    hasTerrainImg: Boolean(terrainImg),
  };

  useEffect(() => {
    for (const ev of fxEvents) {
      if (seenFxRef.current.has(ev.id)) continue;
      seenFxRef.current.add(ev.id);
      const x = gridX(ev.col, padX, cellSize, flipped);
      const y = gridY(ev.row, padY, cellSize, flipped);

      if (ev.kind === 'move') {
        ringsRef.current.push({
          x,
          y,
          life: 0,
          maxLife: 0.4,
          maxR: cellSize * 0.62,
          color: 'rgba(255, 240, 198, 0.85)',
          lineWidth: 2.5,
        });
      } else if (ev.kind === 'capture') {
        ringsRef.current.push({
          x,
          y,
          life: 0,
          maxLife: 0.65,
          maxR: cellSize * 1.15,
          color: 'rgba(255, 210, 96, 0.98)',
          lineWidth: 4.5,
        });
        ringsRef.current.push({
          x,
          y,
          life: 0,
          maxLife: 0.5,
          maxR: cellSize * 0.82,
          color: 'rgba(239, 68, 68, 0.95)',
          lineWidth: 3,
        });
        for (let i = 0; i < 22; i++) {
          const ang = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.35;
          const speed = cellSize * (1.4 + Math.random() * 2.5);
          sparksRef.current.push({
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            life: 0,
            maxLife: 0.4 + Math.random() * 0.28,
            color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#FFE17D' : '#F97316',
            size: 2.5 + Math.random() * 3.2,
          });
        }
      } else if (ev.kind === 'check') {
        ringsRef.current.push({
          x,
          y,
          life: 0,
          maxLife: 0.72,
          maxR: cellSize * 1.18,
          color: 'rgba(239, 68, 68, 0.95)',
          lineWidth: 5,
        });
      }
    }
    if (seenFxRef.current.size > 60) {
      seenFxRef.current = new Set(fxEvents.map((e) => e.id));
    }
  }, [fxEvents, padX, padY, cellSize, flipped]);

  useEffect(() => {
    if (width <= 0 || height <= 0) return;
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(width));
    off.height = Math.max(1, Math.round(height));
    drawStaticTerrain(off, width, height, padX, padY, cellSize, flipped, terrainImg);
    staticCanvasRef.current = off;
  }, [width, height, padX, padY, cellSize, flipped, terrainImg]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0 || height <= 0) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const riverTop = padY + 4 * cellSize;
    const riverBot = padY + 5 * cellSize;
    const riverH = riverBot - riverTop;

    const renderFrame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const tSec = ts / 1000;
      const dyn = dynamicRef.current;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Copy pre-baked sunlit war-camp terrain & ivory grid
      if (staticCanvasRef.current) {
        ctx.drawImage(staticCanvasRef.current, 0, 0, width, height);
      }

      // 2. Animated Turquoise River shimmer (opaque if fallback, translucent animated caustics over painted camp!)
      ctx.save();
      if (!dyn.hasTerrainImg) {
        const wGrad = ctx.createLinearGradient(0, riverTop, 0, riverBot);
        wGrad.addColorStop(0, '#88C9C3');
        wGrad.addColorStop(0.2, '#3C96A0');
        wGrad.addColorStop(0.5, '#267282');
        wGrad.addColorStop(0.8, '#368D98');
        wGrad.addColorStop(1, '#84C5BF');
        ctx.fillStyle = wGrad;
        ctx.fillRect(0, riverTop + cellSize * 0.12, width, riverH - cellSize * 0.24);
      }

      // Flowing translucent wave caustic ribbons
      for (let band = 0; band < 4; band++) {
        const baseY = riverTop + riverH * (0.24 + band * 0.18);
        const speed = 22 + band * 10;
        ctx.strokeStyle =
          band % 2 === 0
            ? 'rgba(225, 252, 248, 0.26)'
            : 'rgba(110, 222, 222, 0.22)';
        ctx.lineWidth = band === 1 ? 2.4 : 1.5;
        ctx.beginPath();
        for (let x = -40; x <= width + 40; x += 20) {
          const wave = Math.sin((x - tSec * speed) * 0.035 + band * 1.9) * 3.5;
          if (x === -40) ctx.moveTo(x, baseY + wave);
          else ctx.lineTo(x, baseY + wave);
        }
        ctx.stroke();
      }

      // Sparkling specular water glints
      for (let i = 0; i < 18; i++) {
        const sx = ((i * 97 + tSec * (26 + (i % 5) * 7)) % (width + 40)) - 20;
        const sy = riverTop + riverH * (0.2 + ((i * 37) % 62) / 100);
        const alpha = 0.18 + 0.5 * Math.max(0, Math.sin(tSec * 3.4 + i * 2.1));
        ctx.fillStyle = `rgba(235, 255, 252, ${alpha.toFixed(2)})`;
        ctx.fillRect(sx, sy, 8 + (i % 4) * 3, 1.5);
      }
      ctx.restore();

      // Engraved river calligraphy
      ctx.save();
      ctx.font = `700 ${Math.max(15, Math.round(cellSize * 0.39))}px "Ma Shan Zheng", "Noto Serif SC", serif`;
      ctx.fillStyle = 'rgba(255, 252, 240, 0.45)';
      ctx.shadowColor = 'rgba(14, 52, 62, 0.85)';
      ctx.shadowBlur = 4;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('楚  河', padX + cellSize * 2, riverTop + riverH * 0.52);
      ctx.fillText('漢  界', padX + cellSize * 6, riverTop + riverH * 0.52);
      ctx.restore();

      // 3. Long Diagonal Sunlight Cast Shadows (lower-left -> upper-right)
      for (const p of dyn.pieces) {
        const px = gridX(p.col, padX, cellSize, flipped);
        const py = gridY(p.row, padY, cellSize, flipped);
        const unitType = p.pieceCode <= 7 ? p.pieceCode : p.pieceCode - 7;
        const heightMult = unitType === 1 ? 1.32 : unitType === 3 ? 1.24 : unitType === 5 ? 1.18 : 0.96;

        ctx.fillStyle = 'rgba(38, 26, 16, 0.4)';
        ctx.beginPath();
        ctx.ellipse(
          px + cellSize * 0.38 * heightMult,
          py - cellSize * 0.2 * heightMult,
          cellSize * 0.44 * heightMult,
          cellSize * 0.22,
          -0.46,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      // 4. Last Move Golden Glow Rings
      if (dyn.lastMoveUci) {
        const lm = uciToCoords(dyn.lastMoveUci);
        if (lm) {
          for (const sq of [lm.from, lm.to]) {
            const lx = gridX(sq[1], padX, cellSize, flipped);
            const ly = gridY(sq[0], padY, cellSize, flipped);
            ctx.strokeStyle = 'rgba(255, 225, 125, 0.9)';
            ctx.lineWidth = Math.max(2.2, cellSize * 0.048);
            ctx.beginPath();
            ctx.arc(lx, ly, cellSize * 0.35, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // 5. Selected Piece Rotating Golden Aura Ring
      if (dyn.selectedSquare) {
        const sx = gridX(dyn.selectedSquare[1], padX, cellSize, flipped);
        const sy = gridY(dyn.selectedSquare[0], padY, cellSize, flipped);
        const pulse = 1 + Math.sin(tSec * 5.2) * 0.08;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(tSec * 1.5);
        ctx.strokeStyle = '#FFE17D';
        ctx.lineWidth = Math.max(2.8, cellSize * 0.056);
        ctx.setLineDash([9, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.44 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 6. Legal Destination Beacons & Crimson Capture Reticles
      for (const m of dyn.legalMoves) {
        const mx = gridX(m.col, padX, cellSize, flipped);
        const my = gridY(m.row, padY, cellSize, flipped);
        const p = 0.85 + Math.sin(tSec * 6 + m.row + m.col) * 0.15;

        if (m.isCapture) {
          ctx.strokeStyle = `rgba(255, 86, 86, ${(0.88 * p).toFixed(2)})`;
          ctx.lineWidth = Math.max(2.8, cellSize * 0.058);
          ctx.beginPath();
          ctx.arc(mx, my, cellSize * 0.43 * p, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(78, 224, 174, 0.42)';
          ctx.beginPath();
          ctx.arc(mx, my, cellSize * 0.21 * p, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF1B8';
          ctx.beginPath();
          ctx.arc(mx, my, cellSize * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Check Alert Crimson Halo
      if (dyn.checkedKingColor) {
        const kingCode = dyn.checkedKingColor === Color.RED ? 1 : 8;
        const king = dyn.pieces.find((p) => p.pieceCode === kingCode);
        if (king) {
          const kx = gridX(king.col, padX, cellSize, flipped);
          const ky = gridY(king.row, padY, cellSize, flipped);
          const p = 0.88 + Math.sin(tSec * 8.5) * 0.16;
          const rg = ctx.createRadialGradient(kx, ky, cellSize * 0.08, kx, ky, cellSize * 0.72 * p);
          rg.addColorStop(0, 'rgba(239, 68, 68, 0.65)');
          rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(kx, ky, cellSize * 0.72 * p, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 8. Hint Trajectory Golden Arc Arrow
      if (dyn.hintArrow) {
        const fx = gridX(dyn.hintArrow.from[1], padX, cellSize, flipped);
        const fy = gridY(dyn.hintArrow.from[0], padY, cellSize, flipped);
        const tx = gridX(dyn.hintArrow.to[1], padX, cellSize, flipped);
        const ty = gridY(dyn.hintArrow.to[0], padY, cellSize, flipped);
        const midX = (fx + tx) * 0.5;
        const midY = (fy + ty) * 0.5 - Math.hypot(tx - fx, ty - fy) * 0.18;

        ctx.save();
        ctx.strokeStyle = '#FFE17D';
        ctx.lineWidth = Math.max(4.5, cellSize * 0.09);
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255, 225, 125, 0.85)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(midX, midY, tx, ty);
        ctx.stroke();

        const ang = Math.atan2(ty - midY, tx - midX);
        const head = cellSize * 0.3;
        ctx.fillStyle = '#FFF5C4';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - head * Math.cos(ang - 0.5), ty - head * Math.sin(ang - 0.5));
        ctx.lineTo(tx - head * Math.cos(ang + 0.5), ty - head * Math.sin(ang + 0.5));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 9. Ambient Floating Golden Campfire Embers / Sunlit Dust Motes
      for (let i = 0; i < 16; i++) {
        const mx = ((i * 73 + tSec * (8 + (i % 4) * 3)) % width);
        const my = ((i * 119 - tSec * (11 + (i % 5) * 4)) % height + height) % height;
        const alpha = 0.22 + 0.35 * Math.sin(tSec * 2.5 + i * 1.7);
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(255, 168, 76, ${alpha.toFixed(2)})`
            : `rgba(255, 240, 196, ${(alpha * 0.75).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(mx, my, i % 4 === 0 ? 2.1 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 11. Expanding Shockwave & Dust Rings
      const nextRings: RingParticle[] = [];
      for (const r of ringsRef.current) {
        r.life += dt;
        if (r.life >= r.maxLife) continue;
        const k = r.life / r.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - k;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth * (1 - k * 0.5);
        ctx.beginPath();
        ctx.arc(r.x, r.y, cellSize * 0.16 + r.maxR * k, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        nextRings.push(r);
      }
      ringsRef.current = nextRings;

      // 12. Golden-Crimson Capture Sparks
      const nextSparks: SparkParticle[] = [];
      for (const s of sparksRef.current) {
        s.life += dt;
        if (s.life >= s.maxLife) continue;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.92;
        s.vy *= 0.92;
        const alpha = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        nextSparks.push(s);
      }
      sparksRef.current = nextSparks;

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [width, height, padX, padY, cellSize, flipped]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: `${width}px`, height: `${height}px`, display: 'block' }}
      className="rounded-xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] border-2 border-[#7A5B34] pointer-events-none"
    />
  );
};
