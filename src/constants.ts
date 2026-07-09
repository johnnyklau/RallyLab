import type { CameraPresetName, NetDensityName, Role } from './types';

export const COURT_L = 18;
export const COURT_W = 9;
export const HW = COURT_L / 2; // 9
export const HD = COURT_W / 2; // 4.5
export const NET_MARGIN = 1.0;

export const NET_TOP = 2.43;
export const NET_BOTTOM = 1.0;
export const NET_HALF_W = HD + 1.0;

export const BLOCKER_X = 0.22;
export const BLOCKER_Y_FIXED = 2.3;
export const BLOCKER_Z_MIN = -HD;
export const BLOCKER_Z_MAX = HD;
export const BLOCKER_COLOR = '#3fc8ff';

export interface RoleDef {
  label: string;
  color: string;
  cap: number;
  fixedY: number;
}

export const ROLE_DEFS: Record<Role, RoleDef> = {
  server: { label: 'Server', color: '#c792ff', cap: 1, fixedY: 1.6 },
  passer: { label: 'Passer', color: '#2ce8a8', cap: 5, fixedY: 1.1 },
  setter: { label: 'Setter', color: '#ffb347', cap: 1, fixedY: 2.2 },
  hitter: { label: 'Hitter', color: '#ff5f7e', cap: 5, fixedY: 2.9 },
  hittingPoint: { label: 'Hitting Point', color: '#e8e8e8', cap: 8, fixedY: 0.05 },
};

export const BLOCKER_DEF = { label: 'Blocker', color: BLOCKER_COLOR, cap: 3 };

export const ADD_ORDER: Array<'blocker' | Role> = [
  'blocker',
  'server',
  'passer',
  'setter',
  'hitter',
  'hittingPoint',
];

export interface PointBounds {
  fixedX?: number;
  xMin?: number;
  xMax?: number;
  zMin: number;
  zMax: number;
}

export function getPointBounds(role: Role): PointBounds {
  if (role === 'server') return { fixedX: HW + 0.8, zMin: -HD, zMax: HD };
  if (role === 'hittingPoint') return { xMin: -HW, xMax: HW, zMin: -HD, zMax: HD };
  return { xMin: -HW, xMax: -NET_MARGIN, zMin: -HD, zMax: HD };
}

export function clampNum(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function defaultSpawn(role: Role, count: number): { x: number; y: number; z: number } {
  const y = ROLE_DEFS[role].fixedY;
  const offset = count * 1.0;
  switch (role) {
    case 'server':
      return { x: HW + 0.8, y, z: clampNum(offset - 1.0, -HD, HD) };
    case 'passer':
      return { x: -6, y, z: clampNum(offset, -HD, HD) };
    case 'setter':
      return { x: -1.2, y, z: 1.3 };
    case 'hitter':
      return { x: -1.4, y, z: clampNum(-2.0 + offset, -HD, HD) };
    case 'hittingPoint':
      return { x: 5.5, y, z: clampNum(-0.6 + offset, -HD, HD) };
    default:
      return { x: 0, y, z: 0 };
  }
}

export interface CameraPreset {
  pos: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: Record<CameraPresetName, CameraPreset> = {
  'Net Cam': { pos: [-1.6, 2.0, 7.5], target: [1.5, 1.7, -1] },
  Broadcast: { pos: [-12, 8.5, 14], target: [0, 1, 0] },
  'Baseline Low': { pos: [-9.5, 1.1, 6.5], target: [4.5, 1.2, -2] },
};

// Fixed product defaults — the reference exposed these as design-tool props,
// but no settings UI is specified anywhere in the app.
// Broadcast (not Net Cam) is the default: Net Cam starts too close to the
// net to frame the full court on a phone's narrow portrait aspect ratio.
export const DEFAULT_CAMERA_VIEW: CameraPresetName = 'Broadcast';
export const DEFAULT_NET_DENSITY: NetDensityName = 'Standard';

export const NET_DENSITY_MAP: Record<NetDensityName, { cols: number; rows: number }> = {
  Fine: { cols: 60, rows: 20 },
  Standard: { cols: 40, rows: 14 },
  Wide: { cols: 22, rows: 8 },
};

export const LINE_COLOR = '#ffffff';

export const RESPONSIVE_BREAKPOINT = 820;

export interface UiTokens {
  isMobile: boolean;
  iconSize: number;
  iconFont: number;
  chipDeleteSize: number;
  chipFont: number;
  chipDot: number;
  labelFont: number;
  smallFont: number;
  hintFont: number;
  btnPadV: number;
  btnPadH: number;
  btnFont: number;
  sectionFont: number;
  sliderRowGap: number;
  safeTop: string;
  safeLeft: string;
  safeRight: string;
  safeBottom: string;
}

export function computeUiTokens(viewportW: number): UiTokens {
  const isMobile = viewportW < RESPONSIVE_BREAKPOINT;
  return {
    isMobile,
    iconSize: isMobile ? 46 : 36,
    iconFont: isMobile ? 19 : 15,
    chipDeleteSize: isMobile ? 30 : 20,
    chipFont: isMobile ? 14 : 12,
    chipDot: isMobile ? 10 : 8,
    labelFont: isMobile ? 15 : 13,
    smallFont: isMobile ? 13 : 11,
    hintFont: isMobile ? 13 : 12,
    btnPadV: isMobile ? 14 : 9,
    btnPadH: isMobile ? 20 : 16,
    btnFont: isMobile ? 15 : 13,
    sectionFont: isMobile ? 12 : 11,
    sliderRowGap: isMobile ? 10 : 6,
    safeTop: isMobile ? 'max(20px, env(safe-area-inset-top))' : '20px',
    safeLeft: isMobile ? 'max(20px, env(safe-area-inset-left))' : '20px',
    safeRight: isMobile ? 'max(20px, env(safe-area-inset-right))' : '20px',
    safeBottom: isMobile ? 'max(20px, env(safe-area-inset-bottom))' : '20px',
  };
}
