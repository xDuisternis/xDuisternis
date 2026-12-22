/**
 * Ilustraciones propias: una figura articulada con dos posiciones (inicio y final) por ejercicio.
 * Codos y rodillas se resuelven por cinemática inversa, así que basta con colocar cadera, manos y pies.
 */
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

export interface Frame { limbs: string; torso: string; head: string; load: string; cable: string; pad: string }
const TORSO = 44, ARM = 26, LEG = 37;

/** Devuelve los trazos de la figura en el instante t (0 = inicio, 1 = final). */
export function frame(pose: Pose, t: number): Frame {
  const n = (v: number) => Math.round(v * 10) / 10;
  const pt = (p: P) => `${n(p[0])} ${n(p[1])}`;
  const mix = (v: AB): P => (typeof v[0] === 'number' ? (v as P) : [(v as readonly [P, P])[0][0] * (1 - t) + (v as readonly [P, P])[1][0] * t, (v as readonly [P, P])[0][1] * (1 - t) + (v as readonly [P, P])[1][1] * t]);
  const num = (v: number | readonly [number, number]) => (typeof v === 'number' ? v : v[0] * (1 - t) + v[1] * t);
  const disc = (c: P, r: number) => `M${n(c[0] - r)} ${n(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const shape = (kind: string | undefined, c: P) => (kind === 'plate' ? disc(c, 13) + disc(c, 3) : kind === 'db' ? `M${n(c[0] - 9)} ${n(c[1] - 5)}h5v10h-5zM${n(c[0] + 4)} ${n(c[1] - 5)}h5v10h-5zM${n(c[0] - 4)} ${n(c[1] - 1.5)}h8v3h-8z` : kind === 'handle' ? disc(c, 5) : '');
  const ik = (a: P, b: P, l: number, dir: number): P => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(1, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, l * l - (d / 2) ** 2));
    return [(a[0] + b[0]) / 2 + (-dy / d) * h * dir, (a[1] + b[1]) / 2 + (dx / d) * h * dir];
  };
  if (pose.view === 'front') {
    const y = num(pose.sh), e = mix(pose.elbow), h = mix(pose.hand), hipY = y + TORSO;
    const side = (s: 1 | -1) => {
      const X = (v: number) => 120 + s * v;
      const leg = pose.seated ? `M${X(8)} ${n(hipY)}L${X(20)} ${n(hipY + 12)}L${X(20)} 147L${X(28)} 147` : `M${X(8)} ${n(hipY)}L${X(12)} 114L${X(13)} 147L${X(20)} 147`;
      return `M${X(16)} ${n(y)}L${n(X(e[0]))} ${n(e[1])}L${n(X(h[0]))} ${n(h[1])}${leg}`;
    };
    const hands: P[] = [[120 + h[0], h[1]], [120 - h[0], h[1]]];
    return {
      limbs: side(1) + side(-1), torso: `M104 ${n(y)}H136L130 ${n(hipY)}H110Z`, head: disc([120, y - 18], 8.5), pad: '',
      load: hands.map((c) => shape(pose.load, c)).join(''), cable: pose.cable ? hands.map((c, i) => `M${pt(c)}L${120 + (i ? -1 : 1) * pose.cable![0]} ${pose.cable![1]}`).join('') : '',
    };
  }
  const a = (num(pose.torso) * Math.PI) / 180, u: P = [Math.sin(a), -Math.cos(a)], hip = mix(pose.hip);
  const sh: P = [hip[0] + u[0] * TORSO, hip[1] + u[1] * TORSO], foot = mix(pose.foot);
  const rel = pose.handRel ? mix(pose.handRel) : null;
  const hand: P = pose.hand ? mix(pose.hand) : [sh[0] + rel![0], sh[1] + rel![1]];
  const elbow = pose.elbow ? mix(pose.elbow) : ik(sh, hand, ARM, pose.elbowDir ?? 1), knee = pose.knee ? mix(pose.knee) : ik(hip, foot, LEG, pose.kneeDir ?? -1);
  const toe: P = pose.toe ? mix(pose.toe) : pose.press ? [foot[0] - 7, foot[1] - 9] : [foot[0] + 11, foot[1] + 1];
  const back = pose.foot2 ? `M${pt(hip)}L${pt(ik(hip, pose.foot2, LEG, -1))}L${pt(pose.foot2)}` : '';
  const at = { hand, sh, hip, foot, knee }[pose.at ?? 'hand'];
  const off = pose.pad === 'back' ? -11 : 11, nrm: P = [-u[1] * off, u[0] * off];
  return {
    limbs: `M${pt(sh)}L${pt(elbow)}L${pt(hand)}M${pt(hip)}L${pt(knee)}L${pt(foot)}L${pt(toe)}${back}`,
    torso: `M${pt(sh)}L${pt(hip)}`, head: disc([sh[0] + u[0] * 17, sh[1] + u[1] * 17], 8.5), load: shape(pose.load, at),
    cable: pose.cable ? `M${pt(pose.cable)}L${pt(hand)}` : '',
    pad: pose.pad ? `M${n(hip[0] + nrm[0])} ${n(hip[1] + nrm[1])}L${n(sh[0] + nrm[0])} ${n(sh[1] + nrm[1])}` : pose.press ? `M${n(foot[0] + 12)} ${n(foot[1] + 12)}L${n(foot[0] - 14)} ${n(foot[1] - 14)}` : '',
  };
}
/** Fotogramas precalculados: la animación solo elige cuál mostrar, sin trabajo en cada refresco. */
export const FRAMES = 16;
const cache = new Map<string, Frame[]>();
export function framesOf(name: string): Frame[] | null {
  const pose = POSES[name];
  if (!pose) return null;
  let f = cache.get(name);
  if (!f) cache.set(name, (f = Array.from({ length: FRAMES + 1 }, (_, i) => frame(pose, i / FRAMES))));
  return f;
}
