"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

/**
 * localStorage-backed state, shared by the learning pages.
 *
 * Saves are suppressed until the stored value has been read, so the first
 * render cannot overwrite saved progress with the initial value. Read/write
 * failures (corrupt JSON, private mode, quota) degrade to in-memory state.
 */
export function useStoredState<T>(
  key: string,
  initial: T
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      // Corrupt or blocked storage: keep the initial value
    }
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private mode or quota: state simply stays in memory
    }
  }, [key, ready, value]);

  return [value, setValue, ready];
}
