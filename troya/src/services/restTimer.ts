import { useEffect, useState, useSyncExternalStore } from 'react';
import { Platform, Vibration } from 'react-native';
import type { Db } from '../db/types';
import { alertBuzz } from '../ui/haptics';
import { cancelRest, scheduleRest } from './notifications';

/** El descanso se guarda como hora de fin, no como cuenta atrás: sigue siendo exacto en segundo plano o si se cierra la app. */
export interface Rest { endsAt: number; total: number; pausedLeft: number | null; next: string }
let state: Rest | null = null, opts = { sound: true, vibrate: true }, store: Db | null = null;
let alarm: ReturnType<typeof setTimeout> | null = null;
const subs = new Set<() => void>();

function commit(next: Rest | null) {
  state = next;
  if (alarm) clearTimeout(alarm);
  alarm = null;
  if (next && next.pausedLeft == null) {
    void scheduleRest(next.endsAt, next.next, opts.sound).catch(() => undefined);
    alarm = setTimeout(() => { if (opts.vibrate) { if (Platform.OS === 'android') Vibration.vibrate([0, 300, 150, 300]); else alertBuzz(); } subs.forEach((f) => f()); }, Math.max(0, next.endsAt - Date.now()));
  } else void cancelRest();
  void store?.run("INSERT INTO settings (id, value) VALUES ('restTimer', ?) ON CONFLICT(id) DO UPDATE SET value = excluded.value", [JSON.stringify(next)]).catch(() => undefined);
  subs.forEach((f) => f());
}
export const rest = {
  configure: (o: typeof opts) => { opts = o; },
  start: (seconds: number, next: string) => commit({ endsAt: Date.now() + seconds * 1000, total: seconds, pausedLeft: null, next }),
  pause: () => { if (state && state.pausedLeft == null) commit({ ...state, pausedLeft: Math.max(0, state.endsAt - Date.now()) }); },
  resume: () => { if (state?.pausedLeft != null) commit({ ...state, endsAt: Date.now() + state.pausedLeft, pausedLeft: null }); },
  restart: () => { if (state) commit({ ...state, endsAt: Date.now() + state.total * 1000, pausedLeft: null }); },
  add: (s: number) => {
    if (!state) return;
    if (state.pausedLeft != null) commit({ ...state, pausedLeft: Math.max(0, state.pausedLeft + s * 1000) });
    else commit({ ...state, endsAt: Math.max(Date.now(), Math.max(Date.now(), state.endsAt) + s * 1000), total: Math.max(state.total, state.total + s) });
  },
  skip: () => commit(null),
  /** Recupera un descanso en marcha si la app se cerró a mitad. */
  restore: async (db: Db) => {
    store = db;
    const r = await db.get<{ value: string }>("SELECT value FROM settings WHERE id = 'restTimer'");
    const s = r ? (JSON.parse(r.value) as Rest | null) : null;
    if (!s) return;
    if (s.pausedLeft != null || s.endsAt > Date.now()) commit(s);
    // Terminó con la app cerrada: se muestra como terminado, sin volver a avisar.
    else if (Date.now() - s.endsAt < 600_000) { state = s; subs.forEach((f) => f()); }
  },
};
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function useRest(): (Rest & { left: number; over: boolean }) | null {
  const s = useSyncExternalStore(subscribe, () => state, () => null);
  const [, tick] = useState(0);
  const running = !!s && s.pausedLeft == null;
  useEffect(() => { if (!running) return; const id = setInterval(() => tick((x) => x + 1), 250); return () => clearInterval(id); }, [running]);
  if (!s) return null;
  const ms = s.pausedLeft ?? s.endsAt - Date.now();
  return { ...s, left: Math.max(0, Math.ceil(ms / 1000)), over: ms <= 0 };
}
