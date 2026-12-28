import { toCsv } from '../domain/csvExport';
import { DATA_TABLES, SCHEMA_VERSION } from './migrations';
import { nowISO, type Db, type Param } from './types';
import { clearUndo } from './undo';

export interface BackupData { app: 'troya'; schema: number; exportedAt: string; tables: Record<string, Record<string, Param>[]> }

export async function exportData(db: Db): Promise<BackupData> {
  const tables: BackupData['tables'] = {};
  for (const t of DATA_TABLES) tables[t] = await db.all(`SELECT * FROM ${t}`);
  return { app: 'troya', schema: SCHEMA_VERSION, exportedAt: nowISO(), tables };
}
const NOT_ONE = 'Este archivo no es una copia de seguridad de TROYA.', DAMAGED = 'La copia está dañada: ';
/** Se comprueba antes de tocar nada. Lo que no pase por aquí no llega a la base de datos. */
export function validateBackup(x: unknown): BackupData {
  const b = x as BackupData;
  if (!b || b.app !== 'troya' || !b.tables || typeof b.tables !== 'object' || !Array.isArray(b.tables.workouts)) throw new Error(NOT_ONE);
  if (!Number.isInteger(b.schema) || b.schema < 1) throw new Error(NOT_ONE);
  if (b.schema > SCHEMA_VERSION) throw new Error('La copia se creó con una versión más reciente de TROYA. Actualiza la aplicación antes de restaurarla.');
  for (const t of ['settings', 'exercises', 'routines', 'workout_exercises', 'workout_sets', 'body_metrics']) if (!Array.isArray(b.tables[t])) throw new Error(`${DAMAGED}le falta la tabla «${t}».`);
  for (const t of DATA_TABLES) {
    const rows = b.tables[t]; if (rows == null) continue;
    const ids = new Set<Param>();
    if (!Array.isArray(rows)) throw new Error(`${DAMAGED}la tabla «${t}» no se puede leer.`);
    for (const row of rows) {
      if (!row || typeof row !== 'object' || row.id == null || Object.values(row).some((v) => v !== null && typeof v !== 'string' && typeof v !== 'number')) throw new Error(`${DAMAGED}hay filas ilegibles en «${t}».`);
      if (ids.has(row.id)) throw new Error(`${DAMAGED}hay filas repetidas en «${t}».`);
      ids.add(row.id);
    }
  }
  return b;
}
/** Sustituye todos los datos por los de la copia. Si algo falla a mitad, no cambia nada. */
export async function restoreData(db: Db, data: BackupData) {
  const b = validateBackup(data);
  await db.tx(async (db) => {
    await db.exec('PRAGMA defer_foreign_keys = ON');
    for (const t of [...DATA_TABLES].reverse()) await db.run(`DELETE FROM ${t}`);
    for (const t of DATA_TABLES) {
      // Solo columnas conocidas: una copia antigua puede no tener las más nuevas, que toman su valor por defecto.
      const cols = (await db.all<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name);
      for (const row of b.tables[t] ?? []) {
        const use = cols.filter((c) => c in row);
        await db.run(`INSERT INTO ${t} (${use.join(',')}) VALUES (${use.map(() => '?').join(',')})`, use.map((c) => row[c]));
      }
    }
    const broken = await db.all('PRAGMA foreign_key_check');
    if (broken.length) throw new Error(`${DAMAGED}hay registros que apuntan a datos que no existen.`);
    await db.run('DELETE FROM tombstones');
    await clearUndo(db);
  });
}
export const wipeData = (db: Db) => db.tx(async (db) => {
  await db.exec('PRAGMA defer_foreign_keys = ON');
  for (const t of [...DATA_TABLES].reverse()) await db.run(`DELETE FROM ${t}`);
  await db.run('DELETE FROM tombstones');
  await clearUndo(db);
});

export async function workoutsCsv(db: Db): Promise<string> {
  const rows = await db.all<Record<string, Param>>(
    `SELECT w.date, w.title, w.started_at, w.ended_at, w.effort, w.source, w.deload, COALESCE(w.external_key, 'troya:' || w.id) AS k, e.position AS ord, x.name AS exercise, x.variant, COALESCE(m.name, '') AS machine, x.load_mode, s.position AS n, s.kind, s.weight_kg, s.reps, s.rir, e.discomfort, e.technique, e.notes
     FROM workout_sets s JOIN workout_exercises e ON e.id = s.workout_exercise_id JOIN workouts w ON w.id = e.workout_id JOIN exercises x ON x.id = e.exercise_id LEFT JOIN machines m ON m.id = e.machine_id
     WHERE w.status = 'completed' AND s.completed = 1 ORDER BY w.date, w.started_at, e.position, s.position`);
  return toCsv(['fecha', 'sesion', 'inicio', 'fin', 'esfuerzo', 'origen', 'ejercicio', 'variante', 'equipo', 'tipo_carga', 'serie', 'tipo_serie', 'peso_kg', 'repeticiones', 'rir', 'molestia', 'tecnica', 'notas', 'descarga', 'orden', 'clave'],
    rows.map((r) => [r.date, r.title, r.started_at, r.ended_at, r.effort, r.source, r.exercise, r.variant, r.machine, r.load_mode, r.n, r.kind, r.weight_kg, r.reps, r.rir, r.discomfort, r.technique, r.notes, r.deload, r.ord, r.k]));
}
export async function metricsCsv(db: Db): Promise<string> {
  return toCsv(['fecha', 'medida', 'valor'], (await db.all<Record<string, Param>>("SELECT date, metric, value FROM body_metrics UNION ALL SELECT id, 'pasos', steps FROM daily_activity ORDER BY 1, 2")).map((r) => [r.date, r.metric, r.value]));
}
export async function mealsCsv(db: Db): Promise<string> {
  return toCsv(['fecha', 'comida', 'alimento', 'gramos', 'kcal', 'proteina', 'grasa', 'carbohidratos'], (await db.all<Record<string, Param>>('SELECT date, meal, name, grams, kcal, protein, fat, carbs FROM meal_entries ORDER BY date, created_at')).map((r) => [r.date, r.meal, r.name, r.grams, r.kcal, r.protein, r.fat, r.carbs]));
}
