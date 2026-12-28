import { suggestSlot, type PlanDay } from '../domain/adherence';
import { diffDays, weekDates } from '../domain/dates';
import { deloadSets, warmupRamp } from '../domain/heavy';
import { recommend, type Action, type Confidence, type GroupAdvice, type ReasonCode, detectFatigue, type FatigueSignal } from '../domain/progression';
import { addToBests, isWorking, noBests, type Bests } from '../domain/stats';
import { bodyShare, type DoneSet, type Exercise, type LoadMode, type Muscle, type PlanSet, type SessionLog, type SetFact, type SetKind, type Technique } from '../domain/types';
import { metricSeries } from './body';
import { activeDeload, lastDeloadEnd } from './deloads';
import { exerciseMap, getExercise } from './exercises';
import { planBetween } from './plan';
import { getRoutine, type RoutineExercise } from './routines';
import { loadSettings } from './settings';
import { nowISO, uid, type Db } from './types';
import { undoable } from './undo';

export interface WorkoutSet {
  id: string; position: number; kind: SetKind; targetWeight: number | null; repMin: number | null; repMax: number | null; rirMin: number | null; rirMax: number | null;
  weight: number | null; reps: number | null; rir: number | null; completed: boolean; completedAt: string | null;
}
export interface WorkoutExercise {
  id: string; exerciseId: string; machineId: string | null; routineExerciseId: string | null; position: number; restSeconds: number; notes: string;
  discomfort: number; discomfortNote: string; technique: Technique; sets: WorkoutSet[];
}
export interface WorkoutHead { id: string; routineId: string | null; title: string; status: 'active' | 'completed'; date: string; startedAt: string | null; endedAt: string | null; notes: string; effort: number | null; /** Sesión de una semana de descarga */ deload: boolean; source: 'app' | 'seed' | 'hevy_csv' | 'hevy_api' }
export interface Workout extends WorkoutHead { exercises: WorkoutExercise[] }

const HEAD = 'id, routine_id AS routineId, title, status, date, started_at AS startedAt, ended_at AS endedAt, notes, effort, source, deload';
type HeadRow<T extends WorkoutHead = WorkoutHead> = Omit<T, 'deload'> & { deload: number };
const head = <T extends WorkoutHead>(r: HeadRow<T>) => ({ ...r, deload: !!r.deload }) as unknown as T;

export async function activeWorkout(db: Db): Promise<WorkoutHead | null> { const w = await db.get<HeadRow>(`SELECT ${HEAD} FROM workouts WHERE status = 'active'`); return w && head(w); }

export async function getWorkout(db: Db, id: string): Promise<Workout | null> {
  const w = await db.get<HeadRow>(`SELECT ${HEAD} FROM workouts WHERE id = ?`, [id]);
  if (!w) return null;
  const es = await db.all<Omit<WorkoutExercise, 'sets'>>(
    `SELECT id, exercise_id AS exerciseId, machine_id AS machineId, routine_exercise_id AS routineExerciseId, position, rest_seconds AS restSeconds, notes, discomfort, discomfort_note AS discomfortNote, technique
     FROM workout_exercises WHERE workout_id = ? ORDER BY position`, [id]);
  const ss = await db.all<Omit<WorkoutSet, 'completed'> & { completed: number; weId: string }>(
    `SELECT s.id, s.workout_exercise_id AS weId, s.position, s.kind, s.target_weight AS targetWeight, s.target_rep_min AS repMin, s.target_rep_max AS repMax, s.target_rir_min AS rirMin, s.target_rir_max AS rirMax,
       s.weight_kg AS weight, s.reps, s.rir, s.completed, s.completed_at AS completedAt
     FROM workout_sets s JOIN workout_exercises e ON e.id = s.workout_exercise_id WHERE e.workout_id = ? ORDER BY s.position`, [id]);
  return { ...head(w), exercises: es.map((e) => ({ ...e, sets: ss.filter((s) => s.weId === e.id).map(({ weId: _, completed, ...s }) => ({ ...s, completed: !!completed })) })) };
}

async function insertExercise(db: Db, workoutId: string, position: number, e: { exerciseId: string; machineId: string | null; routineExerciseId: string | null; restSeconds: number; notes: string; sets: PlanSet[] }) {
  const id = uid();
  await db.run('INSERT INTO workout_exercises (id, workout_id, exercise_id, machine_id, routine_exercise_id, position, rest_seconds, notes) VALUES (?,?,?,?,?,?,?,?)',
    [id, workoutId, e.exerciseId, e.machineId, e.routineExerciseId, position, e.restSeconds, '']);
  for (let i = 0; i < e.sets.length; i++) {
    const s = e.sets[i];
    await db.run('INSERT INTO workout_sets (id, workout_exercise_id, position, kind, target_weight, target_rep_min, target_rep_max, target_rir_min, target_rir_max, weight_kg) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [uid(), id, i + 1, s.kind, s.weight, s.repMin, s.repMax, s.rirMin, s.rirMax, s.weight]);
  }
  return id;
}

/** Comienza una sesión. Si ya hay una en curso la devuelve: nunca existen dos a la vez. */
export async function startWorkout(db: Db, today: string, routineId: string | null, planDayId?: string | null): Promise<string> {
  const routine = routineId ? await getRoutine(db, routineId) : null, exs = await exerciseMap(db);
  return db.tx(async (db) => {
    const active = await activeWorkout(db);
    if (active) return active.id;
    const id = uid();
    // En semana de descarga la sesión se aligera sin tocar la rutina: al terminar vuelven las cargas de siempre.
    const deload = !!(await activeDeload(db, today));
    await db.run("INSERT INTO workouts (id, routine_id, title, status, date, started_at, deload) VALUES (?,?,?,'active',?,?,?)", [id, routineId, routine?.name ?? 'Sesión libre', today, nowISO(), deload ? 1 : 0]);
    for (const e of routine?.exercises ?? []) await insertExercise(db, id, e.position, { ...e, sets: deload ? deloadSets(e.sets, exs.get(e.exerciseId)?.incrementKg ?? 2.5) : e.sets, routineExerciseId: e.id });
    if (routineId) {
      // La sesión pendiente de esta rutina más cercana a hoy dentro de la semana.
      const week = weekDates(today);
      const options = (await planBetween(db, week[0], week[6])).filter((p) => p.routineId === routineId && p.status !== 'done' && !p.workoutId);
      const pick = options.find((p) => p.id === planDayId) ?? options.sort((a, b) => Math.abs(diffDays(a.date, today)) - Math.abs(diffDays(b.date, today)))[0];
      if (pick) await db.run('UPDATE plan_days SET workout_id = ? WHERE id = ?', [id, pick.id]);
    }
    return id;
  });
}

/** Con `undo`, el cambio queda anotado con ese nombre para poder deshacerlo. */
export async function saveSet(db: Db, s: WorkoutSet, undo?: string) {
  const save = (db: Db) => db.run('UPDATE workout_sets SET kind = ?, weight_kg = ?, reps = ?, rir = ?, completed = ?, completed_at = ? WHERE id = ?',
    [s.kind, s.weight, s.reps, s.rir, s.completed ? 1 : 0, s.completed ? s.completedAt ?? nowISO() : null, s.id]);
  await (undo ? undoable(db, undo, save) : save(db));
}
export async function addSet(db: Db, weId: string, kind: SetKind = 'normal'): Promise<string> {
  const id = uid();
  await db.tx(async (db) => {
    const last = await db.get<{ position: number; target_weight: number | null; target_rep_min: number | null; target_rep_max: number | null; target_rir_min: number | null; target_rir_max: number | null; weight_kg: number | null }>(
      "SELECT * FROM workout_sets WHERE workout_exercise_id = ? AND kind <> 'warmup' ORDER BY position DESC LIMIT 1", [weId]);
    if (kind === 'warmup') await db.run('UPDATE workout_sets SET position = position + 1 WHERE workout_exercise_id = ?', [weId]);
    const max = await db.get<{ p: number }>('SELECT COALESCE(MAX(position), 0) AS p FROM workout_sets WHERE workout_exercise_id = ?', [weId]);
    await db.run('INSERT INTO workout_sets (id, workout_exercise_id, position, kind, target_weight, target_rep_min, target_rep_max, target_rir_min, target_rir_max, weight_kg) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [id, weId, kind === 'warmup' ? 1 : max!.p + 1, kind, kind === 'warmup' ? null : last?.target_weight ?? null, kind === 'warmup' ? null : last?.target_rep_min ?? null, kind === 'warmup' ? null : last?.target_rep_max ?? null, last?.target_rir_min ?? null, last?.target_rir_max ?? null, kind === 'warmup' ? null : last?.weight_kg ?? null]);
  });
  return id;
}
export const deleteSet = (db: Db, id: string) => undoable(db, 'Serie eliminada', (db) => db.run('DELETE FROM workout_sets WHERE id = ?', [id]));
/** Series de aproximación hacia el peso de la primera serie de trabajo. Sustituye a las que aún no se hayan hecho. */
export const addWarmups = (db: Db, weId: string, topKg: number, stepKg: number) => undoable(db, 'Series de aproximación', async (db) => {
  await db.run("DELETE FROM workout_sets WHERE workout_exercise_id = ? AND kind = 'warmup' AND completed = 0", [weId]);
  const ramp = warmupRamp(topKg, stepKg);
  await db.run("UPDATE workout_sets SET position = position + ? WHERE workout_exercise_id = ? AND kind <> 'warmup'", [ramp.length + 1, weId]);
  const p = await db.get<{ p: number }>("SELECT COALESCE(MAX(position), 0) AS p FROM workout_sets WHERE workout_exercise_id = ? AND kind = 'warmup'", [weId]);
  for (let i = 0; i < ramp.length; i++) await db.run("INSERT INTO workout_sets (id, workout_exercise_id, position, kind, target_weight, weight_kg, reps) VALUES (?,?,?,'warmup',?,?,?)", [uid(), weId, p!.p + i + 1, ramp[i].weight, ramp[i].weight, ramp[i].reps]);
  return ramp.length;
});
export const saveWorkoutExercise = (db: Db, e: Pick<WorkoutExercise, 'id' | 'machineId' | 'restSeconds' | 'notes' | 'discomfort' | 'discomfortNote' | 'technique'>) =>
  db.run('UPDATE workout_exercises SET machine_id = ?, rest_seconds = ?, notes = ?, discomfort = ?, discomfort_note = ?, technique = ? WHERE id = ?',
    [e.machineId, e.restSeconds, e.notes, e.discomfort, e.discomfortNote, e.technique, e.id]);
export const addWorkoutExercise = (db: Db, workoutId: string, ex: Exercise) => db.tx(async (db) => {
  const p = await db.get<{ p: number }>('SELECT COALESCE(MAX(position), 0) + 1 AS p FROM workout_exercises WHERE workout_id = ?', [workoutId]);
  const set: PlanSet = { kind: 'normal', repMin: 8, repMax: 12, weight: null, rirMin: ex.rirMin, rirMax: ex.rirMax };
  return insertExercise(db, workoutId, p!.p, { exerciseId: ex.id, machineId: null, routineExerciseId: null, restSeconds: ex.restSeconds, notes: '', sets: [set, set, set] });
});
export const removeWorkoutExercise = (db: Db, id: string) => undoable(db, 'Ejercicio quitado de la sesión', (db) => db.run('DELETE FROM workout_exercises WHERE id = ?', [id]));
/**
 * Sustituye el ejercicio (máquina ocupada, molestia…). Las series ya hechas se quedan en el ejercicio original:
 * el nuevo entra detrás con las que faltaban y sin pesos, porque no son comparables. Devuelve el hueco del nuevo.
 */
export const swapWorkoutExercise = (db: Db, id: string, ex: Exercise): Promise<string> => undoable(db, 'Cambio de ejercicio', async (db) => {
  const done = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM workout_sets WHERE workout_exercise_id = ? AND completed = 1', [id]);
  if (!done!.n) {
    await db.run('UPDATE workout_exercises SET exercise_id = ?, machine_id = NULL, routine_exercise_id = NULL, rest_seconds = ? WHERE id = ?', [ex.id, ex.restSeconds, id]);
    await db.run("DELETE FROM workout_sets WHERE workout_exercise_id = ? AND kind = 'warmup'", [id]);
    await db.run('UPDATE workout_sets SET weight_kg = NULL, target_weight = NULL WHERE workout_exercise_id = ?', [id]);
    return id;
  }
  const old = await db.get<{ workout_id: string; position: number }>('SELECT workout_id, position FROM workout_exercises WHERE id = ?', [id]), next = uid();
  await db.run('UPDATE workout_exercises SET position = position + 1 WHERE workout_id = ? AND position > ?', [old!.workout_id, old!.position]);
  await db.run('INSERT INTO workout_exercises (id, workout_id, exercise_id, position, rest_seconds) VALUES (?,?,?,?,?)', [next, old!.workout_id, ex.id, old!.position + 1, ex.restSeconds]);
  await db.run("DELETE FROM workout_sets WHERE workout_exercise_id = ? AND completed = 0 AND kind = 'warmup'", [id]);
  await db.run('UPDATE workout_sets SET workout_exercise_id = ?, weight_kg = NULL, target_weight = NULL WHERE workout_exercise_id = ? AND completed = 0', [next, id]);
  const left = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM workout_sets WHERE workout_exercise_id = ?', [next]);
  if (!left!.n) await db.run("INSERT INTO workout_sets (id, workout_exercise_id, position, kind, target_rep_min, target_rep_max, target_rir_min, target_rir_max) VALUES (?,?,1,'normal',8,12,?,?)", [uid(), next, ex.rirMin, ex.rirMax]);
  return next;
});

export const discardWorkout = (db: Db, id: string) => undoable(db, 'Entrenamiento descartado', (db) => db.run("DELETE FROM workouts WHERE id = ? AND status = 'active'", [id]));
export const deleteWorkout = (db: Db, id: string) => undoable(db, 'Sesión eliminada', async (db) => {
  await db.run("DELETE FROM plan_days WHERE workout_id = ? AND origin = 'extra'", [id]);
  await db.run("UPDATE plan_days SET status = 'planned', workout_id = NULL WHERE workout_id = ?", [id]);
  await db.run('DELETE FROM workouts WHERE id = ?', [id]);
});
export const updateWorkoutMeta = (db: Db, id: string, notes: string, effort: number | null) => db.run('UPDATE workouts SET notes = ?, effort = ? WHERE id = ?', [notes, effort, id]);

/** Kilos de cuerpo que se levantan en ese ejercicio según el peso de cada fecha; cero si la carga es externa o no hay pesajes. */
async function bodyWeightOn(db: Db): Promise<(date: string) => number> {
  const ms = await metricSeries(db, 'peso');
  return (date) => { let v = ms[0]?.value ?? 0; for (const m of ms) { if (m.date > date) break; v = m.value; } return v; };
}
async function bodyLoad(db: Db, ex: Exercise | null): Promise<(date: string) => number> {
  const share = ex ? bodyShare(ex) : 0; if (!share) return () => 0;
  const on = await bodyWeightOn(db); return (date) => Math.round(on(date) * share * 10) / 10;
}

/** Sesiones anteriores de un ejercicio en un equipo concreto, de la más reciente a la más antigua. */
export async function exerciseHistory(db: Db, exerciseId: string, machineId: string | null, opts: { limit?: number; before?: string; /** Hueco de la rutina; nulo para las sesiones que no lo indican. Sin valor, todas. */ slot?: string | null; deloads?: boolean } = {}): Promise<SessionLog[]> {
  const kg = await bodyLoad(db, await getExercise(db, exerciseId));
  const rows = await db.all<{ weId: string; workoutId: string; date: string; technique: Technique; discomfort: number; effort: number | null; kind: SetKind; weight: number | null; reps: number | null; rir: number | null }>(
    `WITH last AS (
       SELECT e.id AS weId, w.id AS workoutId, w.date, e.technique, e.discomfort, w.effort, COALESCE(w.started_at, w.date) AS ord, e.position AS epos
       FROM workout_exercises e JOIN workouts w ON w.id = e.workout_id
       WHERE e.exercise_id = ? AND e.machine_id IS ? AND w.status = 'completed' AND w.id IS NOT ? ${opts.slot !== undefined ? 'AND e.routine_exercise_id IS ?' : ''} ${opts.deloads ? '' : 'AND w.deload = 0'}
         AND EXISTS (SELECT 1 FROM workout_sets s WHERE s.workout_exercise_id = e.id AND s.completed = 1)
       ORDER BY w.date DESC, ord DESC, epos DESC LIMIT ?)
     SELECT last.*, s.kind, s.weight_kg AS weight, s.reps, s.rir FROM last JOIN workout_sets s ON s.workout_exercise_id = last.weId AND s.completed = 1
     ORDER BY last.date DESC, last.ord DESC, last.epos DESC, s.position`,
    [exerciseId, machineId, opts.before ?? null, ...(opts.slot !== undefined ? [opts.slot] : []), opts.limit ?? 6]);
  const out = new Map<string, SessionLog>();
  for (const r of rows) {
    let l = out.get(r.weId);
    if (!l) out.set(r.weId, (l = { workoutId: r.workoutId, date: r.date, technique: r.technique, discomfort: r.discomfort, effort: r.effort, sets: [] }));
    l.sets.push({ kind: r.kind, weight: r.weight, reps: r.reps, rir: r.rir, load: r.weight == null ? null : r.weight + kg(r.date) } as DoneSet);
  }
  return [...out.values()];
}

export async function setFacts(db: Db, from = '0000-01-01', exerciseId?: string): Promise<SetFact[]> {
  const ex = await exerciseMap(db), body = await bodyWeightOn(db);
  const rows = await db.all<{ workoutId: string; date: string; exerciseId: string; machineId: string | null; slot: string | null; deload: number; kind: SetKind; weight: number | null; reps: number; rir: number | null }>(
    `SELECT w.id AS workoutId, w.date, e.exercise_id AS exerciseId, e.machine_id AS machineId, e.routine_exercise_id AS slot, w.deload, s.kind, s.weight_kg AS weight, s.reps, s.rir
     FROM workout_sets s JOIN workout_exercises e ON e.id = s.workout_exercise_id JOIN workouts w ON w.id = e.workout_id
     WHERE w.status = 'completed' AND s.completed = 1 AND s.reps > 0 AND w.date >= ? ${exerciseId ? 'AND e.exercise_id = ?' : ''} ORDER BY w.date, w.started_at, e.position, s.position`, [from, ...(exerciseId ? [exerciseId] : [])]);
  return rows.map((r) => {
    const x = ex.get(r.exerciseId)!, share = bodyShare(x), weight = r.weight ?? 0;
    return { ...r, deload: !!r.deload, weight, load: weight + (share ? Math.round(body(r.date) * share * 10) / 10 : 0), exerciseName: x.name, primary: x.primary as Muscle[], secondary: x.secondary as Muscle[], loadMode: x.loadMode as LoadMode, compound: x.compound };
  });
}
/** Lo mejor hecho en un ejercicio y equipo antes de la sesión indicada: contra esto se miden los récords en vivo. */
export async function bestsBefore(db: Db, exerciseId: string, machineId: string | null, exceptWorkoutId: string): Promise<Bests> {
  const b = noBests();
  for (const f of await setFacts(db, undefined, exerciseId)) if (f.machineId === machineId && f.workoutId !== exceptWorkoutId && !f.deload) addToBests(b, f);
  return b;
}
/** Peso corporal que se mueve hoy en un ejercicio. */
export const bodyKgFor = async (db: Db, ex: Exercise, date: string) => (await bodyLoad(db, ex))(date);

export interface WorkoutListItem extends WorkoutHead { exercises: number; sets: number; names: string }
export const listWorkouts = async (db: Db, opts: { routineId?: string; limit?: number } = {}) =>
  (await db.all<HeadRow<WorkoutListItem>>(
    `SELECT ${HEAD.replace(/\b(id|title|status|date|notes|effort|source|deload)\b(?! AS)/g, 'w.$1')},
       (SELECT COUNT(*) FROM workout_exercises e WHERE e.workout_id = w.id) AS exercises,
       (SELECT COUNT(*) FROM workout_sets s JOIN workout_exercises e ON e.id = s.workout_exercise_id WHERE e.workout_id = w.id AND s.completed = 1 AND s.kind <> 'warmup') AS sets,
       COALESCE((SELECT GROUP_CONCAT(n, ', ') FROM (SELECT x.name AS n FROM workout_exercises e JOIN exercises x ON x.id = e.exercise_id WHERE e.workout_id = w.id ORDER BY e.position)), '') AS names
     FROM workouts w WHERE w.status = 'completed' ${opts.routineId ? 'AND w.routine_id = ?' : ''} ORDER BY w.date DESC, w.started_at DESC LIMIT ?`,
    [...(opts.routineId ? [opts.routineId] : []), opts.limit ?? 500])).map(head);

// ───────────────────────────── Progresión ─────────────────────────────

export async function currentFatigue(db: Db, today: string): Promise<FatigueSignal> {
  const since = (await lastDeloadEnd(db, today)) ?? '';
  const efforts = (await db.all<{ effort: number | null }>("SELECT effort FROM workouts WHERE status = 'completed' AND source = 'app' AND deload = 0 AND date <= ? AND date > ? ORDER BY date DESC, started_at DESC LIMIT 3", [today, since])).map((r) => r.effort);
  // Cada básico se compara en su propio hueco de la rutina: el día pesado y el ligero no son lo mismo.
  const mains = await db.all<{ exerciseId: string; machineId: string | null; slot: string | null; name: string }>(
    `SELECT e.exercise_id AS exerciseId, e.machine_id AS machineId, e.routine_exercise_id AS slot, x.name, MAX(w.date) AS last FROM workout_exercises e JOIN exercises x ON x.id = e.exercise_id JOIN workouts w ON w.id = e.workout_id
     WHERE x.role = 'main' AND w.status = 'completed' AND w.deload = 0 AND w.date >= date(?, '-10 days') AND w.date > ? GROUP BY e.exercise_id, e.machine_id ORDER BY last DESC`, [today, since]);
  const lifts = [];
  for (const m of mains) lifts.push({ name: m.name, history: await exerciseHistory(db, m.exerciseId, m.machineId, { limit: 4, slot: m.slot }) });
  return detectFatigue(efforts, lifts, today);
}

/** Lo que hiciste en este mismo hueco de la rutina manda; si aún no hay nada, se usa el historial general del ejercicio. */
export async function progressionHistory(db: Db, re: Pick<RoutineExercise, 'id' | 'exerciseId' | 'machineId'>, before?: string) {
  const own = await exerciseHistory(db, re.exerciseId, re.machineId, { slot: re.id, before });
  if (own.length) return own;
  const loose = await exerciseHistory(db, re.exerciseId, re.machineId, { slot: null, before });
  return loose.length ? loose : exerciseHistory(db, re.exerciseId, re.machineId, { before });
}
/** Lo que es igual para todos los ejercicios en un momento dado. */
export interface ProgressionContext { fatigued: boolean; since: string | null; microKg: number }
export async function progressionContext(db: Db, today: string, fatigue?: FatigueSignal): Promise<ProgressionContext> {
  return { fatigued: (fatigue ?? (await currentFatigue(db, today))).fatigued, since: await lastDeloadEnd(db, today), microKg: (await loadSettings(db)).heavy.microKg };
}
export async function adviceFor(db: Db, re: RoutineExercise, today: string, ctx: ProgressionContext): Promise<GroupAdvice[]> {
  const ex = await getExercise(db, re.exerciseId);
  if (!ex) return [];
  // Las mancuernas no admiten discos pequeños: su salto es el del juego que haya.
  return recommend({ role: ex.role, incrementKg: ex.incrementKg, plan: re.sets, history: await progressionHistory(db, re), today, fatigued: ctx.fatigued, since: ctx.since, microKg: ex.equipment === 'mancuernas' ? 0 : ctx.microKg, bodyKg: await bodyKgFor(db, ex, today) });
}

export interface StoredAdvice { id: string; routineExerciseId: string; exerciseId: string; exerciseName: string; kind: SetKind; action: Action; code: ReasonCode; from: number | null; to: number | null; reason: string; confidence: Confidence; status: 'pending' | 'accepted' | 'rejected' | 'expired' }
const ADV = `SELECT r.id, r.routine_exercise_id AS routineExerciseId, re.exercise_id AS exerciseId, x.name AS exerciseName, r.kind, r.action, r.code, r.from_kg AS "from", r.to_kg AS "to", r.reason, r.confidence, r.status
  FROM recommendations r JOIN routine_exercises re ON re.id = r.routine_exercise_id JOIN exercises x ON x.id = re.exercise_id`;
export const workoutAdvice = (db: Db, workoutId: string) => db.all<StoredAdvice>(`${ADV} WHERE r.workout_id = ? ORDER BY re.position, r.created_at`, [workoutId]);
export const pendingAdvice = (db: Db) => db.all<StoredAdvice>(`${ADV} JOIN routines ro ON ro.id = re.routine_id WHERE r.status = 'pending' AND ro.archived = 0 ORDER BY re.position`);

/** Aceptar aplica el peso a las series de ese grupo en la rutina; rechazar deja el plan como está. */
export async function decideAdvice(db: Db, id: string, accept: boolean) {
  await undoable(db, accept ? 'Recomendación aceptada' : 'Recomendación rechazada', async (db) => {
    const r = await db.get<{ routine_exercise_id: string; kind: string; to_kg: number | null }>("SELECT routine_exercise_id, kind, to_kg FROM recommendations WHERE id = ? AND status = 'pending'", [id]);
    if (!r) return;
    if (accept && r.to_kg != null) await db.run('UPDATE routine_sets SET weight_kg = ? WHERE routine_exercise_id = ? AND kind = ?', [r.to_kg, r.routine_exercise_id, r.kind]);
    await db.run('UPDATE recommendations SET status = ?, decided_at = ? WHERE id = ?', [accept ? 'accepted' : 'rejected', nowISO(), id]);
  });
}

/**
 * Cierra la sesión: descarta series sin completar, marca el día del plan y calcula la propuesta para la próxima vez.
 * Es idempotente: llamarla dos veces no duplica nada.
 */
export async function finishWorkout(db: Db, id: string, meta: { effort: number | null; notes: string }): Promise<{ saved: boolean }> {
  const w = await getWorkout(db, id);
  if (!w || w.status !== 'active') return { saved: w?.status === 'completed' };
  if (!w.exercises.some((e) => e.sets.some((s) => s.completed))) return { saved: false };
  await undoable(db, 'Entrenamiento guardado', async (db) => {
    await db.run('DELETE FROM workout_sets WHERE completed = 0 AND workout_exercise_id IN (SELECT id FROM workout_exercises WHERE workout_id = ?)', [id]);
    await db.run('DELETE FROM workout_exercises WHERE workout_id = ? AND NOT EXISTS (SELECT 1 FROM workout_sets s WHERE s.workout_exercise_id = workout_exercises.id)', [id]);
    await db.run("UPDATE workouts SET status = 'completed', ended_at = ?, effort = ?, notes = ? WHERE id = ?", [nowISO(), meta.effort, meta.notes, id]);
    const linked = await db.get<{ id: string }>('SELECT id FROM plan_days WHERE workout_id = ?', [id]);
    if (linked) {
      const day = await db.get<{ date: string }>('SELECT date FROM plan_days WHERE id = ?', [linked.id]);
      // Si se entrena en un día de descanso, ese descanso ocupa el hueco que queda libre.
      if (day!.date !== w.date) await db.run("UPDATE plan_days SET date = ?, moved_from = COALESCE(moved_from, ?) WHERE date = ? AND kind <> 'routine' AND status = 'planned'", [day!.date, w.date, w.date]);
      await db.run("UPDATE plan_days SET status = 'done', moved_from = CASE WHEN date <> ? THEN COALESCE(moved_from, date) ELSE moved_from END, date = ? WHERE id = ?", [w.date, w.date, linked.id]);
    } else {
      await db.run("INSERT INTO plan_days (id, date, kind, routine_id, title, status, workout_id, origin) VALUES (?,?,'routine',?,?,'done',?,'extra')", [uid(), w.date, w.routineId, w.title, id]);
    }
    // Si el cálculo de la propuesta fallara, el entrenamiento se guarda igual.
    await db.tx((db) => storeAdvice(db, w)).catch(() => undefined);
  });
  return { saved: true };
}

/** Corrige una sesión ya cerrada y, si es la última de su rutina, rehace la propuesta para la próxima vez. */
export const editClosedWorkout = (db: Db, workoutId: string, label: string, change: (db: Db) => Promise<unknown>) => undoable(db, label, async (db) => {
  await change(db);
  await db.run('DELETE FROM workout_exercises WHERE workout_id = ? AND NOT EXISTS (SELECT 1 FROM workout_sets s WHERE s.workout_exercise_id = workout_exercises.id)', [workoutId]);
  const w = await getWorkout(db, workoutId);
  if (!w?.routineId || w.status !== 'completed') return;
  const last = await db.get<{ id: string }>("SELECT id FROM workouts WHERE routine_id = ? AND status = 'completed' ORDER BY date DESC, started_at DESC LIMIT 1", [w.routineId]);
  if (last?.id === workoutId) await storeAdvice(db, w);
});

async function storeAdvice(db: Db, w: Workout) {
  const routine = w.routineId && !w.deload ? await getRoutine(db, w.routineId) : null;
  if (!routine) return;
  const ctx = await progressionContext(db, w.date);
  for (const e of w.exercises) {
    const re = routine.exercises.find((x) => x.id === e.routineExerciseId);
    const done = e.sets.filter((s) => s.completed && isWorking(s.kind));
    if (!re || !done.length) continue;
    // Peso aún sin determinar: el que se acaba de usar pasa a ser la referencia del plan.
    for (const kind of new Set(re.sets.filter((s) => s.weight == null && isWorking(s.kind)).map((s) => s.kind))) {
      const pool = done.filter((s) => s.kind === kind), used = (pool.length ? pool : done)[0].weight;
      if (used != null) { await db.run('UPDATE routine_sets SET weight_kg = ? WHERE routine_exercise_id = ? AND kind = ? AND weight_kg IS NULL', [used, re.id, kind]); re.sets.forEach((s) => { if (s.kind === kind && s.weight == null) s.weight = used; }); }
    }
    // Si se cambió de equipo sobre la marcha, la rutina recuerda el último usado.
    if (e.machineId !== re.machineId) { await db.run('UPDATE routine_exercises SET machine_id = ? WHERE id = ?', [e.machineId, re.id]); re.machineId = e.machineId; }
    const advice = await adviceFor(db, re, w.date, ctx);
    await db.run("UPDATE recommendations SET status = 'expired' WHERE routine_exercise_id = ? AND status = 'pending'", [re.id]);
    for (const a of advice) {
      const change = a.to != null && a.from != null && a.to !== re.sets.find((s) => s.kind === a.kind)?.weight;
      await db.run('INSERT INTO recommendations (id, routine_exercise_id, workout_id, kind, action, code, from_kg, to_kg, reason, confidence, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        [uid(), re.id, w.id, a.kind, a.action, a.code, a.from, a.to, a.reason, a.confidence, change ? 'pending' : 'accepted', nowISO()]);
    }
  }
}

export interface TodaySession { plan: PlanDay | null; when: 'today' | 'missed' | 'next' | 'done' | 'none'; slot: string | null }
/** Qué toca ahora: lo de hoy, lo que quedó pendiente esta semana o lo siguiente. */
export async function todaySession(db: Db, today: string): Promise<TodaySession> {
  const week = weekDates(today);
  const plan = await planBetween(db, week[0], '9999-12-31');
  const routines = plan.filter((p) => p.kind === 'routine');
  const now = routines.find((p) => p.date === today && p.status === 'planned');
  if (now) return { plan: now, when: 'today', slot: null };
  const done = routines.find((p) => p.date === today && p.status === 'done');
  if (done) return { plan: routines.find((p) => p.date > today && p.status === 'planned') ?? null, when: 'done', slot: null };
  const missed = routines.find((p) => p.date < today && p.status === 'planned');
  if (missed) return { plan: missed, when: 'missed', slot: suggestSlot(today, plan, []) };
  const next = routines.find((p) => p.date > today && p.status === 'planned');
  return next ? { plan: next, when: 'next', slot: null } : { plan: null, when: 'none', slot: null };
}
