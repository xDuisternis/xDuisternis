import type { Macros, Measurement } from './types';
import { weeklyTrend } from './stats';

export const ZERO: Macros = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
export const macroKcal = (m: Pick<Macros, 'protein' | 'fat' | 'carbs'>) => m.protein * 4 + m.carbs * 4 + m.fat * 9;
/** Valores por 100 g → ración. */
export const portion = (per100: Macros, grams: number): Macros => ({
  kcal: (per100.kcal * grams) / 100, protein: (per100.protein * grams) / 100, fat: (per100.fat * grams) / 100, carbs: (per100.carbs * grams) / 100,
});
export const sumMacros = (xs: Macros[]): Macros =>
  xs.reduce((a, b) => ({ kcal: a.kcal + b.kcal, protein: a.protein + b.protein, fat: a.fat + b.fat, carbs: a.carbs + b.carbs }), ZERO);
export const remaining = (target: Macros, eaten: Macros): Macros =>
  ({ kcal: target.kcal - eaten.kcal, protein: target.protein - eaten.protein, fat: target.fat - eaten.fat, carbs: target.carbs - eaten.carbs });

export const MEALS = [
  { id: 'desayuno', label: 'Desayuno' }, { id: 'comida', label: 'Comida' }, { id: 'merienda', label: 'Merienda' },
  { id: 'cena', label: 'Cena' }, { id: 'otros', label: 'Otros' },
] as const;
export type MealId = (typeof MEALS)[number]['id'];

/** Comprueba si calorías y macros son coherentes. El alcohol, la fibra y el redondeo justifican algo de margen. */
export function macrosMismatch(m: Macros): number | null {
  const calc = macroKcal(m);
  if (m.kcal <= 0 && calc <= 0) return null;
  return Math.abs(calc - m.kcal) > Math.max(40, m.kcal * 0.2) ? Math.round(calc) : null;
}

/** Metabolismo basal (Mifflin-St Jeor). Es una estimación poblacional, no una medición. */
export const bmr = (p: { sex: 'hombre' | 'mujer'; age: number; heightCm: number; weightKg: number }) =>
  10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'hombre' ? 5 : -161);

export interface CalorieAdvice { action: 'keep' | 'lower' | 'raise' | 'wait'; deltaKcal: number; reason: string }
/** Ajusta según el ritmo real de la báscula, nunca según una fórmula. */
export function calorieAdvice(weights: Measurement[], ref: string, lossMin: number, lossMax: number, loggedDays: number, target: number, floor: number): CalorieAdvice {
  const t = weeklyTrend(weights, ref, 21);
  if (t == null) return { action: 'wait', deltaKcal: 0, reason: 'Hacen falta al menos 4 pesajes en 10 días para valorar el ritmo.' };
  const loss = -t;
  if (loss > lossMax * 1.4) return { action: 'raise', deltaKcal: 150, reason: 'Pierdes peso más rápido de lo previsto. Comer algo más ayuda a proteger el músculo.' };
  if (loss < lossMin * 0.5) {
    if (loggedDays < 10) return { action: 'wait', deltaKcal: 0, reason: 'El peso apenas baja, pero hay pocos días registrados. Completa el registro antes de recortar.' };
    if (target - 100 < floor) return { action: 'keep', deltaKcal: 0, reason: 'El peso apenas baja, pero ya estás cerca de tu gasto en reposo. Aumenta la actividad diaria antes que recortar comida.' };
    return { action: 'lower', deltaKcal: -100, reason: 'El peso apenas baja pese a registrar la dieta. Un recorte pequeño basta.' };
  }
  return { action: 'keep', deltaKcal: 0, reason: 'Tu ritmo de pérdida está dentro de lo previsto.' };
}
