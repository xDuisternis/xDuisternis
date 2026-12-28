import { useSyncExternalStore } from 'react';

/** Alto extra que ocupa el acceso a la sesión en curso, para que no tape el final de las pestañas. */
let extra = 0;
const subs = new Set<() => void>();
export const setTabsExtra = (n: number) => { if (n === extra) return; extra = n; subs.forEach((f) => f()); };
export const useTabsExtra = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => extra, () => 0);
