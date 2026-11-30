import type { Blocker, Library, Link, PlayEntry, PlayPoint } from './types';

const STORAGE_KEY = 'vbPlayLibraryV1';
const CORRUPT_BACKUP_KEY = 'vbPlayLibraryV1_corruptBackup';

const ROLES = new Set(['server', 'passer', 'setter', 'hitter', 'hittingPoint']);

function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isPoint(v: unknown): boolean {
  return isObj(v) && typeof v.id === 'string' && typeof v.role === 'string' && ROLES.has(v.role)
    && isNum(v.x) && isNum(v.y) && isNum(v.z);
}

function isBlocker(v: unknown): boolean {
  return isObj(v) && typeof v.id === 'string' && isNum(v.y) && isNum(v.z);
}

function isLink(v: unknown): boolean {
  return isObj(v) && typeof v.id === 'string' && typeof v.aId === 'string' && typeof v.bId === 'string'
    && isNum(v.arcHeight) && typeof v.straight === 'boolean';
}

/**
 * Returns a well-formed PlayEntry stored under `key`, or null if the value
 * isn't a play. The entry's id is forced to match its key so the library
 * can always find it again.
 */
function normalizeEntry(key: string, v: unknown): PlayEntry | null {
  if (!isObj(v) || !isObj(v.data)) return null;
  const { points, blockers, links } = v.data;
  if (!Array.isArray(points) || !points.every(isPoint)) return null;
  if (!Array.isArray(blockers) || !blockers.every(isBlocker)) return null;
  if (!Array.isArray(links) || !links.every(isLink)) return null;
  const pointIds = new Set((points as PlayPoint[]).map((p) => p.id));
  return {
    id: key,
    name: typeof v.name === 'string' && v.name ? v.name : 'Untitled Play',
    updatedAt: isNum(v.updatedAt) ? v.updatedAt : Date.now(),
    data: {
      points: points as PlayPoint[],
      blockers: blockers as Blocker[],
      // Drop links whose endpoints no longer exist.
      links: (links as Link[]).filter((l) => pointIds.has(l.aId) && pointIds.has(l.bId)),
    },
  };
}

/**
 * Accepts either the exported shape (object keyed by play id) or an array
 * of entries (keyed by each entry's own id). Invalid entries are skipped.
 */
function normalizeLibrary(raw: unknown): { library: Library; skipped: number } | null {
  let pairs: Array<[string, unknown]>;
  if (Array.isArray(raw)) {
    const used = new Set<string>();
    pairs = raw.map((e, i) => {
      const base = isObj(e) && typeof e.id === 'string' && e.id ? e.id : 'play_import_' + Date.now() + '_' + i;
      // A list can repeat an id; give each repeat its own key instead of overwriting.
      let key = base;
      for (let n = 2; used.has(key); n++) key = base + '_' + n;
      used.add(key);
      return [key, e];
    });
  } else if (isObj(raw)) {
    pairs = Object.entries(raw);
  } else {
    return null;
  }
  const library: Library = {};
  let skipped = 0;
  for (const [key, value] of pairs) {
    const entry = normalizeEntry(key, value);
    if (entry) library[key] = entry;
    else skipped++;
  }
  return { library, skipped };
}

/** Set when the stored library couldn't be read; blocks writes so it isn't overwritten. */
let storageLocked = false;

export function isStorageLocked(): boolean {
  return storageLocked;
}

export function genPlayId(): string {
  return 'play_' + Date.now();
}

export function genPointId(): string {
  return 'pt' + Date.now() + Math.floor(Math.random() * 1000);
}

export function genBlockerId(): string {
  return 'bl' + Date.now() + Math.floor(Math.random() * 1000);
}

export function genLinkId(): string {
  return 'lk' + Date.now() + Math.floor(Math.random() * 1000);
}

export function makeExamplePlay(): PlayEntry {
  return {
    id: 'play_example',
    name: 'Example: Pass → Set → Hit',
    updatedAt: Date.now(),
    data: {
      points: [
        { id: 'p1', role: 'passer', x: -6, y: 1.1, z: 0 },
        { id: 'p2', role: 'setter', x: -1.2, y: 2.2, z: 1.3 },
        { id: 'p3', role: 'hitter', x: -1.4, y: 2.9, z: -2.0 },
        { id: 'p4', role: 'hittingPoint', x: 5.5, y: 0.05, z: -0.6 },
      ],
      blockers: [],
      links: [
        { id: 'l1', aId: 'p1', bId: 'p2', arcHeight: 1.0, straight: false },
        { id: 'l2', aId: 'p2', bId: 'p3', arcHeight: 0.7, straight: false },
        { id: 'l3', aId: 'p3', bId: 'p4', arcHeight: 0.35, straight: false },
      ],
    },
  };
}

export function loadLibrary(): Library {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  if (!raw) {
    const example = makeExamplePlay();
    const library: Library = { [example.id]: example };
    persistLibrary(library);
    return library;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const normalized = parsed === undefined ? null : normalizeLibrary(parsed);
  if (!normalized || normalized.skipped > 0) {
    // Keep a copy of the raw data before anything is dropped or overwritten.
    // Never replace an existing backup: it may hold plays a later load lost.
    try {
      if (localStorage.getItem(CORRUPT_BACKUP_KEY) == null) localStorage.setItem(CORRUPT_BACKUP_KEY, raw);
    } catch {
      // ignore
    }
  }
  if (!normalized) {
    // Unreadable: stop writing so the user's plays aren't replaced by
    // whatever they do next.
    storageLocked = true;
    return {};
  }
  return normalized.library;
}

export function persistLibrary(library: Library): void {
  if (storageLocked) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
  } catch {
    // ignore
  }
}

export function exportLibrary(library: Library): void {
  const data = JSON.stringify(library, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = 'volleyball-plays-' + stamp + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export type ImportResult =
  | { ok: true; added: number; updated: number; skipped: number; library: Library }
  | { ok: false; message: string };

export function mergeImportedLibrary(current: Library, raw: string): ImportResult {
  let incoming: unknown;
  try {
    incoming = JSON.parse(raw);
  } catch {
    return { ok: false, message: 'Import failed: not valid JSON.' };
  }
  const normalized = normalizeLibrary(incoming);
  if (!normalized || Object.keys(normalized.library).length === 0) {
    return { ok: false, message: 'Import failed: unrecognized file.' };
  }
  const next: Library = { ...current };
  let added = 0;
  let updated = 0;
  Object.entries(normalized.library).forEach(([id, entry]) => {
    if (next[id]) updated++;
    else added++;
    next[id] = entry;
  });
  return { ok: true, added, updated, skipped: normalized.skipped, library: next };
}
