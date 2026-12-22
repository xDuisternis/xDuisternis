import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { MUSCLE_LABEL, type Muscle } from '../domain/types';
import paths from './bodyPaths.json';
import { C } from './theme';

/** Trazados de react-native-body-highlighter (MIT). */
const FRONT: Record<string, Muscle> = { chest: 'pecho', obliques: 'oblicuo', abs: 'abdomen', biceps: 'biceps', triceps: 'triceps', trapezius: 'trapecio', deltoids: 'hombro', adductors: 'aductor', quadriceps: 'cuadriceps', calves: 'gemelo', forearm: 'antebrazo' };
const BACK: Record<string, Muscle> = { trapezius: 'trapecio', deltoids: 'hombro_post', 'upper-back': 'espalda', triceps: 'triceps', 'lower-back': 'lumbar', forearm: 'antebrazo', gluteal: 'gluteo', adductors: 'aductor', hamstring: 'femoral', calves: 'gemelo' };
/** Escala secuencial de un solo tono: de carbón a bronce encendido. */
const ramp = (v: number) => (v <= 0 ? '#3A3632' : v < 0.34 ? '#5C4326' : v < 0.67 ? '#93672F' : v < 1 ? '#C28D50' : '#E3BC7E');

/** Figura con los músculos iluminados según su intensidad (0 a 1). */
export const BodyMap = memo(function BodyMap({ levels, side, height, crop }: { levels: Partial<Record<Muscle, number>>; side: 'front' | 'back'; height: number; crop?: 'upper' | 'lower' }) {
  const map = side === 'front' ? FRONT : BACK, x0 = side === 'front' ? 0 : 724;
  const [y, h] = crop === 'upper' ? [100, 740] : crop === 'lower' ? [660, 760] : [100, 1290];
  const vw = 600, lit = (Object.keys(levels) as Muscle[]).filter((m) => (levels[m] ?? 0) > 0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Músculos, vista ${side === 'front' ? 'frontal' : 'posterior'}: ${lit.map((m) => MUSCLE_LABEL[m]).join(', ') || 'ninguno'}`}>
      <Svg width={(height * vw) / h} height={height} viewBox={`${x0 + 62} ${y} ${vw} ${h}`}>
        <Defs><LinearGradient id="body" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#4A4540" /><Stop offset="1" stopColor="#302D2A" /></LinearGradient></Defs>
        {paths[side].map(({ s, d }) => { const m = map[s], v = m ? levels[m] ?? 0 : 0; return <Path key={s} d={d} fill={v > 0 ? ramp(v) : m ? 'url(#body)' : '#2B2826'} stroke={C.bg} strokeWidth={2} />; })}
      </Svg>
    </View>
  );
});
export const BACK_ONLY: Muscle[] = ['espalda', 'hombro_post', 'lumbar', 'gluteo', 'femoral', 'gemelo'];
