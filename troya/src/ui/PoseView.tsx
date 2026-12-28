import { useEffect, useId } from 'react';
import { View } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Muscle } from '../domain/types';
import { FRAMES, framesOf, POSES, type Frame } from './poses';

const APath = Animated.createAnimatedComponent(Path);
/** Un trazo que recorre fotogramas precalculados en el hilo de interfaz: no provoca renders de React. */
function Moving({ frames, t, ...p }: { frames: string[]; t: SharedValue<number> } & Omit<React.ComponentProps<typeof Path>, 'd'>) {
  const animatedProps = useAnimatedProps(() => ({ d: frames[Math.round(t.value * FRAMES)] }));
  return <APath {...p} d={frames[0]} animatedProps={animatedProps} />;
}
const EDGE = '#0E0E15';
/** Maniquí animado con el recorrido del ejercicio y los músculos que trabajan encendidos. Se detiene si el usuario pide menos movimiento. */
export function PoseView({ pose, height, name, muscles }: { pose: string; height: number; name: string; muscles: Muscle[] }) {
  const f = framesOf(pose, muscles), focused = useIsFocused(), still = useReducedMotion(), id = useId().replace(/\W/g, '');
  const t = useSharedValue(0);
  useEffect(() => {
    if (!f || !focused || still) { cancelAnimation(t); return; }
    const ease = { duration: 1100, easing: Easing.inOut(Easing.cubic) };
    t.value = 0;
    t.value = withRepeat(withSequence(withDelay(350, withTiming(1, ease)), withDelay(250, withTiming(0, { ...ease, duration: 1500 }))), -1);
    return () => cancelAnimation(t);
  }, [f, focused, still, t]);
  if (!f) return null;
  const layer = (k: keyof Frame, p: Omit<React.ComponentProps<typeof Path>, 'd'>) => (f[0][k] ? <Moving t={t} frames={f.map((x) => x[k])} {...p} /> : null);
  const body = `url(#b${id})`, hot = `url(#h${id})`, rim = { stroke: EDGE, strokeWidth: 2.4, strokeLinejoin: 'round' as const, fill: EDGE }, halo = { stroke: '#FF5A36', strokeWidth: 7, strokeOpacity: 0.22, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Recorrido de ${name}`}>
      <Svg width={(height * 210) / 164} height={height} viewBox="14 -6 210 164" key={pose}>
        <Defs>
          <LinearGradient id={`b${id}`} gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="120" y2="156"><Stop offset="0" stopColor="#E3E6F5" /><Stop offset="0.5" stopColor="#A9AEC9" /><Stop offset="1" stopColor="#6E7391" /></LinearGradient>
          <LinearGradient id={`h${id}`} gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="120" y2="156"><Stop offset="0" stopColor="#FFB054" /><Stop offset="0.55" stopColor="#FF6036" /><Stop offset="1" stopColor="#E23A4A" /></LinearGradient>
          <LinearGradient id={`p${id}`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#5C6080" /><Stop offset="1" stopColor="#2C2E42" /></LinearGradient>
        </Defs>
        <Path d={POSES[pose].props ?? ''} stroke="#34364B" strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {layer('cable', { stroke: '#7B7F9C', strokeWidth: 1.4, fill: 'none' })}
        {layer('pad', { stroke: '#3D4058', strokeWidth: 7, strokeLinecap: 'round', fill: 'none' })}
        {layer('far', { fill: '#3E415A' })}
        {layer('torso', { fill: body })}
        {layer('hotTorso', halo)}{layer('hotTorso', { fill: hot })}
        {layer('leg', rim)}{layer('leg', { fill: body })}
        {layer('hotLeg', halo)}{layer('hotLeg', { fill: hot })}
        {layer('load', { fill: `url(#p${id})`, stroke: '#8E93B4', strokeWidth: 1.6 })}{layer('hub', { fill: '#C9CDE2' })}
        {layer('arm', rim)}{layer('arm', { fill: body })}
        {layer('hotArm', halo)}{layer('hotArm', { fill: hot })}
      </Svg>
    </View>
  );
}
