import * as THREE from 'three';
import { useMemo } from 'react';
import { LINE_COLOR, NET_BOTTOM, NET_DENSITY_MAP, NET_HALF_W, NET_TOP } from '../../constants';
import type { NetDensityName } from '../../types';

interface Props {
  density: NetDensityName;
}

export default function Net({ density }: Props) {
  const group = useMemo(() => buildNet(density), [density]);
  return <primitive object={group} />;
}

function buildNet(density: NetDensityName): THREE.Group {
  const netGroup = new THREE.Group();

  [-NET_HALF_W - 0.05, NET_HALF_W + 0.05].forEach((z) => {
    const postGeo = new THREE.CylinderGeometry(0.05, 0.05, NET_TOP + 0.35, 12);
    const postMat = new THREE.MeshBasicMaterial({ color: LINE_COLOR, transparent: true, opacity: 0.85 });
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(0, (NET_TOP + 0.35) / 2, z);
    netGroup.add(post);

    const glowGeo = new THREE.CylinderGeometry(0.11, 0.11, NET_TOP + 0.35, 12);
    const glowMat = new THREE.MeshBasicMaterial({
      color: LINE_COLOR,
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.copy(post.position);
    netGroup.add(glow);
  });

  const { cols, rows } = NET_DENSITY_MAP[density];
  const netW = NET_HALF_W * 2;
  const netH = NET_TOP - NET_BOTTOM;
  const cellW = netW / cols;
  const cellH = netH / rows;
  const linePositions: number[] = [];
  for (let dir = 0; dir < 2; dir++) {
    for (let r = 0; r < rows; r++) {
      const y = NET_BOTTOM + r * cellH;
      for (let c = -1; c <= cols; c++) {
        const z1 = -NET_HALF_W + c * cellW;
        const z2 = z1 + cellW;
        if (dir === 0) linePositions.push(0, y, z1, 0, y + cellH, z2);
        else linePositions.push(0, y + cellH, z1, 0, y, z2);
      }
    }
  }
  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  const netMat = new THREE.LineBasicMaterial({ color: LINE_COLOR, transparent: true, opacity: 0.5 });
  netGroup.add(new THREE.LineSegments(netGeo, netMat));

  const tapeGeo = new THREE.BoxGeometry(0.07, 0.1, netW);
  const tapeMat = new THREE.MeshBasicMaterial({ color: LINE_COLOR, transparent: true, opacity: 0.95 });
  const tape = new THREE.Mesh(tapeGeo, tapeMat);
  tape.position.set(0, NET_TOP, 0);
  netGroup.add(tape);

  const tapeGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.22, netW),
    new THREE.MeshBasicMaterial({
      color: LINE_COLOR,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  tapeGlow.position.copy(tape.position);
  netGroup.add(tapeGlow);

  [-NET_HALF_W, NET_HALF_W].forEach((z) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.06, netH, 0.1), tapeMat);
    side.position.set(0, (NET_TOP + NET_BOTTOM) / 2, z);
    netGroup.add(side);
  });

  return netGroup;
}
