import type { BodyMetric, Goal, Measurement } from '../domain/types';
import { uid, type Db } from './types';
import { undoable } from './undo';

export interface MetricRow { id: string; date: string; metric: BodyMetric; value: number }
/** Una medición por día y tipo: registrar de nuevo corrige la anterior. */
export const saveMetric = (db: Db, date: string, metric: BodyMetric, value: number) =>
  undoable(db, 'Medición guardada', (db) => db.run('INSERT INTO body_metrics (id, date, metric, value) VALUES (?,?,?,?) ON CONFLICT(date, metric) DO UPDATE SET value = excluded.value', [uid(), date, metric, value]));
export const deleteMetric = (db: Db, id: string) => undoable(db, 'Medición eliminada', (db) => db.run('DELETE FROM body_metrics WHERE id = ?', [id]));
export const metricSeries = (db: Db, metric: BodyMetric) => db.all<Measurement>('SELECT date, value FROM body_metrics WHERE metric = ? ORDER BY date', [metric]);
export const allMetrics = (db: Db) => db.all<MetricRow>('SELECT id, date, metric, value FROM body_metrics ORDER BY date DESC');
export const latestWeight = async (db: Db) => (await db.get<{ value: number }>("SELECT value FROM body_metrics WHERE metric = 'peso' ORDER BY date DESC LIMIT 1"))?.value ?? null;

export type PhotoPose = 'frontal' | 'lateral' | 'espalda';
export const POSES: { id: PhotoPose; label: string }[] = [{ id: 'frontal', label: 'Frontal' }, { id: 'lateral', label: 'Lateral' }, { id: 'espalda', label: 'Espalda' }];
export interface Photo { id: string; date: string; pose: PhotoPose; fileName: string; weight: number | null; note: string }
export const listPhotos = (db: Db) => db.all<Photo>('SELECT id, date, pose, file_name AS fileName, weight_kg AS weight, note FROM photos ORDER BY date DESC, id DESC');
export const insertPhoto = (db: Db, p: Photo) => db.run('INSERT INTO photos (id, date, pose, file_name, weight_kg, note) VALUES (?,?,?,?,?,?)', [p.id, p.date, p.pose, p.fileName, p.weight, p.note]);
export const deletePhotoRow = (db: Db, id: string) => db.run('DELETE FROM photos WHERE id = ?', [id]);

export const listGoals = (db: Db) => db.all<Goal>('SELECT id, position, title, metric, start_value AS startValue, target_value AS targetValue, status, note, achieved_at AS achievedAt FROM goals ORDER BY position');
export async function saveGoal(db: Db, g: Omit<Goal, 'id' | 'position' | 'achievedAt' | 'status'> & { id?: string }) {
  if (g.id) return db.run('UPDATE goals SET title = ?, metric = ?, start_value = ?, target_value = ?, note = ? WHERE id = ?', [g.title, g.metric, g.startValue, g.targetValue, g.note, g.id]);
  await db.tx(async (db) => {
    const p = await db.get<{ p: number; a: number }>("SELECT COALESCE(MAX(position), 0) + 1 AS p, COALESCE(SUM(status = 'active'), 0) AS a FROM goals");
    await db.run('INSERT INTO goals (id, position, title, metric, start_value, target_value, status, note) VALUES (?,?,?,?,?,?,?,?)', [uid(), p!.p, g.title, g.metric, g.startValue, g.targetValue, p!.a ? 'pending' : 'active', g.note]);
  });
}
/** Al cerrar un objetivo se activa el siguiente. */
export const achieveGoal = (db: Db, id: string, date: string) => undoable(db, 'Objetivo cumplido', async (db) => {
  await db.run("UPDATE goals SET status = 'achieved', achieved_at = ? WHERE id = ?", [date, id]);
  if (!(await db.get("SELECT id FROM goals WHERE status = 'active'"))) await db.run("UPDATE goals SET status = 'active' WHERE id = (SELECT id FROM goals WHERE status = 'pending' ORDER BY position LIMIT 1)");
});
export const activateGoal = (db: Db, id: string) => undoable(db, 'Objetivo activado', async (db) => {
  await db.run("UPDATE goals SET status = 'pending' WHERE status = 'active'");
  await db.run("UPDATE goals SET status = 'active', achieved_at = NULL WHERE id = ?", [id]);
});
export const deleteGoal = (db: Db, id: string) => undoable(db, 'Objetivo eliminado', (db) => db.run('DELETE FROM goals WHERE id = ?', [id]));
