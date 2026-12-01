import * as THREE from 'three';
import { useMemo } from 'react';
import { extend } from '@react-three/fiber';
import { LINE_COLOR } from '../../constants';

// r3f types <threeLine> (plain <line> is the SVG element), but it only
// resolves at runtime once THREE.Line is registered under that name.
extend({ ThreeLine: THREE.Line });

interface Props {
  points: Array<[number, number, number]>;
  radius?: number;
  coreOpacity?: number;
  glowOpacity?: number;
}

/**
 * Thin solid core line layered under matching additive-blended tubes, which
 * gives the soft halo on every court and net line. Declared as r3f elements so
 * r3f rebuilds them when their args change and disposes them on unmount.
 */
export default function GlowLine({ points, radius = 0.045, coreOpacity = 0.95, glowOpacity = 0.22 }: Props) {
  const positions = useMemo(() => new Float32Array(points.flat()), [points]);
  // One straight tube per segment: a single tube along a smoothed curve
  // through all the points cuts across sharp corners.
  const segments = useMemo(
    () =>
      points.slice(1).map((p, i) => new THREE.LineCurve3(new THREE.Vector3(...points[i]), new THREE.Vector3(...p))),
    [points],
  );

  return (
    <group>
      <threeLine>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial color={LINE_COLOR} transparent opacity={coreOpacity} />
      </threeLine>
      {segments.map((curve, i) => (
        <mesh key={i}>
          <tubeGeometry args={[curve, 1, radius, 6, false]} />
          <meshBasicMaterial
            color={LINE_COLOR}
            transparent
            opacity={glowOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}
