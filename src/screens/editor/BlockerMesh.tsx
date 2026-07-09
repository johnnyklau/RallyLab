import * as THREE from 'three';
import { useMemo } from 'react';
import { getGlowTexture } from './glowTexture';
import { BLOCKER_COLOR, BLOCKER_X, BLOCKER_Y_FIXED } from '../../constants';
import type { Blocker } from '../../types';

interface Props {
  blocker: Blocker;
  registerHitMesh: (id: string, mesh: THREE.Mesh | null) => void;
}

const BODY_TOP = 0.3 + 0.95 / 2;

export default function BlockerMesh({ blocker, registerHitMesh }: Props) {
  const glow = useMemo(() => getGlowTexture(BLOCKER_COLOR, 0.5), []);
  const position: [number, number, number] = [BLOCKER_X, BLOCKER_Y_FIXED, blocker.z];

  return (
    <>
      <group position={position}>
        <mesh scale={[0.24, 1, 1]}>
          <capsuleGeometry args={[0.3, 0.95, 4, 12]} />
          <meshBasicMaterial color={BLOCKER_COLOR} transparent opacity={0.92} depthWrite={false} fog={false} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[-0.1, BODY_TOP + 0.32, side * 0.2]} rotation={[0, 0, 0.22]} scale={[0.35, 1, 1]}>
            <capsuleGeometry args={[0.09, 0.42, 4, 8]} />
            <meshBasicMaterial color={BLOCKER_COLOR} transparent opacity={0.92} depthWrite={false} fog={false} />
          </mesh>
        ))}
        <sprite position={[0, BODY_TOP + 0.25, 0]} scale={[1.5, 1.7, 1]}>
          <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
        <sprite scale={[1.5, 1.9, 1]}>
          <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
        <sprite position={[0, -0.62, 0]} scale={[1.3, 1.3, 1]}>
          <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      </group>
      <mesh
        ref={(m) => registerHitMesh(blocker.id, m)}
        position={position}
        userData={{ blockerId: blocker.id }}
      >
        <boxGeometry args={[0.6, 1.9, 1.0]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}
