import { useSyncExternalStore } from 'react';
import type { WalletType } from '../components/holdings/holdingsData';

/** Shared wallet-type filter: set by the Allocation chart (slice click) and the Wallets list's Type filter. */
let current: WalletType | null = null;
const listeners = new Set<() => void>();

export const setWalletTypeFilter = (t: WalletType | null) => {
  if (t === current) return;
  current = t;
  listeners.forEach(l => l());
};

export const useWalletTypeFilter = (): WalletType | null =>
  useSyncExternalStore(
    cb => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => current,
    () => null,
  );
