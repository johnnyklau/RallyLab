import * as THREE from 'three';
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ComponentRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import Court from './Court';
import Net from './Net';
import PointOrb from './PointOrb';
import BlockerMesh from './BlockerMesh';
import LinkTube from './LinkTube';
import {
  BLOCKER_X,
  BLOCKER_Z_MAX,
  BLOCKER_Z_MIN,
  CAMERA_PRESETS,
  DEFAULT_CAMERA_VIEW,
  DEFAULT_NET_DENSITY,
  ROLE_DEFS,
  clampNum,
  getPointBounds,
} from '../../constants';
import type { Blocker, LinkingState, Link, Mode, PlayPoint } from '../../types';

export interface SceneHandle {
  recenter: () => void;
}

interface SceneProps {
  points: PlayPoint[];
  blockers: Blocker[];
  links: Link[];
  mode: Mode;
  linking: LinkingState;
  onMovePoint: (id: string, x: number, z: number) => void;
  onMoveBlocker: (id: string, z: number) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onLinkTap: (id: string) => void;
}

const preset = CAMERA_PRESETS[DEFAULT_CAMERA_VIEW];

type OrbitControlsInstance = ComponentRef<typeof OrbitControls>;

const Scene = forwardRef<SceneHandle, SceneProps>(function Scene(props, ref) {
  const controlsRef = useRef<OrbitControlsInstance | null>(null);

  useImperativeHandle(ref, () => ({
    recenter: () => {
      const controls = controlsRef.current;
      if (!controls) return;
      controls.object.position.set(...preset.pos);
      controls.target.set(...preset.target);
      controls.update();
    },
  }));

  return (
    <Canvas
      gl={{ antialias: true }}
      camera={{ fov: 50, near: 0.1, far: 200, position: preset.pos }}
      style={{ position: 'absolute', inset: 0, cursor: props.mode === 'edit' ? 'pointer' : 'grab' }}
    >
      <color attach="background" args={['#000000']} />
      {/* Court corners under the Broadcast default sit ~13-29 units from the
          camera; near=32 keeps the entire court fog-free at the default
          framing, and fog only starts softening things once the user
          manually zooms out well past it (still useful as depth cueing at
          the far end of OrbitControls' zoom range, not on the court itself). */}
      <fog attach="fog" args={['#000000', 32, 75]} />
      <OrbitControls
        ref={controlsRef}
        target={preset.target}
        enableDamping
        dampingFactor={0.08}
        minDistance={1.5}
        maxDistance={34}
        minPolarAngle={0.03}
        maxPolarAngle={Math.PI - 0.04}
        enabled={props.mode === 'view'}
      />
      <Court />
      <Net density={DEFAULT_NET_DENSITY} />
      <SceneContents {...props} />
    </Canvas>
  );
});

export default Scene;

function SceneContents({
  points,
  blockers,
  links,
  mode,
  linking,
  onMovePoint,
  onMoveBlocker,
  onDragStart,
  onDragEnd,
  onLinkTap,
}: SceneProps) {
  const { camera, gl } = useThree();

  const pointHitMeshes = useRef(new Map<string, THREE.Mesh>());
  const blockerHitMeshes = useRef(new Map<string, THREE.Mesh>());

  const latest = useRef({
    points,
    blockers,
    mode,
    linking,
    onMovePoint,
    onMoveBlocker,
    onDragStart,
    onDragEnd,
    onLinkTap,
  });
  // Native pointer listeners read the newest props through this ref. It's
  // refreshed after every commit, before the browser can deliver an event.
  useLayoutEffect(() => {
    latest.current = {
      points,
      blockers,
      mode,
      linking,
      onMovePoint,
      onMoveBlocker,
      onDragStart,
      onDragEnd,
      onLinkTap,
    };
  });

  useEffect(() => {
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const dragPlane = new THREE.Plane();
    const planeHit = new THREE.Vector3();
    let dragType: 'point' | 'blocker' | null = null;
    let dragId: string | null = null;

    const setNdc = (e: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findPoint = (id: string) => latest.current.points.find((p) => p.id === id);

    const onPointerDown = (e: PointerEvent) => {
      const { mode: curMode, linking: curLinking } = latest.current;
      if (curMode !== 'edit') return;
      setNdc(e);
      raycaster.setFromCamera(ndc, camera);

      if (curLinking.active) {
        const meshes = Array.from(pointHitMeshes.current.values());
        const hits = raycaster.intersectObjects(meshes);
        if (hits.length) {
          const id = hits[0].object.userData.pointId as string;
          latest.current.onLinkTap(id);
          e.preventDefault();
        }
        return;
      }

      const ptHits = raycaster.intersectObjects(Array.from(pointHitMeshes.current.values()));
      if (ptHits.length) {
        const id = ptHits[0].object.userData.pointId as string;
        const p = findPoint(id);
        if (!p) return;
        const bounds = getPointBounds(p.role);
        dragType = 'point';
        dragId = id;
        latest.current.onDragStart();
        if (bounds.fixedX != null) dragPlane.set(new THREE.Vector3(1, 0, 0), -bounds.fixedX);
        else dragPlane.set(new THREE.Vector3(0, 1, 0), -p.y);
        try {
          gl.domElement.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        e.preventDefault();
        return;
      }

      const blkHits = raycaster.intersectObjects(Array.from(blockerHitMeshes.current.values()));
      if (blkHits.length) {
        const id = blkHits[0].object.userData.blockerId as string;
        dragType = 'blocker';
        dragId = id;
        latest.current.onDragStart();
        dragPlane.set(new THREE.Vector3(1, 0, 0), -BLOCKER_X);
        try {
          gl.domElement.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        e.preventDefault();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragType || !dragId) return;
      setNdc(e);
      raycaster.setFromCamera(ndc, camera);
      const got = raycaster.ray.intersectPlane(dragPlane, planeHit);
      if (!got) return;

      if (dragType === 'point') {
        const p = findPoint(dragId);
        if (!p) return;
        const bounds = getPointBounds(p.role);
        if (bounds.fixedX != null) {
          const z = clampNum(planeHit.z, bounds.zMin, bounds.zMax);
          latest.current.onMovePoint(dragId, bounds.fixedX, z);
        } else {
          const x = clampNum(planeHit.x, bounds.xMin as number, bounds.xMax as number);
          const z = clampNum(planeHit.z, bounds.zMin, bounds.zMax);
          latest.current.onMovePoint(dragId, x, z);
        }
      } else if (dragType === 'blocker') {
        const z = clampNum(planeHit.z, BLOCKER_Z_MIN, BLOCKER_Z_MAX);
        latest.current.onMoveBlocker(dragId, z);
      }
      e.preventDefault();
    };

    const onPointerUp = () => {
      if (!dragType) return;
      dragType = null;
      dragId = null;
      latest.current.onDragEnd();
    };

    const el = gl.domElement;
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
    };
  }, [camera, gl]);

  const registerPointHit = (id: string, mesh: THREE.Mesh | null) => {
    if (mesh) pointHitMeshes.current.set(id, mesh);
    else pointHitMeshes.current.delete(id);
  };
  const registerBlockerHit = (id: string, mesh: THREE.Mesh | null) => {
    if (mesh) blockerHitMeshes.current.set(id, mesh);
    else blockerHitMeshes.current.delete(id);
  };

  const findPointById = (id: string) => points.find((p) => p.id === id);

  return (
    <>
      {points.map((p) => (
        <PointOrb
          key={p.id}
          point={p}
          color={ROLE_DEFS[p.role].color}
          isPending={linking.active && linking.firstId === p.id}
          registerHitMesh={registerPointHit}
        />
      ))}
      {blockers.map((b) => (
        <BlockerMesh key={b.id} blocker={b} registerHitMesh={registerBlockerHit} />
      ))}
      {links.map((link) => {
        const a = findPointById(link.aId);
        const b = findPointById(link.bId);
        if (!a || !b) return null;
        return <LinkTube key={link.id} link={link} a={a} b={b} color={ROLE_DEFS[b.role].color} />;
      })}
    </>
  );
}
