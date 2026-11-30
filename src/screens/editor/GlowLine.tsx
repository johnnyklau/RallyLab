import * as THREE from 'three';
import { useEffect, useState } from 'react';
import { LINE_COLOR } from '../../constants';

interface Props {
  points: Array<[number, number, number]>;
  radius?: number;
  coreOpacity?: number;
  glowOpacity?: number;
}

/**
 * Thin solid core line layered under a matching additive-blended tube —
 * produces the soft halo used for every court/net line in the reference.
 */
export default function GlowLine({ points, radius = 0.045, coreOpacity = 0.95, glowOpacity = 0.22 }: Props) {
  const [group, setGroup] = useState<THREE.Group | null>(null);

  // Build and dispose in the same effect: a useMemo'd object disposed in an
  // effect cleanup would be freed while still mounted under StrictMode.
  useEffect(() => {
    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    const g = new THREE.Group();

    const lineGeo = new THREE.BufferGeometry().setFromPoints(vecs);
    const core = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: LINE_COLOR, transparent: true, opacity: coreOpacity }),
    );
    g.add(core);

    // One straight tube per segment: a single tube along a smoothed curve
    // through all the points cuts across sharp corners.
    for (let i = 0; i < vecs.length - 1; i++) {
      const tubeGeo = new THREE.TubeGeometry(new THREE.LineCurve3(vecs[i], vecs[i + 1]), 1, radius, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: LINE_COLOR,
        transparent: true,
        opacity: glowOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      g.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    setGroup(g);
    return () => disposeGroup(g);
  }, [points, radius, coreOpacity, glowOpacity]);

  return group && <primitive object={group} />;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach((m) => m.dispose());
    }
  });
}
