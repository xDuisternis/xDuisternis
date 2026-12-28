import { isWorking } from './stats';
import type { PlanSet } from './types';

/** «2 × 8–12 · 60 kg · RIR 1» por cada bloque de series iguales. */
export function planText(sets: PlanSet[], kg: (n: number) => string) {
  const g: { s: PlanSet; n: number }[] = [], range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);
  for (const s of sets) { const l = g[g.length - 1]; if (l && l.s.kind === s.kind && l.s.repMin === s.repMin && l.s.repMax === s.repMax && l.s.weight === s.weight && l.s.rirMin === s.rirMin && l.s.rirMax === s.rirMax) l.n++; else g.push({ s, n: 1 }); }
  return g.map(({ s, n }) => `${n} × ${range(s.repMin, s.repMax)} · ${s.weight == null ? 'peso por ajustar' : kg(s.weight)}${isWorking(s.kind) ? ` · RIR\u00a0${range(s.rirMin, s.rirMax).replace('–', '\u2060–\u2060')}` : ' · calentamiento'}`).join('\n');
}
