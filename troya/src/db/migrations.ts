import type { Db } from './types';
import { installUndo } from './undo';

/** Tablas de la primera versión. Congelada: V1 crea sus disparadores a partir de esta lista. */
const V1_TABLES = [
  'settings', 'exercises', 'exercise_aliases', 'machines', 'routines', 'routine_exercises', 'routine_sets', 'week_template',
  'workouts', 'plan_days', 'workout_exercises', 'workout_sets', 'recommendations', 'body_metrics', 'photos', 'goals', 'foods', 'meal_entries',
] as const;
/** Tablas con datos del usuario: se exportan, se restauran y registran cambios para una futura sincronización. */
export const DATA_TABLES = [...V1_TABLES, 'daily_activity', 'deloads'] as const;
/** Anotan cuándo cambia o se borra cada fila. */
const triggers = (t: string) => `
CREATE TRIGGER tr_${t}_ins AFTER INSERT ON ${t} WHEN NEW.updated_at IS NULL BEGIN UPDATE ${t} SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;
CREATE TRIGGER tr_${t}_upd AFTER UPDATE ON ${t} WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE ${t} SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;
CREATE TRIGGER tr_${t}_del AFTER DELETE ON ${t} BEGIN INSERT OR REPLACE INTO tombstones VALUES ('${t}', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;`;

const V1 = `
CREATE TABLE settings (id TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT);
CREATE TABLE exercises (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, variant TEXT NOT NULL DEFAULT '', equipment TEXT NOT NULL, load_mode TEXT NOT NULL DEFAULT 'total' CHECK (load_mode IN ('total','per_hand','bodyweight')),
  role TEXT NOT NULL DEFAULT 'accessory' CHECK (role IN ('main','accessory')), compound INTEGER NOT NULL DEFAULT 0,
  primary_muscles TEXT NOT NULL DEFAULT '[]', secondary_muscles TEXT NOT NULL DEFAULT '[]', cues TEXT NOT NULL DEFAULT '[]', pose TEXT NOT NULL DEFAULT '',
  increment_kg REAL NOT NULL DEFAULT 2.5 CHECK (increment_kg > 0), rest_seconds INTEGER NOT NULL DEFAULT 90, rir_min INTEGER NOT NULL DEFAULT 1, rir_max INTEGER NOT NULL DEFAULT 2,
  is_custom INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, updated_at TEXT);
CREATE TABLE exercise_aliases (id TEXT PRIMARY KEY, exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE, updated_at TEXT);
CREATE TABLE machines (id TEXT PRIMARY KEY, exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE, name TEXT NOT NULL, updated_at TEXT, UNIQUE (exercise_id, name));
CREATE TABLE routines (id TEXT PRIMARY KEY, name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, updated_at TEXT);
CREATE TABLE routine_exercises (
  id TEXT PRIMARY KEY, routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE, exercise_id TEXT NOT NULL REFERENCES exercises(id),
  machine_id TEXT REFERENCES machines(id) ON DELETE SET NULL, position INTEGER NOT NULL, rest_seconds INTEGER NOT NULL, notes TEXT NOT NULL DEFAULT '', updated_at TEXT);
CREATE INDEX ix_re_routine ON routine_exercises(routine_id, position);
CREATE TABLE routine_sets (
  id TEXT PRIMARY KEY, routine_exercise_id TEXT NOT NULL REFERENCES routine_exercises(id) ON DELETE CASCADE, position INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'normal',
  rep_min INTEGER NOT NULL, rep_max INTEGER NOT NULL, weight_kg REAL, rir_min INTEGER NOT NULL DEFAULT 1, rir_max INTEGER NOT NULL DEFAULT 2, updated_at TEXT, CHECK (rep_max >= rep_min AND rep_min > 0));
CREATE INDEX ix_rs_re ON routine_sets(routine_exercise_id, position);
CREATE TABLE week_template (id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 7), kind TEXT NOT NULL, routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL, title TEXT NOT NULL, updated_at TEXT);
CREATE TABLE workouts (
  id TEXT PRIMARY KEY, routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL, title TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('active','completed')),
  date TEXT NOT NULL, started_at TEXT, ended_at TEXT, notes TEXT NOT NULL DEFAULT '', effort INTEGER CHECK (effort BETWEEN 1 AND 10),
  source TEXT NOT NULL DEFAULT 'app' CHECK (source IN ('app','seed','hevy_csv','hevy_api')), external_key TEXT UNIQUE, updated_at TEXT);
CREATE UNIQUE INDEX ux_one_active ON workouts(status) WHERE status = 'active';
CREATE INDEX ix_w_date ON workouts(date);
CREATE TABLE plan_days (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('routine','rest','cardio','light')), routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL, title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','done','skipped')), workout_id TEXT REFERENCES workouts(id) ON DELETE SET NULL,
  origin TEXT NOT NULL DEFAULT 'template', moved_from TEXT, updated_at TEXT);
CREATE INDEX ix_pd_date ON plan_days(date);
CREATE TABLE workout_exercises (
  id TEXT PRIMARY KEY, workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE, exercise_id TEXT NOT NULL REFERENCES exercises(id),
  machine_id TEXT REFERENCES machines(id) ON DELETE SET NULL, routine_exercise_id TEXT REFERENCES routine_exercises(id) ON DELETE SET NULL,
  position INTEGER NOT NULL, rest_seconds INTEGER NOT NULL DEFAULT 90, notes TEXT NOT NULL DEFAULT '', discomfort INTEGER NOT NULL DEFAULT 0 CHECK (discomfort BETWEEN 0 AND 3),
  discomfort_note TEXT NOT NULL DEFAULT '', technique TEXT CHECK (technique IN ('good','poor')), updated_at TEXT);
CREATE INDEX ix_we_w ON workout_exercises(workout_id, position);
CREATE INDEX ix_we_e ON workout_exercises(exercise_id);
CREATE TABLE workout_sets (
  id TEXT PRIMARY KEY, workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE, position INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'normal',
  target_weight REAL, target_rep_min INTEGER, target_rep_max INTEGER, target_rir_min INTEGER, target_rir_max INTEGER,
  weight_kg REAL CHECK (weight_kg IS NULL OR weight_kg BETWEEN 0 AND 1000), reps INTEGER CHECK (reps IS NULL OR reps BETWEEN 0 AND 500), rir INTEGER CHECK (rir BETWEEN 0 AND 5),
  completed INTEGER NOT NULL DEFAULT 0, completed_at TEXT, updated_at TEXT);
CREATE INDEX ix_ws_we ON workout_sets(workout_exercise_id, position);
CREATE TABLE recommendations (
  id TEXT PRIMARY KEY, routine_exercise_id TEXT REFERENCES routine_exercises(id) ON DELETE CASCADE, workout_id TEXT REFERENCES workouts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, action TEXT NOT NULL, code TEXT NOT NULL, from_kg REAL, to_kg REAL, reason TEXT NOT NULL, confidence TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','expired')), created_at TEXT NOT NULL, decided_at TEXT, updated_at TEXT);
CREATE INDEX ix_rec ON recommendations(routine_exercise_id, status);
CREATE TABLE body_metrics (id TEXT PRIMARY KEY, date TEXT NOT NULL, metric TEXT NOT NULL, value REAL NOT NULL CHECK (value > 0), updated_at TEXT, UNIQUE (date, metric));
CREATE TABLE photos (id TEXT PRIMARY KEY, date TEXT NOT NULL, pose TEXT NOT NULL CHECK (pose IN ('frontal','lateral','espalda')), file_name TEXT NOT NULL, weight_kg REAL, note TEXT NOT NULL DEFAULT '', updated_at TEXT);
CREATE TABLE goals (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL, title TEXT NOT NULL, metric TEXT NOT NULL, start_value REAL NOT NULL, target_value REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','pending','achieved')), note TEXT NOT NULL DEFAULT '', achieved_at TEXT, updated_at TEXT);
CREATE TABLE foods (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, brand TEXT NOT NULL DEFAULT '', kcal REAL NOT NULL, protein REAL NOT NULL, fat REAL NOT NULL, carbs REAL NOT NULL,
  serving_g REAL, source TEXT NOT NULL CHECK (source IN ('usda','user','off')), source_ref TEXT NOT NULL DEFAULT '', barcode TEXT UNIQUE, favorite INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, updated_at TEXT);
CREATE TABLE meal_entries (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, meal TEXT NOT NULL, food_id TEXT REFERENCES foods(id) ON DELETE SET NULL, name TEXT NOT NULL, grams REAL,
  kcal REAL NOT NULL, protein REAL NOT NULL, fat REAL NOT NULL, carbs REAL NOT NULL, created_at TEXT NOT NULL, updated_at TEXT);
CREATE INDEX ix_me_date ON meal_entries(date);
CREATE TABLE tombstones (table_name TEXT NOT NULL, row_id TEXT NOT NULL, deleted_at TEXT NOT NULL, PRIMARY KEY (table_name, row_id));
${V1_TABLES.map(triggers).join('')}
`;

/** 1.1.0: pasos de cada día. El `id` es la fecha. */
const V2 = `
CREATE TABLE daily_activity (id TEXT PRIMARY KEY, steps INTEGER NOT NULL CHECK (steps >= 0), source TEXT NOT NULL CHECK (source IN ('health','manual')), updated_at TEXT);
${triggers('daily_activity')}
`;

/** 1.2.0: semanas de descarga y registro para deshacer los últimos cambios. Este último es local: no se exporta. */
const V3 = `
ALTER TABLE workouts ADD COLUMN deload INTEGER NOT NULL DEFAULT 0;
CREATE TABLE deloads (id TEXT PRIMARY KEY, start_date TEXT NOT NULL, end_date TEXT NOT NULL CHECK (end_date >= start_date), reason TEXT NOT NULL DEFAULT '', updated_at TEXT);
${triggers('deloads')}
CREATE TABLE undo_steps (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE undo_rows (step_id INTEGER NOT NULL REFERENCES undo_steps(id) ON DELETE CASCADE, table_name TEXT NOT NULL, row_id TEXT NOT NULL, before TEXT, PRIMARY KEY (step_id, table_name, row_id)) WITHOUT ROWID;
CREATE TABLE undo_state (id INTEGER PRIMARY KEY CHECK (id = 1), step_id INTEGER);
INSERT INTO undo_state VALUES (1, NULL);
`;

/**
 * Cada actualización de la app añade un elemento al final; los anteriores no se tocan nunca.
 * Se aplican en orden y dentro de una transacción: si una falla, la base de datos queda como estaba.
 */
export const MIGRATIONS: string[] = [V1, V2, V3];
export const SCHEMA_VERSION = MIGRATIONS.length;

export const schemaVersion = async (db: Db) => (await db.get<{ user_version: number }>('PRAGMA user_version'))!.user_version;

export async function migrate(db: Db, opts: { beforeUpgrade?: (from: number) => Promise<void>; migrations?: string[] } = {}): Promise<{ from: number; to: number }> {
  const list = opts.migrations ?? MIGRATIONS;
  await db.exec('PRAGMA foreign_keys = ON;');
  const from = await schemaVersion(db);
  if (from > list.length) throw new Error('Estos datos los creó una versión más reciente de TROYA. Actualiza la aplicación para abrirlos.');
  if (from > 0 && from < list.length) await opts.beforeUpgrade?.(from);
  for (let v = from; v < list.length; v++) await db.tx(async (db) => { await db.exec(list[v]); await db.exec(`PRAGMA user_version = ${v + 1}`); });
  if (list === MIGRATIONS) await installUndo(db, DATA_TABLES);
  return { from, to: list.length };
}
