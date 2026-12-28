import type { PlanDay } from '../domain/adherence';
import { addDays, weekStart, weekday } from '../domain/dates';
import { loadSettings, saveSetting } from './settings';
import { uid, type Db } from './types';
import { undoable } from './undo';

interface Row { id: string; date: string; kind: PlanDay['kind']; routine_id: string | null; title: string; status: PlanDay['status']; workout_id: string | null; origin: PlanDay['origin']; moved_from: string | null }
const map = (r: Row): PlanDay => ({ id: r.id, date: r.date, kind: r.kind, routineId: r.routine_id, title: r.title, status: r.status, workoutId: r.workout_id, origin: r.origin, movedFrom: r.moved_from });
export const planBetween = async (db: Db, from: string, to: string) => (await db.all<Row>('SELECT * FROM plan_days WHERE date BETWEEN ? AND ? ORDER BY date, origin DESC', [from, to])).map(map);

export interface TemplateDay { id: number; kind: PlanDay['kind']; routineId: string | null; title: string }
export const getTemplate = (db: Db) => db.all<TemplateDay>('SELECT id, kind, routine_id AS routineId, title FROM week_template ORDER BY id');

const WEEKS_AHEAD = 4;
/** Crea los días que falten hasta dentro de 4 semanas. Nunca rehace días ya generados. */
export async function ensurePlan(db: Db, today: string) {
  await db.tx(async (db) => {
    const { planThrough } = await loadSettings(db);
    const end = addDays(weekStart(today), WEEKS_AHEAD * 7 - 1);
    if (planThrough && planThrough >= end) return;
    const template = new Map((await getTemplate(db)).map((t) => [t.id, t]));
    // Tras una ausencia larga no se rellenan semanas pasadas con sesiones «sin hacer».
    let d = planThrough ? addDays(planThrough, 1) : today;
    if (d < weekStart(today)) d = weekStart(today);
    for (; d <= end; d = addDays(d, 1)) {
      const t = template.get(weekday(d));
      if (t) await db.run('INSERT INTO plan_days (id, date, kind, routine_id, title) VALUES (?,?,?,?,?)', [uid(), d, t.kind, t.routineId, t.title]);
    }
    await saveSetting(db, 'planThrough', end);
  });
}
/** Cambia la semana tipo y rehace solo los días futuros que no se hayan tocado. */
export async function saveTemplate(db: Db, days: TemplateDay[], today: string) {
  await undoable(db, 'Semana tipo', async (db) => {
    for (const t of days) await db.run('INSERT INTO week_template (id, kind, routine_id, title) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind = excluded.kind, routine_id = excluded.routine_id, title = excluded.title', [t.id, t.kind, t.routineId, t.title]);
    const { planThrough } = await loadSettings(db);
    const from = addDays(today, 1);
    await db.run("DELETE FROM plan_days WHERE date >= ? AND status = 'planned' AND origin = 'template' AND moved_from IS NULL", [from]);
    const kept = new Set((await planBetween(db, from, planThrough ?? from)).filter((p) => p.origin === 'template').map((p) => p.movedFrom ?? p.date));
    for (let d = from; planThrough && d <= planThrough; d = addDays(d, 1)) {
      const t = days.find((x) => x.id === weekday(d));
      if (t && !kept.has(d)) await db.run('INSERT INTO plan_days (id, date, kind, routine_id, title) VALUES (?,?,?,?,?)', [uid(), d, t.kind, t.routineId, t.title]);
    }
  });
}
/** Mueve una sesión. Si el destino tenía descanso, el descanso pasa al día que queda libre. */
export async function movePlanDay(db: Db, id: string, to: string) {
  await undoable(db, 'Sesión movida', async (db) => {
    const p = await db.get<Row>('SELECT * FROM plan_days WHERE id = ?', [id]);
    if (!p || p.date === to || p.status === 'done') return;
    await db.run("UPDATE plan_days SET date = ?, moved_from = COALESCE(moved_from, ?) WHERE date = ? AND kind <> 'routine' AND status = 'planned'", [p.date, to, to]);
    await db.run("UPDATE plan_days SET date = ?, moved_from = COALESCE(moved_from, ?), status = 'planned' WHERE id = ?", [to, p.date, id]);
  });
}
export const setPlanStatus = (db: Db, id: string, status: 'planned' | 'skipped') => undoable(db, status === 'skipped' ? 'Sesión omitida' : 'Sesión recuperada', (db) => db.run("UPDATE plan_days SET status = ? WHERE id = ? AND status <> 'done'", [status, id]));
export const setRestDay = (db: Db, id: string) => db.run("UPDATE plan_days SET kind = 'rest', routine_id = NULL, title = 'Descanso', status = 'planned' WHERE id = ? AND status <> 'done'", [id]);
export const addPlanDay = (db: Db, date: string, kind: PlanDay['kind'], routineId: string | null, title: string) =>
  db.run("INSERT INTO plan_days (id, date, kind, routine_id, title, origin) VALUES (?,?,?,?,?,'extra')", [uid(), date, kind, routineId, title]);
export const deletePlanDay = (db: Db, id: string) => undoable(db, 'Día quitado del calendario', (db) => db.run("DELETE FROM plan_days WHERE id = ? AND status <> 'done'", [id]));
/** Cardio o actividad ligera marcados como hechos: quedan en el calendario pero no cuentan como sesión de fuerza. */
export const completeActivity = (db: Db, id: string, done: boolean) => db.run("UPDATE plan_days SET status = ? WHERE id = ? AND kind <> 'routine'", [done ? 'done' : 'planned', id]);
