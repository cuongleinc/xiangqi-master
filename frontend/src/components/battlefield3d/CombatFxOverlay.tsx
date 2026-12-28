import React, { useEffect, useRef } from 'react';
import type { CombatSequence3D } from './types';

interface CombatFxOverlayProps {
  width: number;
  height: number;
  padX: number;
  padY: number;
  cellSize: number;
  flipped: boolean;
  activeCombat: CombatSequence3D | null;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'spark' | 'smoke' | 'debris';
}

function gridX(col: number, padX: number, cellSize: number, flipped: boolean): number {
  const dc = flipped ? 8 - col : col;
  return padX + dc * cellSize;
}

function gridY(row: number, padY: number, cellSize: number, flipped: boolean): number {
  const dr = flipped ? row : 9 - row;
  return padY + dr * cellSize;
}

/**
 * Dedicated Foreground 60fps Combat FX Canvas mounted ABOVE all 3D figurines
 * (zIndex: 620, translateZ(42px)). Runs rAF ONLY during an active capture duel!
 */
export const CombatFxOverlay: React.FC<CombatFxOverlayProps> = ({
  width,
  height,
  padX,
  padY,
  cellSize,
  flipped,
  activeCombat,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeCombat || width <= 0 || height <= 0) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const c = activeCombat;
    const fx = gridX(c.fromCol, padX, cellSize, flipped);
    const fy = gridY(c.fromRow, padY, cellSize, flipped);
    const tx = gridX(c.toCol, padX, cellSize, flipped);
    const ty = gridY(c.toRow, padY, cellSize, flipped);
    const dx = tx - fx;
    const dy = ty - fy;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);

    const particles: BurstParticle[] = [];
    let impactBurstSpawned = false;

    const spawnEliminationBurst = () => {
      // 28 directional embers + drifting smoke puffs on target elimination
      for (let i = 0; i < 20; i++) {
        const ang = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.3;
        const speed = cellSize * (1.8 + Math.random() * 2.8);
        particles.push({
          x: tx,
          y: ty - cellSize * 0.15,
          vx: Math.cos(ang) * speed + Math.cos(angle) * cellSize * 0.85,
          vy: Math.sin(ang) * speed + Math.sin(angle) * cellSize * 0.85,
          life: 0,
          maxLife: 0.44 + Math.random() * 0.25,
          color:
            i % 4 === 0
              ? '#FFFFFF'
              : i % 2 === 0
                ? c.accent
                : c.skill === 'cannon' || c.skill === 'chariot'
                  ? '#EF4444'
                  : '#FFE17D',
          size: 2.8 + Math.random() * 3.4,
          kind: c.skill === 'elephant' && i % 3 === 0 ? 'debris' : 'spark',
        });
      }
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const speed = cellSize * (0.4 + Math.random() * 0.8);
        particles.push({
          x: tx + (Math.random() - 0.5) * cellSize * 0.3,
          y: ty - cellSize * 0.1,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - cellSize * 0.4,
          life: 0,
          maxLife: 0.62 + Math.random() * 0.24,
          color:
            c.skill === 'cannon'
              ? 'rgba(72, 60, 52, 0.65)'
              : 'rgba(232, 212, 174, 0.55)',
          size: cellSize * (0.2 + Math.random() * 0.14),
          kind: 'smoke',
        });
      }
    };

    let rafId = 0;
    let lastTs = performance.now();

    const drawFrame = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const p = Math.min(1, Math.max(0, (ts - c.startedAt) / c.durationMs));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (!impactBurstSpawned && p >= c.impactPct) {
        impactBurstSpawned = true;
        spawnEliminationBurst();
      }

      // ─── 1. SOLDIER: Song Thương Đột Thứ (Twin Spear Double Thrust!) ───
      if (c.skill === 'soldier') {
        const drawSpear = (offsetPerp: number, startP: number, endP: number) => {
          if (p < startP || p > endP) return;
          const u = (p - startP) / (endP - startP);
          const thrust = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55;
          const reach = cellSize * (0.35 + thrust * 1.15);
          const baseReach = reach - cellSize * 1.4;

          ctx.save();
          ctx.translate(tx, ty - cellSize * 0.18);
          ctx.rotate(angle);
          ctx.translate(0, offsetPerp);
          ctx.globalAlpha = u < 0.8 ? 0.98 : (1 - u) / 0.2;

          // Bright thrust wind streak
          const sg = ctx.createLinearGradient(baseReach, 0, reach, 0);
          sg.addColorStop(0, 'rgba(253, 224, 71, 0)');
          sg.addColorStop(0.65, 'rgba(253, 224, 71, 0.92)');
          sg.addColorStop(1, '#FFFFFF');
          ctx.strokeStyle = sg;
          ctx.lineWidth = Math.max(4, cellSize * 0.085);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(baseReach, 0);
          ctx.lineTo(reach, 0);
          ctx.stroke();

          // Steel halberd spearhead tip
          ctx.fillStyle = '#F8FAFC';
          ctx.shadowColor = '#FDE047';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(reach + cellSize * 0.28, 0);
          ctx.lineTo(reach - cellSize * 0.12, -cellSize * 0.11);
          ctx.lineTo(reach - cellSize * 0.02, 0);
          ctx.lineTo(reach - cellSize * 0.12, cellSize * 0.11);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        drawSpear(-cellSize * 0.2, 0.08, 0.44);
        drawSpear(cellSize * 0.2, 0.2, 0.56);

        // Piercing X flash on target
        if (p >= c.impactPct && p <= c.impactPct + 0.3) {
          const k = (p - c.impactPct) / 0.3;
          ctx.save();
          ctx.translate(tx, ty - cellSize * 0.18);
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = '#FFFFFF';
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 16;
          ctx.lineWidth = Math.max(3, cellSize * 0.08 * (1 - k * 0.5));
          const len = cellSize * (0.45 + k * 0.45);
          ctx.beginPath();
          ctx.moveTo(-len, 0);
          ctx.lineTo(len, 0);
          ctx.moveTo(0, -len * 0.7);
          ctx.lineTo(0, len * 0.7);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ─── 2. ADVISOR: Loan Đao Trảm (Curved Twin Steel Dao Cleave!) ───
      else if (c.skill === 'advisor') {
        const drawSlashArc = (rot: number, startP: number, endP: number, mirror: number) => {
          if (p < startP || p > endP) return;
          const u = (p - startP) / (endP - startP);
          ctx.save();
          ctx.translate(tx, ty - cellSize * 0.2);
          ctx.rotate(angle + rot);
          ctx.scale(1, mirror);
          ctx.globalAlpha = Math.sin(u * Math.PI);

          // Wide outer golden blade sweep
          ctx.strokeStyle = '#F59E0B';
          ctx.shadowColor = '#FFE082';
          ctx.shadowBlur = 16;
          ctx.lineWidth = Math.max(10, cellSize * 0.24 * (1 - u * 0.4));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, cellSize * 0.78, -1.25 + u * 0.4, 0.25 + u * 0.75);
          ctx.stroke();

          // Gleaming razor-white steel core
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = Math.max(4, cellSize * 0.095);
          ctx.beginPath();
          ctx.arc(0, 0, cellSize * 0.78, -1.15 + u * 0.4, 0.15 + u * 0.75);
          ctx.stroke();
          ctx.restore();
        };

        drawSlashArc(-0.55, 0.1, 0.5, 1);
        drawSlashArc(0.55, 0.24, 0.64, -1);
      }

      // ─── 3. HORSE: Thiết Kỵ Đột Kích (Cavalry Wind Charge & Lance Pierce!) ───
      else if (c.skill === 'horse') {
        if (p >= 0.06 && p <= 0.6) {
          const u = (p - 0.06) / 0.54;
          const arcLift = Math.sin(u * Math.PI) * cellSize * 1.1;
          const lx = fx + dx * u;
          const ly = fy + dy * u - arcLift;

          ctx.save();
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.shadowColor = '#38BDF8';
          ctx.shadowBlur = 14;
          ctx.lineWidth = Math.max(5, cellSize * 0.13 * (1 - u * 0.35));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fx, fy - cellSize * 0.2);
          ctx.quadraticCurveTo((fx + tx) * 0.5, (fy + ty) * 0.5 - cellSize * 1.25, lx, ly - cellSize * 0.18);
          ctx.stroke();
          ctx.restore();
        }

        // Piercing cavalry lance shockwave cone bursting straight through target
        if (p >= c.impactPct - 0.04 && p <= c.impactPct + 0.36) {
          const k = (p - (c.impactPct - 0.04)) / 0.4;
          ctx.save();
          ctx.translate(tx, ty - cellSize * 0.22);
          ctx.rotate(angle);
          ctx.globalAlpha = 1 - k;

          const coneLen = cellSize * (0.9 + k * 0.9);
          const cg = ctx.createLinearGradient(-cellSize * 0.3, 0, coneLen, 0);
          cg.addColorStop(0, '#FFFFFF');
          cg.addColorStop(0.5, 'rgba(56, 189, 248, 0.9)');
          cg.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.moveTo(-cellSize * 0.25, -cellSize * 0.28 * (1 - k * 0.5));
          ctx.lineTo(coneLen, 0);
          ctx.lineTo(-cellSize * 0.25, cellSize * 0.28 * (1 - k * 0.5));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // ─── 4. CHARIOT: Chiến Xa Xung Phong (Blazing Twin Wheel Tracks + Battering Ram!) ───
      else if (c.skill === 'chariot') {
        if (p >= 0.04 && p <= 0.72) {
          const u = Math.min(1, (p - 0.04) / 0.36);
          const fade = p > 0.42 ? 1 - (p - 0.42) / 0.3 : 1;
          const trackW = cellSize * 0.24;

          for (const side of [-1, 1]) {
            ctx.save();
            ctx.globalAlpha = fade * 0.9;
            ctx.translate(fx, fy);
            ctx.rotate(angle);
            const tg = ctx.createLinearGradient(0, 0, dist * u, 0);
            tg.addColorStop(0, 'rgba(251, 146, 60, 0.15)');
            tg.addColorStop(0.75, 'rgba(251, 146, 60, 0.92)');
            tg.addColorStop(1, '#FFF7ED');
            ctx.strokeStyle = tg;
            ctx.shadowColor = '#F97316';
            ctx.shadowBlur = 12;
            ctx.lineWidth = Math.max(4, cellSize * 0.1);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, side * trackW);
            ctx.lineTo(dist * u, side * trackW);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Heavy golden-orange impact wave plowing through target
        if (p >= c.impactPct && p <= c.impactPct + 0.38) {
          const k = (p - c.impactPct) / 0.38;
          ctx.save();
          ctx.translate(tx, ty - cellSize * 0.15);
          ctx.rotate(angle);
          ctx.globalAlpha = 1 - k;
          ctx.strokeStyle = '#FB923C';
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 16;
          ctx.lineWidth = Math.max(6, cellSize * 0.16 * (1 - k * 0.5));
          ctx.beginPath();
          ctx.arc(-cellSize * 0.2, 0, cellSize * (0.45 + k * 0.85), -0.9, 0.9);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ─── 5. ELEPHANT: Thần Tượng Đạp (Seismic Earth Fissures + Stomp Shockwave!) ───
      else if (c.skill === 'elephant') {
        if (p >= c.impactPct && p <= 0.92) {
          const k = (p - c.impactPct) / (0.92 - c.impactPct);
          const crackAlpha = k < 0.7 ? 0.95 : (1 - k) / 0.3;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.globalAlpha = crackAlpha;

          // 7 jagged radiating earth fissure cracks
          const crackReach = cellSize * (0.35 + Math.min(1, k * 2.2) * 0.95);
          for (let i = 0; i < 7; i++) {
            const ang = (Math.PI * 2 * i) / 7 + 0.25;
            ctx.strokeStyle = '#2A1B10';
            ctx.lineWidth = Math.max(3, cellSize * 0.075 * (1 - k * 0.4));
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang - 0.12) * crackReach * 0.48, Math.sin(ang - 0.12) * crackReach * 0.38);
            ctx.lineTo(Math.cos(ang + 0.08) * crackReach, Math.sin(ang + 0.08) * crackReach * 0.82);
            ctx.stroke();

            ctx.strokeStyle = '#F59E0B';
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }

          // Twin seismic shockwave ellipses
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = Math.max(4, cellSize * 0.1 * (1 - k));
          ctx.beginPath();
          ctx.ellipse(0, 0, cellSize * (0.3 + k * 1.15), cellSize * (0.2 + k * 0.76), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ─── 6. CANNON: Thần Cơ Đại Pháo (Muzzle Blast -> High Parabolic Fireball!) ───
      else if (c.skill === 'cannon') {
        // Muzzle blast
        if (p < 0.26) {
          const k = p / 0.26;
          ctx.save();
          ctx.globalAlpha = 1 - k;
          const mg = ctx.createRadialGradient(fx, fy - cellSize * 0.18, 2, fx, fy - cellSize * 0.18, cellSize * (0.42 + k * 0.52));
          mg.addColorStop(0, '#FFFFFF');
          mg.addColorStop(0.38, '#FFB703');
          mg.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(fx, fy - cellSize * 0.18, cellSize * (0.42 + k * 0.52), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Giant flaming parabolic cannonball flying ABOVE all figurines
        if (p >= 0.06 && p <= c.impactPct + 0.02) {
          const u = Math.min(1, (p - 0.06) / (c.impactPct - 0.04));
          const liftMax = Math.min(cellSize * 2.8, Math.max(cellSize * 1.25, dist * 0.36));
          const arcLift = Math.sin(u * Math.PI) * liftMax;
          const bx = fx + dx * u;
          const by = fy + dy * u - arcLift - cellSize * 0.2;

          // Comet fire tail
          const uTail = Math.max(0, u - 0.18);
          const tailLift = Math.sin(uTail * Math.PI) * liftMax;
          const tx0 = fx + dx * uTail;
          const ty0 = fy + dy * uTail - tailLift - cellSize * 0.2;

          ctx.save();
          const tg = ctx.createLinearGradient(tx0, ty0, bx, by);
          tg.addColorStop(0, 'rgba(239, 68, 68, 0)');
          tg.addColorStop(0.55, 'rgba(249, 115, 22, 0.85)');
          tg.addColorStop(1, '#FFFBEB');
          ctx.strokeStyle = tg;
          ctx.lineWidth = Math.max(9, cellSize * 0.22);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx0, ty0);
          ctx.lineTo(bx, by);
          ctx.stroke();

          // Blazing iron cannonball
          ctx.fillStyle = '#0F172A';
          ctx.shadowColor = '#F97316';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(bx, by, Math.max(9, cellSize * 0.21), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(bx - 2, by - 2, Math.max(4, cellSize * 0.085), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Layered artillery fireball explosion
        if (p >= c.impactPct - 0.02) {
          const k = (p - (c.impactPct - 0.02)) / (1 - (c.impactPct - 0.02));
          const rBlast = cellSize * (0.4 + k * 1.45);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - k * 0.92);
          const eg = ctx.createRadialGradient(tx, ty - cellSize * 0.15, 4, tx, ty - cellSize * 0.15, rBlast);
          eg.addColorStop(0, '#FFFFFF');
          eg.addColorStop(0.24, '#FEF08A');
          eg.addColorStop(0.52, '#EA580C');
          eg.addColorStop(0.82, 'rgba(153, 27, 27, 0.72)');
          eg.addColorStop(1, 'rgba(127, 29, 29, 0)');
          ctx.fillStyle = eg;
          ctx.beginPath();
          ctx.arc(tx, ty - cellSize * 0.15, rBlast, 0, Math.PI * 2);
          ctx.fill();

          // Outer sharp shock ring
          ctx.strokeStyle = '#FFE082';
          ctx.lineWidth = Math.max(3, cellSize * 0.09 * (1 - k));
          ctx.beginPath();
          ctx.arc(tx, ty - cellSize * 0.15, rBlast * 0.92, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ─── 7. KING: Thiên Uy Trảm (Imperial Heavenly Sword Pillar!) ───
      else if (c.skill === 'king') {
        if (p >= 0.1 && p <= 0.78) {
          const k = (p - 0.1) / 0.68;
          const beamAlpha = k < 0.25 ? k / 0.25 : 1 - (k - 0.25) / 0.75;
          const beamW = cellSize * (0.36 + (1 - k) * 0.34);

          ctx.save();
          ctx.globalAlpha = beamAlpha;

          // Towering vertical golden pillar descending onto target
          const pg = ctx.createLinearGradient(tx - beamW, 0, tx + beamW, 0);
          pg.addColorStop(0, 'rgba(255, 224, 102, 0)');
          pg.addColorStop(0.3, 'rgba(255, 200, 50, 0.75)');
          pg.addColorStop(0.5, '#FFFFFF');
          pg.addColorStop(0.7, 'rgba(255, 200, 50, 0.75)');
          pg.addColorStop(1, 'rgba(255, 224, 102, 0)');
          ctx.fillStyle = pg;
          ctx.fillRect(tx - beamW, 0, beamW * 2, ty + cellSize * 0.12);

          // Glowing imperial seal circle beneath target
          ctx.strokeStyle = '#FFE066';
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 16;
          ctx.lineWidth = Math.max(3, cellSize * 0.06);
          ctx.beginPath();
          ctx.ellipse(tx, ty, cellSize * (0.55 + k * 0.55), cellSize * (0.3 + k * 0.3), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // ─── Universal Kill Burst Particles (Sparks, Debris, Gunsmoke) ───
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i]!;
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'debris') {
          pt.vy += cellSize * 4.5 * dt; // gravity for elephant stone debris
        } else {
          pt.vx *= 0.92;
          pt.vy *= 0.92;
        }
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        const r =
          pt.kind === 'smoke'
            ? pt.size * (0.7 + (1 - alpha) * 1.1)
            : pt.size * (0.4 + alpha * 0.6);
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ─── Bold Floating Kill Callout Stamp + Skill Name Ribbon (ALWAYS ABOVE ALL PIECES!) ───
      const stampStart = c.impactPct - 0.04;
      if (p >= stampStart && p <= 0.98) {
        const k = (p - stampStart) / (0.98 - stampStart);
        const pop = k < 0.18 ? 0.45 + (k / 0.18) * 0.85 : 1.3 - (k - 0.18) * 0.25;
        const stampY = Math.max(48, ty - cellSize * (0.95 + k * 0.55));
        const alpha = k > 0.72 ? (1 - k) / 0.28 : 1;

        ctx.save();
        ctx.translate(tx, stampY);
        ctx.globalAlpha = alpha;

        // Big calligraphic strike character
        ctx.save();
        ctx.scale(pop, pop);
        ctx.font = `900 ${Math.max(30, Math.round(cellSize * 0.82))}px "Ma Shan Zheng", "Noto Serif SC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 7;
        ctx.strokeStyle = '#2B0B0B';
        ctx.strokeText(c.callout, 0, 0);
        ctx.fillStyle = c.accent;
        ctx.shadowColor = c.attackerIsRed ? '#EF4444' : '#3B82F6';
        ctx.shadowBlur = 16;
        ctx.fillText(c.callout, 0, 0);
        ctx.restore();

        // Crisp dark-lacquer skill name badge beneath callout
        const label = c.skillName;
        ctx.font = `700 ${Math.max(11, Math.round(cellSize * 0.22))}px "Be Vietnam Pro", system-ui, sans-serif`;
        const tw = ctx.measureText(label).width;
        const pw = tw + 18;
        const ph = 20;
        const py = cellSize * 0.44;
        ctx.fillStyle = 'rgba(20, 14, 10, 0.9)';
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(-pw / 2, py - ph / 2, pw, ph, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFF7E6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, py + 0.5);
        ctx.restore();
      }

      if (p < 1 || particles.length > 0) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [activeCombat, width, height, padX, padY, cellSize, flipped]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: `${width}px`,
        height: `${height}px`,
        pointerEvents: 'none',
        zIndex: 620,
        transform: 'translateZ(42px)',
      }}
    />
  );
};
