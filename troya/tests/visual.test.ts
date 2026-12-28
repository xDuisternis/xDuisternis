import { groupPlates, platesFor } from '../src/domain/plates';
import { recovery } from '../src/domain/recovery';
import type { SetFact } from '../src/domain/types';
import { heat } from '../src/ui/theme';
import { frame, framesOf, POSES } from '../src/ui/poses';

const set = (date: string, p: Partial<SetFact> = {}): SetFact => ({ workoutId: date, date, exerciseId: 'x', machineId: null, exerciseName: 'X', primary: ['pecho'], secondary: ['triceps'], loadMode: 'total', compound: true, kind: 'normal', weight: 60, reps: 8, rir: 1, load: 60, slot: null, deload: false, ...p });
const many = (n: number, date: string, p: Partial<SetFact> = {}) => Array.from({ length: n }, () => set(date, p));

describe('discos por lado', () => {
  test('monta el peso con los discos más grandes posibles', () => {
    expect(platesFor(72.5, 20, 'kg')).toEqual({ side: [25, 1.25], bar: 20, missing: 0 });
    expect(platesFor(100, 20, 'kg')).toEqual({ side: [25, 15], bar: 20, missing: 0 });
    expect(platesFor(20, 20, 'kg')).toEqual({ side: [], bar: 20, missing: 0 });
    expect(platesFor(135, 45, 'lb')!.side).toEqual([45]);
  });
  test('avisa de lo que falta y usa los microdiscos si los hay', () => {
    expect(platesFor(61, 20, 'kg')!.missing).toBe(1);
    expect(platesFor(61, 20, 'kg', 1)).toEqual({ side: [20, 0.5], bar: 20, missing: 0 });
    expect(platesFor(15, 20, 'kg')).toBeNull();
  });
  test('agrupa los repetidos', () => expect(groupPlates([25, 25, 2.5])).toEqual([[25, 2], [2.5, 1]]));
});

describe('recuperación estimada', () => {
  test('baja al entrenar y vuelve con los días', () => {
    const at = (today: string) => recovery(many(6, '2025-03-10'), today).get('pecho');
    const v = ['2025-03-10', '2025-03-11', '2025-03-12', '2025-03-14'].map((d) => at(d)!.ready);
    expect(v[0]).toBeLessThan(0.5); for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThan(v[i - 1]);
    expect(at('2025-03-14')!.state).toBe('ready'); expect(at('2025-03-30')).toBeUndefined();
  });
  test('los músculos que ayudan se cansan menos y el calentamiento no cuenta', () => {
    const r = recovery(many(5, '2025-03-10'), '2025-03-10'); expect(r.get('triceps')!.ready).toBeGreaterThan(r.get('pecho')!.ready);
    expect(recovery(many(5, '2025-03-10', { kind: 'warmup' }), '2025-03-10').size).toBe(0);
  });
  test('una sesión futura no afecta', () => expect(recovery(many(3, '2025-03-12'), '2025-03-10').size).toBe(0));
});

describe('dibujos', () => {
  test('la escala de calor siempre gana luz', () => {
    const L = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
    const v = Array.from({ length: 21 }, (_, i) => L(heat(i / 20))); for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThan(v[i - 1]);
  });
  test('todas las figuras tienen trazos válidos en todo el recorrido', () => {
    const all = ['pecho', 'espalda', 'trapecio', 'lumbar', 'hombro', 'hombro_post', 'biceps', 'triceps', 'antebrazo', 'cuadriceps', 'femoral', 'gluteo', 'gemelo', 'aductor', 'abdomen', 'oblicuo'] as const;
    for (const k of Object.keys(POSES)) for (let i = 0; i <= 8; i++) for (const d of Object.values(frame(POSES[k], i / 8, new Set(all)))) expect(d).not.toMatch(/NaN|Infinity|undefined|false/);
  });
  test('el músculo que trabaja aparece encendido', () => { const f = framesOf('bench', ['pecho', 'triceps'])!; expect(f[0].hotTorso).not.toBe(''); expect(f[0].hotArm).not.toBe(''); expect(f[0].hotLeg).toBe(''); });
});
