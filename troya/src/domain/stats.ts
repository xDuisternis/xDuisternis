import { addDays, diffDays, weekStart } from './dates';
import type { DoneSet, LoadMode, Measurement, Muscle, SetFact, SetKind } from './types';

export const isWorking = (k: SetKind) => k !== 'warmup';

/** Kilos movidos en una serie. Con mancuernas el peso es por mano, así que cuenta doble. */
export const setVolume = (weight: number, reps: number, mode: LoadMode) => weight * reps * (mode === 'per_hand' ? 2 : 1);

/**
 * 1RM estimado (media de Epley y Brzycki, contando las repeticiones en reserva si se registraron).
 * Por encima de 12 repeticiones totales la estimación deja de ser fiable y se devuelve null.
 */
export function e1rm(weight: number, reps: number, rir: number | null = null): number | null {
  const r = reps + (rir ?? 0);
  if (weight <= 0 || reps < 1 || r > 12) return null;
  if (r === 1) return weight;
  return (weight * (1 + r / 30) + (weight * 36) / (37 - r)) / 2;
}
/** Para comparar sesiones se ignora el RIR: los datos importados no lo tienen y mezclarlo falsearía la tendencia. */
export const bestE1rm = (sets: { weight: number | null; reps: number | null; kind: SetKind }[]) =>
  sets.reduce<number | null>((best, s) => {
    if (!isWorking(s.kind) || s.weight == null || s.reps == null) return best;
    const v = e1rm(s.weight, s.reps);
    return v != null && (best == null || v > best) ? v : best;
  }, null);

/** Serie que probablemente estimula crecimiento: de trabajo, 5–30 repeticiones y a 4 o menos del fallo. */
export const isEffective = (f: { kind: SetKind; reps: number; rir: number | null }) =>
  isWorking(f.kind) && f.reps >= 5 && f.reps <= 30 && (f.rir == null || f.rir <= 4);

export interface SessionPoint {
  workoutId: string; date: string; topWeight: number; bestE1rm: number | null; volume: number; sets: number; reps: number; bestSet: { weight: number; reps: number };
}
/** Resumen por sesión de un ejercicio en un equipo concreto, en orden cronológico. */
export function sessionPoints(facts: SetFact[], exerciseId: string, machineId?: string | null): SessionPoint[] {
  const map = new Map<string, SetFact[]>();
  for (const f of facts) {
    if (f.exerciseId !== exerciseId || !isWorking(f.kind) || (machineId !== undefined && f.machineId !== machineId)) continue;
    const list = map.get(f.workoutId);
    if (list) list.push(f); else map.set(f.workoutId, [f]);
  }
  return [...map.entries()].map(([workoutId, s]) => {
    const best = s.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
    return {
      workoutId, date: s[0].date, topWeight: best.weight, bestE1rm: bestE1rm(s), sets: s.length,
      reps: s.reduce((a, b) => a + b.reps, 0), volume: s.reduce((a, b) => a + setVolume(b.weight, b.reps, b.loadMode), 0),
      bestSet: { weight: best.weight, reps: best.reps },
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export interface MuscleLoad { direct: number; indirect: number; effective: number; volume: number }
/** Series por músculo. Las directas cuentan 1 y las secundarias 0,5 en las series efectivas estimadas. */
export function muscleLoad(facts: SetFact[], from: string, to: string): Map<Muscle, MuscleLoad> {
  const out = new Map<Muscle, MuscleLoad>();
  const get = (m: Muscle) => { let v = out.get(m); if (!v) out.set(m, (v = { direct: 0, indirect: 0, effective: 0, volume: 0 })); return v; };
  for (const f of facts) {
    if (f.date < from || f.date > to || !isWorking(f.kind)) continue;
    const eff = isEffective(f);
    for (const m of f.primary) { const v = get(m); v.direct++; v.volume += setVolume(f.weight, f.reps, f.loadMode); if (eff) v.effective++; }
    for (const m of f.secondary) { const v = get(m); v.indirect++; if (eff) v.effective += 0.5; }
  }
  return out;
}

export interface WeekSummary { week: string; workouts: number; sets: number; volume: number; reps: number }
export function weeklySummary(facts: SetFact[], workoutDates: { id: string; date: string }[], ref: string, weeks: number): WeekSummary[] {
  const last = weekStart(ref);
  const out = Array.from({ length: weeks }, (_, i) => ({ week: addDays(last, -7 * (weeks - 1 - i)), workouts: 0, sets: 0, volume: 0, reps: 0 }));
  const at = (date: string) => out[weeks - 1 - diffDays(last, weekStart(date)) / 7];
  for (const w of workoutDates) { const s = at(w.date); if (s) s.workouts++; }
  for (const f of facts) {
    const s = at(f.date);
    if (s && isWorking(f.kind)) { s.sets++; s.reps += f.reps; s.volume += setVolume(f.weight, f.reps, f.loadMode); }
  }
  return out;
}

export type RecordType = 'peso' | 'e1rm' | 'reps';
export interface PersonalRecord { exerciseId: string; machineId: string | null; exerciseName: string; type: RecordType; value: number; previous: number; weight: number; reps: number; date: string; workoutId: string }
export const RECORD_LABEL: Record<RecordType, string> = { peso: 'Peso máximo', e1rm: 'Mejor 1RM estimado', reps: 'Más repeticiones con el mismo peso' };

/**
 * Recorre el historial en orden y devuelve cada marca que superó a la anterior.
 * La primera sesión de un ejercicio solo fija la referencia: no es un récord.
 */
export function personalRecords(facts: SetFact[]): PersonalRecord[] {
  const byEx = new Map<string, SetFact[]>();
  for (const f of facts) {
    if (!isWorking(f.kind) || f.reps < 1) continue;
    const k = `${f.exerciseId}|${f.machineId ?? ''}`;
    const l = byEx.get(k); if (l) l.push(f); else byEx.set(k, [f]);
  }
  const out: PersonalRecord[] = [];
  for (const list of byEx.values()) {
    const sessions = new Map<string, SetFact[]>();
    for (const f of list) { const l = sessions.get(f.workoutId); if (l) l.push(f); else sessions.set(f.workoutId, [f]); }
    const ordered = [...sessions.values()].sort((a, b) => a[0].date.localeCompare(b[0].date));
    let maxW = 0, maxE = 0; const repsAt = new Map<number, number>();
    ordered.forEach((s, i) => {
      const f0 = s[0];
      const push = (type: RecordType, value: number, previous: number, x: SetFact) =>
        out.push({ exerciseId: f0.exerciseId, machineId: f0.machineId, exerciseName: f0.exerciseName, type, value, previous, weight: x.weight, reps: x.reps, date: f0.date, workoutId: f0.workoutId });
      const heavy = s.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
      const est = s.map((x) => ({ x, v: e1rm(x.weight, x.reps) ?? 0 })).reduce((a, b) => (b.v > a.v ? b : a));
      if (i > 0) {
        if (heavy.weight > maxW) push('peso', heavy.weight, maxW, heavy);
        if (est.v > maxE + 0.05 && maxE > 0) push('e1rm', est.v, maxE, est.x);
        const gains = s.filter((x) => x.weight > 0 && (repsAt.get(x.weight) ?? Infinity) < x.reps).sort((a, b) => b.weight - a.weight || b.reps - a.reps);
        if (gains[0]) push('reps', gains[0].reps, repsAt.get(gains[0].weight)!, gains[0]);
      }
      maxW = Math.max(maxW, heavy.weight); maxE = Math.max(maxE, est.v);
      for (const x of s) repsAt.set(x.weight, Math.max(repsAt.get(x.weight) ?? 0, x.reps));
    });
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

/** Ritmo semanal por regresión lineal. Exige al menos 4 mediciones en 10 días o más. */
export function weeklyTrend(ms: Measurement[], ref: string, days = 28): number | null {
  const pts = ms.filter((m) => { const d = diffDays(ref, m.date); return d >= 0 && d <= days; });
  if (pts.length < 4) return null;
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
