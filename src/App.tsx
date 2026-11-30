import { useCallback, useEffect, useRef, useState } from 'react';
import type { Library, PlayData } from './types';
import { exportLibrary, genPlayId, isStorageLocked, loadLibrary, mergeImportedLibrary, persistLibrary } from './storage';
import LibraryScreen from './screens/LibraryScreen';
import EditorScreen from './screens/EditorScreen';

const STORAGE_LOCKED_MESSAGE =
  "Your saved plays couldn't be read, so changes won't be saved to protect them. Export anything you need before reloading.";

export default function App() {
  const [library, setLibrary] = useState<Library>({});
  const [currentPlayId, setCurrentPlayId] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [storageLocked, setStorageLocked] = useState(false);
  // Latest library, updated synchronously. Async work (a file import) reads
  // this instead of a render-time snapshot so it can't undo newer edits.
  const libraryRef = useRef<Library>({});

  /** The single write path: apply a change to the latest library, save it, render it. */
  const updateLibrary = useCallback((change: (prev: Library) => Library) => {
    const next = change(libraryRef.current);
    if (next === libraryRef.current) return;
    libraryRef.current = next;
    persistLibrary(next);
    setLibrary(next);
  }, []);

  useEffect(() => {
    libraryRef.current = loadLibrary();
    setLibrary(libraryRef.current);
    setStorageLocked(isStorageLocked());
  }, []);

  const createPlay = useCallback(() => {
    const id = genPlayId();
    updateLibrary((prev) => ({
      ...prev,
      [id]: { id, name: 'Untitled Play', updatedAt: Date.now(), data: { points: [], blockers: [], links: [] } },
    }));
    setCurrentPlayId(id);
  }, [updateLibrary]);

  const deletePlay = useCallback((id: string) => {
    updateLibrary((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, [updateLibrary]);

  const renamePlay = useCallback((id: string, name: string) => {
    updateLibrary((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], name: name || 'Untitled Play' } } : prev));
  }, [updateLibrary]);

  const handleExport = useCallback(() => {
    exportLibrary(libraryRef.current);
  }, []);

  const handleImportFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = mergeImportedLibrary(libraryRef.current, String(reader.result));
      if (!result.ok) {
        setImportMessage(result.message);
        return;
      }
      updateLibrary(() => result.library);
      const skipped = result.skipped ? ' Skipped ' + result.skipped + ' invalid.' : '';
      setImportMessage('Imported ' + result.added + ' new, updated ' + result.updated + '.' + skipped);
    };
    reader.readAsText(file);
  }, [updateLibrary]);

  const openPlay = useCallback((id: string) => {
    setImportMessage(null);
    setCurrentPlayId(id);
  }, []);

  const savePlayData = useCallback((id: string, data: PlayData) => {
    updateLibrary((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], data, updatedAt: Date.now() } } : prev));
  }, [updateLibrary]);

  const backToLibrary = useCallback(() => {
    setCurrentPlayId(null);
  }, []);

  if (currentPlayId && library[currentPlayId]) {
    return (
      <EditorScreen
        entry={library[currentPlayId]}
        onSave={savePlayData}
        onBackToLibrary={backToLibrary}
      />
    );
  }

  return (
    <LibraryScreen
      library={library}
      importMessage={storageLocked ? STORAGE_LOCKED_MESSAGE : importMessage}
      onCreatePlay={createPlay}
      onDeletePlay={deletePlay}
      onRenamePlay={renamePlay}
      onOpenPlay={openPlay}
      onExportLibrary={handleExport}
      onImportFile={handleImportFile}
    />
  );
}
