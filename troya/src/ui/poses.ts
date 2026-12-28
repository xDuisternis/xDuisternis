/**
 * Ilustraciones propias: un maniquí con volumen y dos posiciones (inicio y final) por ejercicio.
 * Codos y rodillas se resuelven por cinemática inversa, así que basta con colocar cadera, manos y pies.
 */
import type { Muscle } from '../domain/types';

type P = readonly [number, number];
type AB = P | readonly [P, P];
interface Side {
  view: 'side'; hip: AB; torso: number | readonly [number, number]; foot: AB; hand?: AB; handRel?: AB; elbow?: AB; knee?: AB; toe?: AB; foot2?: P;
  elbowDir?: 1 | -1; kneeDir?: 1 | -1; load?: 'plate' | 'db' | 'handle' | 'none'; at?: 'hand' | 'sh' | 'hip' | 'foot' | 'knee'; cable?: P; pad?: 'back' | 'front'; props?: string; press?: boolean;
}
interface Front { view: 'front'; sh: number | readonly [number, number]; elbow: AB; hand: AB; seated?: boolean; load?: 'db' | 'handle'; cable?: P; props?: string }
export type Pose = Side | Front;

const SEAT = 'M78 122H122M84 122V74';
export const POSES: Record<string, Pose> = {
  bench: { view: 'side', hip: [142, 98], torso: -90, foot: [176, 146], hand: [[108, 82], [98, 48]], elbowDir: 1, load: 'plate', props: 'M72 108H158M84 108V148M146 108V148' },
  jmPress: { view: 'side', hip: [142, 98], torso: -90, foot: [176, 146], elbow: [[97, 73], [116, 82]], hand: [[98, 48], [93, 70]], load: 'plate', props: 'M72 108H158M84 108V148M146 108V148' },
  inclinePress: { view: 'side', hip: [132, 116], torso: -52, foot: [172, 146], hand: [[116, 74], [100, 38]], elbowDir: 1, load: 'db', props: 'M88 92L124 126H156M112 118V148M146 126V148' },
  machinePress: { view: 'side', hip: [98, 110], torso: -6, foot: [134, 146], hand: [[114, 74], [143, 70]], elbowDir: 1, load: 'handle', pad: 'back', props: 'M80 121H122M100 121V148' },
  dip: { view: 'side', hip: [[112, 88], [104, 108]], torso: [14, 32], foot: [[86, 134], [78, 148]], hand: [122, 92], elbowDir: 1, kneeDir: -1, load: 'none', props: 'M104 94H142M134 94V150' },
  pushup: { view: 'side', hip: [[128, 116], [133, 133]], torso: [66, 82], foot: [62, 145], hand: [168, 147], elbowDir: 1, kneeDir: 1, load: 'none', props: 'M40 151H200' },
  pulldown: { view: 'side', hip: [106, 112], torso: [-6, -14], foot: [138, 146], hand: [[112, 24], [114, 62]], elbowDir: 1, load: 'handle', cable: [112, 2], props: 'M88 123H124M106 123V148M118 97H140' },
  pullup: { view: 'side', hip: [[110, 104], [106, 70]], torso: [0, 6], foot: [[88, 142], [82, 108]], hand: [112, 12], elbowDir: 1, kneeDir: 1, load: 'none', props: 'M84 10H140' },
  seatedRow: { view: 'side', hip: [88, 120], torso: [14, -6], foot: [156, 116], hand: [[146, 88], [106, 98]], elbowDir: 1, load: 'handle', cable: [212, 100], props: 'M66 131H112M166 98V136M212 60V148' },
  chestRow: { view: 'side', hip: [92, 114], torso: 6, foot: [126, 146], hand: [[146, 80], [106, 90]], elbowDir: 1, load: 'handle', pad: 'front', props: 'M74 125H112M92 125V148M112 100V148' },
  bentRow: { view: 'side', hip: [80, 88], torso: 62, foot: [102, 146], hand: [[120, 118], [104, 92]], elbowDir: 1, load: 'plate', props: 'M50 151H190' },
  pullover: { view: 'side', hip: [86, 78], torso: 24, foot: [92, 146], hand: [[151, 22], [112, 88]], elbowDir: 1, load: 'handle', cable: [206, 6], props: 'M206 4V151H50' },
  facePull: { view: 'side', hip: [84, 76], torso: -4, foot: [94, 146], hand: [[131, 34], [106, 30]], elbowDir: -1, load: 'handle', cable: [206, 28], props: 'M206 4V151H50' },
  hinge: { view: 'side', hip: [[98, 76], [74, 86]], torso: [4, 68], foot: [102, 146], hand: [[106, 82], [114, 120]], elbowDir: 1, load: 'plate', props: 'M50 151H190' },
  squat: { view: 'side', hip: [[108, 75], [82, 110]], torso: [4, 38], foot: [110, 146], handRel: [14, 6], elbowDir: 1, load: 'plate', at: 'sh', props: 'M50 151H190' },
  hackSquat: { view: 'side', hip: [[108, 80], [126, 113]], torso: -28, foot: [150, 136], handRel: [12, 14], elbowDir: 1, load: 'none', pad: 'back', props: 'M56 14L124 146M138 146L176 132M100 151H190' },
  legPress: { view: 'side', hip: [82, 122], torso: -48, foot: [[138, 78], [112, 96]], hand: [92, 118], elbowDir: 1, kneeDir: 1, load: 'none', press: true, props: 'M36 90L70 128H104M70 128V148M104 128V148M96 150L186 60' },
  legExtension: { view: 'side', hip: [92, 98], torso: -8, foot: [[124, 134], [165, 90]], knee: [128, 97], hand: [100, 101], elbowDir: 1, load: 'handle', at: 'foot', pad: 'back', props: 'M74 110H128M98 110V148M80 148H140' },
  seatedLegCurl: { view: 'side', hip: [92, 98], torso: 4, foot: [[164, 92], [114, 131]], knee: [128, 97], hand: [112, 88], elbowDir: 1, load: 'handle', at: 'foot', pad: 'back', props: 'M74 110H128M98 110V148M80 148H140M112 82H130' },
  lyingLegCurl: { view: 'side', hip: [112, 98], torso: -90, foot: [[185, 100], [156, 62]], knee: [149, 98], hand: [58, 122], elbowDir: 1, load: 'handle', at: 'foot', props: 'M58 109H150M74 109V148M138 109V148' },
  lunge: { view: 'side', hip: [[108, 80], [104, 106]], torso: 8, foot: [134, 146], foot2: [58, 116], handRel: [2, 51], elbowDir: 1, load: 'db', props: 'M36 124H76M44 124V150M70 124V150M36 151H190' },
  hipThrust: { view: 'side', hip: [[98, 126], [114, 94]], torso: [-39.5, -87], foot: [150, 146], hand: [[94, 108], [104, 84]], elbowDir: -1, load: 'plate', at: 'hip', props: 'M36 100H78M44 100V150M70 100V150M36 151H190' },
  calfRaise: { view: 'side', hip: [[100, 80], [100, 70]], torso: 2, foot: [[100, 150], [100, 140]], toe: [112, 144], handRel: [12, 8], elbowDir: 1, load: 'none', props: 'M106 149H134V154H70' },
  seatedCalf: { view: 'side', hip: [82, 108], torso: 2, foot: [[122, 143], [122, 133]], toe: [134, 139], hand: [114, 96], elbowDir: 1, load: 'plate', at: 'knee', props: 'M62 119H100M82 119V148M128 144H146V151H70' },
  preacherCurl: { view: 'side', hip: [84, 114], torso: 12, foot: [114, 146], elbow: [112, 90], hand: [[131, 107], [114, 65]], load: 'handle', props: 'M66 125H102M84 125V148M100 82L132 114M118 102V148' },
  curl: { view: 'side', hip: [100, 76], torso: 0, foot: [104, 146], elbow: [100, 58], hand: [[106, 83], [117, 39]], load: 'plate', props: 'M50 151H160' },
  pushdown: { view: 'side', hip: [94, 76], torso: 7, foot: [98, 146], elbow: [104, 57], hand: [[128, 47], [114, 81]], load: 'handle', cable: [132, 4], props: 'M132 3H166V151H50' },
  overheadExt: { view: 'side', hip: [96, 84], torso: 10, foot: [102, 148], elbow: [116, 19], hand: [[92, 28], [139, 8]], load: 'handle', cable: [30, 70], props: 'M30 40V151H160' },
  crunchMachine: { view: 'side', hip: [100, 112], torso: [-14, 34], foot: [136, 146], handRel: [14, -8], elbowDir: 1, load: 'handle', pad: 'back', props: 'M82 123H122M102 123V148' },
  cableCrunch: { view: 'side', hip: [90, 112], torso: [8, 72], foot: [64, 146], knee: [98, 146], handRel: [12, -12], elbowDir: 1, load: 'handle', cable: [140, 4], props: 'M140 3H180V151H40' },
  legRaise: { view: 'side', hip: [110, 90], torso: 0, foot: [[112, 157], [172, 74]], hand: [112, 4], elbowDir: 1, load: 'none', props: 'M84 3H140' },
  pecDeck: { view: 'front', sh: 62, elbow: [[43, 64], [26, 78]], hand: [[62, 50], [6, 66]], seated: true, load: 'handle', props: 'M120 60V122M92 124H148M120 124V150' },
  cableFly: { view: 'front', sh: 38, elbow: [[42, 46], [30, 60]], hand: [[66, 38], [5, 74]], load: 'handle', cable: [104, 6], props: 'M16 4V151M224 4V151M16 151H224' },
  lateralRaise: { view: 'front', sh: 38, elbow: [[24, 63], [42, 38]], hand: [[25, 88], [67, 35]], load: 'db', props: 'M60 151H180' },
  shoulderPress: { view: 'front', sh: 66, elbow: [[41, 78], [30, 42]], hand: [[37, 53], [19, 19]], seated: true, load: 'db', props: 'M92 124H148M120 124V150' },
  shrug: { view: 'front', sh: [42, 34], elbow: [[23, 66], [23, 58]], hand: [[24, 91], [24, 83]], load: 'db', props: 'M60 151H180' },
};

/** Capas de la figura, de atrás adelante. Las «hot» son los músculos que trabajan. */
export interface Frame { far: string; torso: string; hotTorso: string; leg: string; hotLeg: string; arm: string; hotArm: string; load: string; hub: string; cable: string; pad: string }
const TORSO = 44, ARM = 26, LEG = 37;
const n = (v: number) => Math.round(v * 10) / 10;
const at = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const disc = (c: P, r: number) => `M${n(c[0] - r)} ${n(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
/** Cápsula de grosor variable entre dos puntos: el volumen de un brazo, un muslo o el tronco. */
function cap(a: P, b: P, ra: number, rb: number): string {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (d <= Math.abs(ra - rb) + 0.1) return ra > rb ? disc(a, ra) : disc(b, rb);
  const th = Math.atan2(b[1] - a[1], b[0] - a[0]), f = Math.acos((ra - rb) / d), p = (c: P, r: number, g: number) => `${n(c[0] + r * Math.cos(g))} ${n(c[1] + r * Math.sin(g))}`;
  return `M${p(a, ra, th + f)}L${p(b, rb, th + f)}A${rb} ${rb} 0 ${f > Math.PI / 2 ? 1 : 0} 0 ${p(b, rb, th - f)}L${p(a, ra, th - f)}A${ra} ${ra} 0 ${f < Math.PI / 2 ? 1 : 0} 0 ${p(a, ra, th + f)}Z`;
}
/** Tramo de músculo a lo largo de un hueso, desplazado hacia uno de sus lados. */
function along(a: P, b: P, from: number, to: number, off: number, r0: number, r1: number): string {
  const d = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])), nx = (-(b[1] - a[1]) / d) * off, ny = ((b[0] - a[0]) / d) * off, p = at(a, b, from), q = at(a, b, to);
  return cap([p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], r0, r1);
}

/** Devuelve los trazos de la figura en el instante t (0 = inicio, 1 = final), con los músculos indicados encendidos. */
export function frame(pose: Pose, t: number, on: ReadonlySet<Muscle> = new Set()): Frame {
  const pt = (p: P) => `${n(p[0])} ${n(p[1])}`, has = (...m: Muscle[]) => m.some((x) => on.has(x));
  const mixAt = (v: AB, k: number): P => (typeof v[0] === 'number' ? (v as P) : at((v as readonly [P, P])[0], (v as readonly [P, P])[1], k)), mix = (v: AB) => mixAt(v, t);
  const numAt = (v: number | readonly [number, number], k: number) => (typeof v === 'number' ? v : v[0] * (1 - k) + v[1] * k);
  const shape = (kind: string | undefined, c: P) => (kind === 'plate' ? disc(c, 14) : kind === 'db' ? `M${n(c[0] - 11)} ${n(c[1] - 6)}h6v12h-6zM${n(c[0] + 5)} ${n(c[1] - 6)}h6v12h-6zM${n(c[0] - 5)} ${n(c[1] - 1.8)}h10v3.6h-10z` : kind === 'handle' ? disc(c, 5) : '');
  const ik = (a: P, b: P, l: number, dir: number): P => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, l * l - (d / 2) ** 2));
    return [(a[0] + b[0]) / 2 + (-dy / d) * h * dir, (a[1] + b[1]) / 2 + (dx / d) * h * dir];
  };
  if (pose.view === 'front') {
    const y = numAt(pose.sh, t), e = mix(pose.elbow), h = mix(pose.hand), hipY = y + TORSO, both = (f: (X: (x: number, yy: number) => P) => string) => f((x, yy) => [120 + x, yy]) + f((x, yy) => [120 - x, yy]);
    const hands: P[] = [[120 + h[0], h[1]], [120 - h[0], h[1]]];
    return {
      far: '',
      torso: `M${n(104)} ${n(y + 1)}C106 ${n(y - 5)} 114 ${n(y - 6)} 120 ${n(y - 6)}C126 ${n(y - 6)} 134 ${n(y - 5)} 136 ${n(y + 1)}C137 ${n(y + 12)} 133 ${n(y + 20)} 130 ${n(y + 29)}C130 ${n(y + 36)} 132 ${n(y + 40)} 132 ${n(hipY + 3)}C126 ${n(hipY + 8)} 114 ${n(hipY + 8)} 108 ${n(hipY + 3)}C108 ${n(y + 40)} 110 ${n(y + 36)} 110 ${n(y + 29)}C107 ${n(y + 20)} 103 ${n(y + 12)} 104 ${n(y + 1)}Z${cap([120, y - 3], [120, y - 13], 4.6, 4)}${cap([120, y - 18], [120, y - 23], 6.4, 7.2)}`,
      hotTorso: [has('pecho') && both((X) => cap(X(4.5, y + 8), X(11, y + 6.5), 4.6, 4.2)), has('trapecio') && both((X) => cap(X(1.5, y - 7), X(10, y - 2.5), 2.6, 2.4)), has('espalda') && both((X) => cap(X(13, y + 12), X(9.5, y + 24), 3.4, 2))].filter(Boolean).join(''),
      leg: both((X) => (pose.seated ? cap(X(7, hipY + 1), X(20, hipY + 13), 8, 7) + cap(X(20, hipY + 13), X(20, 146), 6.2, 3.4) + cap(X(20, 147), X(25, 149), 3, 2.4) : cap(X(7, hipY + 2), X(11, 114), 8.2, 5.6) + cap(X(11, 114), X(12, 146), 5.6, 3.2) + cap(X(12, 147), X(18, 149), 3, 2.4))),
      hotLeg: '',
      arm: both((X) => cap(X(16, y + 3), X(e[0], e[1]), 5.6, 4.2) + cap(X(e[0], e[1]), X(h[0], h[1]), 4.2, 2.8) + disc(X(h[0], h[1]), 3.2)),
      hotArm: [has('hombro', 'hombro_post') && both((X) => cap(X(16, y + 2), at(X(16, y + 2), X(e[0], e[1]), 0.24), 5.8, 4.6)), has('triceps', 'biceps') && both((X) => along(X(16, y + 3), X(e[0], e[1]), 0.4, 0.82, 0, 3.6, 3.2))].filter(Boolean).join(''),
      pad: '', load: hands.map((c) => shape(pose.load, c)).join(''), hub: '', cable: pose.cable ? hands.map((c, i) => `M${pt(c)}L${120 + (i ? -1 : 1) * pose.cable![0]} ${pose.cable![1]}`).join('') : '',
    };
  }
  const joints = (k: number) => {
    const a = (numAt(pose.torso, k) * Math.PI) / 180, u: P = [Math.sin(a), -Math.cos(a)], f: P = [Math.cos(a), Math.sin(a)], hip = mixAt(pose.hip, k), sh: P = [hip[0] + u[0] * TORSO, hip[1] + u[1] * TORSO], foot = mixAt(pose.foot, k), rel = pose.handRel ? mixAt(pose.handRel, k) : null;
    const hand: P = pose.hand ? mixAt(pose.hand, k) : [sh[0] + rel![0], sh[1] + rel![1]];
    return { u, f, hip, sh, foot, hand, elbow: pose.elbow ? mixAt(pose.elbow, k) : ik(sh, hand, ARM, pose.elbowDir ?? 1), knee: pose.knee ? mixAt(pose.knee, k) : ik(hip, foot, LEG, pose.kneeDir ?? -1) };
  };
  const { u, f, hip, sh, foot, hand, elbow, knee } = joints(t);
  // El lado del bíceps y del femoral se decide con la articulación más doblada, para que no salte al estirarse.
  const flex = (get: (j: ReturnType<typeof joints>) => [P, P, P]) => [joints(0), joints(0.5), joints(1)].map((j) => { const [a, b, c] = get(j), x = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); return x; }).reduce((p, q) => (Math.abs(q) > Math.abs(p) ? q : p), 0) >= 0 ? 1 : -1;
  const arm = flex((j) => [j.sh, j.elbow, j.hand]), leg = flex((j) => [j.hip, j.knee, j.foot]);
  const toe: P = pose.toe ? mix(pose.toe) : pose.press ? [foot[0] - 7, foot[1] - 9] : [foot[0] + 11, foot[1] + 1];
  const T = (up: number, out = 0): P => [hip[0] + u[0] * up + f[0] * out, hip[1] + u[1] * up + f[1] * out];
  const armOf = (dx: number, dy: number) => { const m = (p: P): P => [p[0] + dx, p[1] + dy]; return cap(m(sh), m(elbow), 5.8, 4.2) + cap(m(elbow), m(hand), 4.2, 2.8) + disc(m(hand), 3.3); };
  const legOf = (k: P, ft: P, to: P, dx: number, dy: number) => { const m = (p: P): P => [p[0] + dx, p[1] + dy]; return cap(m(hip), m(k), 9, 6) + cap(m(k), m(ft), 5.8, 3.3) + cap(m(ft), m(to), 3.2, 2.2); };
  const where = { hand, sh, hip, foot, knee }[pose.at ?? 'hand'], off = pose.pad === 'back' ? -14 : 14;
  const k2 = pose.foot2 && ik(hip, pose.foot2, LEG, -1);
  return {
    far: armOf(4, -2.5) + (pose.foot2 ? legOf(k2!, pose.foot2, [pose.foot2[0] + 8, pose.foot2[1] + 7], 2, -1) : legOf(knee, foot, toe, 5, -2)),
    torso: cap(T(35, 0.5), T(16, 0), 11, 8) + cap(T(16, 0), T(1, 0), 8, 9.4) + cap(T(44, 0), T(56, 1), 4.6, 4) + cap(T(60, 1.5), T(65, 2), 6.4, 7.4),
    hotTorso: [
      has('pecho') && cap(T(37, 6.5), T(28, 6.5), 4.6, 3.8), has('espalda') && cap(T(37, -6), T(18, -4.5), 4.8, 3), has('trapecio') && cap(T(49, -2), T(40, -6), 2.6, 3.4), has('lumbar') && cap(T(17, -4.5), T(7, -5), 3, 3.4),
      has('abdomen') && cap(T(24, 4.8), T(6, 4.8), 3.2, 3.4), has('oblicuo') && cap(T(22, 0), T(10, 0), 3.6, 3.6),
    ].filter(Boolean).join(''),
    leg: legOf(knee, foot, toe, 0, 0),
    hotLeg: [
      has('gluteo') && cap(T(3, -4.5), at(hip, knee, 0.14), 6, 5.4), has('cuadriceps') && along(hip, knee, 0.18, 0.86, -2.6 * leg, 5.4, 3.4), has('femoral') && along(hip, knee, 0.24, 0.88, 2.8 * leg, 5, 3), has('aductor') && along(hip, knee, 0.12, 0.6, 0, 5, 3.6),
      has('gemelo') && along(knee, foot, 0.12, 0.6, 1.4 * leg, 4.4, 2.8),
    ].filter(Boolean).join(''),
    arm: armOf(0, 0),
    hotArm: [
      has('hombro', 'hombro_post') && cap(sh, at(sh, elbow, 0.22), 6, 4.8), has('biceps') && along(sh, elbow, 0.34, 0.86, 1.8 * arm, 3.5, 2.8), has('triceps') && along(sh, elbow, 0.3, 0.88, -1.9 * arm, 3.6, 2.7), has('antebrazo') && along(elbow, hand, 0.1, 0.7, 0, 3.6, 2.6),
    ].filter(Boolean).join(''),
    load: shape(pose.load, where), hub: pose.load === 'plate' ? disc(where, 4) : '', cable: pose.cable ? `M${pt(pose.cable)}L${pt(hand)}` : '',
    pad: pose.pad ? `M${pt(T(2, off))}L${pt(T(44, off))}` : pose.press ? `M${n(foot[0] + 12)} ${n(foot[1] + 12)}L${n(foot[0] - 14)} ${n(foot[1] - 14)}` : '',
  };
}
/** Fotogramas precalculados: la animación solo elige cuál mostrar, sin trabajo en cada refresco. */
export const FRAMES = 16;
const cache = new Map<string, Frame[]>();
export function framesOf(name: string, muscles: readonly Muscle[] = []): Frame[] | null {
  const pose = POSES[name], key = `${name}|${muscles.join()}`;
  if (!pose) return null;
  let f = cache.get(key);
  if (!f) { const on = new Set(muscles); cache.set(key, (f = Array.from({ length: FRAMES + 1 }, (_, i) => frame(pose, i / FRAMES, on)))); }
  return f;
}
