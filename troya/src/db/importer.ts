import type { ImportedWorkout } from '../domain/hevyCsv';
import type { Equipment } from '../domain/types';
import { aliasKey, aliasMap, createExercise, setAlias } from './exercises';
import { uid, type Db } from './types';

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
  return db.tx(async () => {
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
