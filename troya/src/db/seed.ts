import type { SeedConfig } from '../config';
import type { PlanSet } from '../domain/types';
import { CATALOG, ROUTINES, WEEK } from './catalog';
import { aliasKey, ensureMachine } from './exercises';
import foodsSeed from './foods.seed.json';
import { insertSet } from './routines';
import { DEFAULTS, loadSettings, saveSetting } from './settings';
import { nowISO, uid, type Db } from './types';

/** Súbelo cuando cambien CATALOG o los alimentos base: se añade lo nuevo sin tocar lo que el usuario haya editado. */
export const CATALOG_VERSION = 1;

async function syncCatalog(db: Db) {
  for (const e of CATALOG) {
    const [rmin, rmax] = e.rir ?? [1, 2];
    await db.run(
      `INSERT OR IGNORE INTO exercises (id, name, variant, equipment, load_mode, role, compound, primary_muscles, secondary_muscles, cues, pose, increment_kg, rest_seconds, rir_min, rir_max)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [e.id, e.name, e.variant ?? '', e.eq, e.load ?? 'total', e.role ?? 'accessory', e.compound ? 1 : 0, JSON.stringify(e.p), JSON.stringify(e.s ?? []), JSON.stringify(e.cues), e.pose, e.inc, e.rest, rmin, rmax]);
    for (const n of e.hevy ?? []) await db.run('INSERT OR IGNORE INTO exercise_aliases (id, exercise_id) VALUES (?, ?)', [aliasKey(n), e.id]);
  }
  for (const [name, kcal, protein, fat, carbs, serving, ref] of foodsSeed as [string, number, number, number, number, number, string][]) {
    await db.run("INSERT OR IGNORE INTO foods (id, name, kcal, protein, fat, carbs, serving_g, source, source_ref) VALUES (?,?,?,?,?,?,?,'usda',?)", [`usda-${aliasKey(ref).replace(/[^a-z0-9]+/g, '-')}`, name, kcal, protein, fat, carbs, serving, ref]);
  }
}

async function firstRun(db: Db, c: SeedConfig) {
  const rir = new Map(CATALOG.map((e) => [e.id, e.rir ?? [1, 2]] as const)), rest = new Map(CATALOG.map((e) => [e.id, e.rest]));
  for (const r of ROUTINES) {
    await db.run('INSERT INTO routines (id, name, position) VALUES (?,?,?)', [r.id, r.name, r.weekday]);
    await db.run("INSERT INTO week_template (id, kind, routine_id, title) VALUES (?, 'routine', ?, ?)", [r.weekday, r.id, r.name]);
    for (let i = 0; i < r.exercises.length; i++) {
      const e = r.exercises[i], id = `${r.id}--${i + 1}`, loads = c.loads[r.id]?.[e.ex];
      await db.run('INSERT INTO routine_exercises (id, routine_id, exercise_id, position, rest_seconds, notes) VALUES (?,?,?,?,?,?)', [id, r.id, e.ex, i + 1, e.rest ?? rest.get(e.ex)!, e.notes ?? '']);
      for (let j = 0; j < e.sets.length; j++) {
        const [kind, repMin, repMax] = e.sets[j], [rirMin, rirMax] = rir.get(e.ex)!;
        const s: PlanSet = { kind, repMin, repMax, weight: loads?.[j] ?? null, rirMin, rirMax };
        await insertSet(db, id, j + 1, s);
      }
    }
  }
  for (const w of WEEK) await db.run('INSERT INTO week_template (id, kind, title) VALUES (?,?,?)', [w.day, w.kind, w.title]);
  for (const [metric, value] of Object.entries(c.metrics)) await db.run('INSERT INTO body_metrics (id, date, metric, value) VALUES (?,?,?,?)', [uid(), c.startDate, metric, value]);
  for (let i = 0; i < c.goals.length; i++) {
    const g = c.goals[i];
    await db.run('INSERT INTO goals (id, position, title, metric, start_value, target_value, status, note) VALUES (?,?,?,?,?,?,?,?)', [uid(), i + 1, g.title, g.metric, g.start, g.target, i ? 'pending' : 'active', g.note]);
  }
  for (const date of [...new Set(c.history.map((h) => h.date))].sort()) {
    const id = `seed-${date}`;
    await db.run("INSERT INTO workouts (id, title, status, date, notes, source, external_key) VALUES (?, 'Sesión de Hevy', 'completed', ?, 'Registro parcial introducido al configurar la app. Importa tu CSV de Hevy para completarlo.', 'seed', ?)", [id, date, `seed:${date}`]);
    const items = c.history.filter((h) => h.date === date);
    for (let i = 0; i < items.length; i++) {
      const h = items[i], we = uid();
      const machine = h.machine ? await ensureMachine(db, h.exercise, h.machine) : null;
      await db.run('INSERT INTO workout_exercises (id, workout_id, exercise_id, machine_id, position) VALUES (?,?,?,?,?)', [we, id, h.exercise, machine, i + 1]);
      for (let j = 0; j < h.sets.length; j++) await db.run('INSERT INTO workout_sets (id, workout_exercise_id, position, weight_kg, reps, completed) VALUES (?,?,?,?,?,1)', [uid(), we, j + 1, h.sets[j][0], h.sets[j][1]]);
    }
  }
  await saveSetting(db, 'profile', c.profile);
  await saveSetting(db, 'targets', c.targets);
  await saveSetting(db, 'lossRate', c.lossRateKgPerWeek);
  await saveSetting(db, 'weekTarget', c.weekTarget);
  await saveSetting(db, 'units', DEFAULTS.units);
  await saveSetting(db, 'hevyReference', c.hevyReference);
  await saveSetting(db, 'seededAt', nowISO());
}

export async function seedDatabase(db: Db, config: SeedConfig) {
  const s = await loadSettings(db);
  if (s.catalogVersion >= CATALOG_VERSION && s.seededAt) return;
  await db.tx(async (db) => {
    if (s.catalogVersion < CATALOG_VERSION) { await syncCatalog(db); await saveSetting(db, 'catalogVersion', CATALOG_VERSION); }
    if (!s.seededAt) await firstRun(db, config);
  });
}
