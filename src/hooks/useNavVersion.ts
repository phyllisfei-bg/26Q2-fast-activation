import { useSyncExternalStore } from 'react';

export type NavVersion = 'classic' | 'new';
const KEY = 'fa-nav-version';
const listeners = new Set<() => void>();

function read(): NavVersion {
  try { return localStorage.getItem(KEY) === 'new' ? 'new' : 'classic'; } catch { return 'classic'; }
}
let current: NavVersion = read();

export function setNavVersion(v: NavVersion) {
  current = v;
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
  listeners.forEach(l => l());
}

/** Shared (cross-page) side-nav version: 'classic' = current nav, 'new' = redesigned nav. */
export function useNavVersion(): NavVersion {
  return useSyncExternalStore(
    cb => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => current,
  );
}
