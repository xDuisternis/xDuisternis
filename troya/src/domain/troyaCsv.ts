import { isISODate } from './dates';
import { normalize } from './format';
import { parseDelimited } from './hevyCsv';
import { BODY_METRICS, SET_KIND_LABEL, type BodyMetric, type LoadMode, type SetKind, type Technique } from './types';

/** Lector de los CSV que exporta TROYA. Admite archivos retocados en Excel: separador «;», coma decimal y fechas dd/mm/aaaa. */
export interface CsvSet { kind: SetKind; weight: number | null; reps: number; rir: number | null }
export interface CsvExercise { name: string; variant: string; machine: string; loadMode: LoadMode; technique: Technique; discomfort: number; notes: string; sets: CsvSet[] }
export interface CsvWorkout { key: string; date: string; title: string; startedAt: string | null; endedAt: string | null; effort: number | null; deload: boolean; exercises: CsvExercise[] }
export interface CsvMetric { date: string; metric: BodyMetric | 'pasos'; value: number }
export type TroyaCsv = { kind: 'workouts'; workouts: CsvWorkout[]; warnings: string[] } | { kind: 'metrics'; metrics: CsvMetric[]; warnings: string[] };

const headers = (text: string) => (parseDelimited(text.slice(0, 2000).split(/\r?\n/)[0] ?? '')[0] ?? []).map((h) => normalize(h));
export const isTroyaCsv = (text: string) => { const h = headers(text); return h.includes('fecha') && (h.includes('medida') || (h.includes('ejercicio') && h.includes('repeticiones'))); };

const date = (s: string) => { const t = s.trim().slice(0, 10), m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(t), d = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : t; return isISODate(d) ? d : null; };
const number = (s: string) => { const t = s.trim().replace(',', '.'); return t === '' || Number.isNaN(Number(t)) ? null : Number(t); };
const between = (n: number | null, a: number, b: number) => (n != null && n >= a && n <= b ? n : null);
const instant = (s: string) => { const t = s.trim(); return t && !Number.isNaN(Date.parse(t)) ? new Date(t).toISOString() : null; };
export const naturalKey = (d: string, startedAt: string | null, title: string) => `${d}|${startedAt?.slice(0, 16) ?? ''}|${normalize(title)}`;

export function parseTroyaCsv(text: string): TroyaCsv {
  const [head, ...rows] = parseDelimited(text), at = new Map((head ?? []).map((h, i) => [normalize(h), i])), warnings: string[] = [];
  const cell = (r: string[], c: string) => { const i = at.get(c); return i == null ? '' : (r[i] ?? '').trim(); };
  if (!at.has('fecha')) throw new Error('No parece un CSV de TROYA: falta la columna «fecha».');
  let bad = 0, odd = 0;
  const finish = () => { if (bad) warnings.push(`${bad} ${bad === 1 ? 'fila omitida' : 'filas omitidas'}: les falta la fecha, el nombre o un valor válido.`); if (odd) warnings.push(`${odd} ${odd === 1 ? 'dato fuera de rango se ha' : 'datos fuera de rango se han'} dejado en blanco.`); };

  if (at.has('medida')) {
    const metrics: CsvMetric[] = [];
    for (const r of rows) {
      const d = date(cell(r, 'fecha')), v = number(cell(r, 'valor')), name = normalize(cell(r, 'medida')).replace(/ /g, '_'), def = BODY_METRICS.find((m) => m.id === name || normalize(m.label).replace(/ /g, '_') === name);
      if (d && name === 'pasos' && v != null && v >= 0 && v <= 200000) metrics.push({ date: d, metric: 'pasos', value: Math.round(v) });
      else if (d && def && between(v, def.min, def.max) != null) metrics.push({ date: d, metric: def.id, value: v! });
      else bad++;
    }
    if (!metrics.length) throw new Error('No se ha podido leer ninguna medición del archivo.');
    finish(); return { kind: 'metrics', metrics, warnings };
  }

  if (!at.has('ejercicio') || !at.has('repeticiones')) throw new Error('No parece un CSV de TROYA: faltan las columnas «ejercicio» o «repeticiones».');
  const by = new Map<string, CsvWorkout & { slots: string[] }>();
  for (const r of rows) {
    const d = date(cell(r, 'fecha')), name = cell(r, 'ejercicio'), reps = between(number(cell(r, 'repeticiones')), 1, 500);
    if (!d || !name || reps == null) { bad++; continue; }
    const title = cell(r, 'sesion') || 'Entrenamiento', startedAt = instant(cell(r, 'inicio')), key = cell(r, 'clave') || `csv:${naturalKey(d, startedAt, title)}`;
    let w = by.get(key);
    if (!w) by.set(key, (w = { key, date: d, title, startedAt, endedAt: instant(cell(r, 'fin')), effort: between(number(cell(r, 'esfuerzo')), 1, 10), deload: /^(1|si|sí|true)$/i.test(cell(r, 'descarga')), exercises: [], slots: [] }));
    const variant = cell(r, 'variante'), machine = cell(r, 'equipo'), slot = `${cell(r, 'orden')}|${name}|${variant}|${machine}`;
    if (w.slots[w.slots.length - 1] !== slot) {
      const mode = cell(r, 'tipo_carga') as LoadMode, tech = cell(r, 'tecnica');
      w.slots.push(slot);
      w.exercises.push({ name, variant, machine, loadMode: ['total', 'per_hand', 'bodyweight'].includes(mode) ? mode : 'total', technique: tech === 'good' || tech === 'poor' ? tech : null, discomfort: between(number(cell(r, 'molestia')), 0, 3) ?? 0, notes: cell(r, 'notas'), sets: [] });
    }
    const kind = cell(r, 'tipo_serie'), raw = number(cell(r, 'peso_kg')), weight = between(raw, 0, 1000), rirRaw = number(cell(r, 'rir')), rir = between(rirRaw, 0, 5);
    if ((raw != null && weight == null) || (rirRaw != null && rir == null)) odd++;
    w.exercises[w.exercises.length - 1].sets.push({ kind: kind in SET_KIND_LABEL ? (kind as SetKind) : 'normal', weight, reps: Math.round(reps), rir: rir == null ? null : Math.round(rir) });
  }
  if (!by.size) throw new Error('No se ha podido leer ningún entrenamiento del archivo.');
  finish();
  return { kind: 'workouts', workouts: [...by.values()].map(({ slots: _, ...w }) => w).sort((a, b) => a.date.localeCompare(b.date)), warnings };
}
