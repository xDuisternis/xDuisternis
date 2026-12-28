import { addDays, diffDays, weekStart } from './dates';
import { lowerLoad, type FatigueSignal } from './progression';
import { isWorking } from './stats';
import { REGION } from './volume';
import type { Exercise, Muscle, PlanSet } from './types';

/**
 * Alta intensidad y bajo volumen: una serie principal cerca del fallo técnico y, como mucho, una back-off.
 * Nunca se piden todas las series al fallo, y los ejercicios marcados con más reserva (hack squat) la conservan.
 */
export interface HeavySettings { on: boolean; since: string | null; /** Semanas seguidas antes de avisar de una descarga */ deloadWeeks: number; /** Salto mínimo con discos pequeños; 0 si no hay */ microKg: number; previous: PlanSnapshot[] | null; /** Aviso de descarga pospuesto hasta esta fecha */ snooze: string | null }
export interface PlanSnapshot { id: string; sets: PlanSet[] }

/** Músculos que ya trabajan bastante como ayuda en empujes y tirones. */
const ASSISTED: Muscle[] = ['biceps', 'triceps', 'antebrazo'];
export interface SlotPlan { id: string; exerciseId: string; sets: PlanSet[] }

/** Series del plan Heavy para un ejercicio. `nth` es cuántos ejercicios del mismo músculo lo preceden en la sesión. */
export function heavySets(ex: Exercise, sets: PlanSet[], nth: number): PlanSet[] {
  const working = sets.filter((s) => isWorking(s.kind)), base = working[0];
  if (!base) return sets;
  const m = ex.primary[0], cautious = ex.rirMin >= 2;
  const topRir: [number, number] = cautious ? [ex.rirMin, ex.rirMax] : ex.compound ? [1, 1] : [0, 1], backRir: [number, number] = cautious ? topRir : [1, 2];
  const top: PlanSet = { ...base, kind: 'top', rirMin: topRir[0], rirMax: topRir[1] };
  const two = m != null && (REGION[m] === 'lower' || (nth === 0 && !ASSISTED.includes(m)));
  if (!two) return [top];
  const own = working.find((s) => s.kind === 'backoff'), extra = base.repMax >= 15 ? 0 : 2;
  const back: PlanSet = own ? { ...own, rirMin: backRir[0], rirMax: backRir[1] }
    : { kind: 'backoff', repMin: base.repMin + extra, repMax: base.repMax + extra, weight: base.weight == null ? null : lowerLoad(base.weight, ex.incrementKg, 0.1), rirMin: backRir[0], rirMax: backRir[1] };
  return [top, back];
}
export const sameSets = (a: PlanSet[], b: PlanSet[]) =>
  a.length === b.length && a.every((s, i) => s.kind === b[i].kind && s.repMin === b[i].repMin && s.repMax === b[i].repMax && s.weight === b[i].weight && s.rirMin === b[i].rirMin && s.rirMax === b[i].rirMax);
/** Aplica la regla a una sesión entera, respetando el orden de los ejercicios y los calentamientos guardados. */
export function heavySession(slots: SlotPlan[], exs: Map<string, Exercise>): SlotPlan[] {
  const seen = new Map<Muscle, number>();
  return slots.map((s) => {
    const ex = exs.get(s.exerciseId); if (!ex) return s;
    const m = ex.primary[0], nth = m ? seen.get(m) ?? 0 : 0; if (m) seen.set(m, nth + 1);
    return { ...s, sets: [...s.sets.filter((x) => !isWorking(x.kind)), ...heavySets(ex, s.sets, nth)] };
  });
}

/** Series semanales por músculo de un conjunto de rutinas: enteras para el principal, media para los que ayudan. */
export function plannedVolume(sessions: SlotPlan[][], exs: Map<string, Exercise>): Map<Muscle, number> {
  const out = new Map<Muscle, number>();
  for (const s of sessions.flat()) {
    const ex = exs.get(s.exerciseId), n = s.sets.filter((x) => isWorking(x.kind)).length; if (!ex) continue;
    for (const m of ex.primary) out.set(m, (out.get(m) ?? 0) + n);
    for (const m of ex.secondary) out.set(m, (out.get(m) ?? 0) + n / 2);
  }
  return out;
}

// ───────── Aproximación ─────────
/** Series de aproximación para llegar a la principal preparado sin gastar fuerzas. */
export function warmupRamp(weight: number, stepKg: number): { weight: number; reps: number }[] {
  const out: { weight: number; reps: number }[] = [];
  for (const [pct, reps] of [[0.5, 8], [0.7, 4], [0.85, 2]] as const) {
    const w = Math.round(Math.round((weight * pct) / stepKg) * stepKg * 100) / 100;
    if (w > 0 && w < weight && w !== out[out.length - 1]?.weight) out.push({ weight: w, reps });
  }
  return out;
}

// ───────── Descarga ─────────
export const DELOAD_DAYS = 7;
/** Sesión de descarga: la mitad de las series, un 10 % menos de peso y lejos del fallo. La rutina no se modifica. */
export function deloadSets<S extends PlanSet>(sets: S[], incrementKg: number): S[] {
  const working = sets.filter((s) => isWorking(s.kind));
  return working.slice(0, Math.ceil(working.length / 2)).map((s) => ({ ...s, kind: 'normal', weight: s.weight == null ? null : lowerLoad(s.weight, incrementKg, 0.1), rirMin: 3, rirMax: 5 }));
}
/** Semanas seguidas con al menos dos sesiones desde la última descarga o parón. La semana en curso cuenta desde el primer entrenamiento. */
export function weeksInARow(dates: string[], today: string, lastDeloadEnd: string | null): number {
  const n = new Map<string, number>();
  for (const d of new Set(dates)) if (d <= today && (!lastDeloadEnd || d > lastDeloadEnd)) n.set(weekStart(d), (n.get(weekStart(d)) ?? 0) + 1);
  let w = weekStart(today), count = n.get(w) ? 1 : 0;
  for (w = addDays(w, -7); (n.get(w) ?? 0) >= 2; w = addDays(w, -7)) count++;
  return count;
}
export interface DeloadSignal { level: 'none' | 'soon' | 'due'; weeks: number; reasons: string[] }
/** Llevar muchas semanas es un aviso; rendir menos, un motivo. Solo se recomienda descargar cuando hay indicios, o si se pasa de largo. */
export function deloadSignal(i: { weeks: number; every: number; fatigue: FatigueSignal; stalled: string[] }): DeloadSignal {
  const reasons = [...i.fatigue.reasons, ...i.stalled.map((n) => `${n} lleva 4 sesiones sin avanzar`)];
  const long = i.weeks >= i.every;
  if (long) reasons.push(`${i.weeks} semanas seguidas sin descarga`);
  const due = i.fatigue.fatigued || i.stalled.length >= 2 || (long && reasons.length > 1) || i.weeks >= i.every + 2;
  return { level: due ? 'due' : long ? 'soon' : 'none', weeks: i.weeks, reasons };
}
export const deloadDaysLeft = (endsOn: string, today: string) => Math.max(0, diffDays(endsOn, today) + 1);
