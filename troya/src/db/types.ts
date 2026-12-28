export type Param = string | number | null;
/** Contrato mínimo sobre SQLite. En la app lo cumple expo-sqlite; en las pruebas, node:sqlite con el mismo SQL. */
export interface Db {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: Param[]): Promise<void>;
  all<T>(sql: string, params?: Param[]): Promise<T[]>;
  get<T>(sql: string, params?: Param[]): Promise<T | null>;
  /**
   * Todo o nada. Dentro solo vale el `Db` que recibe la función: el de fuera espera a que termine la transacción.
   * Una transacción dentro de otra es un punto de guardado: si falla, solo se deshace esa parte.
   */
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}
export type RawDb = Omit<Db, 'tx'>;

/**
 * Cola única de escritura sobre una conexión. Sin ella, una escritura suelta lanzada mientras hay una transacción abierta
 * entra en esa transacción y desaparece si se deshace.
 */
export function queuedDb(raw: RawDb): Db {
  let tail: Promise<unknown> = Promise.resolve();
  const queue = <T>(job: () => Promise<T>): Promise<T> => { const p = tail.then(job); tail = p.catch(() => undefined); return p; };
  const inner = (depth: number): Db => ({
    ...raw,
    tx: async (fn) => {
      const sp = `sp${depth}`;
      await raw.exec(`SAVEPOINT ${sp}`);
      try { const r = await fn(inner(depth + 1)); await raw.exec(`RELEASE ${sp}`); return r; } catch (e) { await raw.exec(`ROLLBACK TO ${sp}; RELEASE ${sp}`); throw e; }
    },
  });
  return {
    exec: (sql) => queue(() => raw.exec(sql)),
    run: (sql, p) => queue(() => raw.run(sql, p)),
    all: <T,>(sql: string, p?: Param[]) => tail.then(() => raw.all<T>(sql, p)),
    get: <T,>(sql: string, p?: Param[]) => tail.then(() => raw.get<T>(sql, p)),
    tx: (fn) => queue(async () => {
      await raw.exec('BEGIN IMMEDIATE');
      try { const r = await fn(inner(1)); await raw.exec('COMMIT'); return r; } catch (e) { await raw.exec('ROLLBACK').catch(() => undefined); throw e; }
    }),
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
