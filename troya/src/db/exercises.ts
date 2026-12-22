import { normalize } from '../domain/format';
import type { Equipment, Exercise, LoadMode, Machine, Muscle, Role } from '../domain/types';
import { uid, type Db } from './types';

interface Row { id: string; name: string; variant: string; equipment: Equipment; load_mode: LoadMode; role: Role; compound: number; primary_muscles: string; secondary_muscles: string; cues: string; pose: string; increment_kg: number; rest_seconds: number; rir_min: number; rir_max: number; is_custom: number }
const map = (r: Row): Exercise => ({
  id: r.id, name: r.name, variant: r.variant, equipment: r.equipment, loadMode: r.load_mode, role: r.role, compound: !!r.compound,
  primary: JSON.parse(r.primary_muscles) as Muscle[], secondary: JSON.parse(r.secondary_muscles) as Muscle[], cues: JSON.parse(r.cues) as string[], pose: r.pose,
  incrementKg: r.increment_kg, restSeconds: r.rest_seconds, rirMin: r.rir_min, rirMax: r.rir_max, isCustom: !!r.is_custom,
});
export const listExercises = async (db: Db) => (await db.all<Row>('SELECT * FROM exercises WHERE archived = 0 ORDER BY name COLLATE NOCASE')).map(map);
/** Incluye los archivados: el historial siempre conserva su ejercicio. */
export const exerciseMap = async (db: Db) => new Map((await db.all<Row>('SELECT * FROM exercises')).map((r) => [r.id, map(r)]));
export const getExercise = async (db: Db, id: string) => { const r = await db.get<Row>('SELECT * FROM exercises WHERE id = ?', [id]); return r ? map(r) : null; };

export type ExerciseInput = Omit<Exercise, 'id' | 'isCustom'>;
export async function createExercise(db: Db, e: ExerciseInput, idHint?: string): Promise<string> {
  const id = idHint ?? `propio-${uid()}`;
  await db.run(
    `INSERT INTO exercises (id, name, variant, equipment, load_mode, role, compound, primary_muscles, secondary_muscles, cues, pose, increment_kg, rest_seconds, rir_min, rir_max, is_custom)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`,
    [id, e.name.trim(), e.variant.trim(), e.equipment, e.loadMode, e.role, e.compound ? 1 : 0, JSON.stringify(e.primary), JSON.stringify(e.secondary), JSON.stringify(e.cues), e.pose, e.incrementKg, e.restSeconds, e.rirMin, e.rirMax]);
  return id;
}
export const updateExerciseParams = (db: Db, id: string, p: Pick<Exercise, 'incrementKg' | 'restSeconds' | 'rirMin' | 'rirMax'>) =>
  db.run('UPDATE exercises SET increment_kg = ?, rest_seconds = ?, rir_min = ?, rir_max = ? WHERE id = ?', [p.incrementKg, p.restSeconds, p.rirMin, p.rirMax, id]);
export const updateCustomExercise = (db: Db, id: string, e: Pick<Exercise, 'name' | 'variant' | 'equipment' | 'loadMode' | 'primary' | 'secondary'>) =>
  db.run('UPDATE exercises SET name = ?, variant = ?, equipment = ?, load_mode = ?, primary_muscles = ?, secondary_muscles = ? WHERE id = ? AND is_custom = 1',
    [e.name.trim(), e.variant.trim(), e.equipment, e.loadMode, JSON.stringify(e.primary), JSON.stringify(e.secondary), id]);
export const archiveExercise = (db: Db, id: string) => db.run('UPDATE exercises SET archived = 1 WHERE id = ? AND is_custom = 1', [id]);

export const listMachines = (db: Db, exerciseId?: string) =>
  db.all<Machine>(`SELECT id, exercise_id AS exerciseId, name FROM machines ${exerciseId ? 'WHERE exercise_id = ?' : ''} ORDER BY name`, exerciseId ? [exerciseId] : []);
export async function ensureMachine(db: Db, exerciseId: string, name: string): Promise<string> {
  const n = name.trim();
  const found = await db.get<{ id: string }>('SELECT id FROM machines WHERE exercise_id = ? AND name = ? COLLATE NOCASE', [exerciseId, n]);
  if (found) return found.id;
  const id = uid();
  await db.run('INSERT INTO machines (id, exercise_id, name) VALUES (?,?,?)', [id, exerciseId, n]);
  return id;
}
export const aliasKey = (name: string) => normalize(name);
export const aliasMap = async (db: Db) => new Map((await db.all<{ id: string; exercise_id: string }>('SELECT id, exercise_id FROM exercise_aliases')).map((r) => [r.id, r.exercise_id]));
export const setAlias = (db: Db, name: string, exerciseId: string) =>
  db.run('INSERT INTO exercise_aliases (id, exercise_id) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET exercise_id = excluded.exercise_id', [aliasKey(name), exerciseId]);
