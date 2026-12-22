import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { Platform } from 'react-native';
import { seedConfig } from '../config';
import { today } from '../domain/dates';
import { migrate } from './migrations';
import { ensurePlan } from './plan';
import { seedDatabase } from './seed';
import { serialTx, type Db, type Param } from './types';

export const DB_NAME = 'troya.db';
const adapt = (d: SQLiteDatabase): Db => {
  const exec = (sql: string) => d.execAsync(sql);
  return {
    exec,
    run: async (sql, p: Param[] = []) => { await d.runAsync(sql, p); },
    all: <T,>(sql: string, p: Param[] = []) => d.getAllAsync<T>(sql, p),
    get: <T,>(sql: string, p: Param[] = []) => d.getFirstAsync<T>(sql, p),
    tx: serialTx(() => exec('BEGIN IMMEDIATE'), () => exec('COMMIT'), () => exec('ROLLBACK')),
  };
};

let opening: Promise<Db> | null = null;
/** Abre la base de datos una sola vez: aplica migraciones, siembra los datos iniciales y completa el calendario. */
export function openDb(): Promise<Db> {
  return (opening ??= (async () => {
    const raw = await openDatabaseAsync(DB_NAME);
    // WAL + synchronous FULL: cada serie confirmada queda en disco aunque el sistema cierre la app.
    if (Platform.OS !== 'web') await raw.execAsync('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;');
    const db = adapt(raw);
    await migrate(db, {
      beforeUpgrade: async (from) => {
        if (Platform.OS === 'web') return;
        const { prepareUpgradeCopy } = await import('../services/files');
        await db.exec(`VACUUM INTO '${prepareUpgradeCopy(from).replace(/'/g, "''")}'`);
      },
    });
    await seedDatabase(db, seedConfig);
    await ensurePlan(db, today());
    return db;
  })().catch((e: unknown) => { opening = null; throw e; }));
}
