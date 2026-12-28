import { Pressable, View } from 'react-native';
import { IconCheck, IconFeather, IconFlame, IconPending, IconTrophy } from '../ui/icons';
import { T } from '../ui/kit';
import { C, R, S } from '../ui/theme';

/** Situación de una serie. Cada una se distingue por icono, palabra, color y relleno: nunca solo por el color. */
export type SetState = 'pending' | 'deload' | 'done' | 'failure' | 'record';
export const setStateOf = (s: { completed: boolean; rir: number | null; kind: string }, o: { record?: boolean; deload?: boolean } = {}): SetState =>
  !s.completed ? (o.deload ? 'deload' : 'pending') : o.record ? 'record' : s.kind !== 'warmup' && (s.rir === 0 || s.kind === 'failure') ? 'failure' : 'done';
export const STATE_LOOK = {
  pending: { label: 'Pendiente', icon: IconPending, color: C.muted, bg: 'transparent', border: C.line },
  deload: { label: 'Descarga', icon: IconFeather, color: C.steel, bg: 'transparent', border: C.steelDim },
  done: { label: 'Hecha', icon: IconCheck, color: C.patina, bg: C.patinaDim, border: C.patinaDim },
  failure: { label: 'Al fallo', icon: IconFlame, color: C.patina, bg: C.patinaDim, border: C.patinaDim },
  record: { label: 'Récord', icon: IconTrophy, color: C.gold, bg: C.bronzeDim, border: C.bronze },
} as const;
export function StateMark({ state, size = 17 }: { state: SetState; size?: number }) {
  const l = STATE_LOOK[state], I = l.icon;
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><I size={size} color={l.color} strokeWidth={state === 'done' ? 3 : 2.2} /><T v="label" c={l.color} style={{ lineHeight: 18 }}>{l.label}</T></View>;
}
/** Fila de una serie: la carga en grande a la izquierda y su estado a la derecha. Tocarla la abre para editarla. */
export function SetRow({ n, load, sub, state, detail, onPress, label }: { n: string; load: string; sub?: string; state: SetState; detail?: string; onPress?: () => void; label: string }) {
  const l = STATE_LOOK[state], waiting = state === 'pending' || state === 'deload';
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={label}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 58, paddingHorizontal: S.md, paddingVertical: 4, borderRadius: R.md, borderWidth: 1, borderColor: l.border, backgroundColor: pressed ? C.raised : l.bg })}>
      <T v="heading" c={waiting ? C.faint : l.color} style={{ width: 18 }}>{n}</T>
      <View style={{ flex: 1 }}><T v="mark" c={waiting ? C.muted : C.text} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{load}</T>{sub ? <T v="small" numberOfLines={1} style={{ marginTop: -3 }}>{sub}</T> : null}</View>
      <View style={{ alignItems: 'flex-end' }}><StateMark state={state} />{detail ? <T v="small" numberOfLines={1}>{detail}</T> : null}</View>
    </Pressable>
  );
}
