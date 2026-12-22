export const round = (n: number, d = 1) => { const f = 10 ** d; return Math.round((n + Number.EPSILON) * f) / f; };
/** Número en formato español, sin decimales sobrantes: 72,5 · 1.240 */
export function num(n: number, decimals = 1): string {
  const r = round(n, decimals);
  const [int, dec] = Math.abs(r).toFixed(decimals).split('.');
  const trimmed = dec?.replace(/0+$/, '');
  return `${r < 0 ? '−' : ''}${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${trimmed ? `,${trimmed}` : ''}`;
}
export const signed = (n: number, d = 1) => (round(n, d) > 0 ? `+${num(n, d)}` : num(n, d));
/** Acepta coma o punto decimal. Devuelve null si está vacío o no es un número. */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  return Number(t);
}
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
export const joinEs = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, '0')}`;
export const duration = (min: number) => (min < 60 ? `${Math.round(min)} min` : `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, '0')} min`);
export const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

export type WeightUnit = 'kg' | 'lb';
export type LengthUnit = 'cm' | 'in';
const LB = 0.45359237, IN = 2.54;
/** Todo se guarda en kg/cm; la unidad solo afecta a lo que se ve y se escribe. */
export const toDisplay = (v: number, unit: WeightUnit | LengthUnit) => (unit === 'lb' ? v / LB : unit === 'in' ? v / IN : v);
export const fromDisplay = (v: number, unit: WeightUnit | LengthUnit) => (unit === 'lb' ? round(v * LB, 3) : unit === 'in' ? round(v * IN, 3) : v);
