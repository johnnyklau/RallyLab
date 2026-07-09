import { useRef, useState } from 'react';
import type { Blocker, LinkingState, Link, Mode, PlayData, PlayEntry, PlayPoint, Role } from '../types';
import { ADD_ORDER, BLOCKER_DEF, ROLE_DEFS, defaultSpawn } from '../constants';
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

  function getCurrentSnapshot(): PlayData {
    return { points, blockers, links };
  }

  function applySnapshot(snapshot: PlayData) {
    setPoints(snapshot.points);
    setBlockers(snapshot.blockers);
    setLinks(snapshot.links);
    onSave(entry.id, snapshot);
  }

  const history = useHistory<PlayData>(getCurrentSnapshot, applySnapshot);

  function commitEdit(startSnapshot: PlayData, newData: PlayData) {
    setPoints(newData.points);
    setBlockers(newData.blockers);
    setLinks(newData.links);
    history.commit(startSnapshot);
    onSave(entry.id, newData);
  }

  function onToggleMode() {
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
    const startSnapshot = { points, blockers, links };
    const exists = links.some((l) => (l.aId === first && l.bId === id) || (l.aId === id && l.bId === first));
    const newLinks = exists
      ? links
      : [...links, { id: genLinkId(), aId: first, bId: id, arcHeight: 1.0, straight: false }];
    commitEdit(startSnapshot, { points, blockers, links: newLinks });
    setLinking({ active: false, firstId: null });
  }

  function onAddPoint(role: Role) {
    const count = points.filter((p) => p.role === role).length;
    if (count >= ROLE_DEFS[role].cap) return;
    const startSnapshot = { points, blockers, links };
    const spawn = defaultSpawn(role, count);
    const newPoints = [...points, { id: genPointId(), role, x: spawn.x, y: spawn.y, z: spawn.z }];
    commitEdit(startSnapshot, { points: newPoints, blockers, links });
    setAddMenuOpen(false);
  }

  function onDeletePoint(id: string) {
    const startSnapshot = { points, blockers, links };
    const newPoints = points.filter((p) => p.id !== id);
    const newLinks = links.filter((l) => l.aId !== id && l.bId !== id);
    commitEdit(startSnapshot, { points: newPoints, blockers, links: newLinks });
  }

  function onAddBlocker() {
    if (blockers.length >= BLOCKER_DEF.cap) return;
    const startSnapshot = { points, blockers, links };
    const idx = blockers.length;
    const newBlockers = [...blockers, { id: genBlockerId(), y: 2.3, z: (idx - 1) * 1.3 }];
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
    sliderStartRef.current = { points, blockers, links };
  }

  function onSliderInput(linkId: string, value: number) {
    setLinks((prev) => prev.map((l) => (l.id === linkId ? { ...l, arcHeight: value } : l)));
  }

  function onSliderCommit() {
    const start = sliderStartRef.current;
    sliderStartRef.current = null;
    if (!start) return;
    history.commit(start);
    onSave(entry.id, { points, blockers, links });
  }

  function onDragStart() {
    dragStartRef.current = { points, blockers, links };
  }

  function onMovePoint(id: string, x: number, z: number) {
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, x, z } : p)));
  }

  function onMoveBlocker(id: string, z: number) {
    setBlockers((prev) => prev.map((b) => (b.id === id ? { ...b, z } : b)));
  }

  function onDragEnd() {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start) return;
    history.commit(start);
    onSave(entry.id, { points, blockers, links });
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
