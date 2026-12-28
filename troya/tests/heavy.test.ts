import { CATALOG } from '../src/db/catalog';
import { addDays } from '../src/domain/dates';
import { deloadSets, deloadSignal, heavySession, heavySets, warmupRamp, weeksInARow } from '../src/domain/heavy';
import { level, recomposition, waistToHeight } from '../src/domain/recomp';
import { addToBests, comparable, liveRecords, noBests, personalRecords, recordsIn } from '../src/domain/stats';
import { balance, fatigueLoad, muscleLoad, scoreSets, sessionVolumes, totals, volumeRules } from '../src/domain/volume';
import type { DoneSet, Exercise, Muscle, PlanSet, SetFact } from '../src/domain/types';

const fact = (o: Partial<SetFact>): SetFact => ({ workoutId: 'a', date: '2026-01-05', exerciseId: 'x', machineId: null, exerciseName: 'X', primary: ['pecho'], secondary: ['triceps'], loadMode: 'total', compound: true, kind: 'normal', weight: 100, load: o.weight ?? 100, reps: 8, rir: 1, slot: null, deload: false, ...o });
const ex = (id: string, o: Partial<Exercise> = {}): Exercise => {
  const c = CATALOG.find((x) => x.id === id)!;
  return { id, name: c.name, variant: '', equipment: c.eq, loadMode: c.load ?? 'total', role: c.role ?? 'accessory', compound: !!c.compound, primary: c.p, secondary: c.s ?? [], cues: [], pose: '', incrementKg: c.inc, restSeconds: c.rest, rirMin: c.rir?.[0] ?? 1, rirMax: c.rir?.[1] ?? 2, isCustom: false, ...o };
};
const plan = (n: number, a: number, b: number, w: number | null): PlanSet[] => Array.from({ length: n }, () => ({ kind: 'normal', repMin: a, repMax: b, weight: w, rirMin: 1, rirMax: 2 }));
const set = (weight: number, reps: number, o: Partial<DoneSet> = {}) => ({ id: `${weight}x${reps}`, kind: 'normal' as const, weight, reps, rir: 1, ...o });

describe('plan Heavy', () => {
  test('una principal cerca del fallo y una back-off más ligera', () => {
    const [top, back, ...rest] = heavySets(ex('jalon-pecho'), plan(3, 8, 12, 60), 0);
    expect(rest).toHaveLength(0); expect(top).toMatchObject({ kind: 'top', weight: 60, repMin: 8, repMax: 12, rirMin: 1, rirMax: 1 }); expect(back).toMatchObject({ kind: 'backoff', weight: 55, repMin: 10, repMax: 14, rirMin: 1, rirMax: 2 });
  });
  test('el hack squat conserva RIR 2 en todas las series', () => {
    for (const s of heavySets(ex('hack-squat'), plan(3, 8, 12, 80), 0)) expect([s.rirMin, s.rirMax]).toEqual([2, 2]);
  });
  test('nunca se piden todas las series al fallo', () => {
    for (const c of CATALOG) { const s = heavySets(ex(c.id), plan(3, 8, 12, 40), 0); expect(s.filter((x) => x.rirMax === 0)).toHaveLength(0); expect(s.length).toBeLessThanOrEqual(2); }
  });
  test('respeta la back-off propia y los calentamientos; el segundo ejercicio del mismo músculo va a una serie', () => {
    const own: PlanSet[] = [{ kind: 'warmup', repMin: 8, repMax: 8, weight: 30, rirMin: 5, rirMax: 5 }, { ...plan(1, 6, 8, 60)[0], kind: 'top' }, { ...plan(1, 6, 8, 52.5)[0], kind: 'backoff' }, { ...plan(1, 6, 8, 52.5)[0], kind: 'backoff' }];
    const out = heavySession([{ id: '1', exerciseId: 'press-banca-barra', sets: own }, { id: '2', exerciseId: 'pec-deck', sets: plan(2, 10, 15, 40) }, { id: '3', exerciseId: 'curl-predicador-maquina', sets: plan(3, 8, 12, 20) }], new Map(['press-banca-barra', 'pec-deck', 'curl-predicador-maquina'].map((x) => [x, ex(x)])));
    expect(out[0].sets.map((s) => [s.kind, s.weight])).toEqual([['warmup', 30], ['top', 60], ['backoff', 52.5]]); expect(out[1].sets).toHaveLength(1); expect(out[2].sets).toHaveLength(1);
  });
  test('un ejercicio sin peso definido sigue sin él', () => expect(heavySets(ex('prensa'), plan(3, 10, 15, null), 0).map((s) => s.weight)).toEqual([null, null]));
  test('aproximación en saltos disponibles y siempre por debajo de la principal', () => {
    expect(warmupRamp(80, 2.5)).toEqual([{ weight: 40, reps: 8 }, { weight: 55, reps: 4 }, { weight: 67.5, reps: 2 }]); expect(warmupRamp(5, 5)).toEqual([]);
    for (const w of warmupRamp(12, 2)) expect(w.weight).toBeLessThan(12);
  });
});

describe('descarga', () => {
  test('mitad de series, 10 % menos y RIR 3 o más', () => {
    const s = deloadSets([{ ...plan(1, 6, 8, 80)[0], kind: 'top' }, ...plan(2, 6, 8, 75)], 2.5);
    expect(s).toHaveLength(2); expect(s[0]).toMatchObject({ weight: 72.5, rirMin: 3 });
  });
  test('cuenta semanas seguidas y se reinicia con un parón o una descarga', () => {
    const days = Array.from({ length: 7 }, (_, w) => [addDays('2026-01-05', w * 7), addDays('2026-01-08', w * 7)]).flat();
    expect(weeksInARow(days, '2026-02-19', null)).toBe(7); expect(weeksInARow(days, '2026-02-19', '2026-02-01')).toBe(3);
    expect(weeksInARow(days.filter((d) => d < '2026-01-26' || d > '2026-02-01'), '2026-02-19', null)).toBe(3); expect(weeksInARow([], '2026-02-19', null)).toBe(0);
  });
  test('muchas semanas solas avisan; con indicios o rendimiento a la baja, recomienda', () => {
    const calm = { fatigued: false, reasons: [] };
    expect(deloadSignal({ weeks: 3, every: 6, fatigue: calm, stalled: [] }).level).toBe('none'); expect(deloadSignal({ weeks: 6, every: 6, fatigue: calm, stalled: [] }).level).toBe('soon');
    expect(deloadSignal({ weeks: 6, every: 6, fatigue: calm, stalled: ['Press banca'] }).level).toBe('due'); expect(deloadSignal({ weeks: 2, every: 6, fatigue: { fatigued: true, reasons: ['x'] }, stalled: [] }).level).toBe('due');
  });
});

describe('récords', () => {
  const prior = noBests(); [set(70, 8), set(75, 9), set(60, 12)].forEach((s) => addToBests(prior, s));
  test('más repeticiones no es récord si ya se hicieron con más peso', () => { expect(recordsIn(prior, set(70, 9))).toEqual([]); expect(recordsIn(prior, set(70, 10)).map((r) => r.type)).toContain('reps'); });
  test('peso, 1RM estimado y primera vez', () => {
    expect(recordsIn(prior, set(77.5, 9)).map((r) => r.type)).toEqual(['peso', 'e1rm']); expect(recordsIn(prior, set(80, 3)).map((r) => r.type)).toEqual(['peso']);
    expect(recordsIn(noBests(), set(200, 10))).toEqual([]); expect(recordsIn(prior, set(100, 10, { kind: 'warmup' }))).toEqual([]); expect(recordsIn(prior, set(100, 10, { kind: 'drop' }))).toEqual([]);
  });
  test('en vivo, repetir la misma marca en la serie siguiente ya no es récord', () => { const m = liveRecords(prior, [{ ...set(77.5, 9), id: 'a' }, { ...set(77.5, 9), id: 'b' }]); expect(m.has('a')).toBe(true); expect(m.has('b')).toBe(false); });
  test('dominadas sin lastre: también hay récord de repeticiones', () => { const b = noBests(); addToBests(b, set(0, 8, { load: 70 })); expect(recordsIn(b, set(0, 9, { load: 70 })).map((r) => r.type).sort()).toEqual(['e1rm', 'reps']); });
  test('las semanas de descarga no cuentan', () => expect(personalRecords([fact({}), fact({ workoutId: 'b', date: '2026-01-08', reps: 12, deload: true })])).toEqual([]));
  test('el día pesado y el ligero no se mezclan', () => {
    const f = [fact({ slot: 'lun', workoutId: 'a' }), fact({ slot: 'jue', workoutId: 'b', date: '2026-01-08', weight: 80 }), fact({ slot: 'lun', workoutId: 'c', date: '2026-01-12' })];
    expect(comparable(f, 'x', null).map((x) => x.workoutId)).toEqual(['a', 'c']);
  });
});

describe('volumen útil', () => {
  const rules = volumeRules(true);
  test('75×4 al fallo cuenta; 40×12 con RIR 4 cansa y no cuenta; sin RIR cuenta y se avisa', () => {
    const s = scoreSets([fact({ weight: 75, reps: 4, rir: 0 }), fact({ weight: 40, reps: 12, rir: 4 }), fact({ rir: null }), fact({ kind: 'warmup' }), fact({ kind: 'drop', rir: 0 })], rules);
    expect(s.map((x) => [x.value, x.junk])).toEqual([[1, null], [0, 'easy'], [1, null], [0.5, null]]); expect(totals(s)).toMatchObject({ sets: 4, useful: 2.5, junkTotal: 1, noRir: 1, failure: 2 });
  });
  test('a partir del tope por músculo y sesión, las series sobran', () => {
    const s = totals(scoreSets(Array.from({ length: 9 }, () => fact({})), rules)); expect(s.useful).toBe(rules.cap); expect(s.junk.over_cap).toBe(9 - rules.cap);
    expect(totals(scoreSets([...Array.from({ length: 5 }, () => fact({})), ...Array.from({ length: 5 }, () => fact({ workoutId: 'b', date: '2026-01-08' }))], rules)).junkTotal).toBe(0);
  });
  test('por músculo, la ayuda vale media serie; en descarga no suma', () => {
    const m = muscleLoad([fact({}), fact({ deload: true })], '2026-01-01', '2026-01-31', rules); expect(m.get('pecho')).toMatchObject({ direct: 2, effective: 1 }); expect(m.get('triceps')).toMatchObject({ indirect: 2, effective: 0.5 });
  });
  test('balance entre tren superior y pierna', () => {
    const of = (up: number, low: number) => { const g = (m: Muscle, n: number) => Array.from({ length: n }, (_, i) => fact({ primary: [m], workoutId: `${m}${i}` })); return balance(totals(scoreSets([...g('pecho', up), ...g('cuadriceps', low)], rules)).regions); };
    expect(of(8, 2)).toMatchObject({ lower: 0.2, state: 'legs_short' }); expect(of(6, 4).state).toBe('even'); expect(of(2, 8).state).toBe('upper_short'); expect(of(0, 0)).toEqual({ lower: null, state: 'none' });
  });
  test('por sesión y carga de fatiga frente a lo habitual', () => {
    const w = (d: string, n: number) => Array.from({ length: n }, () => fact({ workoutId: d, date: d }));
    const f = [...w('2026-01-05', 5), ...w('2026-01-12', 5), ...w('2026-01-19', 10)];
    expect(sessionVolumes(scoreSets(f, rules)).map((s) => s.useful)).toEqual([5, 5, 6]);
    expect(fatigueLoad(f, '2026-01-19')).toMatchObject({ ratio: 2, state: 'high' }); expect(fatigueLoad(w('2026-01-19', 5), '2026-01-19')).toBeNull();
  });
});

describe('recomposición', () => {
  const series = (start: number, perWeek: number, every: number, n: number, end = '2026-03-01') => Array.from({ length: n }, (_, i) => ({ date: addDays(end, -(n - 1 - i) * every), value: start + (perWeek * i * every) / 7 }));
  const read = (w: number, c: number, strength: number | null) => recomposition({ weight: level(series(80, w, 2, 14), 'peso', '2026-03-01'), waist: level(series(95, c, 7, 6), 'cintura', '2026-03-01'), strength, rate: [0.3, 0.5], losing: true }).state;
  test('separa los casos que la báscula confunde', () => {
    expect(read(-0.4, -0.3, 1)).toBe('on_track'); expect(read(0, -0.4, 2)).toBe('recomp'); expect(read(-0.4, -0.2, -6)).toBe('losing_strength'); expect(read(-1.2, -0.5, 0)).toBe('too_fast'); expect(read(0.3, 0.3, 1)).toBe('gaining'); expect(read(0, 0, 0)).toBe('stalled');
  });
  test('sin mediciones suficientes no opina', () => {
    expect(recomposition({ weight: level([{ date: '2026-03-01', value: 80 }], 'peso', '2026-03-01'), waist: null, strength: 3, rate: [0.3, 0.5], losing: true }).state).toBe('no_data');
    expect(level([], 'peso', '2026-03-01')).toBeNull(); expect(level(series(80, -0.4, 2, 14, '2026-01-01'), 'peso', '2026-03-01')!.perWeek).toBeNull();
  });
  test('la cintura necesita tres lecturas y usa la media de las dos últimas', () => {
    const l = level(series(95, -0.5, 7, 4), 'cintura', '2026-03-01')!; expect(l.value).toBeCloseTo(93.75, 2); expect(l.perWeek).toBeCloseTo(-0.5, 2); expect(waistToHeight(90, 180)).toBe(0.5);
  });
});
