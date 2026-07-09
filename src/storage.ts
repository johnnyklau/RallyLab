import type { Library, PlayEntry } from './types';

const STORAGE_KEY = 'vbPlayLibraryV1';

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
  try {
    return JSON.parse(raw) as Library;
  } catch {
    return {};
  }
}

export function persistLibrary(library: Library): void {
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
  | { ok: true; added: number; updated: number; library: Library }
  | { ok: false; message: string };

export function mergeImportedLibrary(current: Library, raw: string): ImportResult {
  let incoming: unknown;
  try {
    incoming = JSON.parse(raw);
  } catch {
    return { ok: false, message: 'Import failed: not valid JSON.' };
  }
  if (!incoming || typeof incoming !== 'object') {
    return { ok: false, message: 'Import failed: unrecognized file.' };
  }
  const next: Library = { ...current };
  let added = 0;
  let updated = 0;
  Object.entries(incoming as Record<string, PlayEntry>).forEach(([id, entry]) => {
    if (!entry || !entry.data) return;
    if (next[id]) updated++;
    else added++;
    next[id] = entry;
  });
  return { ok: true, added, updated, library: next };
}
