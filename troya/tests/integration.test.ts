import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { exportData, restoreData, validateBackup, wipeData, workoutsCsv } from '../src/db/backup';
import { achieveGoal, latestWeight, listGoals, metricSeries, saveMetric } from '../src/db/body';
import { loadCoachData } from '../src/db/coachData';
import { ensureMachine, getExercise, listExercises } from '../src/db/exercises';
import { importWorkouts, previewImport } from '../src/db/importer';
import { migrate, MIGRATIONS, schemaVersion } from '../src/db/migrations';
import { clearSteps, energyOn, importSteps, saveSteps, sessionsOn, stepsBetween, stepsOf } from '../src/db/activity';
import { openNodeDb } from '../src/db/nodeDb';
import { copyMeals, dayTotals, entriesOf, saveEntry, saveFood, searchFoods } from '../src/db/nutrition';
import { ensurePlan, getTemplate, movePlanDay, planBetween, saveTemplate, setPlanStatus } from '../src/db/plan';
import { addRoutineExercise, createRoutine, getRoutine, listRoutines, moveRoutineExercise, removeRoutineExercise, replaceRoutineExercise, saveRoutineSets } from '../src/db/routines';
import { seedDatabase } from '../src/db/seed';
import { loadSettings, saveSetting } from '../src/db/settings';
import { activeWorkout, addSet, decideAdvice, deleteWorkout, discardWorkout, exerciseHistory, finishWorkout, getWorkout, listWorkouts, pendingAdvice, saveSet, saveWorkoutExercise, setFacts, startWorkout, todaySession, workoutAdvice } from '../src/db/workouts';
import { answer, buildInsights, headline, SUGGESTED_QUESTIONS } from '../src/domain/coach';
import { parseHevyCsv } from '../src/domain/hevyCsv';
import { portion } from '../src/domain/nutrition';
import { config, freshDb, MON, train } from './helpers';

const A = 'rutina-pecho-espalda-a', LEGS = 'rutina-piernas-a';
const BENCH = 'press-banca-barra';

describe('datos iniciales', () => {
  test('4 rutinas con las series y repeticiones pedidas', async () => {
    const db = await freshDb(), rs = await listRoutines(db);
    expect(rs.map((r) => r.exercises.length)).toEqual([6, 7, 6, 8]);
    const sets = (id: string) => rs.find((r) => r.id === id)!.exercises.map((e) => `${e.exerciseId} ${e.sets.length}x${e.sets[0].repMin}-${e.sets[0].repMax}`);
    expect(sets(A)).toEqual(['press-banca-barra 3x6-8', 'jalon-pecho 3x8-12', 'press-inclinado-mancuernas 3x8-12', 'remo-sentado 3x8-12', 'pec-deck 2x10-15', 'face-pull 2x12-20']);
    expect(sets(LEGS)).toEqual(['hack-squat 3x8-12', 'curl-femoral-sentado 3x10-15', 'extension-cuadriceps 2x12-15', 'elevacion-lateral-mancuernas 3x12-20', 'press-hombro-mancuernas 2x8-10', 'curl-predicador-maquina 3x8-12', 'jm-press 3x10-15']);
    expect(rs[0].exercises[0].sets.map((s) => [s.kind, s.weight])).toEqual([['top', 60], ['backoff', 55], ['backoff', 55]]);
    expect((await getExercise(db, 'hack-squat'))).toMatchObject({ rirMin: 2, rirMax: 2 });
  });
  test('sembrar otra vez no duplica ni pisa cambios', async () => {
    const db = await freshDb(); await saveMetric(db, MON, 'peso', 77.4);
    const n = (await listExercises(db)).length; await saveSetting(db, 'catalogVersion', 0); await seedDatabase(db, config);
    expect((await listExercises(db)).length).toBe(n); expect(await latestWeight(db)).toBe(77.4); expect((await listWorkouts(db)).length).toBe(1);
  });
  test('todos los alimentos base citan su fila de USDA', async () => {
    const db = await freshDb(), f = await searchFoods(db, '', 1000);
    expect(f.length).toBeGreaterThan(100); expect(f.every((x) => x.source === 'usda' && x.sourceRef.length > 2)).toBe(true); expect((await searchFoods(db, 'platano'))[0].name).toBe('Plátano');
  });
});

describe('persistencia', () => {
  test('una sesión a medias sobrevive al cierre de la app y se retoma', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'troya-')), file = join(dir, 'troya.db');
    try {
      let db = await freshDb(file);
      const id = await startWorkout(db, MON, A);
      let w = (await getWorkout(db, id))!;
      await saveSet(db, { ...w.exercises[0].sets[0], weight: 62.5, reps: 7, rir: 1, completed: true });
      await saveWorkoutExercise(db, { ...w.exercises[0], notes: 'Agarre más ancho', discomfort: 1, discomfortNote: 'Hombro', technique: 'good' });
      db.close(); // cierre sin avisar, sin pulsar «terminar»
      db = openNodeDb(file); await migrate(db); await seedDatabase(db, config); await ensurePlan(db, MON);
      expect((await activeWorkout(db))?.id).toBe(id);
      w = (await getWorkout(db, id))!;
      expect(w.exercises[0].sets[0]).toMatchObject({ weight: 62.5, reps: 7, rir: 1, completed: true }); expect(w.exercises[0]).toMatchObject({ notes: 'Agarre más ancho', discomfort: 1 });
      await finishWorkout(db, id, { effort: 8, notes: 'ok' }); db.close();
      db = openNodeDb(file); expect((await listWorkouts(db))[0]).toMatchObject({ id, sets: 1, effort: 8 }); db.close();
    } finally { rmSync(dir, { recursive: true }); }
  });
  test('actualizar la app aplica migraciones nuevas, hace copia previa y conserva los datos', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8], rir: 2 } });
    const before = await exportData(db); const backup = jest.fn(async () => undefined);
    const next = [...MIGRATIONS, 'ALTER TABLE workouts ADD COLUMN mood INTEGER;'];
    expect(await migrate(db, { migrations: next, beforeUpgrade: backup })).toEqual({ from: MIGRATIONS.length, to: MIGRATIONS.length + 1 }); expect(backup).toHaveBeenCalledWith(MIGRATIONS.length);
    expect((await exportData(db)).tables.workout_sets).toEqual(before.tables.workout_sets);
  });
  test('una migración fallida no deja la base de datos a medias', async () => {
    const db = await freshDb();
    await expect(migrate(db, { migrations: [...MIGRATIONS, 'ALTER TABLE workouts ADD COLUMN mood INTEGER; SELECT * FROM no_existe;'] })).rejects.toThrow();
    expect(await schemaVersion(db)).toBe(MIGRATIONS.length); expect((await db.all<{ name: string }>('PRAGMA table_info(workouts)')).some((c) => c.name === 'mood')).toBe(false);
  });
  test('no abre datos de una versión posterior', async () => { const db = await freshDb(); await db.exec('PRAGMA user_version = 99'); await expect(migrate(db)).rejects.toThrow(/más reciente/); });
});

describe('sesiones', () => {
  test('comenzar dos veces devuelve la misma sesión', async () => {
    const db = await freshDb(); const [a, b] = await Promise.all([startWorkout(db, MON, A), startWorkout(db, MON, LEGS)]);
    expect(a).toBe(b); expect((await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM workouts WHERE status = 'active'"))!.n).toBe(1);
  });
  test('terminar dos veces no duplica sesión, plan ni propuestas', async () => {
    const db = await freshDb(); const id = await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8], rir: 2 } });
    const n = (await workoutAdvice(db, id)).length;
    await finishWorkout(db, id, { effort: 9, notes: 'otra vez' });
    expect((await listWorkouts(db)).filter((w) => w.source === 'app')).toHaveLength(1); expect((await workoutAdvice(db, id)).length).toBe(n); expect((await listWorkouts(db))[0].effort).toBe(7);
    expect((await planBetween(db, MON, MON)).map((p) => p.status)).toEqual(['done']);
  });
  test('sin series completadas no se guarda; descartar no deja rastro', async () => {
    const db = await freshDb(); const id = await startWorkout(db, MON, A);
    expect(await finishWorkout(db, id, { effort: null, notes: '' })).toEqual({ saved: false }); await discardWorkout(db, id);
    expect(await activeWorkout(db)).toBeNull(); expect((await planBetween(db, MON, MON))[0]).toMatchObject({ status: 'planned', workoutId: null });
  });
  test('añadir calentamiento lo pone el primero y no cuenta en el volumen', async () => {
    const db = await freshDb(); const id = await startWorkout(db, MON, A); let w = (await getWorkout(db, id))!;
    await addSet(db, w.exercises[0].id, 'warmup'); await addSet(db, w.exercises[0].id); w = (await getWorkout(db, id))!;
    expect(w.exercises[0].sets.map((s) => s.kind)).toEqual(['warmup', 'top', 'backoff', 'backoff', 'normal']); expect(w.exercises[0].sets.map((s) => s.position)).toEqual([1, 2, 3, 4, 5]);
    for (const s of w.exercises[0].sets.slice(0, 2)) await saveSet(db, { ...s, weight: 60, reps: 6, completed: true });
    await finishWorkout(db, id, { effort: null, notes: '' });
    expect((await listWorkouts(db))[0].sets).toBe(1);
  });
  test('valores imposibles se rechazan', async () => {
    const db = await freshDb(); const w = (await getWorkout(db, await startWorkout(db, MON, A)))!;
    await expect(saveSet(db, { ...w.exercises[0].sets[0], rir: 9 })).rejects.toThrow(); await expect(saveSet(db, { ...w.exercises[0].sets[0], weight: -5 })).rejects.toThrow();
  });
  test('entrenar otro día mueve la sesión y el descanso ocupa el hueco', async () => {
    const db = await freshDb(':memory:', MON); await train(db, '2026-01-07', A, { [BENCH]: { reps: [6] } });
    const p = await planBetween(db, MON, '2026-01-07');
    expect(p.find((x) => x.routineId === A)).toMatchObject({ date: '2026-01-07', status: 'done', movedFrom: MON }); expect(p.find((x) => x.kind === 'cardio')!.date).toBe(MON);
  });
  test('borrar una sesión la quita de estadísticas y reabre el día', async () => {
    const db = await freshDb(); const id = await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8] } }); await deleteWorkout(db, id);
    expect((await setFacts(db)).some((f) => f.workoutId === id)).toBe(false); expect((await planBetween(db, MON, MON))[0].status).toBe('planned');
    expect((await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM tombstones WHERE table_name = 'workouts'"))!.n).toBe(1);
  });
});

describe('progresión con datos guardados', () => {
  test('completar el rango propone subir; aceptar cambia la rutina y la siguiente sesión', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 7, 7], rir: 2 } });
    const [p, ...rest] = await pendingAdvice(db); expect(rest).toHaveLength(0); expect(p).toMatchObject({ kind: 'top', action: 'increase', from: 60, to: 62.5 });
    await decideAdvice(db, p.id, true); await decideAdvice(db, p.id, false); // la segunda decisión se ignora
    expect((await getRoutine(db, A))!.exercises[0].sets.map((s) => s.weight)).toEqual([62.5, 55, 55]);
    const w = (await getWorkout(db, await startWorkout(db, '2026-01-12', A)))!; expect(w.exercises[0].sets.map((s) => s.weight)).toEqual([62.5, 55, 55]);
  });
  test('rechazar deja el plan intacto', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8], rir: 2 } });
    for (const p of await pendingAdvice(db)) await decideAdvice(db, p.id, false);
    expect((await getRoutine(db, A))!.exercises[0].sets.map((s) => s.weight)).toEqual([60, 55, 55]); expect(await pendingAdvice(db)).toHaveLength(0);
  });
  test('un peso por determinar se fija con el primero que se usa', async () => {
    const db = await freshDb(); await train(db, MON, A, { 'pec-deck': { reps: [12, 11], rir: 2, weight: 45 } });
    expect((await getRoutine(db, A))!.exercises.find((e) => e.exerciseId === 'pec-deck')!.sets.map((s) => s.weight)).toEqual([45, 45]);
  });
  test('cada equipo tiene su propio historial', async () => {
    const db = await freshDb(); const m = await ensureMachine(db, BENCH, 'Banco del fondo'); expect(await ensureMachine(db, BENCH, 'banco del FONDO')).toBe(m);
    const id = await startWorkout(db, MON, A); const w = (await getWorkout(db, id))!;
    await saveWorkoutExercise(db, { ...w.exercises[0], machineId: m }); await saveSet(db, { ...w.exercises[0].sets[0], reps: 6, completed: true }); await finishWorkout(db, id, { effort: 7, notes: '' });
    expect(await exerciseHistory(db, BENCH, m)).toHaveLength(1); expect((await exerciseHistory(db, BENCH, null)).map((h) => h.date)).toEqual(['2025-12-29']);
  });
});

describe('rutinas', () => {
  test('crear, añadir, ordenar, editar, sustituir y quitar ejercicios', async () => {
    const db = await freshDb(); const id = await createRoutine(db, 'Brazos'); const s = { kind: 'normal' as const, repMin: 8, repMax: 12, weight: 20, rirMin: 1, rirMax: 2 };
    const a = await addRoutineExercise(db, id, 'curl-barra', 90, [s, s]), b = await addRoutineExercise(db, id, 'jm-press', 90, [s]);
    await moveRoutineExercise(db, id, b, -1); expect((await getRoutine(db, id))!.exercises.map((e) => e.id)).toEqual([b, a]);
    await saveRoutineSets(db, a, [{ ...s, repMin: 6, repMax: 10, weight: 25 }]); await replaceRoutineExercise(db, b, 'extension-triceps-polea');
    const r = (await getRoutine(db, id))!; expect(r.exercises[1].sets).toMatchObject([{ repMin: 6, repMax: 10, weight: 25 }]); expect(r.exercises[0]).toMatchObject({ exerciseId: 'extension-triceps-polea' }); expect(r.exercises[0].sets[0].weight).toBeNull();
    await removeRoutineExercise(db, a); expect((await getRoutine(db, id))!.exercises).toHaveLength(1);
  });
  test('quitar un ejercicio de la rutina no borra su historial', async () => {
    const db = await freshDb(); const w = await train(db, MON, A, { [BENCH]: { reps: [8] } }); await removeRoutineExercise(db, (await getRoutine(db, A))!.exercises[0].id);
    expect((await getWorkout(db, w))!.exercises[0].exerciseId).toBe(BENCH);
  });
});

describe('calendario', () => {
  test('genera 4 semanas una sola vez', async () => {
    const db = await freshDb(); await ensurePlan(db, MON); expect((await planBetween(db, '2026-01-01', '2026-12-31')).length).toBe(28);
    await ensurePlan(db, '2026-01-12'); expect((await planBetween(db, '2026-01-01', '2026-12-31')).length).toBe(35);
  });
  test('mover intercambia con el descanso; omitir y sesión perdida', async () => {
    const db = await freshDb(); const mon = (await planBetween(db, MON, MON))[0]; await movePlanDay(db, mon.id, '2026-01-07');
    expect((await planBetween(db, MON, MON)).map((p) => p.kind)).toEqual(['cardio']); expect((await planBetween(db, '2026-01-07', '2026-01-07')).map((p) => p.routineId)).toEqual([A]);
    expect(await todaySession(db, '2026-01-08')).toMatchObject({ when: 'today', plan: { routineId: 'rutina-pecho-espalda-b' } });
    expect(await todaySession(db, '2026-01-10')).toMatchObject({ when: 'missed', slot: '2026-01-10', plan: { routineId: LEGS } });
    for (const p of await planBetween(db, MON, '2026-01-10')) if (p.kind === 'routine') await setPlanStatus(db, p.id, 'skipped');
    expect(await todaySession(db, '2026-01-10')).toMatchObject({ when: 'next', plan: { date: '2026-01-12' } });
  });
  test('cambiar la semana tipo respeta lo movido a mano', async () => {
    const db = await freshDb(); const p = (await planBetween(db, '2026-01-12', '2026-01-12'))[0]; await movePlanDay(db, p.id, '2026-01-14');
    const t = await getTemplate(db); await saveTemplate(db, t.map((d) => (d.id === 6 ? { ...d, kind: 'routine' as const, routineId: LEGS, title: 'Piernas' } : d)), MON);
    expect((await planBetween(db, '2026-01-10', '2026-01-10'))[0].routineId).toBe(LEGS); expect((await planBetween(db, '2026-01-14', '2026-01-14')).map((x) => x.routineId)).toEqual([A]); expect((await planBetween(db, '2026-01-12', '2026-01-12')).map((x) => x.kind)).toEqual(['cardio']);
  });
});

describe('importación de Hevy', () => {
  const csv = `title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe
Torso,"29 Dec 2025, 18:00","29 Dec 2025, 19:00",,Bench Press (Barbell),,,0,normal,60,8,,,
Torso,"29 Dec 2025, 18:00","29 Dec 2025, 19:00",,Bench Press (Barbell),,,1,normal,60,7,,,9
Torso,"29 Dec 2025, 18:00","29 Dec 2025, 19:00",,Máquina rara del gimnasio,,,0,normal,33,10,,,
Pierna,"30 Dec 2025, 18:00","30 Dec 2025, 19:00",,Hack Squat (Machine),,,0,normal,70,10,,,
Cardio,"31 Dec 2025, 18:00","31 Dec 2025, 18:30",,Running,,,0,normal,,,5,1800,`;
  test('importa una vez, sustituye el registro parcial y crea lo desconocido sin adivinar músculos', async () => {
    const db = await freshDb(), { workouts } = parseHevyCsv(csv);
    expect(await previewImport(db, workouts)).toMatchObject({ total: 3, fresh: 3, duplicates: 0, replacesSeed: 1, unmatched: ['Máquina rara del gimnasio', 'Running'] });
    expect(await importWorkouts(db, workouts, 'hevy_csv')).toMatchObject({ imported: 3, skipped: 0 }); expect(await importWorkouts(db, workouts, 'hevy_csv')).toMatchObject({ imported: 0, skipped: 3 });
    const ws = await listWorkouts(db); expect(ws).toHaveLength(3); expect(ws.filter((w) => w.date === '2025-12-29')).toHaveLength(1);
    const x = (await listExercises(db)).find((e) => e.name === 'Máquina rara del gimnasio')!; expect(x).toMatchObject({ primary: [], equipment: 'maquina', isCustom: true });
    expect((await exerciseHistory(db, BENCH, null))[0].sets).toMatchObject([{ weight: 60, reps: 8, rir: null }, { weight: 60, reps: 7, rir: 1 }]);
  });
  test('respeta la equivalencia elegida por el usuario', async () => {
    const db = await freshDb(); await importWorkouts(db, parseHevyCsv(csv).workouts, 'hevy_csv', { 'Máquina rara del gimnasio': 'remo-maquina' }); expect(await exerciseHistory(db, 'remo-maquina', null)).toHaveLength(1);
  });
});

describe('cuerpo y nutrición', () => {
  test('una medición por día; cerrar un objetivo activa el siguiente', async () => {
    const db = await freshDb(); await saveMetric(db, MON, 'peso', 77); await saveMetric(db, MON, 'peso', 76.8); expect((await metricSeries(db, 'peso')).filter((m) => m.date === MON)).toEqual([{ date: MON, value: 76.8 }]);
    const [g] = await listGoals(db); await achieveGoal(db, g.id, MON); expect((await listGoals(db))[0]).toMatchObject({ status: 'achieved', achievedAt: MON });
  });
  test('editar un alimento no altera lo ya comido', async () => {
    const db = await freshDb(); const f = { name: 'Mi pan', brand: '', kcal: 250, protein: 10, fat: 2, carbs: 45, servingG: 50, source: 'user' as const, sourceRef: '', barcode: '123' };
    const id = await saveFood(db, f); await saveEntry(db, { date: MON, meal: 'cena', foodId: id, name: f.name, grams: 100, ...portion(f, 100) }); expect(await saveFood(db, { ...f, kcal: 300 })).toBe(id);
    expect((await entriesOf(db, MON))[0].kcal).toBe(250); await copyMeals(db, MON, '2026-01-06'); expect((await dayTotals(db, MON, '2026-01-06')).map((d) => d.total.kcal)).toEqual([250, 250]);
  });
});

describe('copias de seguridad', () => {
  test('exportar, borrar todo y restaurar devuelve exactamente lo mismo', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8], rir: 2 } }); await saveMetric(db, MON, 'cintura', 89);
    const data = JSON.parse(JSON.stringify(await exportData(db))); await wipeData(db); expect((await listWorkouts(db)).length).toBe(0);
    const other = openNodeDb(); await migrate(other); await restoreData(other, data); expect((await exportData(other)).tables).toEqual(data.tables);
    expect(await other.all('PRAGMA foreign_key_check')).toEqual([]);
  });
  test('una copia dañada no borra lo que hay', async () => {
    const db = await freshDb(); const n = (await exportData(db)).tables.workout_sets.length; const bad = await exportData(db); bad.tables.workout_sets = [{ id: 'x', workout_exercise_id: 'no-existe', position: 1 }];
    await expect(restoreData(db, bad)).rejects.toThrow(); expect((await exportData(db)).tables.workout_sets.length).toBe(n);
    expect(() => validateBackup({ app: 'otra' })).toThrow(/TROYA/); expect(() => validateBackup({ ...bad, schema: 99 })).toThrow(/más reciente/);
  });
  test('CSV del historial', async () => { const db = await freshDb(); const t = await workoutsCsv(db); expect(t.split('\n')[0]).toMatch(/^fecha,sesion/); expect(t.trim().split('\n')).toHaveLength(4); });
});

describe('El Entrenador', () => {
  test('responde con datos registrados a todas las preguntas sugeridas', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 7, 7], rir: 2 }, 'jalon-pecho': { reps: [12, 12, 12], rir: 2 } });
    await train(db, '2026-01-12', A, { [BENCH]: { reps: [8, 8, 8], rir: 2 }, 'jalon-pecho': { reps: [12, 12, 12], rir: 2 } });
    const d = await loadCoachData(db, '2026-01-12');
    expect(SUGGESTED_QUESTIONS.map((q) => answer(q, d).intent)).toEqual(['weight', 'progress', 'strength', 'neglected', 'sets', 'deload', 'goal', 'improve', 'nutrition', 'energy']);
    expect(answer('¿Cuántas series he hecho esta semana?', d).text).toMatch(/6 series de trabajo, 6 útiles, en 1 sesión/); expect(answer('¿He progresado esta semana?', d).text).toMatch(/^Sí/);
    expect(answer('¿Cómo va mi press banca?', d).points[0]).toMatch(/Press banca/); expect(answer('¿Capital de Francia?', d).intent).toBe('unknown');
    expect(buildInsights(d).find((i) => i.id === `reps-${BENCH}`)!.title).toBe('Press banca: 2 repeticiones más'); expect(headline(d).tone).toBe('good');
  });
  test('sin datos lo dice; no rellena huecos', async () => {
    const db = await freshDb(); await db.run('DELETE FROM workouts'); await db.run('DELETE FROM body_metrics'); const d = await loadCoachData(db, MON);
    expect(answer('¿Cómo voy de proteína?', d).text).toMatch(/No hay comidas registradas/); expect(answer('¿Estoy perdiendo fuerza?', d).text).toMatch(/al menos 3 sesiones/); expect(answer('¿Cómo voy respecto a mi objetivo?', d).text).toMatch(/Aún no hay mediciones/);
    expect(headline(d).tone).toBe('info'); expect((await loadSettings(db)).targets.kcal).toBe(2100);
  });
  test('avisa de piernas olvidadas y de cintura al alza sin alarmar', async () => {
    const db = await freshDb(); await train(db, MON, LEGS, { 'hack-squat': { reps: [10, 10, 10], weight: 60 } }); for (const [d, v] of [['2026-01-06', 90], ['2026-01-13', 90.6], ['2026-01-20', 91.5]] as const) await saveMetric(db, d, 'cintura', v);
    const ids = buildInsights(await loadCoachData(db, '2026-01-20')); expect(ids.find((i) => i.id === 'legs')!.title).toMatch(/15 días sin entrenar piernas/); expect(ids.find((i) => i.id === 'waist-up')!.body).toMatch(/en ayunas y en el mismo punto/);
  });
});

describe('pasos y gasto', () => {
  test('pasar de la 1.0 a la 1.1 conserva todo y añade los pasos', async () => {
    const db = openNodeDb(); await migrate(db, { migrations: MIGRATIONS.slice(0, 1) }); await db.run("INSERT INTO body_metrics (id, date, metric, value) VALUES ('m1', ?, 'peso', 70)", [MON]);
    await db.run("INSERT INTO workouts (id, title, status, date, source) VALUES ('w1', 'Sesión', 'completed', ?, 'app')", [MON]);
    const backup = jest.fn(async () => undefined);
    expect(await migrate(db, { beforeUpgrade: backup })).toEqual({ from: 1, to: MIGRATIONS.length }); expect(backup).toHaveBeenCalledWith(1);
    expect(await latestWeight(db)).toBe(70); expect(await db.get("SELECT id FROM workouts WHERE id = 'w1'")).toBeTruthy();
    await saveSteps(db, MON, 5000, 'manual'); expect((await stepsOf(db, MON))?.steps).toBe(5000);
  });
  test('leer Health Connect otra vez actualiza el día sin duplicar, y un día vacío no borra lo apuntado', async () => {
    const db = await freshDb(); await saveSteps(db, '2026-01-04', 3000, 'manual');
    expect(await importSteps(db, [{ date: '2026-01-04', steps: 0 }, { date: MON, steps: 4200 }])).toBe(true);
    expect(await importSteps(db, [{ date: MON, steps: 4200 }])).toBe(false);
    expect(await importSteps(db, [{ date: MON, steps: 6100 }])).toBe(true);
    expect(await stepsBetween(db, '2026-01-01', MON)).toEqual([{ date: '2026-01-04', steps: 3000, source: 'manual' }, { date: MON, steps: 6100, source: 'health' }]);
    await saveSteps(db, MON, Number.NaN, 'manual'); await saveSteps(db, MON, -5, 'manual'); expect((await stepsOf(db, MON))?.steps).toBe(6100);
    await clearSteps(db, MON); expect(await stepsOf(db, MON)).toBeFalsy();
  });
  test('un entrenamiento cuenta en el gasto; la comida solo cambia si se activa', async () => {
    const db = await freshDb(); await saveMetric(db, MON, 'peso', 70); const id = await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8] } });
    await db.run("UPDATE workouts SET started_at = '2026-01-05T17:00:00.000Z', ended_at = '2026-01-05T17:15:00.000Z' WHERE id = ?", [id]);
    expect(await sessionsOn(db, MON)).toEqual([{ minutes: 15, sets: 3, effort: 7 }]);
    const off = await energyOn(db, MON, await loadSettings(db)); expect(off.energy!.training).toBe(40); expect(off.extra).toBe(0);
    await saveSteps(db, MON, 10000, 'health'); await saveSetting(db, 'energy', { eatBack: true });
    const on = await energyOn(db, MON, await loadSettings(db)); expect(on.extra).toBeGreaterThan(100); expect(on.extra).toBeLessThan((on.energy!.training + on.energy!.walking) * 0.55);
    const a = answer('¿Cuántas calorías he gastado hoy?', await loadCoachData(db, MON)); expect(a.intent).toBe('energy'); expect(a.points.join(' ')).toMatch(/10\.000/);
    expect((await energyOn(db, '2026-01-06', await loadSettings(db))).sessions).toBe(0);
  });
  test('los pasos van en la copia de seguridad, y una copia de la 1.0 se puede restaurar', async () => {
    const db = await freshDb(); await saveSteps(db, MON, 7000, 'health'); const data = await exportData(db); expect(data.tables.daily_activity).toHaveLength(1);
    const old = { ...data, schema: 1, tables: { ...data.tables } }; delete old.tables.daily_activity;
    await restoreData(db, old); expect(await stepsOf(db, MON)).toBeFalsy(); await restoreData(db, data); expect((await stepsOf(db, MON))?.steps).toBe(7000);
  });
});
