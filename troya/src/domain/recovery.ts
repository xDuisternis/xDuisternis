import { diffDays } from './dates';
import type { Muscle, SetFact } from './types';
import { setCost } from './volume';

export type ReadyState = 'ready' | 'almost' | 'tired';
export interface MuscleReady { /** 0 a 1 */ ready: number; state: ReadyState; /** Días desde la última vez que trabajó de forma directa o como ayuda */ days: number }
/** Días en los que la fatiga estimada baja a algo más de un tercio. */
const DECAY = 1.35, FULL = 11;
/**
 * Recuperación estimada de cada músculo: suma lo que costó cada sesión reciente y lo va descontando con los días.
 * Es una orientación a partir de tus series y su cercanía al fallo, no una medición del cuerpo.
 */
export function recovery(facts: SetFact[], today: string): Map<Muscle, MuscleReady> {
  const load = new Map<Muscle, Map<number, number>>();
  for (const f of facts) {
    const days = diffDays(today, f.date);
    if (days < 0 || days > 10) continue;
    const c = setCost(f); if (!c) continue;
    for (const [ms, share] of [[f.primary, 1], [f.secondary, 0.5]] as const) for (const m of ms) { const d = load.get(m) ?? new Map<number, number>(); d.set(days, (d.get(days) ?? 0) + c * share); load.set(m, d); }
  }
  const out = new Map<Muscle, MuscleReady>();
  for (const [m, byDay] of load) {
    let tired = 0; for (const [d, c] of byDay) tired += Math.min(1, c / FULL) * Math.exp(-d / DECAY);
    const ready = Math.round((1 - Math.min(0.95, tired)) * 20) / 20;
    out.set(m, { ready, state: ready >= 0.85 ? 'ready' : ready >= 0.6 ? 'almost' : 'tired', days: Math.min(...byDay.keys()) });
  }
  return out;
}
