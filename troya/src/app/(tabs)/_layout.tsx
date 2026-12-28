import { Tabs } from 'expo-router/js-tabs';
import { useEffect, useState, type ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActiveBar } from '../../features/ActiveBar';
import { tap } from '../../ui/haptics';
import { IconBody, IconFood, IconHome, IconTrain, IconUser } from '../../ui/icons';
import { T } from '../../ui/kit';
import { C, F, G } from '../../ui/theme';

const TABS = [['index', 'Inicio', IconHome], ['entrenar', 'Entrenar', IconTrain], ['nutricion', 'Nutrición', IconFood], ['evolucion', 'Evolución', IconBody], ['perfil', 'Perfil', IconUser]] as const;
const PILL = 50;

// El tipo sale de la propia librería: si cambia lo que entrega a la barra, deja de compilar.
type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
/** Barra flotante: el contenido pasa por debajo y la pastilla se desliza hasta la pestaña activa. */
function TabBar({ state, navigateToTab }: BarProps) {
  const i = useSafeAreaInsets(), still = useReducedMotion(), [w, setW] = useState(0), cell = w / TABS.length, at = Math.max(0, TABS.findIndex(([n]) => n === state.routes[state.index].name)), x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withSpring(at, { damping: 20, stiffness: 220, mass: 0.8 }); }, [at, still, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * cell + (cell - PILL) / 2 }] }), [cell]);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: Math.max(12, i.bottom + 4), paddingHorizontal: 12, paddingTop: 34, gap: 8 }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundImage: 'linear-gradient(180deg, rgba(9,9,14,0) 0%, rgba(9,9,14,0.92) 55%, #09090E 100%)' }} />
      <ActiveBar />
      <View style={{ borderRadius: 26, backgroundColor: '#191923', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)', boxShadow: '0 12px 32px rgba(0,0,0,0.55)', width: '100%', maxWidth: 480, alignSelf: 'center' }}>
        <View accessibilityRole="tablist" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row' }}>
          {w > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 8, width: PILL, height: 30, borderRadius: 15, backgroundColor: C.ember, backgroundImage: G.ember, boxShadow: '0 4px 14px rgba(255,82,52,0.40)' }, pill]} />}
          {TABS.map(([name, label, I]) => {
            const route = state.routes.find((r) => r.name === name), on = state.routes[state.index].name === name;
            return (
              <Pressable key={name} onPress={() => { if (route && !on) { tap(); navigateToTab(route.key); } }} accessibilityRole="tab" accessibilityLabel={label} aria-selected={on} style={{ flex: 1, height: 64, alignItems: 'center', paddingTop: 13, gap: 8 }}>
                <I size={20} color={on ? C.onEmber : C.muted} strokeWidth={on ? 2.4 : 1.9} />
                <T v="small" c={on ? C.text : C.faint} maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontFamily: on ? F.semi : F.medium, fontSize: 11, lineHeight: 14 }}>{label}</T>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: C.bg } }}>
      {TABS.map(([name, title]) => <Tabs.Screen key={name} name={name} options={{ title }} />)}
    </Tabs>
  );
}
