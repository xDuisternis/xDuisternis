/** Discos por lado para montar una barra. Los pesos van en la unidad que use la persona. */
export interface PlateLoad { side: number[]; bar: number; /** Lo que no se puede montar con discos normales */ missing: number }
export const PLATES = { kg: [25, 20, 15, 10, 5, 2.5, 1.25], lb: [45, 35, 25, 10, 5, 2.5] } as const;
export const BARS = { kg: [20, 15, 10], lb: [45, 35, 25] } as const;
export function platesFor(total: number, bar: number, unit: 'kg' | 'lb', microTotal = 0): PlateLoad | null {
  if (!(total >= bar)) return null;
  // Los discos pequeños se guardan como salto total: medio a cada lado.
  const kinds = [...PLATES[unit], ...(microTotal > 0 ? [microTotal / 2] : [])].sort((a, b) => b - a), side: number[] = [];
  let left = (total - bar) / 2;
  for (const p of kinds) while (left >= p - 1e-6 && side.length < 16) { side.push(p); left -= p; }
  return { side, bar, missing: Math.round(left * 2 * 100) / 100 };
}
/** 20, 20, 2,5 → [[20, 2], [2,5, 1]] */
export const groupPlates = (side: number[]): [number, number][] => { const out = new Map<number, number>(); for (const p of side) out.set(p, (out.get(p) ?? 0) + 1); return [...out]; };
