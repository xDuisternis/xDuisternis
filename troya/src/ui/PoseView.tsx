import { useEffect } from 'react';
import { View } from 'react-native';
import { useIsFocused } from 'expo-router';
import Animated, { cancelAnimation, Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { FRAMES, framesOf, POSES } from './poses';
import { IconTrain } from './icons';
import { C } from './theme';

const APath = Animated.createAnimatedComponent(Path);
/** Un trazo que recorre fotogramas precalculados en el hilo de interfaz: no provoca renders de React. */
function Moving({ frames, t, ...p }: { frames: string[]; t: SharedValue<number> } & Omit<React.ComponentProps<typeof Path>, 'd'>) {
  const animatedProps = useAnimatedProps(() => ({ d: frames[Math.round(t.value * FRAMES)] }));
  return <APath {...p} d={frames[0]} animatedProps={animatedProps} />;
}
/** Ilustración animada del recorrido del ejercicio. Se detiene si el usuario pide menos movimiento. */
export function PoseView({ pose, height, name }: { pose: string; height: number; name: string }) {
  const f = framesOf(pose), focused = useIsFocused(), still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (!f || !focused || still) { cancelAnimation(t); return; }
    const ease = { duration: 1100, easing: Easing.inOut(Easing.cubic) };
    t.value = 0;
    t.value = withRepeat(withSequence(withDelay(350, withTiming(1, ease)), withDelay(250, withTiming(0, { ...ease, duration: 1500 }))), -1);
    return () => cancelAnimation(t);
  }, [f, focused, still, t]);
  if (!f) return null;
  const front = POSES[pose].view === 'front', body = '#D8D0C2';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Recorrido de ${name}`}>
      <Svg width={(height * 210) / 160} height={height} viewBox="14 -4 210 160" key={pose}>
        <Path d={POSES[pose].props ?? ''} stroke="#4B4640" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Moving t={t} frames={f.map((x) => x.cable)} stroke={C.faint} strokeWidth={1.5} fill="none" />
        <Moving t={t} frames={f.map((x) => x.pad)} stroke="#4B4640" strokeWidth={6} strokeLinecap="round" fill="none" />
        <Moving t={t} frames={f.map((x) => x.torso)} stroke={body} fill={body} strokeWidth={front ? 8 : 17} strokeLinecap="round" strokeLinejoin="round" />
        <Moving t={t} frames={f.map((x) => x.limbs)} stroke={body} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Moving t={t} frames={f.map((x) => x.head)} fill={body} />
        <Moving t={t} frames={f.map((x) => x.load)} fill={C.bronze} fillRule="evenodd" />
      </Svg>
    </View>
  );
}
/** Miniatura estática para listas. */
export function PoseThumb({ pose, size = 52 }: { pose: string; size?: number }) {
  const f = framesOf(pose), k = f?.[Math.round(FRAMES * 0.15)], body = '#C9C1B3';
  return (
    <View style={{ width: size * 1.2, height: size, borderRadius: 10, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
      {k ? (
        <Svg width={size * 1.1} height={size * 0.84} viewBox="14 -4 210 160">
          <Path d={POSES[pose].props ?? ''} stroke="#4B4640" strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Path d={k.torso} stroke={body} fill={body} strokeWidth={POSES[pose].view === 'front' ? 8 : 17} strokeLinecap="round" strokeLinejoin="round" />
          <Path d={k.limbs} stroke={body} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" /><Path d={k.head} fill={body} /><Path d={k.load} fill={C.bronze} fillRule="evenodd" />
        </Svg>
      ) : <IconTrain size={20} color={C.faint} />}
    </View>
  );
}
