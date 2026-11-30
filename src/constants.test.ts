import { describe, expect, it } from 'vitest';
import { HD, HW, ROLE_DEFS, computeUiTokens, defaultSpawn, getPointBounds } from './constants';
import type { Role } from './types';

const ROLES = Object.keys(ROLE_DEFS) as Role[];

function inBounds(role: Role, x: number, z: number): boolean {
  const b = getPointBounds(role);
  const xOk = b.fixedX != null ? x === b.fixedX : x >= b.xMin! && x <= b.xMax!;
  return xOk && z >= b.zMin && z <= b.zMax;
}

describe('getPointBounds', () => {
  it('pins the server just behind the far baseline', () => {
    expect(getPointBounds('server')).toEqual({ fixedX: HW + 0.8, zMin: -HD, zMax: HD });
  });

  it.each(['passer', 'setter', 'hitter'] as Role[])('keeps a %s on its own side, 1 unit off the net', (role) => {
    expect(getPointBounds(role)).toEqual({ xMin: -HW, xMax: -1, zMin: -HD, zMax: HD });
  });

  it('lets a hitting point go anywhere on the court', () => {
    expect(getPointBounds('hittingPoint')).toEqual({ xMin: -HW, xMax: HW, zMin: -HD, zMax: HD });
  });
});

describe('defaultSpawn', () => {
  it.each(ROLES)('spawns every %s up to its cap inside its bounds at its fixed height', (role) => {
    for (let count = 0; count < ROLE_DEFS[role].cap; count++) {
      const s = defaultSpawn(role, count);
      expect(inBounds(role, s.x, s.z), `${role} #${count} at (${s.x}, ${s.z})`).toBe(true);
      expect(s.y).toBe(ROLE_DEFS[role].fixedY);
    }
  });

  it('offsets each new passer by 1 unit along the net', () => {
    expect([0, 1, 2].map((n) => defaultSpawn('passer', n).z)).toEqual([0, 1, 2]);
  });
});

describe('computeUiTokens', () => {
  it('switches from mobile to desktop sizing at 820px', () => {
    expect(computeUiTokens(819).isMobile).toBe(true);
    expect(computeUiTokens(820).isMobile).toBe(false);
  });

  it('uses larger touch targets on mobile', () => {
    expect(computeUiTokens(400).iconSize).toBeGreaterThan(computeUiTokens(1200).iconSize);
  });
});
