"use client";

import { useCallback, useSyncExternalStore } from "react";

// Reads a localStorage value in a way that is safe during server rendering (the server sees `fallback`)
// and re-renders every component using the same key when it changes.
const EVENT = "radar-storage";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function writeStored(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  window.dispatchEvent(new Event(EVENT));
}

export function useStored(key: string, fallback = ""): [string, (value: string) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) ?? fallback,
    () => fallback,
  );
  const set = useCallback((v: string) => writeStored(key, v), [key]);
  return [value, set];
}
