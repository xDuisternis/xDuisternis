import { Pressable, View } from 'react-native';
import { mmss } from '../domain/format';
import { rest, useRest } from '../services/restTimer';
import { IconPause, IconPlay, IconReset, IconSkip } from '../ui/icons';
import { IconBtn, T } from '../ui/kit';
import { tap } from '../ui/haptics';
import { C, S } from '../ui/theme';

const Adj = ({ s }: { s: number }) => <Pressable onPress={() => { tap(); rest.add(s); }} accessibilityRole="button" accessibilityLabel={`${s > 0 ? 'Añadir' : 'Quitar'} 15 segundos`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><T v="strong" c={C.muted}>{s > 0 ? '+15' : '−15'}</T></Pressable>;
export function RestBar() {
  const r = useRest();
  if (!r) return null;
  if (r.over) return (
    <Pressable onPress={rest.skip} accessibilityRole="button" accessibilityLiveRegion="assertive" style={{ backgroundColor: C.patinaDim, minHeight: 56, paddingHorizontal: S.lg, paddingVertical: S.sm, flexDirection: 'row', alignItems: 'center', gap: S.md }}>
      <View style={{ flex: 1 }}><T v="strong" c={C.patina}>Descanso terminado</T><T v="small" numberOfLines={1}>{r.next}</T></View><T v="label" c={C.text}>Cerrar</T>
    </Pressable>
  );
  return (
    <View style={{ backgroundColor: C.surface }}>
      <View style={{ height: 3, backgroundColor: C.line }}><View style={{ height: 3, width: `${Math.min(100, (r.left / Math.max(1, r.total)) * 100)}%`, backgroundColor: C.bronze }} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: S.lg, paddingRight: S.sm, minHeight: 60 }}>
        <View style={{ flex: 1 }} accessible accessibilityLabel={`Descanso: quedan ${r.left} segundos`}><T v="figure" c={r.pausedLeft != null ? C.muted : C.text}>{mmss(r.left)}</T></View>
        <Adj s={-15} /><Adj s={15} />
        <IconBtn icon={IconReset} label="Reiniciar descanso" size={19} color={C.muted} onPress={rest.restart} />
        {r.pausedLeft != null ? <IconBtn icon={IconPlay} label="Reanudar descanso" onPress={rest.resume} /> : <IconBtn icon={IconPause} label="Pausar descanso" onPress={rest.pause} />}
        <IconBtn icon={IconSkip} label="Omitir descanso" color={C.gold} onPress={rest.skip} />
      </View>
    </View>
  );
}
