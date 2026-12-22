import { Tabs } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActiveBar } from '../../features/ActiveBar';
import { IconBody, IconFood, IconHome, IconTrain, IconUser } from '../../ui/icons';
import { T } from '../../ui/kit';
import { C } from '../../ui/theme';

const TABS = [['index', 'Inicio', IconHome], ['entrenar', 'Entrenar', IconTrain], ['nutricion', 'Nutrición', IconFood], ['evolucion', 'Evolución', IconBody], ['perfil', 'Perfil', IconUser]] as const;

function TabBar({ state, navigation }: { state: { index: number; routes: { key: string; name: string }[] }; navigation: { navigate: (name: string) => void } }) {
  const i = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: C.bg }}>
      <ActiveBar />
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: C.lineSoft, paddingBottom: i.bottom }}>
        {TABS.map(([name, label, I]) => {
          const on = state.routes[state.index].name === name;
          return (
            <Pressable key={name} onPress={() => navigation.navigate(name)} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: on }} style={{ flex: 1, height: 60, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
              <I size={22} color={on ? C.gold : C.faint} strokeWidth={on ? 2.1 : 1.7} />
              <T v="small" c={on ? C.text : C.faint} maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontSize: 12, lineHeight: 15 }}>{label}</T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...(p as unknown as Parameters<typeof TabBar>[0])} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      {TABS.map(([name, title]) => <Tabs.Screen key={name} name={name} options={{ title }} />)}
    </Tabs>
  );
}
