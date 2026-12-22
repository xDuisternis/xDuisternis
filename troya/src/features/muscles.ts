import type { Exercise, Muscle, SetKind } from '../domain/types';
import { BACK_ONLY } from '../ui/BodyMap';

/** Intensidad relativa de cada músculo en una sesión: una serie cuenta 1 para el principal y 0,35 para el secundario. */
export function muscleLevels(items: { exerciseId: string; sets: { kind: SetKind }[] }[], exercises: Map<string, Exercise>): Partial<Record<Muscle, number>> {
  const raw: Partial<Record<Muscle, number>> = {};
  for (const i of items) {
    const e = exercises.get(i.exerciseId); if (!e) continue;
    const n = i.sets.filter((s) => s.kind !== 'warmup').length;
    for (const m of e.primary) raw[m] = (raw[m] ?? 0) + n;
    for (const m of e.secondary) raw[m] = (raw[m] ?? 0) + n * 0.35;
  }
  return normalizeLevels(raw);
}
export function normalizeLevels(raw: Partial<Record<Muscle, number>>): Partial<Record<Muscle, number>> {
  const max = Math.max(1, ...Object.values(raw));
  return Object.fromEntries(Object.entries(raw).map(([m, v]) => [m, v / max]));
}
/** Vista de la figura que mejor enseña lo trabajado. */
export const bestSide = (levels: Partial<Record<Muscle, number>>): 'front' | 'back' =>
  (Object.keys(levels) as Muscle[]).sort((a, b) => (levels[b] ?? 0) - (levels[a] ?? 0)).slice(0, 1).some((m) => BACK_ONLY.includes(m)) ? 'back' : 'front';
export const exerciseLevels = (e: Exercise): Partial<Record<Muscle, number>> => ({ ...Object.fromEntries(e.secondary.map((m) => [m, 0.4])), ...Object.fromEntries(e.primary.map((m) => [m, 1])) });
