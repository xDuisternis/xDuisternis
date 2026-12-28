import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { IconTrophy } from '../ui/icons';
import { T } from '../ui/kit';
import { C, G, S } from '../ui/theme';

/** Aviso de récord: cae desde arriba, brilla una vez y se va solo. No bloquea nada ni pide un toque. */
export function RecordBurst({ title, detail, top, onDone }: { title: string; detail: string; top: number; onDone: () => void }) {
  const still = useReducedMotion(), y = useSharedValue(still ? 1 : 0), shine = useSharedValue(0), pop = useSharedValue(1);
  useEffect(() => {
    if (!still) {
      y.value = withSequence(withSpring(1, { damping: 13, stiffness: 190 }), withDelay(2500, withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) })));
      shine.value = withDelay(380, withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }));
      pop.value = withDelay(250, withRepeat(withSequence(withTiming(1.18, { duration: 170 }), withTiming(1, { duration: 230 })), 2));
    }
    const t = setTimeout(onDone, 3200); return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const a = useAnimatedStyle(() => ({ opacity: Math.min(1, y.value * 1.4), transform: [{ translateY: (1 - y.value) * -90 }, { scale: 0.92 + 0.08 * y.value }] })), s = useAnimatedStyle(() => ({ transform: [{ translateX: -160 + shine.value * 620 }, { rotate: '18deg' }] })), p = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="assertive" accessibilityRole="alert" style={[{ position: 'absolute', top, left: S.lg, right: S.lg, zIndex: 5, borderRadius: 22, overflow: 'hidden', backgroundColor: C.gold, backgroundImage: G.gold, boxShadow: '0 14px 40px rgba(255,180,60,0.38)' }, a]}>
      <Animated.View style={[{ position: 'absolute', top: -40, bottom: -40, width: 70, backgroundImage: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.65) 50%, rgba(255,255,255,0) 100%)' }, s]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, padding: 14 }}>
        <Animated.View style={[{ width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(42,24,0,0.16)' }, p]}><IconTrophy size={23} color="#2A1800" strokeWidth={2.2} /></Animated.View>
        <View style={{ flex: 1 }}><T v="heading" c="#2A1800">{title}</T><T v="label" c="#4A2F05" numberOfLines={1}>{detail}</T></View>
      </View>
    </Animated.View>
  );
}
