import { useCallback, useRef, useState } from 'react';

/**
 * Generic undo/redo stack of full-state snapshots. Callers push the
 * pre-change snapshot via `commit` right after applying a discrete edit;
 * `undo`/`redo` hand back the snapshot to restore via `apply`.
 */
export function useHistory<T>(getCurrent: () => T, apply: (snapshot: T) => void) {
  const historyRef = useRef<T[]>([]);
  const futureRef = useRef<T[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const commit = useCallback((startSnapshot: T) => {
    historyRef.current.push(startSnapshot);
    futureRef.current = [];
    setCanUndo(true);
    setCanRedo(false);
  }, []);

  const undo = useCallback(() => {
    if (!historyRef.current.length) return;
    futureRef.current.push(getCurrent());
    const prev = historyRef.current.pop() as T;
    apply(prev);
    setCanUndo(historyRef.current.length > 0);
    setCanRedo(true);
  }, [getCurrent, apply]);

  const redo = useCallback(() => {
    if (!futureRef.current.length) return;
    historyRef.current.push(getCurrent());
    const next = futureRef.current.pop() as T;
    apply(next);
    setCanUndo(true);
    setCanRedo(futureRef.current.length > 0);
  }, [getCurrent, apply]);

  const reset = useCallback(() => {
    historyRef.current = [];
    futureRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
  }, []);

  return { commit, undo, redo, canUndo, canRedo, reset };
}
