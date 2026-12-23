import { toCsv } from '../domain/csvExport';
import { DATA_TABLES, SCHEMA_VERSION } from './migrations';
import { nowISO, type Db, type Param } from './types';

export interface BackupData { app: 'troya'; schema: number; exportedAt: string; tables: Record<string, Record<string, Param>[]> }

export async function exportData(db: Db): Promise<BackupData> {
  const tables: BackupData['tables'] = {};
  for (const t of DATA_TABLES) tables[t] = await db.all(`SELECT * FROM ${t}`);
  return { app: 'troya', schema: SCHEMA_VERSION, exportedAt: nowISO(), tables };
}
export function validateBackup(x: unknown): BackupData {
  const b = x as BackupData;
  if (!b || b.app !== 'troya' || typeof b.tables !== 'object' || !Array.isArray(b.tables.workouts)) throw new Error('Este archivo no es una copia de seguridad de TROYA.');
  if (b.schema > SCHEMA_VERSION) throw new Error('La copia se creó con una versión más reciente de TROYA. Actualiza la aplicación antes de restaurarla.');
  return b;
}
/** Sustituye todos los datos por los de la copia. Si algo falla a mitad, no cambia nada. */
export async function restoreData(db: Db, data: BackupData) {
  const b = validateBackup(data);
  await db.tx(async () => {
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
    await db.run('DELETE FROM tombstones');
  });
}
export const wipeData = (db: Db) => db.tx(async () => {
  await db.exec('PRAGMA defer_foreign_keys = ON');
  for (const t of [...DATA_TABLES].reverse()) await db.run(`DELETE FROM ${t}`);
  await db.run('DELETE FROM tombstones');
});

export async function workoutsCsv(db: Db): Promise<string> {
  const rows = await db.all<Record<string, Param>>(
    `SELECT w.date, w.title, w.started_at, w.ended_at, w.effort, w.source, x.name AS exercise, x.variant, COALESCE(m.name, '') AS machine, x.load_mode, s.position AS n, s.kind, s.weight_kg, s.reps, s.rir, e.discomfort, e.technique, e.notes
     FROM workout_sets s JOIN workout_exercises e ON e.id = s.workout_exercise_id JOIN workouts w ON w.id = e.workout_id JOIN exercises x ON x.id = e.exercise_id LEFT JOIN machines m ON m.id = e.machine_id
     WHERE w.status = 'completed' AND s.completed = 1 ORDER BY w.date, w.started_at, e.position, s.position`);
  return toCsv(['fecha', 'sesion', 'inicio', 'fin', 'esfuerzo', 'origen', 'ejercicio', 'variante', 'equipo', 'tipo_carga', 'serie', 'tipo_serie', 'peso_kg', 'repeticiones', 'rir', 'molestia', 'tecnica', 'notas'],
    rows.map((r) => [r.date, r.title, r.started_at, r.ended_at, r.effort, r.source, r.exercise, r.variant, r.machine, r.load_mode, r.n, r.kind, r.weight_kg, r.reps, r.rir, r.discomfort, r.technique, r.notes]));
}
export async function metricsCsv(db: Db): Promise<string> {
  return toCsv(['fecha', 'medida', 'valor'], (await db.all<Record<string, Param>>("SELECT date, metric, value FROM body_metrics UNION ALL SELECT id, 'pasos', steps FROM daily_activity ORDER BY 1, 2")).map((r) => [r.date, r.metric, r.value]));
}
export async function mealsCsv(db: Db): Promise<string> {
  return toCsv(['fecha', 'comida', 'alimento', 'gramos', 'kcal', 'proteina', 'grasa', 'carbohidratos'], (await db.all<Record<string, Param>>('SELECT date, meal, name, grams, kcal, protein, fat, carbs FROM meal_entries ORDER BY date, created_at')).map((r) => [r.date, r.meal, r.name, r.grams, r.kcal, r.protein, r.fat, r.carbs]));
}
