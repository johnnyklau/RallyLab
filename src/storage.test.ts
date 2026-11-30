import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Library, PlayEntry } from './types';

const KEY = 'vbPlayLibraryV1';
const BACKUP_KEY = 'vbPlayLibraryV1_corruptBackup';

let store: Map<string, string>;

// storage.ts keeps a module-level lock flag, so each test gets a fresh copy.
async function loadStorage() {
  vi.resetModules();
  return import('./storage');
}

function play(id: string, overrides: Partial<PlayEntry> = {}): PlayEntry {
  return {
    id,
    name: 'Play ' + id,
    updatedAt: 1,
    data: {
      points: [
        { id: 'a', role: 'passer', x: -6, y: 1.1, z: 0 },
        { id: 'b', role: 'setter', x: -1.2, y: 2.2, z: 1.3 },
      ],
      blockers: [{ id: 'bl', y: 2.3, z: 0 }],
      links: [{ id: 'l', aId: 'a', bId: 'b', arcHeight: 1, straight: false }],
    },
    ...overrides,
  };
}

beforeEach(() => {
  store = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
});

describe('loadLibrary', () => {
  it('seeds and saves the example play on first run', async () => {
    const { loadLibrary } = await loadStorage();
    const library = loadLibrary();
    expect(Object.keys(library)).toEqual(['play_example']);
    expect(library.play_example.data.links).toHaveLength(3);
    expect(JSON.parse(store.get(KEY)!)).toEqual(library);
  });

  it('returns a valid saved library unchanged', async () => {
    const saved: Library = { p1: play('p1') };
    store.set(KEY, JSON.stringify(saved));
    const { loadLibrary } = await loadStorage();
    expect(loadLibrary()).toEqual(saved);
    expect(store.has(BACKUP_KEY)).toBe(false);
  });

  it('never overwrites unreadable saved data', async () => {
    store.set(KEY, '{"truncated');
    const { loadLibrary, persistLibrary, isStorageLocked } = await loadStorage();

    expect(loadLibrary()).toEqual({});
    expect(isStorageLocked()).toBe(true);
    persistLibrary({ p1: play('p1') });

    expect(store.get(KEY)).toBe('{"truncated');
    expect(store.get(BACKUP_KEY)).toBe('{"truncated');
  });

  it('keeps the first backup when a later load also fails', async () => {
    store.set(KEY, JSON.stringify({ good: play('good'), bad: { data: {} } }));
    const first = store.get(KEY)!;
    (await loadStorage()).loadLibrary();

    store.set(KEY, '{"truncated');
    (await loadStorage()).loadLibrary();

    expect(store.get(BACKUP_KEY)).toBe(first);
  });

  it('drops invalid plays but backs up the raw data first', async () => {
    const raw = JSON.stringify({ good: play('good'), bad: { data: {} } });
    store.set(KEY, raw);
    const { loadLibrary, isStorageLocked } = await loadStorage();

    expect(Object.keys(loadLibrary())).toEqual(['good']);
    expect(isStorageLocked()).toBe(false);
    expect(store.get(BACKUP_KEY)).toBe(raw);
  });
});

describe('mergeImportedLibrary', () => {
  it('rejects text that is not JSON', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    expect(mergeImportedLibrary({}, 'nope')).toEqual({ ok: false, message: 'Import failed: not valid JSON.' });
  });

  it.each([['null'], ['42'], ['{}'], ['{"a":{"data":{}}}'], ['[]']])('rejects %s as unrecognized', async (raw) => {
    const { mergeImportedLibrary } = await loadStorage();
    expect(mergeImportedLibrary({}, raw)).toEqual({ ok: false, message: 'Import failed: unrecognized file.' });
  });

  it('counts new and updated plays and keeps existing ones', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const current: Library = { keep: play('keep'), p1: play('p1', { name: 'Old' }) };
    const incoming = { p1: play('p1', { name: 'New' }), p2: play('p2') };

    const result = mergeImportedLibrary(current, JSON.stringify(incoming));

    expect(result).toMatchObject({ ok: true, added: 1, updated: 1, skipped: 0 });
    if (!result.ok) return;
    expect(Object.keys(result.library).sort()).toEqual(['keep', 'p1', 'p2']);
    expect(result.library.p1.name).toBe('New');
  });

  it('stores each play under the id it is keyed by', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const result = mergeImportedLibrary({}, JSON.stringify({ k1: play('something-else') }));
    expect(result.ok && result.library.k1.id).toBe('k1');
  });

  it('accepts an array of plays keyed by their own ids', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const result = mergeImportedLibrary({}, JSON.stringify([play('p1'), play('p2')]));
    expect(result.ok && Object.keys(result.library)).toEqual(['p1', 'p2']);
  });

  it('keeps every play when an imported list repeats an id', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const raw = JSON.stringify([play('p1', { name: 'A' }), play('p1', { name: 'B' })]);

    const result = mergeImportedLibrary({}, raw);

    expect(result).toMatchObject({ ok: true, added: 2, skipped: 0 });
    if (!result.ok) return;
    expect(Object.values(result.library).map((p) => p.name).sort()).toEqual(['A', 'B']);
    for (const [key, entry] of Object.entries(result.library)) expect(entry.id).toBe(key);
  });

  it('skips invalid plays and reports how many', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const badPoint = play('bad', {
      data: { points: [{ id: 'x', role: 'libero' as never, x: 0, y: 0, z: 0 }], blockers: [], links: [] },
    });
    const result = mergeImportedLibrary({}, JSON.stringify({ good: play('good'), bad: badPoint, worse: 'text' }));
    expect(result).toMatchObject({ ok: true, added: 1, skipped: 2 });
  });

  it('drops links whose points do not exist', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const p = play('p1');
    p.data.links.push({ id: 'dangling', aId: 'a', bId: 'gone', arcHeight: 1, straight: false });

    const result = mergeImportedLibrary({}, JSON.stringify({ p1: p }));

    expect(result.ok && result.library.p1.data.links.map((l) => l.id)).toEqual(['l']);
  });

  it('fills a missing name and timestamp', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const { name: _n, updatedAt: _u, ...bare } = play('p1');
    const result = mergeImportedLibrary({}, JSON.stringify({ p1: bare }));
    expect(result.ok && result.library.p1.name).toBe('Untitled Play');
    expect(result.ok && typeof result.library.p1.updatedAt).toBe('number');
  });

  it('round-trips an exported library', async () => {
    const { mergeImportedLibrary } = await loadStorage();
    const library: Library = { p1: play('p1'), p2: play('p2') };
    const result = mergeImportedLibrary({}, JSON.stringify(library, null, 2));
    expect(result.ok && result.library).toEqual(library);
  });
});
