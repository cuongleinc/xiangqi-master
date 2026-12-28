import * as THREE from 'three';
import type { CameraPreset } from '../types';

export const CELL = 1.15;
export const BOARD_HALF_W = 4 * CELL; // 4.6
export const BOARD_HALF_H = 4.5 * CELL; // 5.175
export const RIVER_HALF_DEPTH = 0.62;

/**
 * Convert Xiangqi logical coordinates (row 0..9, col 0..8) to Three.js world space.
 * - Red (row 0..4) sits on the South side (+Z), moving toward -Z.
 * - Black (row 5..9) sits on the North side (-Z), moving toward +Z.
 * - File a (col 0) is West (-X), file i (col 8) is East (+X).
 * - Chu-Han River is centered at Z = 0.
 */
export function boardToWorld(row: number, col: number, y = 0): THREE.Vector3 {
  return new THREE.Vector3((col - 4) * CELL, y, (4.5 - row) * CELL);
}

/**
 * Convert Three.js world XZ coordinates back to the nearest Xiangqi square
 * if within board bounds and snap tolerance.
 */
export function worldToBoard(x: number, z: number): [number, number] | null {
  const colF = x / CELL + 4;
  const rowF = 4.5 - z / CELL;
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
      position = new THREE.Vector3(0, 19.2, 2.4 * sign);
      target = new THREE.Vector3(0, 0, 0.25 * sign);
      break;
    case 'diorama':
      position = new THREE.Vector3(0, 8.8, 14.4 * sign);
      target = new THREE.Vector3(0, 0.45, 0.1 * sign);
      break;
    case 'tactical':
    default:
      position = new THREE.Vector3(0, 14.0, 11.4 * sign);
      target = new THREE.Vector3(0, 0.15, 0.55 * sign);
      break;
  }

  // Smoothly pull camera back on narrower viewports / portrait mobile so all 9 files remain visible
  const safeAspect = Math.max(0.42, aspect);
  if (safeAspect < 1.38) {
    const pull = Math.min(2.2, 1.38 / safeAspect);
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
