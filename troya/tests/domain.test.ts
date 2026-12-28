import { dayEnergy, eatBack, sessionKcal, stepsKcal, stepsKm, validSteps } from '../src/domain/energy';
import { streakWeeks, suggestSlot, weekStatus, type PlanDay } from '../src/domain/adherence';
import { addDays, diffDays, isISODate, weekStart, weekday } from '../src/domain/dates';
import { fromDisplay, num, parseNum, signed, toDisplay } from '../src/domain/format';
import { goalProgress } from '../src/domain/goals';
import { hevyKey, parseHevyCsv, parseHevyDate } from '../src/domain/hevyCsv';
import { calorieAdvice, macroKcal, macrosMismatch, portion, sumMacros } from '../src/domain/nutrition';
import { muscleLoad } from '../src/domain/volume';
import { e1rm, personalRecords, sessionPoints, weekOverWeek, weeklySummary, weeklyTrend } from '../src/domain/stats';
import type { Goal, SetFact } from '../src/domain/types';

const fact = (o: Partial<SetFact>): SetFact => ({ workoutId: 'a', date: '2026-01-05', exerciseId: 'x', machineId: null, exerciseName: 'X', primary: ['pecho'], secondary: ['triceps'], loadMode: 'total', compound: true, kind: 'normal', weight: 100, load: o.weight ?? 100, reps: 5, rir: null, slot: null, deload: false, ...o });

test('fechas: semana de lunes a domingo, cambios de hora y años bisiestos', () => {
  expect(weekday('2026-01-05')).toBe(1); expect(weekday('2026-01-11')).toBe(7); expect(weekStart('2026-01-11')).toBe('2026-01-05');
  expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); expect(diffDays('2026-10-26', '2026-10-24')).toBe(2); expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  expect(isISODate('2026-02-30')).toBe(false);
});
test('números en español y unidades', () => {
  expect(num(1240.5)).toBe('1.240,5'); expect(num(72.5)).toBe('72,5'); expect(num(70)).toBe('70'); expect(num(-0.04)).toBe('0'); expect(signed(1.25, 2)).toBe('+1,25'); expect(num(12345678, 0)).toBe('12.345.678');
  expect(parseNum('72,5')).toBe(72.5); expect(parseNum('72.')).toBe(72); expect(parseNum('')).toBeNull(); expect(parseNum('1,2,3')).toBeNull(); expect(parseNum('-4')).toBeNull();
  expect(fromDisplay(toDisplay(72.5, 'lb'), 'lb')).toBeCloseTo(72.5, 2);
});
test('1RM estimado: crece con las repeticiones, enlaza a partir de 12 y no inventa más allá de 30', () => {
  expect(e1rm(100, 1)).toBe(100); expect(e1rm(100, 5)).toBeCloseTo(114.6, 1); expect(e1rm(8, 15)!).toBeCloseTo(12.1, 1); expect(e1rm(100, 13)!).toBeGreaterThan(e1rm(100, 12)!); expect(e1rm(100, 13)! / e1rm(100, 12)!).toBeLessThan(1.03); expect(e1rm(100, 31)).toBeNull(); expect(e1rm(0, 5)).toBeNull(); expect(e1rm(100, 5, 2)!).toBeGreaterThan(e1rm(100, 5)!);
});
test('volumen: sin calentamientos y mancuernas contadas por dos', () => {
  const f = [fact({ kind: 'warmup', weight: 40, reps: 10 }), fact({}), fact({ loadMode: 'per_hand', weight: 20, reps: 10 })];
  expect(sessionPoints(f, 'x')[0]).toMatchObject({ volume: 900, sets: 2, topWeight: 100 });
  const m = muscleLoad(f, '2026-01-01', '2026-01-31');
  expect(m.get('pecho')).toMatchObject({ direct: 2, effective: 2 }); expect(m.get('triceps')).toMatchObject({ direct: 0, indirect: 2, effective: 1 });
});
test('no se mezclan equipos distintos', () => {
  const f = [fact({ machineId: null, weight: 50 }), fact({ machineId: 'm2', weight: 90, workoutId: 'b', date: '2026-01-06' })];
  expect(sessionPoints(f, 'x', null)).toHaveLength(1); expect(personalRecords(f)).toHaveLength(0);
});
test('récords: la primera sesión solo fija la referencia', () => {
  const f = [fact({}), fact({ workoutId: 'b', date: '2026-01-08', reps: 6 }), fact({ workoutId: 'c', date: '2026-01-12', weight: 105, reps: 5 }), fact({ workoutId: 'd', date: '2026-01-15', weight: 90, reps: 5 })];
  const r = personalRecords(f);
  expect(r.filter((x) => x.workoutId === 'a')).toHaveLength(0); expect(r.filter((x) => x.workoutId === 'b').map((x) => x.type).sort()).toEqual(['e1rm', 'reps']);
  expect(r.find((x) => x.type === 'peso')).toMatchObject({ value: 105, previous: 100 }); expect(r.filter((x) => x.workoutId === 'd')).toHaveLength(0);
});
test('resumen semanal', () => {
  const s = weeklySummary([fact({})], [{ id: 'a', date: '2026-01-05' }, { id: 'z', date: '2025-12-30' }], '2026-01-07', 3);
  expect(s.map((x) => x.workouts)).toEqual([0, 1, 1]); expect(s[2].volume).toBe(500);
});
test('peso: compara medias semanales y no proyecta con pocos datos', () => {
  const ms = [{ date: '2026-01-01', value: 80 }, { date: '2026-01-03', value: 80.4 }, { date: '2026-01-08', value: 79.6 }, { date: '2026-01-10', value: 79.4 }, { date: '2026-01-14', value: 79 }];
  expect(weekOverWeek(ms, '2026-01-10')!.delta).toBeCloseTo(-0.7, 5); expect(weekOverWeek(ms.slice(0, 1), '2026-01-10')).toBeNull();
  expect(weeklyTrend(ms.slice(0, 3), '2026-01-10')).toBeNull(); expect(weeklyTrend(ms, '2026-01-14')!).toBeCloseTo(-0.65, 1);
});
test('objetivos: progreso, plazo previsto y fecha solo con tendencia real', () => {
  const g: Goal = { id: 'g', position: 1, title: '', metric: 'peso', startValue: 80, targetValue: 76, status: 'active', note: '', achievedAt: null };
  const at = (...v: number[]) => v.map((value, i) => ({ date: addDays('2026-01-01', i - v.length + 1), value }));
  expect(goalProgress(g, at(79), '2026-01-01', [0.3, 0.5])).toMatchObject({ ratio: 0.25, left: 3, etaDate: null, planWeeks: [6, 10] });
  expect(goalProgress(g, at(81), '2026-01-01').ratio).toBe(0); expect(goalProgress(g, at(76, 75.8), '2026-01-01').reached).toBe(true);
  // Un pesaje suelto por debajo de la meta no la da por cumplida.
  expect(goalProgress(g, at(79.2, 79, 78.9, 76), '2026-01-01')).toMatchObject({ reached: false }); expect(goalProgress(g, at(76), '2026-01-01')).toMatchObject({ reached: false, almost: true });
});
test('nutrición: raciones, sumas, coherencia y ajuste de calorías', () => {
  expect(portion({ kcal: 165, protein: 31, fat: 3.6, carbs: 0 }, 200)).toMatchObject({ kcal: 330, protein: 62 });
  expect(sumMacros([{ kcal: 1, protein: 1, fat: 1, carbs: 1 }, { kcal: 2, protein: 0, fat: 0, carbs: 0 }]).kcal).toBe(3);
  expect(macroKcal({ protein: 160, fat: 65, carbs: 194 })).toBe(2001); expect(macrosMismatch({ kcal: 2000, protein: 160, fat: 65, carbs: 194 })).toBeNull(); expect(macrosMismatch({ kcal: 100, protein: 50, fat: 20, carbs: 0 })).toBe(380);
  const flat = [0, 5, 10, 15, 20].map((d) => ({ date: addDays('2026-01-01', d), value: 80 }));
  expect(calorieAdvice(flat, '2026-01-21', 0.3, 0.5, 18, 2000, 1700).action).toBe('lower'); expect(calorieAdvice(flat, '2026-01-21', 0.3, 0.5, 3, 2000, 1700).action).toBe('wait');
  expect(calorieAdvice(flat, '2026-01-21', 0.3, 0.5, 18, 1750, 1700).action).toBe('keep'); expect(calorieAdvice(flat.map((m, i) => ({ ...m, value: 80 - i })), '2026-01-21', 0.3, 0.5, 18, 2000, 1700).action).toBe('raise');
});
test('constancia: cambiar de día no penaliza', () => {
  const p = (date: string, status: PlanDay['status'] = 'planned'): PlanDay => ({ id: date, date, kind: 'routine', routineId: 'r', title: 'R', status, workoutId: null, origin: 'template', movedFrom: null });
  const s = weekStatus('2026-01-07', [p('2026-01-05'), p('2026-01-08')], ['2026-01-06'], 4);
  expect(s).toMatchObject({ completed: 1, ratio: 0.25 }); expect(s.missed).toHaveLength(1); expect(s.pending).toHaveLength(1);
  expect(suggestSlot('2026-01-07', [p('2026-01-07'), p('2026-01-08')], [])).toBe('2026-01-09');
  expect(streakWeeks('2026-01-14', ['2026-01-05', '2026-01-06', '2025-12-30', '2025-12-31'], 2)).toBe(2);
});

describe('CSV de Hevy', () => {
  const head = '"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"';
  test('formato estándar, comillas, calentamientos y RPE', () => {
    const r = parseHevyCsv(`${head}\n"Torso, A","5 Jan 2026, 18:05","5 Jan 2026, 19:10","Bien ""fuerte""","Bench Press (Barbell)",,"",0,"warmup",40,10,,,\n"Torso, A","5 Jan 2026, 18:05","5 Jan 2026, 19:10","","Bench Press (Barbell)",,"",1,"normal",80,8,,,8.5\n`);
    expect(r.workouts).toHaveLength(1); expect(r.workouts[0]).toMatchObject({ title: 'Torso, A', date: '2026-01-05', notes: 'Bien "fuerte"' });
    expect(r.workouts[0].exercises[0].sets).toMatchObject([{ kind: 'warmup', weightKg: 40, reps: 10, rir: null }, { kind: 'normal', weightKg: 80, reps: 8, rir: 2 }]);
  });
  test('fechas en español, inglés y formato de 12 horas', () => {
    expect(parseHevyDate('21 dic 2025, 18:05')).toEqual({ date: '2025-12-21', time: '18:05' }); expect(parseHevyDate('Dec 21, 2025, 6:05 PM')).toEqual({ date: '2025-12-21', time: '18:05' });
    expect(parseHevyDate('2025-12-21 07:00:00')).toEqual({ date: '2025-12-21', time: '07:00' }); expect(parseHevyDate('ayer')).toBeNull();
  });
  test('tabuladores y libras', () => {
    const r = parseHevyCsv('title\tstart_time\texercise_title\tset_type\tweight_lbs\treps\nA\t5 Jan 2026, 18:05\tSquat (Barbell)\tnormal\t225\t5\n');
    expect(r.workouts[0].exercises[0].sets[0].weightKg).toBeCloseTo(102.06, 2);
  });
  test('avisa de filas ilegibles y rechaza archivos ajenos', () => {
    expect(parseHevyCsv(`${head}\nA,"5 Jan 2026, 18:05",,,Curl,,,0,normal,10,10,,,\nA,???,,,Curl,,,0,normal,10,10,,,\n`).warnings[0]).toMatch(/1 fila omitida/);
    expect(() => parseHevyCsv('a,b\n1,2')).toThrow(/Hevy/); expect(() => parseHevyCsv('')).toThrow();
  });
  test('la clave es estable', () => expect(hevyKey('2026-01-05T18:05', 'Día  Á')).toBe(hevyKey('2026-01-05T18:05', 'dia a')));
});

describe('gasto estimado', () => {
  const p = { sex: 'hombre' as const, age: 30, heightCm: 180 };
  test('sesión de fuerza: por duración, peso y esfuerzo, sin contar el reposo', () => {
    expect(sessionKcal(80, { minutes: 60, sets: 18, effort: 7 })).toBeCloseTo(200); expect(sessionKcal(80, { minutes: 60, sets: 18, effort: 9 })).toBeCloseTo(320);
  });
  test('una sesión olvidada abierta, apuntada de golpe o vacía da un gasto razonable', () => {
    expect(sessionKcal(80, { minutes: 1, sets: 20, effort: 7 })).toBeCloseTo(200);
    expect(sessionKcal(80, { minutes: 600, sets: 10, effort: 7 })).toBeCloseTo(200); expect(sessionKcal(80, { minutes: 60, sets: 0, effort: 7 })).toBe(0); expect(sessionKcal(80, { minutes: null, sets: 20, effort: null })).toBeCloseTo(200);
  });
  test('pasos: distancia por altura y coste neto por kilo', () => { expect(stepsKm(10000, 180)).toBeCloseTo(7.45, 1); expect(stepsKcal(10000, 80, 180)).toBeCloseTo(298, 0); });
  test('el total es la suma y el extra solo la mitad del ejercicio', () => {
    const e = dayEnergy(p, 80, [{ minutes: 60, sets: 18, effort: 7 }], 10000);
    expect(e).toEqual({ base: 2140, training: 200, walking: 300, total: 2640 });
    expect(eatBack(e, false)).toBe(0); expect(eatBack(e, true)).toBe(250); expect(eatBack(null, true)).toBe(0);
  });
  test('valida los pasos', () => { expect([0, 12000, -1, 200000, null, Number.NaN].map(validSteps)).toEqual([true, true, false, false, false, false]); });
});
