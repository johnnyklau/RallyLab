import GlowLine from './GlowLine';
import { HD, HW } from '../../constants';

type Pts = Array<[number, number, number]>;

// Module-level so GlowLine gets the same arrays every render and doesn't rebuild its geometry.
const BOUNDARY: Pts = [
  [-HW, 0.01, -HD],
  [HW, 0.01, -HD],
  [HW, 0.01, HD],
  [-HW, 0.01, HD],
  [-HW, 0.01, -HD],
];
const CENTER: Pts = [
  [0, 0.01, -HD],
  [0, 0.01, HD],
];
const ATTACK_NEAR: Pts = [
  [-3, 0.01, -HD],
  [-3, 0.01, HD],
];
const ATTACK_FAR: Pts = [
  [3, 0.01, -HD],
  [3, 0.01, HD],
];

export default function Court() {
  return (
    <group>
      <GlowLine points={BOUNDARY} radius={0.05} />
      <GlowLine points={CENTER} radius={0.04} />
      <GlowLine points={ATTACK_NEAR} radius={0.035} glowOpacity={0.16} />
      <GlowLine points={ATTACK_FAR} radius={0.035} glowOpacity={0.16} />
    </group>
  );
}
