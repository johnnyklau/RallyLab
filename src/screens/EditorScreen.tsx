import { useRef, useState } from 'react';
import type { Blocker, LinkingState, Link, Mode, PlayData, PlayEntry, PlayPoint, Role } from '../types';
import { ADD_ORDER, BLOCKER_DEF, BLOCKER_Y_FIXED, ROLE_DEFS, defaultSpawn } from '../constants';
import { genBlockerId, genLinkId, genPointId } from '../storage';
import { useHistory } from '../hooks/useHistory';
import { useResponsive } from '../hooks/useResponsive';
import TopBar from './editor/TopBar';
import ModeRow from './editor/ModeRow';
import HintText from './editor/HintText';
import EditPanel, { type AddRoleOption, type LinkRow, type PointChip } from './editor/EditPanel';
import Scene, { type SceneHandle } from './editor/Scene';

interface Props {
  entry: PlayEntry;
  onSave: (id: string, data: PlayData) => void;
  onBackToLibrary: () => void;
}

export default function EditorScreen({ entry, onSave, onBackToLibrary }: Props) {
  const ui = useResponsive();
  const sceneRef = useRef<SceneHandle>(null);

  const [points, setPoints] = useState<PlayPoint[]>(entry.data.points);
  const [blockers, setBlockers] = useState<Blocker[]>(entry.data.blockers);
  const [links, setLinks] = useState<Link[]>(entry.data.links);
  const [mode, setMode] = useState<Mode>('view');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [linksMenuOpen, setLinksMenuOpen] = useState(false);
  const [expandedLinkId, setExpandedLinkId] = useState<string | null>(null);
  const [linking, setLinking] = useState<LinkingState>({ active: false, firstId: null });

  const dragStartRef = useRef<PlayData | null>(null);
  const sliderStartRef = useRef<PlayData | null>(null);
  // Latest play data, updated synchronously with every change. Gesture-end
  // handlers read this instead of render-time state, which can lag behind
  // native pointer events by a frame.
  const dataRef = useRef<PlayData>(entry.data);

  function setData(next: PlayData) {
    dataRef.current = next;
    setPoints(next.points);
    setBlockers(next.blockers);
    setLinks(next.links);
  }

  function getCurrentSnapshot(): PlayData {
    return dataRef.current;
  }

  function applySnapshot(snapshot: PlayData) {
    setData(snapshot);
    // A pending link start may have been undone/redone away.
    setLinking((l) =>
      l.firstId && !snapshot.points.some((p) => p.id === l.firstId) ? { active: l.active, firstId: null } : l,
    );
    onSave(entry.id, snapshot);
  }

  const history = useHistory<PlayData>(getCurrentSnapshot, applySnapshot);

  /** Pushes an undo step and saves, unless nothing actually changed. */
  function commitEdit(startSnapshot: PlayData, newData: PlayData) {
    setData(newData);
    if (sameData(startSnapshot, newData)) return;
    history.commit(startSnapshot);
    onSave(entry.id, newData);
  }

  function onToggleMode() {
    if (mode === 'edit') {
      setLinking({ active: false, firstId: null });
      setAddMenuOpen(false);
    }
    setMode((m) => (m === 'view' ? 'edit' : 'view'));
  }

  function onRecenter() {
    sceneRef.current?.recenter();
  }

  function onToggleAddMenu() {
    setAddMenuOpen((v) => !v);
    setLinking({ active: false, firstId: null });
  }

  function onToggleLinksMenu() {
    setLinksMenuOpen((v) => !v);
    setExpandedLinkId(null);
  }

  function onToggleLinkMode() {
    if (linking.active) {
      setLinking({ active: false, firstId: null });
      return;
    }
    if (points.length < 2) return;
    setLinking({ active: true, firstId: null });
    setAddMenuOpen(false);
  }

  function onLinkTap(id: string) {
    const first = linking.firstId;
    if (!first) {
      setLinking({ active: true, firstId: id });
      return;
    }
    if (first === id) {
      setLinking({ active: true, firstId: null });
      return;
    }
    const start = dataRef.current;
    const bothExist = [first, id].every((pid) => start.points.some((p) => p.id === pid));
    const exists = start.links.some(
      (l) => (l.aId === first && l.bId === id) || (l.aId === id && l.bId === first),
    );
    if (bothExist && !exists) {
      const newLinks = [...start.links, { id: genLinkId(), aId: first, bId: id, arcHeight: 1.0, straight: false }];
      commitEdit(start, { ...start, links: newLinks });
    }
    setLinking({ active: false, firstId: null });
  }

  function onAddPoint(role: Role) {
    const count = points.filter((p) => p.role === role).length;
    if (count >= ROLE_DEFS[role].cap) return;
    const startSnapshot = { points, blockers, links };
    const spawn = freeSpawn(role, points);
    const newPoints = [...points, { id: genPointId(), role, x: spawn.x, y: spawn.y, z: spawn.z }];
    commitEdit(startSnapshot, { points: newPoints, blockers, links });
    setAddMenuOpen(false);
  }

  function onDeletePoint(id: string) {
    const startSnapshot = { points, blockers, links };
    const newPoints = points.filter((p) => p.id !== id);
    const newLinks = links.filter((l) => l.aId !== id && l.bId !== id);
    commitEdit(startSnapshot, { points: newPoints, blockers, links: newLinks });
    if (linking.firstId === id) setLinking({ active: linking.active, firstId: null });
  }

  function onAddBlocker() {
    if (blockers.length >= BLOCKER_DEF.cap) return;
    const startSnapshot = { points, blockers, links };
    const newBlockers = [...blockers, { id: genBlockerId(), y: BLOCKER_Y_FIXED, z: freeBlockerZ(blockers) }];
    commitEdit(startSnapshot, { points, blockers: newBlockers, links });
    setAddMenuOpen(false);
  }

  function onRemoveBlocker(id: string) {
    const startSnapshot = { points, blockers, links };
    const newBlockers = blockers.filter((b) => b.id !== id);
    commitEdit(startSnapshot, { points, blockers: newBlockers, links });
  }

  function onDeleteLink(id: string) {
    const startSnapshot = { points, blockers, links };
    const newLinks = links.filter((l) => l.id !== id);
    commitEdit(startSnapshot, { points, blockers, links: newLinks });
  }

  function onToggleStraight(linkId: string) {
    const startSnapshot = { points, blockers, links };
    const newLinks = links.map((l) => (l.id === linkId ? { ...l, straight: !l.straight } : l));
    commitEdit(startSnapshot, { points, blockers, links: newLinks });
  }

  function onSliderStart() {
    // Keep the first snapshot of a gesture; key repeats call this again.
    if (!sliderStartRef.current) sliderStartRef.current = dataRef.current;
  }

  function onSliderInput(linkId: string, value: number) {
    // Covers input with no start event (e.g. assistive tech).
    onSliderStart();
    const cur = dataRef.current;
    setData({ ...cur, links: cur.links.map((l) => (l.id === linkId ? { ...l, arcHeight: value } : l)) });
  }

  function onSliderCommit() {
    const start = sliderStartRef.current;
    sliderStartRef.current = null;
    if (!start) return;
    commitEdit(start, dataRef.current);
  }

  function onDragStart() {
    dragStartRef.current = dataRef.current;
  }

  function onMovePoint(id: string, x: number, z: number) {
    const cur = dataRef.current;
    setData({ ...cur, points: cur.points.map((p) => (p.id === id ? { ...p, x, z } : p)) });
  }

  function onMoveBlocker(id: string, z: number) {
    const cur = dataRef.current;
    setData({ ...cur, blockers: cur.blockers.map((b) => (b.id === id ? { ...b, z } : b)) });
  }

  function onDragEnd() {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    commitEdit(start, dataRef.current);
  }

  const isEdit = mode === 'edit';

  const addRoleOptions: AddRoleOption[] = ADD_ORDER.map((key) => {
    if (key === 'blocker') {
      const count = blockers.length;
      return {
        key,
        label: BLOCKER_DEF.label,
        color: BLOCKER_DEF.color,
        count,
        cap: BLOCKER_DEF.cap,
        disabled: count >= BLOCKER_DEF.cap,
        onAdd: onAddBlocker,
      };
    }
    const role = key as Role;
    const def = ROLE_DEFS[role];
    const count = points.filter((p) => p.role === role).length;
    return {
      key,
      label: def.label,
      color: def.color,
      count,
      cap: def.cap,
      disabled: count >= def.cap,
      onAdd: () => onAddPoint(role),
    };
  });

  const pointChips: PointChip[] = [
    ...points.map((p) => ({
      id: p.id,
      label: ROLE_DEFS[p.role].label,
      color: ROLE_DEFS[p.role].color,
      onRemove: () => onDeletePoint(p.id),
    })),
    ...blockers.map((b) => ({
      id: b.id,
      label: BLOCKER_DEF.label,
      color: BLOCKER_DEF.color,
      onRemove: () => onRemoveBlocker(b.id),
    })),
  ];

  const linkRows: LinkRow[] = links.map((link) => {
    const a = points.find((p) => p.id === link.aId);
    const b = points.find((p) => p.id === link.bId);
    const aLabel = a ? ROLE_DEFS[a.role].label : '?';
    const bLabel = b ? ROLE_DEFS[b.role].label : '?';
    return {
      id: link.id,
      label: `${aLabel} → ${bLabel}`,
      height: link.arcHeight,
      color: b ? ROLE_DEFS[b.role].color : '#ffffff',
      straight: link.straight,
      expanded: expandedLinkId === link.id,
      onToggleExpand: () => setExpandedLinkId((cur) => (cur === link.id ? null : link.id)),
      onRemove: () => onDeleteLink(link.id),
      onToggleStraight: () => onToggleStraight(link.id),
      onSliderStart,
      onSliderInput: (value: number) => onSliderInput(link.id, value),
      onSliderCommit,
    };
  });

  let hintText: string;
  if (linking.active) {
    hintText = linking.firstId ? 'Tap a second point to complete the link' : 'Tap a point to link from';
  } else if (isEdit) {
    hintText = 'Drag a point or blocker to move it · Camera locked while editing';
  } else {
    hintText = 'Drag to orbit · Pinch or scroll to zoom · Two-finger drag to pan';
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh', overflow: 'hidden', background: '#000' }}>
      <Scene
        ref={sceneRef}
        points={points}
        blockers={blockers}
        links={links}
        mode={mode}
        linking={linking}
        onMovePoint={onMovePoint}
        onMoveBlocker={onMoveBlocker}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onLinkTap={onLinkTap}
      />

      <TopBar
        ui={ui}
        playName={entry.name}
        onBackToLibrary={onBackToLibrary}
        isEditMode={isEdit}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        onUndo={history.undo}
        onRedo={history.redo}
      />

      <ModeRow ui={ui} isEditMode={isEdit} onToggleMode={onToggleMode} onRecenter={onRecenter} />

      {isEdit && (
        <EditPanel
          ui={ui}
          addMenuOpen={addMenuOpen}
          onToggleAddMenu={onToggleAddMenu}
          addRoleOptions={addRoleOptions}
          linkingActive={linking.active}
          linkDisabled={points.length < 2 && !linking.active}
          onToggleLinkMode={onToggleLinkMode}
          linksMenuOpen={linksMenuOpen}
          linksCount={links.length}
          onToggleLinksMenu={onToggleLinksMenu}
          pointChips={pointChips}
          linkRows={linkRows}
        />
      )}

      <HintText ui={ui} text={hintText} />
    </div>
  );
}

function sameData(a: PlayData, b: PlayData): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

const SPAWN_EPS = 0.05;

/** First default spawn slot for `role` not already taken by a point of that role. */
function freeSpawn(role: Role, points: PlayPoint[]): { x: number; y: number; z: number } {
  const same = points.filter((p) => p.role === role);
  for (let i = 0; i < ROLE_DEFS[role].cap; i++) {
    const s = defaultSpawn(role, i);
    const taken = same.some((p) => Math.abs(p.x - s.x) < SPAWN_EPS && Math.abs(p.z - s.z) < SPAWN_EPS);
    if (!taken) return s;
  }
  return defaultSpawn(role, same.length);
}

/** First blocker slot (z = -1.3, 0, 1.3) not already taken. */
function freeBlockerZ(blockers: Blocker[]): number {
  for (let i = 0; i < BLOCKER_DEF.cap; i++) {
    const z = (i - 1) * 1.3;
    if (!blockers.some((b) => Math.abs(b.z - z) < SPAWN_EPS)) return z;
  }
  return (blockers.length - 1) * 1.3;
}
