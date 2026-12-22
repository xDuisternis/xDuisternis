export type Param = string | number | null;
/** Contrato mínimo sobre SQLite. En la app lo cumple expo-sqlite; en las pruebas, node:sqlite con el mismo SQL. */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: Param[]): Promise<void>;
  all<T>(sql: string, params?: Param[]): Promise<T[]>;
  get<T>(sql: string, params?: Param[]): Promise<T | null>;
  /** Todo o nada. Las transacciones se ejecutan de una en una. */
  tx<T>(fn: () => Promise<T>): Promise<T>;
}
/** Cola que serializa transacciones: SQLite no admite anidarlas y dos guardados simultáneos se mezclarían. */
export function serialTx(begin: () => Promise<void>, commit: () => Promise<void>, rollback: () => Promise<void>) {
  let tail: Promise<unknown> = Promise.resolve();
  return <T>(fn: () => Promise<T>): Promise<T> => {
    const job = tail.then(async () => {
      await begin();
      try { const r = await fn(); await commit(); return r; } catch (e) { await rollback(); throw e; }
    });
    tail = job.catch(() => undefined);
    return job;
  };
}
let last = 0;
/** Identificador único y ordenable por fecha de creación; válido como clave en una futura sincronización. */
export function uid(): string {
  last = Math.max(Date.now(), last + 1);
  const rnd = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  return `${last.toString(36)}-${rnd()}${rnd()}`;
}
export const nowISO = () => new Date().toISOString();
