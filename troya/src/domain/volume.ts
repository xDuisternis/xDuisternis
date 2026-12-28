import { addDays, diffDays } from './dates';
import { isWorking, setVolume } from './stats';
import type { Muscle, SetFact } from './types';

/** Series útiles: las que probablemente dan estímulo. El resto cansa sin aportar. */
export type Region = 'upper' | 'lower' | 'core';
export const REGION: Record<Muscle, Region> = {
  pecho: 'upper', espalda: 'upper', trapecio: 'upper', hombro: 'upper', hombro_post: 'upper', biceps: 'upper', triceps: 'upper', antebrazo: 'upper',
  cuadriceps: 'lower', femoral: 'lower', gluteo: 'lower', gemelo: 'lower', aductor: 'lower', abdomen: 'core', oblicuo: 'core', lumbar: 'core',
};
export interface VolumeRules { /** Series por músculo que se aprovechan en una sesión */ cap: number; /** Series útiles semanales por músculo */ week: [number, number]; /** Series útiles por sesión a partir de las que baja el rendimiento */ session: number }
/** Referencias orientativas: con cada serie cerca del fallo se necesitan menos. */
export const volumeRules = (heavy: boolean): VolumeRules => (heavy ? { cap: 6, week: [4, 10], session: 16 } : { cap: 8, week: [8, 16], session: 22 });

export const MAX_RIR = 3;
export type Junk = 'easy' | 'over_cap' | 'too_many_reps';
export const JUNK_LABEL: Record<Junk, string> = { easy: 'quedarse lejos del fallo', over_cap: 'exceso en la misma sesión', too_many_reps: 'pasar de 30 repeticiones' };

/** Coste de recuperación relativo de una serie: más cuanto más cerca del fallo y más músculo implica. Sirve para comparar tus semanas entre sí. */
export const setCost = (f: Pick<SetFact, 'kind' | 'rir' | 'compound'>) =>
  !isWorking(f.kind) ? 0 : (f.compound ? 1.5 : 1) * (f.rir == null ? 1 : [1.5, 1.2, 1, 0.8][f.rir] ?? 0.6);

export interface ScoredSet { f: SetFact; /** 0 a 1 */ value: number; junk: Junk | null; cost: number }
/** Valora cada serie de trabajo. El tope por sesión se aplica en el orden en que se hicieron. */
export function scoreSets(facts: SetFact[], rules: VolumeRules): ScoredSet[] {
  const seen = new Map<string, number>(), out: ScoredSet[] = [];
  for (const f of facts) {
    if (!isWorking(f.kind)) continue;
    const cost = setCost(f);
    if (f.deload) { out.push({ f, value: 0, junk: null, cost }); continue; }
    let junk: Junk | null = f.reps > 30 ? 'too_many_reps' : f.rir != null && f.rir > MAX_RIR ? 'easy' : null;
    if (!junk && f.primary[0]) {
      const k = `${f.workoutId}|${f.primary[0]}`, n = seen.get(k) ?? 0;
      if (n >= rules.cap) junk = 'over_cap'; else seen.set(k, n + 1);
    }
    out.push({ f, junk, cost, value: junk ? 0 : f.kind === 'drop' || f.reps < 3 ? 0.5 : 1 });
  }
  return out;
}

export interface MuscleLoad { direct: number; indirect: number; effective: number; junk: number; volume: number; cost: number }
/** Series por músculo. Las directas cuentan enteras y las de ayuda, la mitad. */
export function muscleLoad(facts: SetFact[], from: string, to: string, rules = volumeRules(false)): Map<Muscle, MuscleLoad> {
  const out = new Map<Muscle, MuscleLoad>();
  const get = (m: Muscle) => { let v = out.get(m); if (!v) out.set(m, (v = { direct: 0, indirect: 0, effective: 0, junk: 0, volume: 0, cost: 0 })); return v; };
  for (const s of scoreSets(facts.filter((f) => f.date >= from && f.date <= to), rules)) {
    for (const m of s.f.primary) { const v = get(m); v.direct++; v.volume += setVolume(s.f.load, s.f.reps, s.f.loadMode); v.effective += s.value; v.cost += s.cost; if (s.junk) v.junk++; }
    for (const m of s.f.secondary) { const v = get(m); v.indirect++; v.effective += s.value / 2; v.cost += s.cost / 2; }
  }
  return out;
}

export interface VolumeTotals { sets: number; useful: number; junk: Record<Junk, number>; junkTotal: number; noRir: number; failure: number; reps: number; tonnage: number; cost: number; regions: Record<Region, number> }
const empty = (): VolumeTotals => ({ sets: 0, useful: 0, junk: { easy: 0, over_cap: 0, too_many_reps: 0 }, junkTotal: 0, noRir: 0, failure: 0, reps: 0, tonnage: 0, cost: 0, regions: { upper: 0, lower: 0, core: 0 } });
export function totals(scored: ScoredSet[]): VolumeTotals {
  const t = empty();
  for (const s of scored) {
    t.sets++; t.useful += s.value; t.reps += s.f.reps; t.tonnage += setVolume(s.f.load, s.f.reps, s.f.loadMode); t.cost += s.cost;
    if (s.junk) { t.junk[s.junk]++; t.junkTotal++; }
    if (s.f.rir == null) t.noRir++; else if (s.f.rir === 0) t.failure++;
    if (s.f.primary[0]) t.regions[REGION[s.f.primary[0]]] += s.value;
  }
  return t;
}
export interface SessionVolume extends VolumeTotals { workoutId: string; date: string; deload: boolean }
export function sessionVolumes(scored: ScoredSet[]): SessionVolume[] {
  const by = new Map<string, ScoredSet[]>();
  for (const s of scored) { const l = by.get(s.f.workoutId); if (l) l.push(s); else by.set(s.f.workoutId, [s]); }
  return [...by].map(([workoutId, l]) => ({ workoutId, date: l[0].f.date, deload: l[0].f.deload, ...totals(l) })).sort((a, b) => a.date.localeCompare(b.date));
}

export interface Balance { lower: number | null; state: 'even' | 'legs_short' | 'upper_short' | 'none' }
/** Reparto entre pierna y tren superior. La pierna debería llevarse al menos un tercio de las series útiles. */
export function balance(r: Record<Region, number>): Balance {
  const sum = r.upper + r.lower;
  if (sum < 1) return { lower: null, state: 'none' };
  const lower = r.lower / sum;
  return { lower, state: lower < 0.33 ? 'legs_short' : lower > 0.6 ? 'upper_short' : 'even' };
}

export interface FatigueLoad { now: number; usual: number; ratio: number; state: 'low' | 'normal' | 'high' }
/** Coste de los últimos 7 días frente a la media semanal de los 28 anteriores. Hacen falta dos semanas previas con entrenamientos. */
export function fatigueLoad(facts: SetFact[], today: string, muscle?: Muscle): FatigueLoad | null {
  const from = addDays(today, -34), weeks = new Set<number>(); let now = 0, past = 0;
  for (const f of facts) {
    if (f.date < from || f.date > today || !isWorking(f.kind)) continue;
    const share = !muscle ? 1 : f.primary.includes(muscle) ? 1 : f.secondary.includes(muscle) ? 0.5 : 0, days = diffDays(today, f.date);
    if (!share) continue;
    if (days < 7) now += setCost(f) * share; else { past += setCost(f) * share; weeks.add(Math.floor(days / 7)); }
  }
  if (weeks.size < 2) return null;
  const usual = past / weeks.size, ratio = now / usual;
  return { now, usual, ratio, state: ratio > 1.3 ? 'high' : ratio < 0.7 ? 'low' : 'normal' };
}
