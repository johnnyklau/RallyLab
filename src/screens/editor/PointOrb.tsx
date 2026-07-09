import * as THREE from 'three';
import { useMemo } from 'react';
import { getGlowTexture } from './glowTexture';
import type { PlayPoint } from '../../types';

interface Props {
  point: PlayPoint;
  color: string;
  isPending: boolean;
  registerHitMesh: (id: string, mesh: THREE.Mesh | null) => void;
}

export default function PointOrb({ point, color, isPending, registerHitMesh }: Props) {
  const texture = useMemo(() => getGlowTexture(color, 1), [color]);

  return (
    <>
      <group position={[point.x, point.y, point.z]} scale={isPending ? 1.35 : 1}>
        <mesh>
          <sphereGeometry args={[0.17, 24, 24]} />
          <meshBasicMaterial color={color} fog={false} />
        </mesh>
        <sprite scale={[1.5, 1.5, 1]}>
          <spriteMaterial map={texture} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      </group>
      <mesh
        ref={(m) => registerHitMesh(point.id, m)}
        position={[point.x, point.y, point.z]}
        userData={{ pointId: point.id }}
      >
        <sphereGeometry args={[0.45, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}
