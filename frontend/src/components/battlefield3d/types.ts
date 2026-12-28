import type { Color } from '@repo/shared';

export type CameraPreset = 'overhead' | 'tactical' | 'diorama';

export const CAMERA_PRESETS: CameraPreset[] = ['overhead', 'tactical', 'diorama'];

export const CAMERA_PRESET_CONFIG: Record<
  CameraPreset,
  { pitchDeg: number; scale: number; shortLabel: string; label: string }
> = {
  overhead: {
    pitchDeg: 0,
    scale: 0.96,
    shortLabel: '0°',
    label: 'Trực Diện',
  },
  tactical: {
    pitchDeg: 28,
    scale: 0.96,
    shortLabel: '28°',
    label: 'Sa Bàn 3D',
  },
  diorama: {
    pitchDeg: 42,
    scale: 0.98,
    shortLabel: '42°',
    label: 'Góc Điện Ảnh',
  },
};

export type UnitSkillKind =
  | 'king'
  | 'advisor'
  | 'elephant'
  | 'horse'
  | 'chariot'
  | 'cannon'
  | 'soldier';

export const UNIT_SKILL_META: Record<
  UnitSkillKind,
  {
    nameVi: string;
    callout: string;
    impactPct: number;
    durationMs: number;
    accent: string;
  }
> = {
  king: {
    nameVi: 'Thiên Uy Trảm',
    callout: '龍威!',
    impactPct: 0.42,
    durationMs: 1120,
    accent: '#FFE066',
  },
  advisor: {
    nameVi: 'Loan Đao Trảm',
    callout: '斬!',
    impactPct: 0.34,
    durationMs: 980,
    accent: '#E2E8F0',
  },
  elephant: {
    nameVi: 'Thần Tượng Đạp',
    callout: '震!',
    impactPct: 0.4,
    durationMs: 1080,
    accent: '#F59E0B',
  },
  horse: {
    nameVi: 'Thiết Kỵ Đột Kích',
    callout: '破!',
    impactPct: 0.38,
    durationMs: 1040,
    accent: '#38BDF8',
  },
  chariot: {
    nameVi: 'Chiến Xa Xung Phong',
    callout: '碾!',
    impactPct: 0.38,
    durationMs: 1050,
    accent: '#FB923C',
  },
  cannon: {
    nameVi: 'Thần Cơ Đại Pháo',
    callout: '轟!',
    impactPct: 0.5,
    durationMs: 1160,
    accent: '#EF4444',
  },
  soldier: {
    nameVi: 'Song Thương Đột Thứ',
    callout: '刺!',
    impactPct: 0.32,
    durationMs: 960,
    accent: '#FDE047',
  },
};

export interface TrackedPiece3D {
  id: string;
  pieceCode: number;
  row: number;
  col: number;
}

export interface LegalMoveTarget3D {
  row: number;
  col: number;
  isCapture: boolean;
}

export interface FxEvent3D {
  id: number;
  kind: 'move' | 'capture' | 'check';
  row: number;
  col: number;
  color: Color;
  createdAt: number;
}

export interface CombatSequence3D {
  id: number;
  attackerCode: number;
  defenderCode: number;
  attackerIsRed: boolean;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  skill: UnitSkillKind;
  skillName: string;
  callout: string;
  accent: string;
  impactPct: number;
  startedAt: number;
  durationMs: number;
}

export interface HintArrow3D {
  from: [number, number];
  to: [number, number];
  uci: string;
}

export interface MoveEntry3D {
  moveNumber: number;
  uci: string;
  fenBefore: string;
  fenAfter: string;
  isCheck: boolean;
  isCapture: boolean;
}
