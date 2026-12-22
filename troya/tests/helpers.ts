import type { SeedConfig } from '../src/config';
import example from '../config/perfil.example.json';
import { migrate } from '../src/db/migrations';
import { openNodeDb } from '../src/db/nodeDb';
import { ensurePlan } from '../src/db/plan';
import { seedDatabase } from '../src/db/seed';
import { getWorkout, saveSet, startWorkout, finishWorkout } from '../src/db/workouts';
import type { Db } from '../src/db/types';

export const config = example as unknown as SeedConfig;
/** Lunes. */
export const MON = '2026-01-05';
export async function freshDb(path = ':memory:', today = MON) {
  const db = openNodeDb(path);
  await migrate(db); await seedDatabase(db, config); await ensurePlan(db, today);
  return db;
}
/** Entrena una rutina: `plan` da las repeticiones y el RIR por ejercicio; los no indicados quedan sin completar. */
export async function train(db: Db, day: string, routineId: string, plan: Record<string, { reps: number[]; rir?: number; weight?: number }>, effort = 7) {
  const id = await startWorkout(db, day, routineId);
  const w = (await getWorkout(db, id))!;
  for (const e of w.exercises) {
    const p = plan[e.exerciseId]; if (!p) continue;
    for (let i = 0; i < p.reps.length; i++) await saveSet(db, { ...e.sets[i], reps: p.reps[i], rir: p.rir ?? null, weight: p.weight ?? e.sets[i].weight, completed: true });
  }
  await finishWorkout(db, id, { effort, notes: '' });
  return id;
}
