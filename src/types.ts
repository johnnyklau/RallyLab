export type Role = 'server' | 'passer' | 'setter' | 'hitter' | 'hittingPoint';

export interface PlayPoint {
  id: string;
  role: Role;
  x: number;
  y: number;
  z: number;
}

export interface Blocker {
  id: string;
  y: number;
  z: number;
}

export interface Link {
  id: string;
  aId: string;
  bId: string;
  arcHeight: number;
  straight: boolean;
}

export interface PlayData {
  points: PlayPoint[];
  blockers: Blocker[];
  links: Link[];
}

export interface PlayEntry {
  id: string;
  name: string;
  updatedAt: number;
  data: PlayData;
}

export type Library = Record<string, PlayEntry>;

export type Mode = 'view' | 'edit';

export interface LinkingState {
  active: boolean;
  firstId: string | null;
}

export type CameraPresetName = 'Net Cam' | 'Broadcast' | 'Baseline Low';
export type NetDensityName = 'Fine' | 'Standard' | 'Wide';
