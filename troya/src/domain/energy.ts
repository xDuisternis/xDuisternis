import { bmr } from './nutrition';

/**
 * Gasto diario estimado. Son fórmulas poblacionales: sirven para orientarse, no para cuadrar cuentas.
 * Quien manda es la báscula (ver `calorieAdvice`).
 */

/** Reposo + digestión + movimiento de una vida sentada. Los pasos y el entrenamiento se suman aparte. */
const SEDENTARY = 1.2;
/** Coste neto de caminar en llano, sin contar lo que se gasta en reposo (kcal por kg y km). */
const WALK_NET = 0.5;

export interface TrainingSession { minutes: number | null; sets: number; effort: number | null }
/**
 * Gasto de una sesión de fuerza por encima del reposo. MET del Compendium of Physical Activities:
 * 3,5 para varias series de 8-15 repeticiones y 5 para sesiones muy exigentes. Se resta 1 MET, que ya está en el reposo.
 */
export function sessionKcal(weightKg: number, s: TrainingSession): number {
  if (s.sets <= 0) return 0;
  // Ni una sesión olvidada abierta cuenta como horas, ni una apuntada de golpe al final como segundos.
  const real = s.minutes == null || s.minutes < s.sets * 1.5 ? s.sets * 3 : s.minutes;
  const minutes = Math.min(real, Math.max(15, s.sets * 6), 180);
  return Math.max(0, ((s.effort ?? 0) >= 8 ? 5 : 3.5) - 1) * weightKg * (minutes / 60);
}
export const stepsKm = (steps: number, heightCm: number) => (steps * 0.414 * heightCm) / 100000;
export const stepsKcal = (steps: number, weightKg: number, heightCm: number) => stepsKm(steps, heightCm) * WALK_NET * weightKg;

export interface DayEnergy { base: number; training: number; walking: number; total: number }
export function dayEnergy(p: { sex: 'hombre' | 'mujer'; age: number; heightCm: number }, weightKg: number, sessions: TrainingSession[], steps: number | null): DayEnergy {
  // Cada parte se redondea a decenas (más detalle sería fingir precisión) y el total es su suma exacta.
  const r10 = (n: number) => Math.round(n / 10) * 10;
  const base = r10(bmr({ ...p, weightKg }) * SEDENTARY);
  const training = r10(sessions.reduce((a, s) => a + sessionKcal(weightKg, s), 0)), walking = r10(stepsKcal(steps ?? 0, weightKg, p.heightCm));
  return { base, training, walking, total: base + training + walking };
}
/** Comida extra si se elige compensar el ejercicio: solo la mitad, porque estas estimaciones suelen pasarse. */
export const eatBack = (e: DayEnergy | null, on: boolean) => (e && on ? Math.round((e.training + e.walking) / 2 / 10) * 10 : 0);
/** Un paso por debajo de cero o un disparate no es un dato. */
export const validSteps = (n: number | null | undefined): n is number => n != null && Number.isFinite(n) && n >= 0 && n <= 100000;
