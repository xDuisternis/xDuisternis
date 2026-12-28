import { nowISO, type Db, type Param } from './types';

/** Cuántos cambios se pueden deshacer, del más reciente al más antiguo. */
export const UNDO_LIMIT = 30;
/** Borrar una foto elimina también el archivo: no se puede recuperar solo con la fila. */
const SKIP = new Set(['photos']);

/**
 * Mientras hay un paso abierto, estos disparadores guardan cómo estaba cada fila antes del primer cambio.
 * Son temporales: se crean al abrir la base de datos con las columnas que tenga en ese momento.
 */
export async function installUndo(db: Db, tables: readonly string[]) {
  for (const t of tables) {
    if (SKIP.has(t)) continue;
    const cols = (await db.all<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name);
    const before = `json_object(${cols.map((c) => `'${c}', OLD.${c}`).join(', ')})`;
    const trigger = (event: string, row: 'OLD' | 'NEW', image: string) => `
      DROP TRIGGER IF EXISTS temp.un_${t}_${event};
      CREATE TEMP TRIGGER un_${t}_${event} AFTER ${event} ON main.${t} WHEN (SELECT step_id FROM undo_state) IS NOT NULL BEGIN
        INSERT INTO undo_rows SELECT step_id, '${t}', ${row}.id, ${image} FROM undo_state
          WHERE NOT EXISTS (SELECT 1 FROM undo_rows r WHERE r.step_id = undo_state.step_id AND r.table_name = '${t}' AND r.row_id = CAST(${row}.id AS TEXT));
      END;`;
    await db.exec(trigger('INSERT', 'NEW', 'NULL') + trigger('UPDATE', 'OLD', before) + trigger('DELETE', 'OLD', before));
  }
}

/** Ejecuta un cambio en una transacción y lo anota para poder deshacerlo. Dentro de otro cambio forma parte de él. */
export const undoable = <T>(db: Db, label: string, fn: (db: Db) => Promise<T>): Promise<T> => db.tx(async (db) => {
  if ((await db.get<{ s: number | null }>('SELECT step_id AS s FROM undo_state'))?.s != null) return fn(db);
  await db.run('INSERT INTO undo_steps (label, created_at) VALUES (?, ?)', [label, nowISO()]);
  await db.exec('UPDATE undo_state SET step_id = (SELECT MAX(id) FROM undo_steps)');
  const r = await fn(db);
  await db.exec(`UPDATE undo_state SET step_id = NULL;
    DELETE FROM undo_steps WHERE NOT EXISTS (SELECT 1 FROM undo_rows r WHERE r.step_id = undo_steps.id);
    DELETE FROM undo_steps WHERE id NOT IN (SELECT id FROM undo_steps ORDER BY id DESC LIMIT ${UNDO_LIMIT});`);
  return r;
});

export interface UndoStep { id: number; label: string; createdAt: string }
export const undoSteps = (db: Db, limit = UNDO_LIMIT) => db.all<UndoStep>('SELECT id, label, created_at AS createdAt FROM undo_steps ORDER BY id DESC LIMIT ?', [limit]);
export const lastUndo = async (db: Db) => (await undoSteps(db, 1))[0] ?? null;

/** Devuelve cada fila a su estado anterior. Solo el último cambio: deshacer uno intermedio pisaría los siguientes. */
export const undoLast = (db: Db, expected?: number): Promise<UndoStep | null> => db.tx(async (db) => {
  const step = await lastUndo(db);
  if (!step || (expected != null && step.id !== expected)) return null;
  await db.exec('PRAGMA defer_foreign_keys = ON');
  const rows = await db.all<{ t: string; id: string; before: string | null }>('SELECT table_name AS t, row_id AS id, before FROM undo_rows WHERE step_id = ?', [step.id]);
  for (const r of rows) if (r.before == null) await db.run(`DELETE FROM ${r.t} WHERE id = ?`, [r.id]);
  for (const r of rows) {
    if (r.before == null) continue;
    // Sin `updated_at`: la fila cuenta como modificada ahora, no cuando se guardó la primera vez.
    const row = Object.entries(JSON.parse(r.before) as Record<string, Param>).filter(([c]) => c !== 'updated_at');
    await db.run(`INSERT INTO ${r.t} (${row.map(([c]) => c).join(', ')}) VALUES (${row.map(() => '?').join(', ')}) ON CONFLICT(id) DO UPDATE SET ${row.map(([c]) => `${c} = excluded.${c}`).join(', ')}`, row.map(([, v]) => v));
    await db.run('DELETE FROM tombstones WHERE table_name = ? AND row_id = ?', [r.t, r.id]);
  }
  await db.run('DELETE FROM undo_steps WHERE id = ?', [step.id]);
  return step;
});
export const clearUndo = (db: Db) => db.exec('DELETE FROM undo_steps');
