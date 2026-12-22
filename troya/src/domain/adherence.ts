import { addDays, weekDates, weekStart } from './dates';

export interface PlanDay {
  id: string; date: string; kind: 'routine' | 'rest' | 'cardio' | 'light'; routineId: string | null; title: string;
  status: 'planned' | 'done' | 'skipped'; workoutId: string | null; origin: 'template' | 'extra'; movedFrom: string | null;
}
export interface WeekStatus {
  dates: string[]; target: number; completed: number; ratio: number; pending: PlanDay[]; missed: PlanDay[]; remainingDays: number;
}
/** El cumplimiento cuenta sesiones completadas en la semana, sin importar el día: mover un entrenamiento no penaliza. */
export function weekStatus(ref: string, plan: PlanDay[], workoutDates: string[], target: number): WeekStatus {
  const dates = weekDates(ref);
  const inWeek = (d: string) => d >= dates[0] && d <= dates[6];
  const completed = workoutDates.filter(inWeek).length;
  const open = plan.filter((p) => p.kind === 'routine' && p.status === 'planned' && inWeek(p.date));
  return {
    dates, target, completed, ratio: target ? Math.min(1, completed / target) : 1,
    pending: open.filter((p) => p.date >= ref).sort((a, b) => a.date.localeCompare(b.date)),
    missed: open.filter((p) => p.date < ref).sort((a, b) => a.date.localeCompare(b.date)),
    remainingDays: dates.filter((d) => d >= ref).length,
  };
}
/** Primer día libre desde hoy hasta el domingo, para reubicar una sesión que se quedó sin hacer. */
export function suggestSlot(ref: string, plan: PlanDay[], workoutDates: string[]): string | null {
  return weekDates(ref).find((d) => d >= ref && !workoutDates.includes(d) && !plan.some((p) => p.date === d && p.kind === 'routine' && p.status === 'planned')) ?? null;
}
/** Semanas seguidas con al menos `min` sesiones. La semana en curso solo suma, nunca rompe la racha. */
export function streakWeeks(ref: string, workoutDates: string[], min: number): number {
  const count = (w: string) => workoutDates.filter((d) => d >= w && d <= addDays(w, 6)).length;
  let w = weekStart(ref), n = count(w) >= min ? 1 : 0;
  for (w = addDays(w, -7); count(w) >= min; w = addDays(w, -7)) n++;
  return n;
}
