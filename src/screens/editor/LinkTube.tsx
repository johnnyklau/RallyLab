import * as THREE from 'three';
import { useEffect, useMemo } from 'react';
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
  const geometry = useMemo(() => {
    const p1 = new THREE.Vector3(a.x, a.y, a.z);
    const p2 = new THREE.Vector3(b.x, b.y, b.z);
    const curve = new ParabolaCurve(p1, p2, link.straight ? 0 : link.arcHeight);
    return new THREE.TubeGeometry(curve, 60, 0.025, 8, false);
  }, [a.x, a.y, a.z, b.x, b.y, b.z, link.arcHeight, link.straight]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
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
