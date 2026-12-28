import type { PlanSet, SetKind } from '../domain/types';
import { uid, type Db } from './types';
import { undoable } from './undo';

export interface RoutineSet extends PlanSet { id: string; position: number }
export interface RoutineExercise { id: string; routineId: string; exerciseId: string; machineId: string | null; position: number; restSeconds: number; notes: string; sets: RoutineSet[] }
export interface Routine { id: string; name: string; position: number; exercises: RoutineExercise[] }

export async function listRoutines(db: Db, includeArchived = false): Promise<Routine[]> {
  const [rs, es, ss] = await Promise.all([
    db.all<{ id: string; name: string; position: number }>(`SELECT id, name, position FROM routines ${includeArchived ? '' : 'WHERE archived = 0'} ORDER BY position, name`),
    db.all<{ id: string; routine_id: string; exercise_id: string; machine_id: string | null; position: number; rest_seconds: number; notes: string }>('SELECT * FROM routine_exercises ORDER BY position'),
    db.all<{ id: string; routine_exercise_id: string; position: number; kind: SetKind; rep_min: number; rep_max: number; weight_kg: number | null; rir_min: number; rir_max: number }>('SELECT * FROM routine_sets ORDER BY position'),
  ]);
  return rs.map((r) => ({
    ...r, exercises: es.filter((e) => e.routine_id === r.id).map((e) => ({
      id: e.id, routineId: r.id, exerciseId: e.exercise_id, machineId: e.machine_id, position: e.position, restSeconds: e.rest_seconds, notes: e.notes,
      sets: ss.filter((s) => s.routine_exercise_id === e.id).map((s) => ({ id: s.id, position: s.position, kind: s.kind, repMin: s.rep_min, repMax: s.rep_max, weight: s.weight_kg, rirMin: s.rir_min, rirMax: s.rir_max })),
    })),
  }));
}
export const getRoutine = async (db: Db, id: string) => (await listRoutines(db, true)).find((r) => r.id === id) ?? null;

/** Series × (ejecución + descanso) más el tiempo de preparar cada ejercicio. */
export const estimateMinutes = (r: Pick<Routine, 'exercises'>) =>
  Math.round(r.exercises.reduce((t, e) => t + 90 + e.sets.length * 40 + Math.max(0, e.sets.length - 1) * e.restSeconds, 0) / 60 / 5) * 5;
export const countSets = (r: Pick<Routine, 'exercises'>) => r.exercises.reduce((n, e) => n + e.sets.filter((s) => s.kind !== 'warmup').length, 0);

export async function insertSet(db: Db, reId: string, position: number, s: PlanSet) {
  await db.run('INSERT INTO routine_sets (id, routine_exercise_id, position, kind, rep_min, rep_max, weight_kg, rir_min, rir_max) VALUES (?,?,?,?,?,?,?,?,?)',
    [uid(), reId, position, s.kind, s.repMin, s.repMax, s.weight, s.rirMin, s.rirMax]);
}
export async function createRoutine(db: Db, name: string, copyFrom?: Routine): Promise<string> {
  const id = uid();
  await db.tx(async (db) => {
    const p = await db.get<{ p: number }>('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM routines');
    await db.run('INSERT INTO routines (id, name, position) VALUES (?,?,?)', [id, name.trim(), p!.p]);
    for (const e of copyFrom?.exercises ?? []) {
      const re = uid();
      await db.run('INSERT INTO routine_exercises (id, routine_id, exercise_id, machine_id, position, rest_seconds, notes) VALUES (?,?,?,?,?,?,?)', [re, id, e.exerciseId, e.machineId, e.position, e.restSeconds, e.notes]);
      for (const s of e.sets) await insertSet(db, re, s.position, s);
    }
  });
  return id;
}
export const renameRoutine = async (db: Db, id: string, name: string) => {
  await db.run('UPDATE routines SET name = ? WHERE id = ?', [name.trim(), id]);
  await db.run("UPDATE plan_days SET title = ? WHERE routine_id = ? AND status = 'planned'", [name.trim(), id]);
  await db.run('UPDATE week_template SET title = ? WHERE routine_id = ?', [name.trim(), id]);
};
/** Se archiva en lugar de borrarse para que el historial conserve su referencia. */
export const archiveRoutine = (db: Db, id: string, today: string) => undoable(db, 'Rutina eliminada', async (db) => {
  await db.run('UPDATE routines SET archived = 1 WHERE id = ?', [id]);
  await db.run("UPDATE week_template SET kind = 'rest', routine_id = NULL, title = 'Descanso' WHERE routine_id = ?", [id]);
  await db.run("DELETE FROM plan_days WHERE routine_id = ? AND status = 'planned' AND date >= ?", [id, today]);
});
export async function addRoutineExercise(db: Db, routineId: string, exerciseId: string, restSeconds: number, sets: PlanSet[]): Promise<string> {
  const id = uid();
  await db.tx(async (db) => {
    const p = await db.get<{ p: number }>('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM routine_exercises WHERE routine_id = ?', [routineId]);
    await db.run('INSERT INTO routine_exercises (id, routine_id, exercise_id, position, rest_seconds) VALUES (?,?,?,?,?)', [id, routineId, exerciseId, p!.p, restSeconds]);
    for (let i = 0; i < sets.length; i++) await insertSet(db, id, i + 1, sets[i]);
  });
  return id;
}
export const removeRoutineExercise = (db: Db, id: string) => undoable(db, 'Ejercicio quitado de la rutina', (db) => db.run('DELETE FROM routine_exercises WHERE id = ?', [id]));
/** Cambia el ejercicio de un hueco conservando series y repeticiones; el peso se vacía porque no es comparable. */
export const replaceRoutineExercise = (db: Db, id: string, exerciseId: string) => undoable(db, 'Ejercicio sustituido en la rutina', async (db) => {
  await db.run('UPDATE routine_exercises SET exercise_id = ?, machine_id = NULL WHERE id = ?', [exerciseId, id]);
  await db.run('UPDATE routine_sets SET weight_kg = NULL WHERE routine_exercise_id = ?', [id]);
  await db.run("UPDATE recommendations SET status = 'expired' WHERE routine_exercise_id = ? AND status = 'pending'", [id]);
});
export async function moveRoutineExercise(db: Db, routineId: string, id: string, dir: -1 | 1) {
  await db.tx(async (db) => {
    const ids = (await db.all<{ id: string }>('SELECT id FROM routine_exercises WHERE routine_id = ? ORDER BY position', [routineId])).map((r) => r.id);
    const i = ids.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    for (let k = 0; k < ids.length; k++) await db.run('UPDATE routine_exercises SET position = ? WHERE id = ?', [k + 1, ids[k]]);
  });
}
export const updateRoutineExercise = (db: Db, id: string, p: { restSeconds: number; notes: string; machineId: string | null }) =>
  db.run('UPDATE routine_exercises SET rest_seconds = ?, notes = ?, machine_id = ? WHERE id = ?', [p.restSeconds, p.notes, p.machineId, id]);
export const saveRoutineSets = (db: Db, reId: string, sets: PlanSet[]) => undoable(db, 'Series de la rutina', async (db) => {
  await db.run('DELETE FROM routine_sets WHERE routine_exercise_id = ?', [reId]);
  for (let i = 0; i < sets.length; i++) await insertSet(db, reId, i + 1, sets[i]);
});
/** Aplica los descansos generales (básicos y aislamientos) a todas las rutinas. */
export const applyRestDefaults = (db: Db, compound: number, isolation: number) => undoable(db, 'Descansos generales', (db) =>
  db.run('UPDATE routine_exercises SET rest_seconds = CASE (SELECT compound FROM exercises e WHERE e.id = exercise_id) WHEN 1 THEN ? ELSE ? END', [compound, isolation]));
