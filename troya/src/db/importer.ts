import type { ImportedWorkout } from '../domain/hevyCsv';
import { normalize } from '../domain/format';
import { naturalKey, type CsvMetric, type CsvWorkout } from '../domain/troyaCsv';
import type { Equipment } from '../domain/types';
import { aliasKey, aliasMap, createExercise, ensureMachine, exerciseMap, setAlias } from './exercises';
import { uid, type Db } from './types';
import { undoable } from './undo';

export interface ImportPreview { total: number; fresh: number; duplicates: number; replacesSeed: number; matched: { name: string; exerciseId: string }[]; unmatched: string[]; from: string; to: string }

const existingKeys = async (db: Db) => new Set((await db.all<{ k: string }>('SELECT external_key AS k FROM workouts WHERE external_key IS NOT NULL')).map((r) => r.k));

export async function previewImport(db: Db, ws: ImportedWorkout[]): Promise<ImportPreview> {
  const [keys, alias] = [await existingKeys(db), await aliasMap(db)];
  const names = [...new Set(ws.flatMap((w) => w.exercises.map((e) => e.externalName)))].sort((a, b) => a.localeCompare(b));
  const fresh = ws.filter((w) => !keys.has(w.externalKey));
  const seeds = new Set((await db.all<{ date: string }>("SELECT date FROM workouts WHERE source = 'seed'")).map((r) => r.date));
  return {
    total: ws.length, fresh: fresh.length, duplicates: ws.length - fresh.length, replacesSeed: new Set(fresh.filter((w) => seeds.has(w.date)).map((w) => w.date)).size,
    matched: names.flatMap((n) => { const id = alias.get(aliasKey(n)); return id ? [{ name: n, exerciseId: id }] : []; }), unmatched: names.filter((n) => !alias.has(aliasKey(n))),
    from: ws[0]?.date ?? '', to: ws[ws.length - 1]?.date ?? '',
  };
}
const EQUIP: [RegExp, Equipment][] = [[/dumbbell|mancuerna/i, 'mancuernas'], [/barbell|barra|ez bar/i, 'barra'], [/smith/i, 'smith'], [/cable|polea/i, 'polea'], [/machine|m[aá]quina/i, 'maquina'], [/bodyweight|peso corporal|weighted/i, 'corporal']];

/**
 * Importa en una sola transacción. La clave externa única impide duplicados aunque se importe el mismo archivo varias veces.
 * Los ejercicios sin equivalencia se crean con su nombre original y sin músculo asignado: no se adivina.
 */
export async function importWorkouts(db: Db, ws: ImportedWorkout[], source: 'hevy_csv' | 'hevy_api', mapping: Record<string, string> = {}): Promise<{ imported: number; skipped: number; created: string[] }> {
  return undoable(db, 'Importación de Hevy', async (db) => {
    for (const [name, id] of Object.entries(mapping)) await setAlias(db, name, id);
    const alias = await aliasMap(db), keys = await existingKeys(db), created: string[] = [];
    let imported = 0;
    for (const w of ws) {
      if (keys.has(w.externalKey)) continue;
      // El registro completo sustituye al parcial con el que se configuró la app.
      await db.run("DELETE FROM workouts WHERE source = 'seed' AND date = ?", [w.date]);
      const id = uid();
      await db.run("INSERT INTO workouts (id, title, status, date, started_at, ended_at, notes, source, external_key) VALUES (?,?,'completed',?,?,?,?,?,?)", [id, w.title, w.date, w.startedAt, w.endedAt, w.notes, source, w.externalKey]);
      for (let i = 0; i < w.exercises.length; i++) {
        const e = w.exercises[i];
        let exId = alias.get(aliasKey(e.externalName));
        if (!exId) {
          const eq = EQUIP.find(([re]) => re.test(e.externalName))?.[1] ?? 'otro';
          exId = await createExercise(db, { name: e.externalName, variant: 'Importado de Hevy', equipment: eq, loadMode: eq === 'mancuernas' ? 'per_hand' : eq === 'corporal' ? 'bodyweight' : 'total', role: 'accessory', compound: false, primary: [], secondary: [], cues: [], pose: '', incrementKg: 2.5, restSeconds: 90, rirMin: 1, rirMax: 2 });
          await setAlias(db, e.externalName, exId);
          alias.set(aliasKey(e.externalName), exId); created.push(e.externalName);
        }
        const we = uid();
        await db.run('INSERT INTO workout_exercises (id, workout_id, exercise_id, position, notes) VALUES (?,?,?,?,?)', [we, id, exId, i + 1, e.notes]);
        let p = 0;
        // Solo series con repeticiones: el cardio y los isométricos no tienen peso × repeticiones que comparar.
        for (const s of e.sets) if (s.reps != null && s.reps > 0) await db.run('INSERT INTO workout_sets (id, workout_exercise_id, position, kind, weight_kg, reps, rir, completed) VALUES (?,?,?,?,?,?,?,1)', [uid(), we, ++p, s.kind, s.weightKg, Math.round(s.reps), s.rir]);
      }
      keys.add(w.externalKey); imported++;
    }
    return { imported, skipped: ws.length - imported, created };
  });
}

// ───────── CSV propio ─────────
async function known(db: Db) {
  const rows = await db.all<{ id: string; date: string; startedAt: string | null; title: string; k: string | null }>("SELECT id, date, started_at AS startedAt, title, external_key AS k FROM workouts WHERE status = 'completed'");
  return new Set(rows.flatMap((r) => [`troya:${r.id}`, ...(r.k ? [r.k] : []), naturalKey(r.date, r.startedAt, r.title)]));
}
const isKnown = (seen: Set<string>, w: CsvWorkout) => seen.has(w.key) || seen.has(naturalKey(w.date, w.startedAt, w.title));
const matcher = async (db: Db) => {
  const all = [...(await exerciseMap(db)).values()], alias = await aliasMap(db);
  return (name: string, variant: string) => all.find((e) => normalize(e.name) === normalize(name) && normalize(e.variant) === normalize(variant))?.id ?? (variant ? undefined : all.find((e) => normalize(e.name) === normalize(name))?.id) ?? alias.get(aliasKey(name));
};
export interface CsvPreview { total: number; fresh: number; from: string; to: string; newExercises: string[] }
export async function previewTroyaWorkouts(db: Db, ws: CsvWorkout[]): Promise<CsvPreview> {
  const seen = await known(db), find = await matcher(db), fresh = ws.filter((w) => !isKnown(seen, w));
  return { total: ws.length, fresh: fresh.length, from: ws[0]?.date ?? '', to: ws[ws.length - 1]?.date ?? '', newExercises: [...new Set(fresh.flatMap((w) => w.exercises).filter((e) => !find(e.name, e.variant)).map((e) => [e.name, e.variant].filter(Boolean).join(' · ')))] };
}
/** Añade las sesiones que falten, sin tocar las que ya están. Todo o nada, y se puede deshacer. */
export const importTroyaWorkouts = (db: Db, ws: CsvWorkout[]) => undoable(db, 'Importación de CSV', async (db) => {
  const seen = await known(db), routines = new Map((await db.all<{ id: string; name: string }>('SELECT id, name FROM routines')).map((r) => [normalize(r.name), r.id]));
  let imported = 0, find = await matcher(db);
  for (const w of ws) {
    if (isKnown(seen, w)) continue;
    const id = uid();
    await db.run("INSERT INTO workouts (id, title, routine_id, status, date, started_at, ended_at, effort, deload, source, external_key) VALUES (?,?,?,'completed',?,?,?,?,?,'app',?)", [id, w.title, routines.get(normalize(w.title)) ?? null, w.date, w.startedAt, w.endedAt, w.effort, w.deload ? 1 : 0, w.key]);
    for (let i = 0; i < w.exercises.length; i++) {
      const e = w.exercises[i], we = uid();
      let exId = find(e.name, e.variant);
      if (!exId) { exId = await createExercise(db, { name: e.name, variant: e.variant, equipment: e.loadMode === 'per_hand' ? 'mancuernas' : e.loadMode === 'bodyweight' ? 'corporal' : 'otro', loadMode: e.loadMode, role: 'accessory', compound: false, primary: [], secondary: [], cues: [], pose: '', incrementKg: 2.5, restSeconds: 90, rirMin: 1, rirMax: 2 }); find = await matcher(db); }
      await db.run('INSERT INTO workout_exercises (id, workout_id, exercise_id, machine_id, position, notes, discomfort, technique) VALUES (?,?,?,?,?,?,?,?)', [we, id, exId, e.machine ? await ensureMachine(db, exId, e.machine) : null, i + 1, e.notes, e.discomfort, e.technique]);
      for (let j = 0; j < e.sets.length; j++) { const s = e.sets[j]; await db.run('INSERT INTO workout_sets (id, workout_exercise_id, position, kind, weight_kg, reps, rir, completed) VALUES (?,?,?,?,?,?,?,1)', [uid(), we, j + 1, s.kind, s.weight, s.reps, s.rir]); }
    }
    seen.add(w.key); imported++;
  }
  return { imported, skipped: ws.length - imported };
});
/** Solo rellena los días sin dato: lo que ya tienes registrado manda. */
export const importMetrics = (db: Db, ms: CsvMetric[]) => undoable(db, 'Importación de medidas', async (db) => {
  const count = async () => (await db.get<{ n: number }>('SELECT (SELECT COUNT(*) FROM body_metrics) + (SELECT COUNT(*) FROM daily_activity) AS n'))!.n, before = await count();
  for (const m of ms) {
    if (m.metric === 'pasos') await db.run("INSERT INTO daily_activity (id, steps, source) VALUES (?,?,'manual') ON CONFLICT(id) DO NOTHING", [m.date, m.value]);
    else await db.run('INSERT INTO body_metrics (id, date, metric, value) VALUES (?,?,?,?) ON CONFLICT(date, metric) DO NOTHING', [uid(), m.date, m.metric, m.value]);
  }
  const imported = (await count()) - before;
  return { imported, skipped: ms.length - imported };
});
