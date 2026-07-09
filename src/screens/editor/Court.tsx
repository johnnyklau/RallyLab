import GlowLine from './GlowLine';
import { HD, HW } from '../../constants';

export default function Court() {
  return (
    <group>
      <GlowLine
        points={[
          [-HW, 0.01, -HD],
          [HW, 0.01, -HD],
          [HW, 0.01, HD],
          [-HW, 0.01, HD],
          [-HW, 0.01, -HD],
        ]}
        radius={0.05}
      />
      <GlowLine
        points={[
          [0, 0.01, -HD],
          [0, 0.01, HD],
        ]}
        radius={0.04}
      />
      <GlowLine
        points={[
          [-3, 0.01, -HD],
          [-3, 0.01, HD],
        ]}
        radius={0.035}
        glowOpacity={0.16}
      />
      <GlowLine
        points={[
          [3, 0.01, -HD],
          [3, 0.01, HD],
        ]}
        radius={0.035}
        glowOpacity={0.16}
      />
    </group>
  );
}
