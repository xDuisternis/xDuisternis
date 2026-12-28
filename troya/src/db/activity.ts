import { dayEnergy, eatBack, validSteps, type DayEnergy, type TrainingSession } from '../domain/energy';
import { latestWeight } from './body';
import type { AppSettings } from './settings';
import type { Db } from './types';

export type StepSource = 'health' | 'manual';
export interface DaySteps { date: string; steps: number; source: StepSource }

/** Un total por día. El `id` es la fecha, así que volver a leer el mismo día lo actualiza y nunca lo duplica. */
export async function saveSteps(db: Db, date: string, steps: number, source: StepSource) {
  if (!validSteps(steps)) return;
  await db.run('INSERT INTO daily_activity (id, steps, source) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET steps = excluded.steps, source = excluded.source WHERE steps <> excluded.steps OR source <> excluded.source', [date, Math.round(steps), source]);
}
export const clearSteps = (db: Db, date: string) => db.run('DELETE FROM daily_activity WHERE id = ?', [date]);
export const stepsOf = (db: Db, date: string) => db.get<DaySteps>('SELECT id AS date, steps, source FROM daily_activity WHERE id = ?', [date]);
export const stepsBetween = (db: Db, from: string, to: string) => db.all<DaySteps>('SELECT id AS date, steps, source FROM daily_activity WHERE id BETWEEN ? AND ? ORDER BY id', [from, to]);
/** Guarda lo leído de Health Connect y dice si algo cambió. Un día sin datos no borra lo apuntado a mano. */
export async function importSteps(db: Db, days: { date: string; steps: number }[]): Promise<boolean> {
  const real = days.filter((d) => validSteps(d.steps) && d.steps > 0);
  if (!real.length) return false;
  const old = new Map((await stepsBetween(db, real[0].date, real[real.length - 1].date)).map((d) => [d.date, d]));
  const changed = real.filter((d) => { const o = old.get(d.date); return !o || o.steps !== Math.round(d.steps) || o.source !== 'health'; });
  if (changed.length) await db.tx(async (db) => { for (const d of changed) await saveSteps(db, d.date, d.steps, 'health'); });
  return changed.length > 0;
}

interface SessionRow { startedAt: string | null; endedAt: string | null; effort: number | null; sets: number }
const minutesOf = (r: Pick<SessionRow, 'startedAt' | 'endedAt'>) => { const m = r.startedAt && r.endedAt ? (new Date(r.endedAt).getTime() - new Date(r.startedAt).getTime()) / 60000 : null; return m != null && m > 0 ? m : null; };
export async function sessionsOn(db: Db, date: string): Promise<TrainingSession[]> {
  const rows = await db.all<SessionRow>(
    `SELECT w.started_at AS startedAt, w.ended_at AS endedAt, w.effort,
       (SELECT COUNT(*) FROM workout_sets s JOIN workout_exercises e ON e.id = s.workout_exercise_id WHERE e.workout_id = w.id AND s.completed = 1) AS sets
     FROM workouts w WHERE w.status = 'completed' AND w.date = ?`, [date]);
  return rows.map((r) => ({ minutes: minutesOf(r), sets: r.sets, effort: r.effort }));
}

export interface EnergyDay { steps: DaySteps | null; sessions: number; energy: DayEnergy | null; /** kcal que se suman al objetivo de comida */ extra: number }
export async function energyOn(db: Db, date: string, s: Pick<AppSettings, 'profile' | 'energy'>): Promise<EnergyDay> {
  const kg = await latestWeight(db), steps = (await stepsOf(db, date)) ?? null, sessions = await sessionsOn(db, date);
  const energy = kg ? dayEnergy(s.profile, kg, sessions, steps?.steps ?? null) : null;
  return { steps, sessions: sessions.length, energy, extra: eatBack(energy, s.energy.eatBack) };
}
