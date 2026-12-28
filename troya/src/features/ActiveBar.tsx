import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { activeWorkout } from '../db/workouts';
import { mmss } from '../domain/format';
import { useQuery } from '../hooks/data';
import { useRest } from '../services/restTimer';
import { IconUp } from '../ui/icons';
import { box, T, Touch } from '../ui/kit';
import { setTabsExtra } from '../ui/tabsRoom';
import { C } from '../ui/theme';

/** Punto que late unas pocas veces al aparecer y se queda quieto: un latido sin fin gastaría batería durante todo el entrenamiento. */
export function Pulse({ color = C.ember, size = 9 }: { color?: string; size?: number }) {
  const v = useSharedValue(0), still = useReducedMotion();
  useEffect(() => { if (still) return; v.value = withRepeat(withTiming(1, { duration: 1300 }), 4); return () => cancelAnimation(v); }, [still, v]);
  const a = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - v.value), transform: [{ scale: 1 + v.value * 1.5 }] }));
  return <View style={{ width: size, height: size }}><Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size, backgroundColor: color }, a]} /><View style={{ width: size, height: size, borderRadius: size, backgroundColor: color }} /></View>;
}
/** Acceso permanente a la sesión en curso desde cualquier pestaña. */
export function ActiveBar() {
  const { data: w } = useQuery(activeWorkout), r = useRest(), on = !!w;
  useEffect(() => { setTabsExtra(on ? 66 : 0); }, [on]);
  if (!w) return null;
  const cold = !!r && !r.over;
  return (
    <Touch onPress={() => router.push('/entrenamiento')} accessibilityRole="button" accessibilityLabel={`Volver a ${w.title}`} style={[box, { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, width: '100%', maxWidth: 480, alignSelf: 'center', borderColor: cold ? 'rgba(130,211,255,0.30)' : 'rgba(255,122,80,0.34)', backgroundColor: cold ? C.iceDim : C.emberDim, backgroundImage: cold ? 'linear-gradient(100deg, #12293A 0%, #14141D 100%)' : 'linear-gradient(100deg, #3A1A12 0%, #16141B 100%)' }]}>
      <Pulse color={cold ? C.ice : C.ember} />
      <T v="strong" numberOfLines={1} style={{ flex: 1 }}>{w.title}</T>
      <T v={cold ? 'mark' : 'label'} c={cold ? C.ice : C.emberText}>{r ? (r.over ? 'Siguiente serie' : mmss(r.left)) : 'En curso'}</T>
      <IconUp size={18} color={cold ? C.ice : C.emberText} />
    </Touch>
  );
}
