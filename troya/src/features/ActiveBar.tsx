import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { activeWorkout } from '../db/workouts';
import { mmss } from '../domain/format';
import { useQuery } from '../hooks/data';
import { useRest } from '../services/restTimer';
import { IconUp } from '../ui/icons';
import { T } from '../ui/kit';
import { C, S } from '../ui/theme';

/** Acceso permanente a la sesión en curso desde cualquier pestaña. */
export function ActiveBar() {
  const { data: w } = useQuery(activeWorkout);
  const r = useRest();
  if (!w) return null;
  return (
    <Pressable onPress={() => router.push('/entrenamiento')} accessibilityRole="button" accessibilityLabel={`Volver a ${w.title}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 56, paddingHorizontal: S.lg, backgroundColor: C.bronzeDim }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.gold }} />
      <T v="strong" numberOfLines={1} style={{ flex: 1 }}>{w.title}</T>
      <T v="heading" c={C.gold} style={{ fontVariant: ['tabular-nums'] }}>{r ? (r.over ? 'Siguiente serie' : mmss(r.left)) : 'En curso'}</T>
      <IconUp size={18} color={C.gold} />
    </Pressable>
  );
}
