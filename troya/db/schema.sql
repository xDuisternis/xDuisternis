-- Generado por npm run db:initial. Versión del esquema: 3
CREATE TRIGGER tr_body_metrics_del AFTER DELETE ON body_metrics BEGIN INSERT OR REPLACE INTO tombstones VALUES ('body_metrics', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_body_metrics_ins AFTER INSERT ON body_metrics WHEN NEW.updated_at IS NULL BEGIN UPDATE body_metrics SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_body_metrics_upd AFTER UPDATE ON body_metrics WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE body_metrics SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_daily_activity_del AFTER DELETE ON daily_activity BEGIN INSERT OR REPLACE INTO tombstones VALUES ('daily_activity', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_daily_activity_ins AFTER INSERT ON daily_activity WHEN NEW.updated_at IS NULL BEGIN UPDATE daily_activity SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_daily_activity_upd AFTER UPDATE ON daily_activity WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE daily_activity SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_deloads_del AFTER DELETE ON deloads BEGIN INSERT OR REPLACE INTO tombstones VALUES ('deloads', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_deloads_ins AFTER INSERT ON deloads WHEN NEW.updated_at IS NULL BEGIN UPDATE deloads SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_deloads_upd AFTER UPDATE ON deloads WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE deloads SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_exercise_aliases_del AFTER DELETE ON exercise_aliases BEGIN INSERT OR REPLACE INTO tombstones VALUES ('exercise_aliases', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_exercise_aliases_ins AFTER INSERT ON exercise_aliases WHEN NEW.updated_at IS NULL BEGIN UPDATE exercise_aliases SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_exercise_aliases_upd AFTER UPDATE ON exercise_aliases WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE exercise_aliases SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_exercises_del AFTER DELETE ON exercises BEGIN INSERT OR REPLACE INTO tombstones VALUES ('exercises', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_exercises_ins AFTER INSERT ON exercises WHEN NEW.updated_at IS NULL BEGIN UPDATE exercises SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_exercises_upd AFTER UPDATE ON exercises WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE exercises SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_foods_del AFTER DELETE ON foods BEGIN INSERT OR REPLACE INTO tombstones VALUES ('foods', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_foods_ins AFTER INSERT ON foods WHEN NEW.updated_at IS NULL BEGIN UPDATE foods SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_foods_upd AFTER UPDATE ON foods WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE foods SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_goals_del AFTER DELETE ON goals BEGIN INSERT OR REPLACE INTO tombstones VALUES ('goals', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_goals_ins AFTER INSERT ON goals WHEN NEW.updated_at IS NULL BEGIN UPDATE goals SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_goals_upd AFTER UPDATE ON goals WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE goals SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_machines_del AFTER DELETE ON machines BEGIN INSERT OR REPLACE INTO tombstones VALUES ('machines', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_machines_ins AFTER INSERT ON machines WHEN NEW.updated_at IS NULL BEGIN UPDATE machines SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_machines_upd AFTER UPDATE ON machines WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE machines SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_meal_entries_del AFTER DELETE ON meal_entries BEGIN INSERT OR REPLACE INTO tombstones VALUES ('meal_entries', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_meal_entries_ins AFTER INSERT ON meal_entries WHEN NEW.updated_at IS NULL BEGIN UPDATE meal_entries SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_meal_entries_upd AFTER UPDATE ON meal_entries WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE meal_entries SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_photos_del AFTER DELETE ON photos BEGIN INSERT OR REPLACE INTO tombstones VALUES ('photos', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_photos_ins AFTER INSERT ON photos WHEN NEW.updated_at IS NULL BEGIN UPDATE photos SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_photos_upd AFTER UPDATE ON photos WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE photos SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_plan_days_del AFTER DELETE ON plan_days BEGIN INSERT OR REPLACE INTO tombstones VALUES ('plan_days', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_plan_days_ins AFTER INSERT ON plan_days WHEN NEW.updated_at IS NULL BEGIN UPDATE plan_days SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_plan_days_upd AFTER UPDATE ON plan_days WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE plan_days SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_recommendations_del AFTER DELETE ON recommendations BEGIN INSERT OR REPLACE INTO tombstones VALUES ('recommendations', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_recommendations_ins AFTER INSERT ON recommendations WHEN NEW.updated_at IS NULL BEGIN UPDATE recommendations SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_recommendations_upd AFTER UPDATE ON recommendations WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE recommendations SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_routine_exercises_del AFTER DELETE ON routine_exercises BEGIN INSERT OR REPLACE INTO tombstones VALUES ('routine_exercises', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_routine_exercises_ins AFTER INSERT ON routine_exercises WHEN NEW.updated_at IS NULL BEGIN UPDATE routine_exercises SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_routine_exercises_upd AFTER UPDATE ON routine_exercises WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE routine_exercises SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_routine_sets_del AFTER DELETE ON routine_sets BEGIN INSERT OR REPLACE INTO tombstones VALUES ('routine_sets', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_routine_sets_ins AFTER INSERT ON routine_sets WHEN NEW.updated_at IS NULL BEGIN UPDATE routine_sets SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_routine_sets_upd AFTER UPDATE ON routine_sets WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE routine_sets SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_routines_del AFTER DELETE ON routines BEGIN INSERT OR REPLACE INTO tombstones VALUES ('routines', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_routines_ins AFTER INSERT ON routines WHEN NEW.updated_at IS NULL BEGIN UPDATE routines SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_routines_upd AFTER UPDATE ON routines WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE routines SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_settings_del AFTER DELETE ON settings BEGIN INSERT OR REPLACE INTO tombstones VALUES ('settings', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_settings_ins AFTER INSERT ON settings WHEN NEW.updated_at IS NULL BEGIN UPDATE settings SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_settings_upd AFTER UPDATE ON settings WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE settings SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_week_template_del AFTER DELETE ON week_template BEGIN INSERT OR REPLACE INTO tombstones VALUES ('week_template', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_week_template_ins AFTER INSERT ON week_template WHEN NEW.updated_at IS NULL BEGIN UPDATE week_template SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_week_template_upd AFTER UPDATE ON week_template WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE week_template SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_workout_exercises_del AFTER DELETE ON workout_exercises BEGIN INSERT OR REPLACE INTO tombstones VALUES ('workout_exercises', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_workout_exercises_ins AFTER INSERT ON workout_exercises WHEN NEW.updated_at IS NULL BEGIN UPDATE workout_exercises SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_workout_exercises_upd AFTER UPDATE ON workout_exercises WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE workout_exercises SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_workout_sets_del AFTER DELETE ON workout_sets BEGIN INSERT OR REPLACE INTO tombstones VALUES ('workout_sets', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_workout_sets_ins AFTER INSERT ON workout_sets WHEN NEW.updated_at IS NULL BEGIN UPDATE workout_sets SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_workout_sets_upd AFTER UPDATE ON workout_sets WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE workout_sets SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_workouts_del AFTER DELETE ON workouts BEGIN INSERT OR REPLACE INTO tombstones VALUES ('workouts', OLD.id, strftime('%Y-%m-%dT%H:%M:%fZ','now')); END;

CREATE TRIGGER tr_workouts_ins AFTER INSERT ON workouts WHEN NEW.updated_at IS NULL BEGIN UPDATE workouts SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TRIGGER tr_workouts_upd AFTER UPDATE ON workouts WHEN NEW.updated_at IS OLD.updated_at BEGIN UPDATE workouts SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = NEW.id; END;

CREATE TABLE body_metrics (id TEXT PRIMARY KEY, date TEXT NOT NULL, metric TEXT NOT NULL, value REAL NOT NULL CHECK (value > 0), updated_at TEXT, UNIQUE (date, metric));

CREATE TABLE daily_activity (id TEXT PRIMARY KEY, steps INTEGER NOT NULL CHECK (steps >= 0), source TEXT NOT NULL CHECK (source IN ('health','manual')), updated_at TEXT);

CREATE TABLE deloads (id TEXT PRIMARY KEY, start_date TEXT NOT NULL, end_date TEXT NOT NULL CHECK (end_date >= start_date), reason TEXT NOT NULL DEFAULT '', updated_at TEXT);

CREATE TABLE exercise_aliases (id TEXT PRIMARY KEY, exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE, updated_at TEXT);

CREATE TABLE exercises (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, variant TEXT NOT NULL DEFAULT '', equipment TEXT NOT NULL, load_mode TEXT NOT NULL DEFAULT 'total' CHECK (load_mode IN ('total','per_hand','bodyweight')),
  role TEXT NOT NULL DEFAULT 'accessory' CHECK (role IN ('main','accessory')), compound INTEGER NOT NULL DEFAULT 0,
  primary_muscles TEXT NOT NULL DEFAULT '[]', secondary_muscles TEXT NOT NULL DEFAULT '[]', cues TEXT NOT NULL DEFAULT '[]', pose TEXT NOT NULL DEFAULT '',
  increment_kg REAL NOT NULL DEFAULT 2.5 CHECK (increment_kg > 0), rest_seconds INTEGER NOT NULL DEFAULT 90, rir_min INTEGER NOT NULL DEFAULT 1, rir_max INTEGER NOT NULL DEFAULT 2,
  is_custom INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, updated_at TEXT);

CREATE TABLE foods (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, brand TEXT NOT NULL DEFAULT '', kcal REAL NOT NULL, protein REAL NOT NULL, fat REAL NOT NULL, carbs REAL NOT NULL,
  serving_g REAL, source TEXT NOT NULL CHECK (source IN ('usda','user','off')), source_ref TEXT NOT NULL DEFAULT '', barcode TEXT UNIQUE, favorite INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, updated_at TEXT);

CREATE TABLE goals (
  id TEXT PRIMARY KEY, position INTEGER NOT NULL, title TEXT NOT NULL, metric TEXT NOT NULL, start_value REAL NOT NULL, target_value REAL NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active','pending','achieved')), note TEXT NOT NULL DEFAULT '', achieved_at TEXT, updated_at TEXT);

CREATE TABLE machines (id TEXT PRIMARY KEY, exercise_id TEXT NOT NULL REFERENCES exercises(id) ON DELETE CASCADE, name TEXT NOT NULL, updated_at TEXT, UNIQUE (exercise_id, name));

CREATE TABLE meal_entries (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, meal TEXT NOT NULL, food_id TEXT REFERENCES foods(id) ON DELETE SET NULL, name TEXT NOT NULL, grams REAL,
  kcal REAL NOT NULL, protein REAL NOT NULL, fat REAL NOT NULL, carbs REAL NOT NULL, created_at TEXT NOT NULL, updated_at TEXT);

CREATE TABLE photos (id TEXT PRIMARY KEY, date TEXT NOT NULL, pose TEXT NOT NULL CHECK (pose IN ('frontal','lateral','espalda')), file_name TEXT NOT NULL, weight_kg REAL, note TEXT NOT NULL DEFAULT '', updated_at TEXT);

CREATE TABLE plan_days (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, kind TEXT NOT NULL CHECK (kind IN ('routine','rest','cardio','light')), routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL, title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','done','skipped')), workout_id TEXT REFERENCES workouts(id) ON DELETE SET NULL,
  origin TEXT NOT NULL DEFAULT 'template', moved_from TEXT, updated_at TEXT);

CREATE TABLE recommendations (
  id TEXT PRIMARY KEY, routine_exercise_id TEXT REFERENCES routine_exercises(id) ON DELETE CASCADE, workout_id TEXT REFERENCES workouts(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, action TEXT NOT NULL, code TEXT NOT NULL, from_kg REAL, to_kg REAL, reason TEXT NOT NULL, confidence TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','expired')), created_at TEXT NOT NULL, decided_at TEXT, updated_at TEXT);

CREATE TABLE routine_exercises (
  id TEXT PRIMARY KEY, routine_id TEXT NOT NULL REFERENCES routines(id) ON DELETE CASCADE, exercise_id TEXT NOT NULL REFERENCES exercises(id),
  machine_id TEXT REFERENCES machines(id) ON DELETE SET NULL, position INTEGER NOT NULL, rest_seconds INTEGER NOT NULL, notes TEXT NOT NULL DEFAULT '', updated_at TEXT);

CREATE TABLE routine_sets (
  id TEXT PRIMARY KEY, routine_exercise_id TEXT NOT NULL REFERENCES routine_exercises(id) ON DELETE CASCADE, position INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'normal',
  rep_min INTEGER NOT NULL, rep_max INTEGER NOT NULL, weight_kg REAL, rir_min INTEGER NOT NULL DEFAULT 1, rir_max INTEGER NOT NULL DEFAULT 2, updated_at TEXT, CHECK (rep_max >= rep_min AND rep_min > 0));

CREATE TABLE routines (id TEXT PRIMARY KEY, name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, archived INTEGER NOT NULL DEFAULT 0, updated_at TEXT);

CREATE TABLE settings (id TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT);

CREATE TABLE tombstones (table_name TEXT NOT NULL, row_id TEXT NOT NULL, deleted_at TEXT NOT NULL, PRIMARY KEY (table_name, row_id));

CREATE TABLE undo_rows (step_id INTEGER NOT NULL REFERENCES undo_steps(id) ON DELETE CASCADE, table_name TEXT NOT NULL, row_id TEXT NOT NULL, before TEXT, PRIMARY KEY (step_id, table_name, row_id)) WITHOUT ROWID;

CREATE TABLE undo_state (id INTEGER PRIMARY KEY CHECK (id = 1), step_id INTEGER);

CREATE TABLE undo_steps (id INTEGER PRIMARY KEY AUTOINCREMENT, label TEXT NOT NULL, created_at TEXT NOT NULL);

CREATE TABLE week_template (id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 7), kind TEXT NOT NULL, routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL, title TEXT NOT NULL, updated_at TEXT);

CREATE TABLE workout_exercises (
  id TEXT PRIMARY KEY, workout_id TEXT NOT NULL REFERENCES workouts(id) ON DELETE CASCADE, exercise_id TEXT NOT NULL REFERENCES exercises(id),
  machine_id TEXT REFERENCES machines(id) ON DELETE SET NULL, routine_exercise_id TEXT REFERENCES routine_exercises(id) ON DELETE SET NULL,
  position INTEGER NOT NULL, rest_seconds INTEGER NOT NULL DEFAULT 90, notes TEXT NOT NULL DEFAULT '', discomfort INTEGER NOT NULL DEFAULT 0 CHECK (discomfort BETWEEN 0 AND 3),
  discomfort_note TEXT NOT NULL DEFAULT '', technique TEXT CHECK (technique IN ('good','poor')), updated_at TEXT);

CREATE TABLE workout_sets (
  id TEXT PRIMARY KEY, workout_exercise_id TEXT NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE, position INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'normal',
  target_weight REAL, target_rep_min INTEGER, target_rep_max INTEGER, target_rir_min INTEGER, target_rir_max INTEGER,
  weight_kg REAL CHECK (weight_kg IS NULL OR weight_kg BETWEEN 0 AND 1000), reps INTEGER CHECK (reps IS NULL OR reps BETWEEN 0 AND 500), rir INTEGER CHECK (rir BETWEEN 0 AND 5),
  completed INTEGER NOT NULL DEFAULT 0, completed_at TEXT, updated_at TEXT);

CREATE TABLE workouts (
  id TEXT PRIMARY KEY, routine_id TEXT REFERENCES routines(id) ON DELETE SET NULL, title TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('active','completed')),
  date TEXT NOT NULL, started_at TEXT, ended_at TEXT, notes TEXT NOT NULL DEFAULT '', effort INTEGER CHECK (effort BETWEEN 1 AND 10),
  source TEXT NOT NULL DEFAULT 'app' CHECK (source IN ('app','seed','hevy_csv','hevy_api')), external_key TEXT UNIQUE, updated_at TEXT, deload INTEGER NOT NULL DEFAULT 0);

CREATE INDEX ix_me_date ON meal_entries(date);

CREATE INDEX ix_pd_date ON plan_days(date);

CREATE INDEX ix_re_routine ON routine_exercises(routine_id, position);

CREATE INDEX ix_rec ON recommendations(routine_exercise_id, status);

CREATE INDEX ix_rs_re ON routine_sets(routine_exercise_id, position);

CREATE INDEX ix_w_date ON workouts(date);

CREATE INDEX ix_we_e ON workout_exercises(exercise_id);

CREATE INDEX ix_we_w ON workout_exercises(workout_id, position);

CREATE INDEX ix_ws_we ON workout_sets(workout_exercise_id, position);

CREATE UNIQUE INDEX ux_one_active ON workouts(status) WHERE status = 'active';
