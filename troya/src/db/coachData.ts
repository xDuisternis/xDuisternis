import { weekStatus } from '../domain/adherence';
import type { CoachData } from '../domain/coach';
import { addDays, weekDates } from '../domain/dates';
import { bmr, calorieAdvice } from '../domain/nutrition';
import { personalRecords } from '../domain/stats';
import { energyOn } from './activity';
import { listGoals, metricSeries } from './body';
import { exerciseMap } from './exercises';
import { dayTotals } from './nutrition';
import { planBetween } from './plan';
import { getRoutine } from './routines';
import { loadSettings } from './settings';
import type { Db } from './types';
import { deloadState } from './heavy';
import { adviceFor, currentFatigue, progressionContext, setFacts, todaySession } from './workouts';

/** Reúne los datos reales que usan la portada, las estadísticas y El Entrenador. */
export async function loadCoachData(db: Db, today: string): Promise<CoachData> {
  const settings = await loadSettings(db);
  const facts = await setFacts(db);
  const workouts = await db.all<CoachData['workouts'][number]>("SELECT id, date, title, effort FROM workouts WHERE status = 'completed' ORDER BY date");
  const exercises = await exerciseMap(db);
  const weights = await metricSeries(db, 'peso'), waists = await metricSeries(db, 'cintura');
  const nutrition = await dayTotals(db, addDays(today, -30), today);
  const week = weekDates(today);
  const fatigue = await currentFatigue(db, today);
  const session = await todaySession(db, today);
  const routine = session.plan?.routineId ? await getRoutine(db, session.plan.routineId) : null;
  const ctx = await progressionContext(db, today, fatigue), deload = await deloadState(db, today, { facts, fatigue });
  const next = routine ? { title: routine.name, date: session.plan!.date < today ? null : session.plan!.date, exercises: [] as NonNullable<CoachData['next']>['exercises'] } : null;
  for (const re of routine?.exercises ?? []) next!.exercises.push({ exerciseId: re.exerciseId, name: exercises.get(re.exerciseId)?.name ?? '', advice: await adviceFor(db, re, today, ctx) });
  const w = weights[weights.length - 1]?.value;
  const p = settings.profile;
  const floor = w ? bmr({ sex: p.sex, age: p.age, heightCm: p.heightCm, weightKg: w }) : 1500;
  return {
    today, facts, workouts, exercises, weights, waists, goals: await listGoals(db), rate: settings.lossRate, nutrition, target: settings.targets,
    week: weekStatus(today, await planBetween(db, week[0], week[6]), workouts.map((x) => x.date), settings.weekTarget), records: personalRecords(facts), next, fatigue, heavy: settings.heavy.on, deload, energy: await energyOn(db, today, settings),
    calories: calorieAdvice(weights, today, settings.lossRate[0], settings.lossRate[1], nutrition.filter((n) => n.date >= addDays(today, -21) && n.total.kcal > 0).length, settings.targets.kcal, floor),
  };
}
