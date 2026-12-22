import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { openDb } from '../db/client';
import { ensurePlan } from '../db/plan';
import { DEFAULTS, loadSettings, saveSetting, type AppSettings } from '../db/settings';
import type { Db } from '../db/types';
import { today as todayNow } from '../domain/dates';
import { fromDisplay, num, toDisplay } from '../domain/format';

interface Ctx { db: Db; version: number; bump: () => void; settings: AppSettings; setSetting: <K extends keyof AppSettings>(k: K, v: AppSettings[K]) => Promise<void>; reloadSettings: () => Promise<void>; today: string }
const DataCtx = createContext<Ctx | null>(null);
export const useData = () => useContext(DataCtx)!;

export function DataProvider({ children, fallback, onError, onReady }: { children: ReactNode; fallback: ReactNode; onError: (e: Error, retry: () => void) => ReactNode; onReady?: (db: Db, s: AppSettings) => void }) {
  const [db, setDb] = useState<Db | null>(null), [error, setError] = useState<Error | null>(null), [attempt, setAttempt] = useState(0);
  const [version, setVersion] = useState(0), [settings, setSettings] = useState<AppSettings>(DEFAULTS), [today, setToday] = useState(todayNow);
  const ready = useRef(onReady);
  useEffect(() => {
    openDb().then(async (d) => { const s = await loadSettings(d); setSettings(s); setDb(d); ready.current?.(d, s); }).catch((e: unknown) => setError(e instanceof Error ? e : new Error(String(e))));
  }, [attempt]);
  // Al volver a la app puede haber cambiado el día.
  useEffect(() => {
    const check = () => { const t = todayNow(); setToday((p) => { if (p !== t && db) void ensurePlan(db, t).then(() => setVersion((v) => v + 1)); return t; }); };
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') check(); });
    const id = setInterval(check, 60000);
    return () => { sub.remove(); clearInterval(id); };
  }, [db]);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const value = useMemo<Ctx | null>(() => db && {
    db, version, bump, settings, today,
    setSetting: async (k, v) => { setSettings((s) => ({ ...s, [k]: v })); await saveSetting(db, k, v); },
    reloadSettings: async () => setSettings(await loadSettings(db)),
  }, [db, version, bump, settings, today]);
  if (error) return onError(error, () => { setError(null); setAttempt((a) => a + 1); });
  return value ? <DataCtx.Provider value={value}>{children}</DataCtx.Provider> : fallback;
}

/** Consulta que se repite cuando cambian los datos, pero solo con la pantalla visible. */
export function useQuery<T>(fn: (db: Db) => Promise<T>, deps: unknown[] = []): { data: T | undefined; error: Error | null; reload: () => void } {
  const { db, version } = useData(), focused = useIsFocused();
  const [state, setState] = useState<{ data?: T; error: Error | null }>({ error: null }), [n, setN] = useState(0);
  const fnRef = useRef(fn); fnRef.current = fn;
  const key = JSON.stringify([version, n, deps]), done = useRef('');
  useEffect(() => {
    if (!focused || done.current === key) return;
    let live = true;
    fnRef.current(db).then((data) => { if (live) { done.current = key; setState({ data, error: null }); } }).catch((e: unknown) => { if (live) setState((s) => ({ ...s, error: e instanceof Error ? e : new Error(String(e)) })); });
    return () => { live = false; };
  }, [db, focused, key]);
  return { data: state.data, error: state.error, reload: useCallback(() => setN((x) => x + 1), []) };
}

/** Conversión de unidades para mostrar y leer. La base de datos siempre guarda kg y cm. */
export function useUnits() {
  const { settings: { units: u } } = useData();
  return useMemo(() => ({
    w: u.weight, l: u.length,
    kg: (v: number, d = 2) => `${num(toDisplay(v, u.weight), u.weight === 'lb' ? Math.min(d, 1) : d)} ${u.weight}`,
    cm: (v: number, d = 1) => `${num(toDisplay(v, u.length), d)} ${u.length === 'in' ? 'in' : 'cm'}`,
    toW: (v: number) => toDisplay(v, u.weight), fromW: (v: number) => fromDisplay(v, u.weight), toL: (v: number) => toDisplay(v, u.length), fromL: (v: number) => fromDisplay(v, u.length),
  }), [u.weight, u.length]);
}
