/** Adaptador de node:sqlite para pruebas y para generar la base de datos inicial. No se incluye en la app. */
import { DatabaseSync } from 'node:sqlite';
import { serialTx, type Db, type Param } from './types';

export function openNodeDb(path = ':memory:'): Db & { close(): void } {
  const d = new DatabaseSync(path);
  const exec = async (sql: string) => { d.exec(sql); };
  return {
    exec,
    run: async (sql, p: Param[] = []) => { d.prepare(sql).run(...p); },
    all: async <T>(sql: string, p: Param[] = []) => d.prepare(sql).all(...p).map((r) => ({ ...r })) as T[],
    get: async <T>(sql: string, p: Param[] = []) => { const r = d.prepare(sql).get(...p); return r ? ({ ...r } as T) : null; },
    tx: serialTx(() => exec('BEGIN IMMEDIATE'), () => exec('COMMIT'), () => exec('ROLLBACK')),
    close: () => d.close(),
  };
}
