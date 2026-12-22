import { detectFatigue, lowerLoad, recommend, type ProgressionInput } from '../src/domain/progression';
import type { DoneSet, PlanSet, SessionLog, SetKind } from '../src/domain/types';

const plan = (n: number, a: number, b: number, w: number | null, kind: SetKind = 'normal', rirMin = 1): PlanSet[] => Array.from({ length: n }, () => ({ kind, repMin: a, repMax: b, weight: w, rirMin, rirMax: 2 }));
const done = (w: number, reps: number[], rir: number | null = 2, kind: SetKind = 'normal'): DoneSet[] => reps.map((r) => ({ kind, weight: w, reps: r, rir }));
const log = (sets: DoneSet[], o: Partial<SessionLog> = {}): SessionLog => ({ workoutId: 'w', date: '2026-01-01', sets, technique: 'good', discomfort: 0, effort: 7, ...o });
const run = (o: Partial<ProgressionInput>) => recommend({ role: 'main', incrementKg: 2.5, plan: plan(3, 8, 12, 60), history: [], today: '2026-01-05', ...o });

describe('doble progresión', () => {
  test('12/12/12 con RIR 2 → sube el incremento mínimo', () => {
    const [a] = run({ history: [log(done(60, [12, 12, 12]))] });
    expect(a).toMatchObject({ action: 'increase', from: 60, to: 62.5, confidence: 'alta', code: 'top_of_range' });
    expect(a.repGoals).toEqual([8, 8, 8]);
  });
  test('12/9/8 → mantiene la carga y pide más repeticiones', () => {
    const [a] = run({ history: [log(done(60, [12, 9, 8]))] });
    expect(a).toMatchObject({ action: 'hold', to: 60, code: 'in_range' });
    expect(a.repGoals).toEqual([12, 10, 8]);
  });
  test('7/6/5 → propone bajar', () => {
    const [a] = run({ history: [log(done(60, [7, 6, 5], 1))] });
    expect(a).toMatchObject({ action: 'decrease', code: 'below_range' });
    expect(a.to!).toBeLessThan(60);
  });
  test('7/6/5 con fatiga general → mantiene: no es exceso de peso', () => {
    expect(run({ history: [log(done(60, [7, 6, 5], 1))], fatigued: true })[0]).toMatchObject({ action: 'hold', code: 'fatigue', to: 60 });
  });
  test('tope de repeticiones pero al fallo → no sube', () => {
    expect(run({ history: [log(done(60, [12, 12, 12], 0))] })[0]).toMatchObject({ action: 'hold', code: 'too_hard' });
  });
  test('basta una serie al fallo para no subir', () => {
    const sets = [...done(60, [12, 12], 2), ...done(60, [12], 0)];
    expect(run({ history: [log(sets)] })[0].action).toBe('hold');
  });
  test('técnica mejorable o molestias impiden subir', () => {
    expect(run({ history: [log(done(60, [12, 12, 12]), { technique: 'poor' })] })[0].code).toBe('poor_technique');
    expect(run({ history: [log(done(60, [12, 12, 12]), { discomfort: 1 })] })[0]).toMatchObject({ action: 'hold', code: 'discomfort' });
    expect(run({ history: [log(done(60, [12, 12, 12]), { discomfort: 2 })] })[0]).toMatchObject({ action: 'decrease', code: 'discomfort' });
  });
  test('sin RIR registrado sube con confianza media y lo advierte', () => {
    const [a] = run({ history: [log(done(60, [12, 12, 12], null))] });
    expect(a).toMatchObject({ action: 'increase', confidence: 'media' });
    expect(a.reason).toMatch(/No registraste el RIR/);
  });
  test('la fatiga frena a los principales, no a los accesorios', () => {
    const h = [log(done(60, [12, 12, 12]))];
    expect(run({ history: h, fatigued: true })[0].action).toBe('hold');
    expect(run({ history: h, fatigued: true, role: 'accessory' })[0].action).toBe('increase');
  });
  test('faltan series → no sube aunque las hechas lleguen al tope', () => {
    expect(run({ history: [log(done(60, [12, 12]))] })[0].action).toBe('hold');
  });
  test('salto grande en cargas pequeñas exige repeticiones extra o RIR 2', () => {
    const base = { role: 'accessory' as const, incrementKg: 2, plan: plan(2, 12, 15, 8) };
    expect(run({ ...base, history: [log(done(8, [15, 15], 1))] })[0]).toMatchObject({ action: 'hold', code: 'big_jump' });
    expect(run({ ...base, history: [log(done(8, [15, 15], 2))] })[0]).toMatchObject({ action: 'increase', to: 10 });
  });
});

describe('serie principal y descargas', () => {
  const p = [...plan(1, 6, 8, 80, 'top'), ...plan(2, 6, 8, 75, 'backoff')];
  test('se evalúan por separado', () => {
    const h = [log([...done(80, [8], 2, 'top'), ...done(75, [7, 6], 2, 'backoff')])];
    const [top, back] = run({ plan: p, history: h });
    expect(top).toMatchObject({ kind: 'top', action: 'increase', to: 82.5 });
    expect(back).toMatchObject({ kind: 'backoff', action: 'hold', to: 75 });
  });
  test('historial de Hevy sin etiquetas, más pesado que el plan y sin cumplir el rango → se queda con el plan', () => {
    const [top, back] = run({ plan: p, history: [log(done(85, [7, 5, 4, 4], null), { technique: null })] });
    expect(top).toMatchObject({ action: 'hold', to: 80 });
    expect(back).toMatchObject({ action: 'hold', to: 75, code: 'load_too_high' });
  });
});

describe('contexto', () => {
  test('sin historial arranca con el peso del plan', () => expect(run({})[0]).toMatchObject({ action: 'start', to: 60 }));
  test('sin peso definido pide determinarlo y no inventa una carga', () => expect(run({ plan: plan(3, 10, 15, null) })[0]).toMatchObject({ action: 'start', to: null }));
  test('más de 3 semanas parado → vuelve con menos carga', () => expect(run({ history: [log(done(60, [12, 12, 12]), { date: '2025-12-01' })] })[0]).toMatchObject({ action: 'decrease', code: 'long_break' }));
  test('caída brusca entre series → más descanso, misma carga', () => expect(run({ history: [log(done(60, [12, 8, 6]))] })[0]).toMatchObject({ action: 'hold', code: 'drop_off' }));
  test('4 sesiones estancadas → propone descarga', () => {
    const h = Array.from({ length: 4 }, (_, i) => log(done(60, [10, 9, 9]), { date: `2026-01-0${4 - i}` }));
    expect(run({ history: h })[0]).toMatchObject({ action: 'decrease', code: 'stagnation' });
  });
  test('los calentamientos no cuentan', () => {
    expect(run({ history: [log([...done(20, [15], null, 'warmup'), ...done(60, [12, 12, 12])])] })[0]).toMatchObject({ action: 'increase', to: 62.5 });
  });
  test('la bajada respeta los incrementos y nunca llega a cero', () => {
    expect(lowerLoad(60, 2.5)).toBe(57.5); expect(lowerLoad(100, 2.5)).toBe(95); expect(lowerLoad(2, 2)).toBe(2);
  });
  test('la fatiga exige más de un indicio', () => {
    const down = (n: string) => ({ name: n, history: [log(done(90, [5]), { date: '2026-01-04' }), log(done(100, [5]), { date: '2026-01-01' }), log(done(100, [5]), { date: '2025-12-28' })] });
    expect(detectFatigue([9, 9, 9], [], '2026-01-05').fatigued).toBe(false);
    expect(detectFatigue([7, 7, 7], [down('A')], '2026-01-05').fatigued).toBe(false);
    expect(detectFatigue([9, 9, 9], [down('A')], '2026-01-05').fatigued).toBe(true);
    expect(detectFatigue([6, 6, 6], [down('A'), down('B')], '2026-01-05').fatigued).toBe(true);
  });
});
