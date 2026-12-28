import { diffDays } from './dates';
import { num, signed } from './format';
import { weeklyTrend } from './stats';
import type { BodyMetric, Measurement } from './types';

/** Nivel actual sin el ruido de un solo día, y ritmo semanal. */
export interface Level { value: number; readings: number; date: string; /** Cambio por semana; nulo si faltan mediciones */ perWeek: number | null; since: number | null }
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * El peso se promedia en 7 días y su ritmo sale de 4 semanas. Las medidas con cinta se toman menos a menudo:
 * media de las dos últimas en 21 días y ritmo de 8 semanas con tres lecturas.
 */
export function level(ms: Measurement[], metric: BodyMetric, ref: string): Level | null {
  const past = ms.filter((m) => m.date <= ref), last = past[past.length - 1];
  if (!last) return null;
  const weight = metric === 'peso';
  const near = past.filter((m) => diffDays(last.date, m.date) < (weight ? 7 : 21)).slice(weight ? -7 : -2);
  const value = mean(near.map((m) => m.value)), first = past[0];
  return {
    value, readings: near.length, date: last.date, since: past.length > near.length ? value - first.value : null,
    perWeek: diffDays(ref, last.date) > (weight ? 14 : 28) ? null : weight ? weeklyTrend(past, ref) : weeklyTrend(past, ref, 56, 3),
  };
}

export type RecompState = 'no_data' | 'on_track' | 'recomp' | 'too_fast' | 'losing_strength' | 'stalled' | 'gaining';
export interface Recomp { state: RecompState; title: string; body: string; evidence: string }
export interface RecompInput { weight: Level | null; waist: Level | null; /** Cambio de fuerza en %, media de los básicos */ strength: number | null; rate: [number, number]; losing: boolean }

/** Lectura conjunta de peso, cintura y fuerza. Ninguna de las tres basta por separado. */
export function recomposition({ weight, waist, strength, rate, losing }: RecompInput): Recomp {
  const w = weight?.perWeek ?? null, c = waist?.perWeek ?? null;
  const evidence = [w == null ? null : `Peso ${signed(w, 2)} kg/sem`, c == null ? null : `cintura ${signed(c, 2)} cm/sem`, strength == null ? null : `fuerza ${signed(strength, 1)}\u00a0%`].filter(Boolean).join(' · ').replace(/^./, (x) => x.toUpperCase());
  const out = (state: RecompState, title: string, body: string): Recomp => ({ state, title, body, evidence });
  if (w == null && c == null) return out('no_data', 'Faltan mediciones', 'Con 4 pesajes en 10 días y 3 medidas de cintura en un mes puedo separar grasa de agua y de músculo.');
  const waistDown = c != null && c <= -0.1, waistUp = c != null && c >= 0.15, strong = strength == null || strength > -2.5;
  if (w != null && w < -0.1 && !strong) return out('losing_strength', 'Bajas de peso y también de fuerza', 'Asegura la proteína, no recortes más calorías y valora una semana de descarga.');
  if (w != null && w < -(rate[1] + 0.25)) return out('too_fast', 'Bajas demasiado rápido', `Tu ritmo previsto es de ${num(rate[0])} a ${num(rate[1])} kg por semana. Más rápido, aumenta el riesgo de perder músculo.`);
  if (w != null && w <= -0.1) return out('on_track', strength != null ? 'Pierdes peso y mantienes la fuerza' : 'El peso baja a buen ritmo', waistDown ? 'La cintura también baja: lo que pierdes es sobre todo grasa.' : c == null ? 'Mide la cintura cada semana para confirmar que lo que baja es grasa.' : 'La cintura aún no se mueve. Suele ir por detrás del peso: sigue igual.');
  if (waistDown && strong) return out('recomp', 'Recomposición: menos cintura con el mismo peso', 'El peso no se mueve, pero la cintura baja y la fuerza aguanta. Vas bien aunque la báscula no lo diga.');
  if (losing && w != null && w > 0.1 && !(c != null && c <= 0)) return out('gaining', 'El peso está subiendo', waistUp ? 'La cintura también sube. Revisa las calorías de los últimos días.' : 'Puede ser agua o comida. Si sigue así dos semanas, revisa las calorías.');
  if (losing && w != null && Math.abs(w) <= 0.1) return out('stalled', 'Peso estable', 'Si lleva así más de dos semanas y la cintura tampoco baja, toca ajustar las calorías.');
  return out('stalled', 'Sin cambios claros', 'Sigue registrando: con más mediciones la tendencia será fiable.');
}

/** Cintura entre altura. Orientativo: por debajo de 0,5 se considera menor riesgo cardiometabólico. */
export const waistToHeight = (waistCm: number, heightCm: number) => waistCm / heightCm;
export const suggestedWaist = (heightCm: number) => Math.floor(heightCm * 0.5);
