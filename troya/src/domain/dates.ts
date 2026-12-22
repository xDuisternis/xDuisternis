/** Fechas locales como 'YYYY-MM-DD'. Los instantes se guardan aparte en ISO/UTC. */
const pad = (n: number) => String(n).padStart(2, '0');
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** A mediodía para que los cambios de hora nunca desplacen el día. */
export const fromISODate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const today = () => toISODate(new Date());
export const addDays = (s: string, n: number) => { const d = fromISODate(s); d.setDate(d.getDate() + n); return toISODate(d); };
export const diffDays = (a: string, b: string) => Math.round((fromISODate(a).getTime() - fromISODate(b).getTime()) / 86400000);
/** 1 = lunes … 7 = domingo */
export const weekday = (s: string) => fromISODate(s).getDay() || 7;
export const weekStart = (s: string) => addDays(s, 1 - weekday(s));
export const weekDates = (s: string) => { const w = weekStart(s); return Array.from({ length: 7 }, (_, i) => addDays(w, i)); };
export const isISODate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && toISODate(fromISODate(s)) === s;

export const DAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const DAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const dayName = (s: string) => DAY_NAMES[weekday(s) - 1];
/** «21 dic» o «21 dic 2025» si no es el año de referencia. */
export const shortDate = (s: string, ref = today()) => {
  const [y, m, d] = s.split('-').map(Number);
  return `${d} ${MONTHS[m - 1].slice(0, 3)}${s.slice(0, 4) === ref.slice(0, 4) ? '' : ` ${y}`}`;
};
export const longDate = (s: string) => { const [, m, d] = s.split('-').map(Number); return `${dayName(s)}, ${d} de ${MONTHS[m - 1]}`; };
export const relativeDay = (s: string, ref = today()) => {
  const n = diffDays(s, ref);
  if (n === 0) return 'hoy';
  if (n === -1) return 'ayer';
  if (n === 1) return 'mañana';
  return n < 0 ? `hace ${-n} días` : `en ${n} días`;
};

export type Range = '1S' | '1M' | '3M' | '6M' | 'Todo';
export const RANGES: Range[] = ['1S', '1M', '3M', '6M', 'Todo'];
export const RANGE_LABEL: Record<Range, string> = { '1S': 'Semana', '1M': 'Mes', '3M': '3 meses', '6M': '6 meses', Todo: 'Todo' };
export const rangeStart = (r: Range, ref = today()): string =>
  r === 'Todo' ? '0000-01-01' : addDays(ref, -{ '1S': 6, '1M': 30, '3M': 91, '6M': 182 }[r]);
