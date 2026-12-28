import { addDays } from './dates';
import { level, type Level } from './recomp';
import type { Goal, Measurement } from './types';

export interface GoalProgress { ratio: number; done: number; left: number; reached: boolean; /** Llega a la meta, pero solo con una medición */ almost: boolean; level: Level | null; etaDate: string | null; planWeeks: [number, number] | null }
/** Progreso hacia una meta con el valor suavizado: un pesaje suelto no da el objetivo por cumplido. */
export function goalProgress(g: Goal, ms: Measurement[], ref: string, ratePerWeek?: [number, number]): GoalProgress {
  const total = Math.abs(g.targetValue - g.startValue), dir = Math.sign(g.targetValue - g.startValue), now = level(ms, g.metric, ref);
  const cur = now?.value ?? g.startValue, done = (cur - g.startValue) * dir, left = Math.max(0, (g.targetValue - cur) * dir), trend = now?.perWeek;
  // Solo se proyecta una fecha si la tendencia real va en la dirección correcta y a un ritmo apreciable.
  const eta = trend != null && trend * dir > 0.05 && left > 0 ? Math.ceil((left / (trend * dir)) * 7) : null, there = !!now && left <= 0.001;
  return {
    ratio: total ? Math.min(1, Math.max(0, done / total)) : 1, done, left, reached: there && now.readings >= 2, almost: there && now.readings < 2, level: now,
    etaDate: eta != null && eta < 730 ? addDays(ref, eta) : null,
    planWeeks: ratePerWeek && left > 0 ? [Math.ceil(left / ratePerWeek[1]), Math.ceil(left / ratePerWeek[0])] : null,
  };
}
