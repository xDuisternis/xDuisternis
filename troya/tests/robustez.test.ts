import { exportData, metricsCsv, restoreData, validateBackup, wipeData, workoutsCsv } from '../src/db/backup';
import { deleteMetric, allMetrics, metricSeries, saveMetric } from '../src/db/body';
import { activeDeload, endDeload, startDeload } from '../src/db/deloads';
import { getExercise } from '../src/db/exercises';
import { applyHeavy, deloadState, previewHeavy, revertHeavy, stalledLifts } from '../src/db/heavy';
import { importMetrics, importTroyaWorkouts, previewTroyaWorkouts } from '../src/db/importer';
import { migrate, MIGRATIONS } from '../src/db/migrations';
import { openNodeDb } from '../src/db/nodeDb';
import { planBetween } from '../src/db/plan';
import { getRoutine, listRoutines, removeRoutineExercise } from '../src/db/routines';
import { loadSettings } from '../src/db/settings';
import type { Db } from '../src/db/types';
import { lastUndo, undoable, undoLast, undoSteps, UNDO_LIMIT } from '../src/db/undo';
import { activeWorkout, addWarmups, bestsBefore, currentFatigue, decideAdvice, deleteSet, deleteWorkout, discardWorkout, editClosedWorkout, exerciseHistory, finishWorkout, getWorkout, listWorkouts, pendingAdvice, removeWorkoutExercise, saveSet, setFacts, startWorkout, swapWorkoutExercise } from '../src/db/workouts';
import { parseTroyaCsv, isTroyaCsv } from '../src/domain/troyaCsv';
import { freshDb, MON, train } from './helpers';

const A = 'rutina-pecho-espalda-a', B = 'rutina-pecho-espalda-b', LEGS = 'rutina-piernas-a', BENCH = 'press-banca-barra';
/** Contenido completo sin las marcas de sincronización, que cambian con cada escritura. */
const snap = async (db: Db) => { const { tables } = await exportData(db); return Object.fromEntries(Object.entries(tables).map(([t, rows]) => [t, rows.map(({ updated_at: _, ...r }) => r).sort((a, b) => String(a.id).localeCompare(String(b.id)))])); };

describe('escrituras en cola', () => {
  test('una serie guardada mientras otra operación falla no se pierde', async () => {
    const db = await freshDb(), w = (await getWorkout(db, await startWorkout(db, MON, A)))!, s = w.exercises[0].sets[0];
    const failing = db.tx(async (db) => { await db.run("UPDATE workouts SET title = 'x'"); await new Promise((r) => setTimeout(r, 20)); throw new Error('fallo'); });
    const save = saveSet(db, { ...s, reps: 7, completed: true });
    await expect(failing).rejects.toThrow('fallo'); await save;
    expect((await getWorkout(db, w.id))!.exercises[0].sets[0]).toMatchObject({ reps: 7, completed: true }); expect((await getWorkout(db, w.id))!.title).not.toBe('x');
  });
  test('una transacción interior que falla solo deshace su parte', async () => {
    const db = await freshDb();
    await db.tx(async (db) => { await saveMetric(db, '2026-01-06', 'peso', 71); await db.tx(async (db) => { await saveMetric(db, '2026-01-07', 'peso', 72); throw new Error('no'); }).catch(() => undefined); });
    expect((await metricSeries(db, 'peso')).map((m) => m.date).filter((d) => d > MON)).toEqual(['2026-01-06']);
  });
});

describe('deshacer', () => {
  test('cada cambio importante vuelve exactamente a como estaba', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8], rir: 2 }, 'jalon-pecho': { reps: [12, 12, 12], rir: 2 } });
    const done = (await listWorkouts(db)).find((w) => w.source === 'app')!, adv = await pendingAdvice(db), routine = (await getRoutine(db, A))!;
    await saveMetric(db, MON, 'cintura', 90); const metric = (await allMetrics(db)).find((m) => m.metric === 'cintura')!;
    const changes: [string, () => Promise<unknown>][] = [
      ['borrar sesión', () => deleteWorkout(db, done.id)], ['aceptar propuesta', () => decideAdvice(db, adv[0].id, true)], ['rechazar', () => decideAdvice(db, adv[0].id, false)],
      ['quitar ejercicio de la rutina', () => removeRoutineExercise(db, routine.exercises[0].id)], ['borrar medida', () => deleteMetric(db, metric.id)], ['corregir medida', () => saveMetric(db, MON, 'cintura', 88)],
      ['plan heavy', () => applyHeavy(db, MON)], ['descarga', () => startDeload(db, MON, 'prueba')],
    ];
    for (const [name, change] of changes) { const before = await snap(db); await change(); const after = await snap(db); expect([name, after]).not.toEqual([name, before]); expect(await undoLast(db)).toBeTruthy(); expect([name, await snap(db)]).toEqual([name, before]); }
    expect(await db.all('PRAGMA foreign_key_check')).toEqual([]);
  });
  test('en plena sesión: completar, borrar serie, quitar ejercicio, cambiarlo y descartar', async () => {
    const db = await freshDb(), id = await startWorkout(db, MON, A), w = (await getWorkout(db, id))!, [bench, pull] = w.exercises;
    await saveSet(db, { ...bench.sets[0], reps: 7, rir: 1, completed: true }, 'Serie completada');
    const other = (await getExercise(db, 'press-pecho-maquina'))!;
    for (const change of [() => deleteSet(db, bench.sets[1].id), () => removeWorkoutExercise(db, pull.id), () => swapWorkoutExercise(db, bench.id, other), () => addWarmups(db, bench.id, 60, 2.5), () => discardWorkout(db, id)]) {
      const before = await snap(db); await change(); await undoLast(db); expect(await snap(db)).toEqual(before);
    }
    expect((await lastUndo(db))!.label).toBe('Serie completada'); await undoLast(db);
    expect((await getWorkout(db, id))!.exercises[0].sets[0]).toMatchObject({ completed: false, reps: null }); expect((await activeWorkout(db))!.id).toBe(id);
  });
  test('deshacer «Entrenamiento guardado» reabre la sesión con todo lo que tenía', async () => {
    const db = await freshDb(), id = await startWorkout(db, MON, A), w = (await getWorkout(db, id))!;
    await saveSet(db, { ...w.exercises[0].sets[0], reps: 8, rir: 2, completed: true }); const before = await snap(db);
    await finishWorkout(db, id, { effort: 8, notes: 'x' }); expect(await pendingAdvice(db)).not.toHaveLength(0);
    await undoLast(db); expect(await snap(db)).toEqual(before); expect((await finishWorkout(db, id, { effort: 8, notes: 'x' })).saved).toBe(true);
  });
  test('varios seguidos, del último al primero, con límite; lo que falla no deja paso', async () => {
    const db = await freshDb(); for (let i = 0; i < UNDO_LIMIT + 5; i++) await saveMetric(db, MON, 'cintura', 80 + i / 10);
    expect(await undoSteps(db)).toHaveLength(UNDO_LIMIT); await undoLast(db); await undoLast(db); expect((await metricSeries(db, 'cintura')).find((m) => m.date === MON)!.value).toBeCloseTo(80 + (UNDO_LIMIT + 2) / 10, 5);
    const n = (await undoSteps(db)).length; await expect(undoable(db, 'mal', async (db) => { await saveMetric(db, MON, 'cintura', 50); throw new Error('no'); })).rejects.toThrow(); expect(await undoSteps(db)).toHaveLength(n);
    expect(await undoLast(db, 999999)).toBeNull(); await saveSet(db, { ...(await getWorkout(db, await startWorkout(db, MON, A)))!.exercises[0].sets[0], reps: 5 }); expect(await undoSteps(db)).toHaveLength(n);
  });
});

describe('sesión en curso', () => {
  test('cambiar de ejercicio con series hechas no las cambia de nombre', async () => {
    const db = await freshDb(), id = await startWorkout(db, MON, A), w = (await getWorkout(db, id))!;
    await saveSet(db, { ...w.exercises[0].sets[0], reps: 7, rir: 1, completed: true });
    const next = await swapWorkoutExercise(db, w.exercises[0].id, (await getExercise(db, 'press-pecho-maquina'))!), after = (await getWorkout(db, id))!;
    expect(after.exercises.slice(0, 3).map((e) => [e.exerciseId, e.sets.length])).toEqual([[BENCH, 1], ['press-pecho-maquina', 2], ['jalon-pecho', 3]]); expect(after.exercises[1].id).toBe(next);
    expect(after.exercises[0].sets[0]).toMatchObject({ weight: 60, reps: 7 }); expect(after.exercises[1].sets.every((s) => s.weight == null)).toBe(true); expect(after.exercises.map((e) => e.position)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  test('la aproximación va delante y no duplica al pulsarla dos veces', async () => {
    const db = await freshDb(), id = await startWorkout(db, MON, A), we = (await getWorkout(db, id))!.exercises[0].id;
    await addWarmups(db, we, 60, 2.5); await addWarmups(db, we, 60, 2.5);
    expect((await getWorkout(db, id))!.exercises[0].sets.map((s) => [s.kind, s.weight])).toEqual([['warmup', 30], ['warmup', 42.5], ['warmup', 50], ['top', 60], ['backoff', 55], ['backoff', 55]]);
  });
  test('corregir una sesión cerrada rehace la propuesta de la próxima', async () => {
    const db = await freshDb(), id = await train(db, MON, A, { [BENCH]: { reps: [8, 7, 7], rir: 2 } }); expect((await pendingAdvice(db)).map((a) => a.action)).toEqual(['increase']);
    const s = (await getWorkout(db, id))!.exercises[0].sets[0]; await editClosedWorkout(db, id, 'Serie corregida', (db) => saveSet(db, { ...s, reps: 6 }));
    expect(await pendingAdvice(db)).toHaveLength(0); expect((await getWorkout(db, id))!.exercises[0].sets[0].reps).toBe(6); await undoLast(db); expect((await pendingAdvice(db)).map((a) => a.action)).toEqual(['increase']);
  });
});

describe('cada hueco de la rutina por separado', () => {
  test('banco pesado el lunes y ligero el jueves, tres semanas iguales: no hay fatiga', async () => {
    const db = await freshDb();
    for (let w = 0; w < 3; w++) { const d = (n: number) => `2026-01-${String(5 + w * 7 + n).padStart(2, '0')}`; await train(db, d(0), A, { [BENCH]: { reps: [8, 7, 7], rir: 1, weight: 60 } }); await train(db, d(3), B, { [BENCH]: { reps: [10, 9, 8], rir: 1, weight: 50 } }); }
    expect(await currentFatigue(db, '2026-01-22')).toEqual({ fatigued: false, reasons: [] });
    const slot = (await getRoutine(db, A))!.exercises[0].id; expect((await exerciseHistory(db, BENCH, null, { slot })).every((h) => h.sets[0].weight === 60)).toBe(true);
  });
  test('los récords se miden contra todo lo anterior del mismo equipo', async () => {
    const db = await freshDb(), id = await train(db, MON, A, { [BENCH]: { reps: [8, 7, 7], weight: 60 } }); const b = await bestsBefore(db, BENCH, null, 'otra');
    expect(b.weight).toBeGreaterThanOrEqual(60); expect(b.repsAt.get(60)).toBe(8); expect((await bestsBefore(db, BENCH, null, id)).sets).toBeLessThan(b.sets);
  });
  test('en dominadas la carga incluye el peso de ese día', async () => {
    const db = await freshDb(); await db.run("DELETE FROM body_metrics"); await saveMetric(db, '2026-01-01', 'peso', 70); await saveMetric(db, '2026-01-06', 'peso', 68);
    const id = await startWorkout(db, MON, A), w = (await getWorkout(db, id))!; const we = await swapWorkoutExercise(db, w.exercises[1].id, (await getExercise(db, 'dominadas'))!);
    await saveSet(db, { ...(await getWorkout(db, id))!.exercises.find((e) => e.id === we)!.sets[0], weight: 5, reps: 6, completed: true }); await finishWorkout(db, id, { effort: 7, notes: '' });
    expect((await setFacts(db)).find((f) => f.exerciseId === 'dominadas')).toMatchObject({ weight: 5, load: 75 });
  });
});

describe('descarga', () => {
  test('aligera las sesiones, no toca la rutina y las cargas vuelven solas', async () => {
    const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [7, 7, 7], rir: 1 } }); const plan = (await getRoutine(db, A))!.exercises.map((e) => e.sets.map((s) => s.weight));
    await startDeload(db, '2026-01-12', 'fatiga'); expect(await activeDeload(db, '2026-01-18')).toMatchObject({ endDate: '2026-01-18' }); expect(await activeDeload(db, '2026-01-19')).toBeNull();
    const id = await startWorkout(db, '2026-01-12', A), w = (await getWorkout(db, id))!; expect(w.deload).toBe(true); expect(w.exercises[0].sets.map((s) => [s.kind, s.weight, s.rirMin])).toEqual([['normal', 55, 3], ['normal', 50, 3]]);
    for (const s of w.exercises[0].sets) await saveSet(db, { ...s, reps: 6, rir: 4, completed: true }); await finishWorkout(db, id, { effort: 4, notes: '' });
    expect((await getRoutine(db, A))!.exercises.map((e) => e.sets.map((s) => s.weight))).toEqual(plan); expect((await listWorkouts(db))[0].deload).toBe(true);
    const slot = (await getRoutine(db, A))!.exercises[0].id; expect((await exerciseHistory(db, BENCH, null, { slot })).map((h) => h.date)).toEqual([MON]);
    const next = (await getWorkout(db, await startWorkout(db, '2026-01-19', A)))!; expect(next.deload).toBe(false); expect(next.exercises[0].sets.map((s) => s.weight)).toEqual([60, 55, 55]);
  });
  test('terminar antes de tiempo: con sesiones queda registrada, sin ellas desaparece', async () => {
    const db = await freshDb(); await startDeload(db, MON, ''); await endDeload(db, '2026-01-06'); expect(await activeDeload(db, MON)).toBeNull();
    await startDeload(db, '2026-01-12', ''); const id = await startWorkout(db, '2026-01-12', A), w = (await getWorkout(db, id))!; await saveSet(db, { ...w.exercises[0].sets[0], reps: 6, completed: true }); await finishWorkout(db, id, { effort: 4, notes: '' });
    await endDeload(db, '2026-01-14'); expect(await activeDeload(db, '2026-01-14')).toBeNull(); expect(await activeDeload(db, '2026-01-13')).toBeTruthy();
  });
  test('dos básicos estancados cuatro sesiones → toca; al descargar la cuenta empieza de nuevo', async () => {
    const db = await freshDb(), same = { [BENCH]: { reps: [7, 7, 7], rir: 1 }, 'jalon-pecho': { reps: [10, 9, 9], rir: 1 } };
    for (const d of ['05', '12', '19', '26']) await train(db, `2026-01-${d}`, A, same);
    expect(stalledLifts(await setFacts(db), null).sort()).toEqual(['Jalón al pecho', 'Press banca']); expect((await deloadState(db, '2026-01-27')).signal.level).toBe('due');
    await startDeload(db, '2026-01-27', ''); expect((await deloadState(db, '2026-01-27')).signal.level).toBe('none'); expect((await deloadState(db, '2026-02-03')).signal.level).toBe('none');
  });
});

describe('plan Heavy guardado', () => {
  test('baja las series sin tocar los pesos principales; volver conserva lo ganado', async () => {
    const db = await freshDb(), before = await listRoutines(db), count = (rs: typeof before) => rs.flatMap((r) => r.exercises).reduce((n, e) => n + e.sets.length, 0);
    expect((await previewHeavy(db)).changed).toBeGreaterThan(15); await applyHeavy(db, MON); const heavy = await listRoutines(db);
    expect(count(heavy)).toBeLessThan(count(before) * 0.65); heavy.forEach((r, i) => r.exercises.forEach((e, j) => expect(e.sets[0].weight).toBe(before[i].exercises[j].sets[0].weight)));
    expect((await loadSettings(db)).heavy).toMatchObject({ on: true, since: MON }); expect((await previewHeavy(db)).changed).toBe(0);
    const bench = heavy[0].exercises[0]; await db.run("UPDATE routine_sets SET weight_kg = 65 WHERE routine_exercise_id = ? AND kind = 'top'", [bench.id]);
    await revertHeavy(db); expect((await getRoutine(db, A))!.exercises[0].sets.map((s) => [s.kind, s.weight])).toEqual([['top', 65], ['backoff', 60], ['backoff', 60]]); expect((await loadSettings(db)).heavy).toMatchObject({ on: false, previous: null });
  });
});

describe('exportar e importar', () => {
  const lived = async () => { const db = await freshDb(); await train(db, MON, A, { [BENCH]: { reps: [8, 8, 8], rir: 2 }, 'jalon-pecho': { reps: [12, 11, 10], rir: 1 } }, 8); await train(db, '2026-01-06', LEGS, { 'hack-squat': { reps: [10, 9], rir: 2 } }); await saveMetric(db, MON, 'cintura', 90.5); return db; };
  test('CSV de entrenamientos: ida y vuelta idéntica, y repetirlo no duplica', async () => {
    const db = await lived(), csv = await workoutsCsv(db), p = parseTroyaCsv(csv); if (p.kind !== 'workouts') throw new Error('tipo'); expect(isTroyaCsv(csv)).toBe(true); expect(p.warnings).toEqual([]);
    expect((await previewTroyaWorkouts(db, p.workouts)).fresh).toBe(0);
    const other = await freshDb(); await other.run('DELETE FROM workouts'); expect(await previewTroyaWorkouts(other, p.workouts)).toMatchObject({ total: 3, fresh: 3, newExercises: [] });
    expect(await importTroyaWorkouts(other, p.workouts)).toEqual({ imported: 3, skipped: 0 }); expect(await importTroyaWorkouts(other, p.workouts)).toEqual({ imported: 0, skipped: 3 });
    const strip = (f: Awaited<ReturnType<typeof setFacts>>) => f.map(({ workoutId: _, slot: __, ...x }) => x); expect(strip(await setFacts(other))).toEqual(strip(await setFacts(db)));
    expect((await other.all<{ r: string }>('SELECT DISTINCT routine_id AS r FROM workouts WHERE routine_id IS NOT NULL ORDER BY 1')).map((x) => x.r)).toEqual([A, LEGS]);
    await undoLast(other); expect(await listWorkouts(other)).toHaveLength(0);
  });
  test('CSV retocado en Excel: punto y coma, coma decimal y fecha española', () => {
    const p = parseTroyaCsv('fecha;ejercicio;peso_kg;repeticiones;rir\n05/01/2026;Press banca;62,5;8;1\n;Press banca;60;8;1\n05/01/2026;Press banca;5000;8;9'); if (p.kind !== 'workouts') throw new Error('tipo');
    expect(p.workouts).toHaveLength(1); expect(p.workouts[0]).toMatchObject({ date: MON, exercises: [{ name: 'Press banca', sets: [{ weight: 62.5, reps: 8, rir: 1 }, { weight: null, rir: null }] }] }); expect(p.warnings).toHaveLength(2);
    expect(() => parseTroyaCsv('a,b\n1,2')).toThrow(/fecha/);
  });
  test('CSV de medidas: solo rellena huecos y no pisa lo registrado', async () => {
    const db = await lived(), p = parseTroyaCsv(await metricsCsv(db)); if (p.kind !== 'metrics') throw new Error('tipo');
    const other = await freshDb(); await other.run('DELETE FROM body_metrics'); await saveMetric(other, MON, 'cintura', 91); await importMetrics(other, [...p.metrics, { date: MON, metric: 'pasos', value: 8000 }]);
    expect((await metricSeries(other, 'cintura')).find((m) => m.date === MON)!.value).toBe(91); expect((await other.get<{ steps: number }>('SELECT steps FROM daily_activity'))!.steps).toBe(8000);
  });
  test('JSON con descargas: ida y vuelta, y la copia de otra base no deja pasos por deshacer', async () => {
    const db = await lived(); await startDeload(db, '2026-01-12', 'x'); const data = JSON.parse(JSON.stringify(await exportData(db))); await wipeData(db); expect(await undoSteps(db)).toHaveLength(0);
    await restoreData(db, data); expect((await exportData(db)).tables).toEqual(data.tables);
  });
  test('una copia hecha con la 1.1.0 se restaura en la 1.2.0', async () => {
    const db = await lived(), old = JSON.parse(JSON.stringify(await exportData(db))) as Awaited<ReturnType<typeof exportData>>;
    old.schema = 2; delete old.tables.deloads; for (const w of old.tables.workouts) delete w.deload; old.tables.settings = old.tables.settings.filter((x) => x.id !== 'heavy' && x.id !== 'autoBackup');
    const other = await freshDb(); await restoreData(other, old); const f = await setFacts(other); expect(f).toEqual(await setFacts(db)); expect(f.every((x) => !x.deload)).toBe(true);
    expect((await loadSettings(other)).heavy).toMatchObject({ on: false, deloadWeeks: 6 }); await startDeload(other, '2026-01-12', 'x'); expect(await activeDeload(other, '2026-01-13')).not.toBeNull();
  });
  test('una copia manipulada se rechaza con un motivo', async () => {
    const db = await lived(), good = await exportData(db), bad = (f: (b: typeof good) => void) => { const b = JSON.parse(JSON.stringify(good)) as typeof good; f(b); return b; };
    expect(() => validateBackup(bad((b) => { delete b.tables.workout_sets; }))).toThrow(/workout_sets/); expect(() => validateBackup(bad((b) => { b.tables.body_metrics.push(b.tables.body_metrics[0]); }))).toThrow(/repetidas/);
    expect(() => validateBackup(bad((b) => { (b.tables.workouts[0] as Record<string, unknown>).title = { a: 1 }; }))).toThrow(/ilegibles/); expect(() => validateBackup(bad((b) => { b.schema = 0; }))).toThrow(/TROYA/);
    await expect(restoreData(db, bad((b) => { b.tables.workout_exercises[0].exercise_id = 'no-existe'; }))).rejects.toThrow(); expect((await exportData(db)).tables).toEqual(good.tables);
  });
});

test('pasar de la 1.1 a la 1.2 a mitad de un entrenamiento conserva todo', async () => {
  const db = openNodeDb(); await migrate(db, { migrations: MIGRATIONS.slice(0, 2) });
  await db.exec(`INSERT INTO exercises (id, name, equipment) VALUES ('e', 'Banco', 'barra'); INSERT INTO workouts (id, title, status, date) VALUES ('w', 'Sesión', 'active', '${MON}');
    INSERT INTO workout_exercises (id, workout_id, exercise_id, position) VALUES ('we', 'w', 'e', 1); INSERT INTO workout_sets (id, workout_exercise_id, position, weight_kg, reps, completed) VALUES ('s', 'we', 1, 60, 8, 1);`);
  expect(await migrate(db)).toEqual({ from: 2, to: 3 }); expect((await activeWorkout(db))!).toMatchObject({ id: 'w', deload: false });
  expect((await finishWorkout(db, 'w', { effort: 7, notes: '' })).saved).toBe(true); expect((await setFacts(db))[0]).toMatchObject({ weight: 60, reps: 8, deload: false }); expect(await undoLast(db)).toMatchObject({ label: 'Entrenamiento guardado' });
  expect(await planBetween(db, MON, MON)).toEqual([]);
});
