import * as THREE from 'three';
import { useMemo } from 'react';
import type { Link, PlayPoint } from '../../types';

class ParabolaCurve extends THREE.Curve<THREE.Vector3> {
  constructor(
    private p1: THREE.Vector3,
    private p2: THREE.Vector3,
    private arcH: number,
  ) {
    super();
  }

  getPoint(t: number, target: THREE.Vector3 = new THREE.Vector3()): THREE.Vector3 {
    const x = this.p1.x + (this.p2.x - this.p1.x) * t;
    const z = this.p1.z + (this.p2.z - this.p1.z) * t;
    const y = this.p1.y + (this.p2.y - this.p1.y) * t + this.arcH * 4 * t * (1 - t);
    return target.set(x, y, z);
  }
}

interface Props {
  link: Link;
  a: PlayPoint;
  b: PlayPoint;
  color: string;
}

export default function LinkTube({ link, a, b, color }: Props) {
  const curve = useMemo(
    () =>
      new ParabolaCurve(
        new THREE.Vector3(a.x, a.y, a.z),
        new THREE.Vector3(b.x, b.y, b.z),
        link.straight ? 0 : link.arcHeight,
      ),
    [a.x, a.y, a.z, b.x, b.y, b.z, link.arcHeight, link.straight],
  );

  // Declarative geometry: r3f rebuilds it when args change and disposes it on unmount.
  return (
    <mesh>
      <tubeGeometry args={[curve, 60, 0.025, 8, false]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.55}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
}
