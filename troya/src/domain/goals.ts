import { weeklyTrend } from './stats';
import { addDays } from './dates';
import type { Goal, Measurement } from './types';

export interface GoalProgress { ratio: number; done: number; left: number; reached: boolean; etaDate: string | null; planWeeks: [number, number] | null }
export function goalProgress(g: Goal, current: number | null, ms: Measurement[], ref: string, ratePerWeek?: [number, number]): GoalProgress {
  const total = Math.abs(g.targetValue - g.startValue);
  const dir = Math.sign(g.targetValue - g.startValue);
  const cur = current ?? g.startValue;
  const done = (cur - g.startValue) * dir;
  const left = Math.max(0, (g.targetValue - cur) * dir);
  const trend = weeklyTrend(ms, ref);
  // Solo se proyecta una fecha si la tendencia real va en la dirección correcta y a un ritmo apreciable.
  const eta = trend != null && trend * dir > 0.05 && left > 0 ? Math.ceil((left / (trend * dir)) * 7) : null;
  return {
    ratio: total ? Math.min(1, Math.max(0, done / total)) : 1, done, left, reached: left <= 0.001,
    etaDate: eta != null && eta < 730 ? addDays(ref, eta) : null,
    planWeeks: ratePerWeek && left > 0 ? [Math.ceil(left / ratePerWeek[1]), Math.ceil(left / ratePerWeek[0])] : null,
  };
}
