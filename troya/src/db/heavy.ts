import { heavySession, sameSets, weeksInARow, deloadSignal, type DeloadSignal } from '../domain/heavy';
import { isStalled, type FatigueSignal } from '../domain/progression';
import { isWorking } from '../domain/stats';
import type { DoneSet, Exercise, PlanSet, SetFact } from '../domain/types';
import { activeDeload, lastDeloadEnd, type Deload } from './deloads';
import { exerciseMap } from './exercises';
import { insertSet, listRoutines, type Routine } from './routines';
import { loadSettings, saveSetting } from './settings';
import type { Db } from './types';
import { undoable } from './undo';
import { currentFatigue, setFacts } from './workouts';

export interface HeavyChange { id: string; exercise: Exercise; before: PlanSet[]; after: PlanSet[] }
export interface HeavyPreview { routines: { routine: Routine; changes: HeavyChange[] }[]; changed: number }
const plain = ({ kind, repMin, repMax, weight, rirMin, rirMax }: PlanSet): PlanSet => ({ kind, repMin, repMax, weight, rirMin, rirMax });

/** Qué cambiaría en cada rutina, sin guardar nada. */
export async function previewHeavy(db: Db): Promise<HeavyPreview> {
  const exs = await exerciseMap(db);
  const routines = (await listRoutines(db)).map((routine) => {
    const slots = routine.exercises.map((e) => ({ id: e.id, exerciseId: e.exerciseId, sets: e.sets.map(plain) })), next = heavySession(slots, exs);
    return { routine, changes: slots.map((s, i) => ({ id: s.id, exercise: exs.get(s.exerciseId)!, before: s.sets, after: next[i].sets })) };
  });
  return { routines, changed: routines.flatMap((r) => r.changes).filter((c) => !sameSets(c.before, c.after)).length };
}
async function replaceSets(db: Db, id: string, sets: PlanSet[]) {
  await db.run('DELETE FROM routine_sets WHERE routine_exercise_id = ?', [id]);
  for (let i = 0; i < sets.length; i++) await insertSet(db, id, i + 1, sets[i]);
  await db.run("UPDATE recommendations SET status = 'expired' WHERE routine_exercise_id = ? AND status = 'pending'", [id]);
}
/** Aplica el plan a todas las rutinas en un solo cambio que se puede deshacer, y guarda el anterior por si se quiere volver. */
export const applyHeavy = (db: Db, today: string) => undoable(db, 'Plan Heavy activado', async (db) => {
  const p = await previewHeavy(db), all = p.routines.flatMap((r) => r.changes), { heavy } = await loadSettings(db);
  for (const c of all) if (!sameSets(c.before, c.after)) await replaceSets(db, c.id, c.after);
  await saveSetting(db, 'heavy', { ...heavy, on: true, since: today, previous: heavy.on && heavy.previous ? heavy.previous : all.map((c) => ({ id: c.id, sets: c.before })) });
});
/** Recupera las series de antes conservando el peso al que se haya llegado. */
export const revertHeavy = (db: Db) => undoable(db, 'Vuelta al plan anterior', async (db) => {
  const { heavy } = await loadSettings(db), now = new Map((await listRoutines(db, true)).flatMap((r) => r.exercises).map((e) => [e.id, e.sets]));
  for (const s of heavy.previous ?? []) {
    const cur = now.get(s.id); if (!cur) continue;
    const top = cur.find((x) => isWorking(x.kind)), old = s.sets.find((x) => isWorking(x.kind)), gain = top?.weight != null && old?.weight != null ? top.weight - old.weight : 0;
    await replaceSets(db, s.id, s.sets.map((x) => ({ ...x, weight: x.weight == null ? (isWorking(x.kind) ? top?.weight ?? null : null) : isWorking(x.kind) ? Math.max(0, x.weight + gain) : x.weight })));
  }
  await saveSetting(db, 'heavy', { ...heavy, on: false, since: null, previous: null });
});

/** Ejercicios de la rutina que llevan cuatro sesiones sin avanzar desde la última descarga. */
export function stalledLifts(facts: SetFact[], since: string | null): string[] {
  const by = new Map<string, Map<string, DoneSet[]>>(), names = new Map<string, string>();
  for (const f of facts) {
    if (!f.slot || f.deload || !f.compound || !isWorking(f.kind) || f.kind === 'drop' || (since && f.date <= since)) continue;
    const k = `${f.slot}|${f.machineId ?? ''}`, s = by.get(k) ?? new Map<string, DoneSet[]>(); by.set(k, s); names.set(k, f.exerciseName);
    // Solo la primera carga de la sesión: la back-off va aparte.
    const l = s.get(f.workoutId); if (!l) s.set(f.workoutId, [f]); else if (l[0].weight === f.weight && l[0].kind === f.kind) l.push(f);
  }
  return [...new Set([...by].filter(([, s]) => isStalled([...s.values()].reverse())).map(([k]) => names.get(k)!))];
}
export interface DeloadState { active: Deload | null; signal: DeloadSignal }
export async function deloadState(db: Db, today: string, known: { facts?: SetFact[]; fatigue?: FatigueSignal } = {}): Promise<DeloadState> {
  const active = await activeDeload(db, today), since = await lastDeloadEnd(db, today), { heavy } = await loadSettings(db);
  const facts = known.facts ?? (await setFacts(db)), dates = facts.filter((f) => !f.deload).map((f) => f.date);
  const signal = deloadSignal({ weeks: weeksInARow(dates, today, since), every: heavy.deloadWeeks, fatigue: known.fatigue ?? (await currentFatigue(db, today)), stalled: stalledLifts(facts, since) });
  return { active, signal: active ? { ...signal, level: 'none' } : signal };
}
