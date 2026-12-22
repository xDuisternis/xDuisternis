import { normalize } from './format';
import type { SetKind } from './types';

/**
 * Lector del CSV/TSV que exporta Hevy (Perfil → Ajustes → Exportar e importar datos).
 * Es tolerante: detecta separador, idioma de los meses, kg o lb, y avisa de las filas que no entiende en vez de adivinar.
 */
export interface ImportedSet { kind: SetKind; weightKg: number | null; reps: number | null; rir: number | null; durationSec: number | null; distanceKm: number | null }
export interface ImportedExercise { externalName: string; notes: string; sets: ImportedSet[] }
export interface ImportedWorkout { externalKey: string; title: string; date: string; startedAt: string; endedAt: string | null; notes: string; exercises: ImportedExercise[] }
export interface ParseResult { workouts: ImportedWorkout[]; exerciseNames: string[]; warnings: string[] }

export function parseDelimited(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '');
  const head = src.slice(0, src.search(/\r?\n|$/));
  const count = (c: string) => head.split(c).length;
  const sep = [',', '\t', ';'].reduce((a, b) => (count(b) > count(a) ? b : a));
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') { if (src[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

const MONTH: Record<string, number> = {
  jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dec: 12, dic: 12,
};
const p2 = (n: number | string) => String(n).padStart(2, '0');
/** Hora local sin zona, tal como la muestra Hevy: «21 Dec 2026, 18:05», «21 dic 2026, 18:05» o ISO. */
export function parseHevyDate(s: string): { date: string; time: string } | null {
  const t = s.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(t);
  if (m) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4] ?? '00'}:${m[5] ?? '00'}` };
  m = /^(\d{1,2})\s+(?:de\s+)?([a-záéíóúñ]+)\.?\s+(?:de\s+)?(\d{4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?/i.exec(t);
  let day: string, mon: string, year: string, h: string, mi: string, ap: string | undefined;
  if (m) [, day, mon, year, h, mi, ap] = m;
  else {
    m = /^([a-záéíóúñ]+)\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?/i.exec(t);
    if (!m) return null;
    [, mon, day, year, h, mi, ap] = m;
  }
  const month = MONTH[normalize(mon).slice(0, 3)];
  if (!month || +day < 1 || +day > 31) return null;
  let hour = +h; if (ap) hour = (hour % 12) + (ap.toLowerCase() === 'p' ? 12 : 0);
  return { date: `${year}-${p2(month)}-${p2(day)}`, time: `${p2(hour)}:${mi}` };
}
const iso = (d: { date: string; time: string }) => { const [y, m, dd] = d.date.split('-').map(Number), [h, mi] = d.time.split(':').map(Number); return new Date(y, m - 1, dd, h, mi).toISOString(); };

export const HEVY_KIND: Record<string, SetKind> = { normal: 'normal', warmup: 'warmup', warm_up: 'warmup', dropset: 'drop', drop_set: 'drop', failure: 'failure' };
export const rpeToRir = (rpe: number) => Math.min(5, Math.max(0, Math.round(10 - rpe)));
export const hevyKey = (startedLocal: string, title: string) => `hevy:${startedLocal}|${normalize(title)}`;

export function parseHevyCsv(text: string): ParseResult {
  const rows = parseDelimited(text);
  const warnings: string[] = [];
  if (!rows.length) throw new Error('El archivo está vacío.');
  const head = rows[0].map((h) => normalize(h).replace(/[ -]/g, '_'));
  const col = (...names: string[]) => { for (const n of names) { const i = head.indexOf(n); if (i >= 0) return i; } return -1; };
  const c = {
    title: col('title', 'workout_name'), start: col('start_time', 'date'), end: col('end_time'), desc: col('description', 'workout_notes'),
    ex: col('exercise_title', 'exercise_name'), exNotes: col('exercise_notes', 'notes'), type: col('set_type'),
    kg: col('weight_kg'), lb: col('weight_lbs', 'weight_lb'), reps: col('reps'), rpe: col('rpe'), dur: col('duration_seconds', 'seconds'), dist: col('distance_km'),
  };
  if (c.start < 0 || c.ex < 0 || c.reps < 0) throw new Error('No parece una exportación de entrenamientos de Hevy: faltan las columnas start_time, exercise_title o reps.');
  if (c.kg < 0 && c.lb < 0) warnings.push('El archivo no tiene columna de peso; se importarán solo las repeticiones.');
  const n = (r: string[], i: number) => { const v = (r[i] ?? '').trim().replace(',', '.'); return v === '' || Number.isNaN(Number(v)) ? null : Number(v); };
  const byKey = new Map<string, ImportedWorkout>(); const names = new Set<string>(); let bad = 0;
  for (const r of rows.slice(1)) {
    const start = parseHevyDate(r[c.start] ?? ''); const name = (r[c.ex] ?? '').trim();
    if (!start || !name) { bad++; continue; }
    const title = (r[c.title] ?? '').trim() || 'Entrenamiento';
    const key = hevyKey(`${start.date}T${start.time}`, title);
    let w = byKey.get(key);
    if (!w) {
      const end = c.end >= 0 ? parseHevyDate(r[c.end] ?? '') : null;
      byKey.set(key, (w = { externalKey: key, title, date: start.date, startedAt: iso(start), endedAt: end ? iso(end) : null, notes: (r[c.desc] ?? '').trim(), exercises: [] }));
    }
    let ex = w.exercises[w.exercises.length - 1];
    if (!ex || ex.externalName !== name) w.exercises.push((ex = { externalName: name, notes: (r[c.exNotes] ?? '').trim(), sets: [] }));
    names.add(name);
    const lb = c.lb >= 0 ? n(r, c.lb) : null, rpe = c.rpe >= 0 ? n(r, c.rpe) : null;
    ex.sets.push({
      kind: HEVY_KIND[normalize(r[c.type] ?? '')] ?? 'normal',
      weightKg: (c.kg >= 0 ? n(r, c.kg) : null) ?? (lb == null ? null : Math.round(lb * 45.359237) / 100),
      reps: n(r, c.reps), rir: rpe == null ? null : rpeToRir(rpe),
      durationSec: c.dur >= 0 ? n(r, c.dur) : null, distanceKm: c.dist >= 0 ? n(r, c.dist) : null,
    });
  }
  if (bad) warnings.push(`${bad} ${bad === 1 ? 'fila omitida' : 'filas omitidas'} por fecha o ejercicio ilegible.`);
  if (!byKey.size) throw new Error('No se ha podido leer ningún entrenamiento del archivo.');
  return { workouts: [...byKey.values()].sort((a, b) => a.startedAt.localeCompare(b.startedAt)), exerciseNames: [...names].sort(), warnings };
}
