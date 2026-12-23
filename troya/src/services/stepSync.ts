import { importSteps, stepsBetween } from '../db/activity';
import type { Db } from '../db/types';
import { addDays } from '../domain/dates';
import { readDailySteps } from './healthConnect';

let running: Promise<boolean> | null = null;
/** Trae los pasos de los últimos días. La primera vez, el mes que Health Connect deja leer. Devuelve si hay cambios. */
export function syncSteps(db: Db, today: string): Promise<boolean> {
  return (running ??= (async () => {
    const known = (await stepsBetween(db, addDays(today, -28), today)).some((d) => d.source === 'health');
    return importSteps(db, await readDailySteps(addDays(today, known ? -7 : -28)));
  })().finally(() => { running = null; }));
}
