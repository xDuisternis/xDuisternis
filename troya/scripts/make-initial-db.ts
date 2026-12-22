/** Genera db/troya-inicial.db y db/schema.sql con las mismas migraciones y semillas que usa la app, siempre con el perfil de ejemplo. */
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import example from '../config/perfil.example.json';
import type { SeedConfig } from '../src/config';
import { migrate } from '../src/db/migrations';
import { openNodeDb } from '../src/db/nodeDb';
import { ensurePlan } from '../src/db/plan';
import { seedDatabase } from '../src/db/seed';

async function main() {
  const out = 'db/troya-inicial.db';
  if (existsSync(out)) rmSync(out);
  const db = openNodeDb(out);
  await migrate(db); await seedDatabase(db, example as unknown as SeedConfig); await ensurePlan(db, example.startDate);
  const rows = await db.all<{ sql: string }>("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type DESC, name");
  const v = await db.get<{ user_version: number }>('PRAGMA user_version');
  writeFileSync('db/schema.sql', `-- Generado por npm run db:initial. Versión del esquema: ${v!.user_version}\n${rows.map((r) => `${r.sql};`).join('\n\n')}\n`);
  const n = async (t: string) => (await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))!.n;
  console.log(`${out}: ${await n('exercises')} ejercicios, ${await n('foods')} alimentos, ${await n('routines')} rutinas, ${await n('plan_days')} días planificados`);
  await db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode = DELETE; VACUUM'); db.close();
}
void main();
