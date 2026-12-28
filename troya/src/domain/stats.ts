import { addDays, diffDays, weekStart } from './dates';
import type { DoneSet, LoadMode, Measurement, SetFact, SetKind } from './types';

export const isWorking = (k: SetKind) => k !== 'warmup';

/** Kilos movidos en una serie. Con mancuernas el peso es por mano, así que cuenta doble. */
export const setVolume = (weight: number, reps: number, mode: LoadMode) => weight * reps * (mode === 'per_hand' ? 2 : 1);

/**
 * 1RM estimado. Hasta 12 repeticiones, media de Epley y Brzycki; de 13 a 30, la curva de Wathan, que enlaza con la anterior
 * y permite seguir la tendencia de los aislamientos. Por encima de 12 es solo orientativo.
 */
export function e1rm(weight: number, reps: number, rir: number | null = null): number | null {
  const r = reps + (rir ?? 0);
  if (weight <= 0 || reps < 1 || r > 30) return null;
  if (r === 1) return weight;
  return r <= 12 ? (weight * (1 + r / 30) + (weight * 36) / (37 - r)) / 2 : weight / (0.488 + 0.538 * Math.exp(-0.075 * r));
}
/** Para comparar sesiones se ignora el RIR: los datos importados no lo tienen y mezclarlo falsearía la tendencia. */
export const bestE1rm = (sets: DoneSet[]) =>
  sets.reduce<number | null>((best, s) => {
    if (!isWorking(s.kind) || s.weight == null || s.reps == null) return best;
    const v = e1rm(s.load ?? s.weight, s.reps);
    return v != null && (best == null || v > best) ? v : best;
  }, null);

/**
 * Series comparables con la última sesión: las del mismo hueco de la rutina, más las que no lo indican (importadas).
 * Las de otro hueco conocido y las de semanas de descarga quedan fuera.
 */
export function comparable(facts: SetFact[], exerciseId: string, machineId?: string | null): SetFact[] {
  const mine = facts.filter((f) => f.exerciseId === exerciseId && !f.deload && isWorking(f.kind) && (machineId === undefined || f.machineId === machineId));
  const slot = mine[mine.length - 1]?.slot;
  return slot ? mine.filter((f) => f.slot === slot || f.slot == null) : mine;
}

export interface SessionPoint {
  workoutId: string; date: string; topWeight: number; bestE1rm: number | null; volume: number; sets: number; reps: number; bestSet: { weight: number; reps: number };
}
/** Resumen por sesión de un ejercicio en un equipo concreto, en orden cronológico. */
export function sessionPoints(facts: SetFact[], exerciseId: string, machineId?: string | null): SessionPoint[] {
  const map = new Map<string, SetFact[]>();
  for (const f of facts) {
    if (f.exerciseId !== exerciseId || f.deload || !isWorking(f.kind) || (machineId !== undefined && f.machineId !== machineId)) continue;
    const list = map.get(f.workoutId);
    if (list) list.push(f); else map.set(f.workoutId, [f]);
  }
  return [...map.entries()].map(([workoutId, s]) => {
    const best = s.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
    return {
      workoutId, date: s[0].date, topWeight: best.weight, bestE1rm: bestE1rm(s), sets: s.length,
      reps: s.reduce((a, b) => a + b.reps, 0), volume: s.reduce((a, b) => a + setVolume(b.load, b.reps, b.loadMode), 0),
      bestSet: { weight: best.weight, reps: best.reps },
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export interface WeekSummary { week: string; workouts: number; sets: number; volume: number; reps: number }
export function weeklySummary(facts: SetFact[], workoutDates: { id: string; date: string }[], ref: string, weeks: number): WeekSummary[] {
  const last = weekStart(ref);
  const out = Array.from({ length: weeks }, (_, i) => ({ week: addDays(last, -7 * (weeks - 1 - i)), workouts: 0, sets: 0, volume: 0, reps: 0 }));
  const at = (date: string) => out[weeks - 1 - diffDays(last, weekStart(date)) / 7];
  for (const w of workoutDates) { const s = at(w.date); if (s) s.workouts++; }
  for (const f of facts) {
    const s = at(f.date);
    if (s && isWorking(f.kind)) { s.sets++; s.reps += f.reps; s.volume += setVolume(f.load, f.reps, f.loadMode); }
  }
  return out;
}

export type RecordType = 'peso' | 'e1rm' | 'reps';
export interface PersonalRecord { exerciseId: string; machineId: string | null; exerciseName: string; type: RecordType; value: number; previous: number; weight: number; reps: number; date: string; workoutId: string }
export const RECORD_LABEL: Record<RecordType, string> = { peso: 'Peso máximo', e1rm: 'Mejor 1RM estimado', reps: 'Más repeticiones con el mismo peso' };

/** Lo mejor hecho hasta ahora en un ejercicio y equipo. */
export interface Bests { weight: number; e1rm: number; repsAt: Map<number, number>; sets: number }
export const noBests = (): Bests => ({ weight: 0, e1rm: 0, repsAt: new Map(), sets: 0 });
/** Las series encadenadas llegan ya fatigadas: no fijan marcas. */
export const countsForRecord = (s: { kind: SetKind; reps: number | null }) => isWorking(s.kind) && s.kind !== 'drop' && (s.reps ?? 0) >= 1;
export function addToBests(b: Bests, s: DoneSet) {
  if (!countsForRecord(s)) return;
  const w = s.weight ?? 0;
  b.sets++; b.weight = Math.max(b.weight, w); b.e1rm = Math.max(b.e1rm, e1rm(s.load ?? w, s.reps!) ?? 0);
  b.repsAt.set(w, Math.max(b.repsAt.get(w) ?? 0, s.reps!));
}
export interface NewRecord { type: RecordType; value: number; previous: number }
/** Marcas que supera una serie. Sin historial no hay récord: la primera sesión solo fija la referencia. */
export function recordsIn(b: Bests, s: DoneSet): NewRecord[] {
  if (!b.sets || !countsForRecord(s)) return [];
  const w = s.weight ?? 0, est = e1rm(s.load ?? w, s.reps!) ?? 0, out: NewRecord[] = [];
  if (w > b.weight) out.push({ type: 'peso', value: w, previous: b.weight });
  if (b.e1rm > 0 && est > b.e1rm + 0.05) out.push({ type: 'e1rm', value: est, previous: b.e1rm });
  // Más repeticiones con un peso ya usado, salvo que con más peso ya se hicieran tantas o más.
  const before = b.repsAt.get(w), beaten = Math.max(0, ...[...b.repsAt].filter(([x]) => x > w).map(([, r]) => r));
  if (before != null && s.reps! > before && s.reps! > beaten) out.push({ type: 'reps', value: s.reps!, previous: before });
  return out;
}
/** Récords de una sesión en curso, serie a serie: cada una compite también con las anteriores del mismo día. */
export function liveRecords(prior: Bests, sets: (DoneSet & { id: string })[]): Map<string, NewRecord[]> {
  const b: Bests = { ...prior, repsAt: new Map(prior.repsAt) }, out = new Map<string, NewRecord[]>();
  for (const s of sets) { const r = recordsIn(b, s); if (r.length) out.set(s.id, r); if (prior.sets) addToBests(b, s); }
  return out;
}

/** Marcas que superaron a las anteriores, de la más reciente a la más antigua: como mucho una de cada tipo por sesión y ejercicio. */
export function personalRecords(facts: SetFact[]): PersonalRecord[] {
  const byEx = new Map<string, Map<string, SetFact[]>>();
  for (const f of facts) {
    if (f.deload || !countsForRecord(f)) continue;
    const k = `${f.exerciseId}|${f.machineId ?? ''}`, ex = byEx.get(k) ?? new Map<string, SetFact[]>(); byEx.set(k, ex);
    const l = ex.get(f.workoutId); if (l) l.push(f); else ex.set(f.workoutId, [f]);
  }
  const out: PersonalRecord[] = [];
  for (const sessions of byEx.values()) {
    const b = noBests();
    for (const s of [...sessions.values()].sort((x, y) => x[0].date.localeCompare(y[0].date))) {
      const top = new Map<RecordType, { r: NewRecord; f: SetFact }>();
      for (const f of s) for (const r of recordsIn(b, f)) { const c = top.get(r.type); if (!c || (r.type === 'reps' ? f.weight > c.f.weight || (f.weight === c.f.weight && r.value > c.r.value) : r.value > c.r.value)) top.set(r.type, { r, f }); }
      for (const { r, f } of top.values()) out.push({ exerciseId: f.exerciseId, machineId: f.machineId, exerciseName: f.exerciseName, ...r, weight: f.weight, reps: f.reps, date: f.date, workoutId: f.workoutId });
      s.forEach((f) => addToBests(b, f));
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Media de los últimos 7 días frente a los 7 anteriores. El peso de un solo día engaña. */
export function weekOverWeek(ms: Measurement[], ref: string): { current: number; previous: number; delta: number } | null {
  const inside = (a: number, b: number) => ms.filter((m) => { const d = diffDays(ref, m.date); return d >= a && d <= b; }).map((m) => m.value);
  const now = inside(0, 6), prev = inside(7, 13);
  if (!now.length || !prev.length) return null;
  return { current: mean(now), previous: mean(prev), delta: mean(now) - mean(prev) };
}

/** Ritmo semanal por regresión lineal. Exige al menos `min` mediciones repartidas en 10 días o más. */
export function weeklyTrend(ms: Measurement[], ref: string, days = 28, min = 4): number | null {
  const pts = ms.filter((m) => { const d = diffDays(ref, m.date); return d >= 0 && d <= days; });
  if (pts.length < min) return null;
  const xs = pts.map((p) => diffDays(p.date, ref)), ys = pts.map((p) => p.value);
  if (Math.max(...xs) - Math.min(...xs) < 10) return null;
  const mx = mean(xs), my = mean(ys);
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return (xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / den) * 7;
}

/** Media móvil de 7 días para suavizar la gráfica de peso. */
export const movingAverage = (ms: Measurement[], days = 7): Measurement[] =>
  ms.map((m) => ({ date: m.date, value: mean(ms.filter((x) => { const d = diffDays(m.date, x.date); return d >= 0 && d < days; }).map((x) => x.value)) }));

export const setsToText = (sets: DoneSet[], fmt: (kg: number) => string) => {
  const groups: { w: number | null; reps: (number | null)[] }[] = [];
  for (const s of sets) {
    const g = groups[groups.length - 1];
    if (g && g.w === s.weight) g.reps.push(s.reps); else groups.push({ w: s.weight, reps: [s.reps] });
  }
  return groups.map((g) => `${g.w == null ? '—' : fmt(g.w)} × ${g.reps.map((r) => r ?? '—').join(' / ')}`).join(' · ');
};
