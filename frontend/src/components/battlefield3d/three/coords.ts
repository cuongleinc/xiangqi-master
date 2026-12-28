import * as THREE from 'three';
import type { CameraPreset } from '../types';

export const CELL = 1.15;
export const BOARD_HALF_W = 4 * CELL; // 4.6
export const RIVER_EXTRA_GAP = 1.05; // extra scenic river gap between rank 4 and rank 5
export const BOARD_HALF_H = 4.5 * CELL + RIVER_EXTRA_GAP / 2; // 5.70
export const RIVER_HALF_DEPTH = 1.02; // nearly 2x wider flowing Chu-Han River!

/**
 * Convert Xiangqi logical coordinates (row 0..9, col 0..8) to Three.js world space.
 * - Red (row 0..4) sits on the South side (+Z), shifted by +RIVER_EXTRA_GAP/2.
 * - Black (row 5..9) sits on the North side (-Z), shifted by -RIVER_EXTRA_GAP/2.
 * - File a (col 0) is West (-X), file i (col 8) is East (+X).
 * - Wide Chu-Han River is centered at Z = 0.
 */
export function boardToWorld(row: number, col: number, y = 0): THREE.Vector3 {
  const gapShift = row <= 4 ? RIVER_EXTRA_GAP / 2 : -RIVER_EXTRA_GAP / 2;
  return new THREE.Vector3((col - 4) * CELL, y, (4.5 - row) * CELL + gapShift);
}

/**
 * Convert Three.js world XZ coordinates back to the nearest Xiangqi square
 * if within board bounds and snap tolerance (accounting for widened river gap).
 */
export function worldToBoard(x: number, z: number): [number, number] | null {
  const colF = x / CELL + 4;
  const zUnshifted = z >= 0 ? z - RIVER_EXTRA_GAP / 2 : z + RIVER_EXTRA_GAP / 2;
  const rowF = 4.5 - zUnshifted / CELL;
  const col = Math.round(colF);
  const row = Math.round(rowF);
  if (row < 0 || row > 9 || col < 0 || col > 8) return null;
  if (Math.abs(colF - col) > 0.56 || Math.abs(rowF - row) > 0.56) return null;
  return [row, col];
}

export function getCameraPresetPose(
  preset: CameraPreset,
  flipped: boolean,
  aspect = 1.6,
): { position: THREE.Vector3; target: THREE.Vector3 } {
  const sign = flipped ? -1 : 1;
  let position: THREE.Vector3;
  let target: THREE.Vector3;

  switch (preset) {
    case 'overhead':
      position = new THREE.Vector3(0, 20.6, 2.5 * sign);
      target = new THREE.Vector3(0, 0, 0.2 * sign);
      break;
    case 'diorama':
      position = new THREE.Vector3(0, 9.2, 15.6 * sign);
      target = new THREE.Vector3(0, 0.45, 0.05 * sign);
      break;
    case 'tactical':
    default:
      position = new THREE.Vector3(0, 14.8, 12.2 * sign);
      target = new THREE.Vector3(0, 0.15, 0.45 * sign);
      break;
  }

  // Smoothly pull camera back on narrower viewports / portrait mobile so all 9 files remain visible
  const safeAspect = Math.max(0.42, aspect);
  if (safeAspect < 1.56) {
    const pull = Math.min(2.9, 1.56 / safeAspect);
    const offset = position.clone().sub(target).multiplyScalar(pull);
    position = target.clone().add(offset);
  }

  return { position, target };
}

export function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
