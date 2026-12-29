import { memo, useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { MUSCLE_LABEL, type Muscle } from '../domain/types';
import paths from './bodyPaths.json';
import { heat } from './theme';

/** Trazados de react-native-body-highlighter (MIT). */
const FRONT: Record<string, Muscle> = { chest: 'pecho', obliques: 'oblicuo', abs: 'abdomen', biceps: 'biceps', triceps: 'triceps', trapezius: 'trapecio', deltoids: 'hombro', adductors: 'aductor', quadriceps: 'cuadriceps', calves: 'gemelo', forearm: 'antebrazo' };
const BACK: Record<string, Muscle> = { trapezius: 'trapecio', deltoids: 'hombro_post', 'upper-back': 'espalda', triceps: 'triceps', 'lower-back': 'lumbar', forearm: 'antebrazo', gluteal: 'gluteo', adductors: 'aductor', hamstring: 'femoral', calves: 'gemelo' };
type Levels = Partial<Record<Muscle, number>>;
type Side = 'front' | 'back';
const TOP = 90, BOTTOM = 1350;
/** El cuerpo apagado se dibuja en dos trazos, uno por tono: cada trazo suelto es una vista nativa y aquí habría una veintena por figura. */
const merge = (side: Side, on: boolean) => { const map = side === 'front' ? FRONT : BACK; return paths[side].filter(({ s }) => !!map[s] === on).map((x) => x.d).join(' '); };
const COLD = { front: { skin: merge('front', false), muscle: merge('front', true) }, back: { skin: merge('back', false), muscle: merge('back', true) } };

/** Intensidad en 50 pasos: los músculos que coinciden comparten degradado. */
const step = (v: number) => Math.round(v * 50);
/** Halos agrupados por intensidad: los músculos igual de encendidos comparten trazo. */
const glow = (hot: { d: string; v: number }[]) => { const by = new Map<number, string>(); for (const { d, v } of hot) if (v >= 0.35) { const k = Math.round(v * 10) / 10; by.set(k, by.has(k) ? `${by.get(k)} ${d}` : d); } return [...by].sort((a, b) => a[0] - b[0]); };
/** Cuerpo de acero frío con los músculos al rojo según su intensidad (0 a 1). El halo son trazos anchos y casi transparentes: no necesita filtros. */
const Figure = memo(function Figure({ levels, side, flat }: { levels: Levels; side: Side; flat?: boolean }) {
  const map = side === 'front' ? FRONT : BACK, id = useId().replace(/\W/g, ''), hot = paths[side].flatMap(({ s, d }) => { const v = map[s] ? levels[map[s]] ?? 0 : 0; return v > 0.02 ? [{ s, d, v }] : []; });
  return (
    <>
      <Defs>
        <LinearGradient id={`b${id}`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={BOTTOM}><Stop offset="0" stopColor="#4B4E67" /><Stop offset="0.55" stopColor="#303245" /><Stop offset="1" stopColor="#1F2030" /></LinearGradient>
        <LinearGradient id={`s${id}`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={BOTTOM}><Stop offset="0" stopColor="#363849" /><Stop offset="1" stopColor="#191A26" /></LinearGradient>
        {[...new Set(hot.map((h) => step(h.v)))].map((v) => <LinearGradient key={v} id={`h${v}${id}`} x1="0" y1="0" x2="0.25" y2="1"><Stop offset="0" stopColor={heat(v / 50 + 0.14)} /><Stop offset="1" stopColor={heat(Math.max(0.12, v / 50 - 0.16))} /></LinearGradient>)}
      </Defs>
      <Path d={COLD[side].skin} fill={`url(#s${id})`} stroke="#0D0D14" strokeWidth={3} />
      <Path d={COLD[side].muscle} fill={`url(#b${id})`} stroke="#0D0D14" strokeWidth={3} />
      {!flat && glow(hot).map(([v, d]) => <G key={`g${v}`} opacity={v}><Path d={d} fill="none" stroke={heat(v)} strokeWidth={64} strokeOpacity={0.07} strokeLinejoin="round" /><Path d={d} fill="none" stroke={heat(v)} strokeWidth={34} strokeOpacity={0.11} strokeLinejoin="round" /><Path d={d} fill="none" stroke={heat(v)} strokeWidth={14} strokeOpacity={0.2} strokeLinejoin="round" /></G>)}
      {hot.map(({ s, d, v }) => <Path key={`h${s}`} d={d} fill={`url(#h${step(v)}${id})`} stroke="#0D0D14" strokeWidth={3} />)}
    </>
  );
});
export const BodyMap = memo(function BodyMap({ levels, side, height }: { levels: Levels; side: Side; height: number }) {
  const h = 1290, vw = 600, lit = (Object.keys(levels) as Muscle[]).filter((m) => (levels[m] ?? 0) > 0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Músculos, vista ${side === 'front' ? 'frontal' : 'posterior'}: ${lit.map((m) => MUSCLE_LABEL[m]).join(', ') || 'ninguno'}`}>
      <Svg width={(height * vw) / h} height={height} viewBox={`${(side === 'front' ? 0 : 724) + 62} 84 ${vw} ${h}`}><Figure levels={levels} side={side} /></Svg>
    </View>
  );
});

/** Encuadre de cada músculo: vista, centro y ancho de la ventana sobre la figura. */
const FRAME: Record<Muscle, [Side, number, number, number]> = {
  pecho: ['front', 364, 392, 350], hombro: ['front', 364, 372, 400], abdomen: ['front', 364, 570, 360], oblicuo: ['front', 364, 550, 340], biceps: ['front', 232, 440, 260], antebrazo: ['front', 175, 580, 300], cuadriceps: ['front', 364, 815, 400], aductor: ['front', 364, 770, 360],
  espalda: ['back', 1085, 440, 380], trapecio: ['back', 1085, 370, 360], lumbar: ['back', 1085, 560, 350], hombro_post: ['back', 1085, 380, 400], triceps: ['back', 950, 450, 290], gluteo: ['back', 1085, 700, 360], femoral: ['back', 1085, 875, 400], gemelo: ['back', 1085, 1120, 380],
};
/** Miniatura de un ejercicio: el músculo que trabaja, de cerca. */
export const MuscleThumb = memo(function MuscleThumb({ levels, focus, size = 56 }: { levels: Levels; focus?: Muscle; size?: number }) {
  const [side, cx, cy, w] = FRAME[focus ?? 'pecho'];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size * 0.28, overflow: 'hidden', backgroundColor: '#0E0E15', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
      <Svg width={size - 2} height={size - 2} viewBox={`${cx - w / 2} ${cy - w / 2} ${w} ${w}`}><Figure levels={focus ? levels : {}} side={side} /></Svg>
    </View>
  );
});
export const BACK_ONLY: Muscle[] = ['espalda', 'hombro_post', 'lumbar', 'gluteo', 'femoral', 'gemelo'];
