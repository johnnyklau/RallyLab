import { useCallback, useEffect, useState } from 'react';
import type { Library, PlayData } from './types';
import { exportLibrary, genPlayId, loadLibrary, mergeImportedLibrary, persistLibrary } from './storage';
import LibraryScreen from './screens/LibraryScreen';
import EditorScreen from './screens/EditorScreen';

export default function App() {
  const [library, setLibrary] = useState<Library>({});
  const [currentPlayId, setCurrentPlayId] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  useEffect(() => {
    setLibrary(loadLibrary());
  }, []);

  const createPlay = useCallback(() => {
    const id = genPlayId();
    setLibrary((prev) => {
      const next: Library = {
        ...prev,
        [id]: { id, name: 'Untitled Play', updatedAt: Date.now(), data: { points: [], blockers: [], links: [] } },
      };
      persistLibrary(next);
      return next;
    });
    setCurrentPlayId(id);
  }, []);

  const deletePlay = useCallback((id: string) => {
    setLibrary((prev) => {
      const next = { ...prev };
      delete next[id];
      persistLibrary(next);
      return next;
    });
  }, []);

  const renamePlay = useCallback((id: string, name: string) => {
    setLibrary((prev) => {
      if (!prev[id]) return prev;
      const next: Library = { ...prev, [id]: { ...prev[id], name: name || 'Untitled Play' } };
      persistLibrary(next);
      return next;
    });
  }, []);

  const handleExport = useCallback(() => {
    exportLibrary(library);
  }, [library]);

  const handleImportFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = mergeImportedLibrary(library, String(reader.result));
      if (!result.ok) {
        setImportMessage(result.message);
        return;
      }
      persistLibrary(result.library);
      setLibrary(result.library);
      setImportMessage('Imported ' + result.added + ' new, updated ' + result.updated + '.');
    };
    reader.readAsText(file);
  }, [library]);

  const openPlay = useCallback((id: string) => {
    setImportMessage(null);
    setCurrentPlayId(id);
  }, []);

  const savePlayData = useCallback((id: string, data: PlayData) => {
    setLibrary((prev) => {
      if (!prev[id]) return prev;
      const next: Library = { ...prev, [id]: { ...prev[id], data, updatedAt: Date.now() } };
      persistLibrary(next);
      return next;
    });
  }, []);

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
      importMessage={importMessage}
      onCreatePlay={createPlay}
      onDeletePlay={deletePlay}
      onRenamePlay={renamePlay}
      onOpenPlay={openPlay}
      onExportLibrary={handleExport}
      onImportFile={handleImportFile}
    />
  );
}
