import { addDays } from '../domain/dates';
import { DELOAD_DAYS } from '../domain/heavy';
import { uid, type Db } from './types';
import { undoable } from './undo';

export interface Deload { id: string; startDate: string; endDate: string; reason: string }
const COLS = 'id, start_date AS startDate, end_date AS endDate, reason';
export const activeDeload = (db: Db, today: string) => db.get<Deload>(`SELECT ${COLS} FROM deloads WHERE start_date <= ? AND end_date >= ? ORDER BY start_date DESC LIMIT 1`, [today, today]);
export const listDeloads = (db: Db) => db.all<Deload>(`SELECT ${COLS} FROM deloads ORDER BY start_date DESC`);
/** Último día de la descarga más reciente ya terminada. */
export const lastDeloadEnd = async (db: Db, today: string) => (await db.get<{ d: string | null }>('SELECT MAX(end_date) AS d FROM deloads WHERE end_date < ?', [today]))?.d ?? null;

/** Siete días desde hoy. Las sesiones que se empiecen dentro salen aligeradas; la rutina no se toca. */
export const startDeload = (db: Db, today: string, reason: string) => undoable(db, 'Semana de descarga', async (db) => {
  if (await activeDeload(db, today)) return;
  await db.run('INSERT INTO deloads (id, start_date, end_date, reason) VALUES (?,?,?,?)', [uid(), today, addDays(today, DELOAD_DAYS - 1), reason]);
});
/** Termina antes de tiempo. Si no se llegó a entrenar en descarga, es como si no hubiera existido. */
export const endDeload = (db: Db, today: string) => undoable(db, 'Fin de la descarga', async (db) => {
  const d = await activeDeload(db, today); if (!d) return;
  const used = await db.get("SELECT id FROM workouts WHERE deload = 1 AND date BETWEEN ? AND ?", [d.startDate, d.endDate]);
  if (!used || d.startDate === today) await db.run('DELETE FROM deloads WHERE id = ?', [d.id]);
  else await db.run('UPDATE deloads SET end_date = ? WHERE id = ?', [addDays(today, -1), d.id]);
});
