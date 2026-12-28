import { Pressable, useWindowDimensions, View } from 'react-native';
import type { WorkoutSet } from '../db/workouts';
import { mmss } from '../domain/format';
import type { LoadMode } from '../domain/types';
import { useUnits } from '../hooks/data';
import { rest, useRest } from '../services/restTimer';
import { tap } from '../ui/haptics';
import { IconCheck, IconPause, IconPlay, IconReset, IconSkip } from '../ui/icons';
import { Button, T } from '../ui/kit';
import { C, R, S } from '../ui/theme';
import { rirText, setReady, useTight } from './SetEditor';

/** El descanso ocupa su propia franja en el panel inferior: ni tapa el ejercicio ni esconde el botón de completar. */
export function RestPanel() {
  const r = useRest(), { width } = useWindowDimensions(), w = width < 350 ? 40 : 46;
  if (!r) return null;
  if (r.over) return (
    <Pressable onPress={rest.skip} accessibilityRole="button" accessibilityLabel="Descanso terminado. Cerrar" accessibilityLiveRegion="assertive" style={{ backgroundColor: C.patina, minHeight: 52, paddingHorizontal: S.lg, flexDirection: 'row', alignItems: 'center', gap: S.md }}>
      <View style={{ flex: 1 }}><T v="heading" c="#0B1F16">Descanso terminado</T></View><T v="strong" c="#0B1F16">Cerrar</T>
    </Pressable>
  );
  const B = ({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) => <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: w, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: R.sm, backgroundColor: pressed ? C.line : 'transparent' })}>{children}</Pressable>;
  return (
    <View style={{ backgroundColor: C.surface }}>
      <View style={{ height: 4, backgroundColor: C.line }}><View style={{ height: 4, width: `${Math.min(100, (r.left / Math.max(1, r.total)) * 100)}%`, backgroundColor: C.gold }} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: S.lg, paddingRight: S.xs, minHeight: 60 }}>
        <View style={{ flex: 1 }} accessible accessibilityLabel={`Descanso: quedan ${r.left} segundos`}><T v="clock" c={r.pausedLeft != null ? C.faint : C.gold} maxFontSizeMultiplier={1.1} numberOfLines={1}>{mmss(r.left)}</T></View>
        <B label="Quitar 15 segundos" onPress={() => rest.add(-15)}><T v="strong" c={C.muted}>−15</T></B>
        <B label="Añadir 15 segundos" onPress={() => rest.add(15)}><T v="strong" c={C.muted}>+15</T></B>
        <B label="Reiniciar descanso" onPress={rest.restart}><IconReset size={20} color={C.muted} /></B>
        {r.pausedLeft != null ? <B label="Reanudar descanso" onPress={rest.resume}><IconPlay size={22} color={C.text} /></B> : <B label="Pausar descanso" onPress={rest.pause}><IconPause size={22} color={C.text} /></B>}
        <B label="Omitir descanso" onPress={rest.skip}><IconSkip size={22} color={C.gold} /></B>
      </View>
    </View>
  );
}

const RIR = ['Fallo', '1', '2', '3', '4', '5+'];
/** Acción principal de la sesión, siempre en el mismo sitio. Tocar las repeticiones que quedaban completa la serie de una vez. */
export function SetDock({ s, n, mode, onComplete, onRir }: { s: WorkoutSet; n: string; mode: LoadMode; onComplete: (rir?: number) => void; onRir: (rir: number | null) => void }) {
  const u = useUnits(), tight = useTight(), ready = setReady(s, mode), load = `${s.weight != null ? `${u.kg(s.weight)} × ` : ''}${s.reps}`;
  const missing = s.weight == null && mode !== 'bodyweight' ? 'Indica el peso' : 'Indica las repeticiones';
  return (
    <View style={{ gap: S.sm }}>
      {s.kind !== 'warmup' && (
        <View style={{ gap: 6 }}>
          <T v="small" c={C.text} numberOfLines={1}>{s.completed ? 'Repeticiones que te quedaban' : (tight ? '¿Cuántas te quedaban?' : '¿Cuántas te quedaban? Toca y serie hecha')}{s.rirMin != null ? <T v="small"> · objetivo {rirText(s)}</T> : null}</T>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {RIR.map((t, v) => {
              const on = s.completed && s.rir === v, goal = s.rirMin != null && v >= s.rirMin && v <= (s.rirMax ?? s.rirMin);
              return (
                <Pressable key={t} disabled={!ready} onPress={() => { tap(); if (s.completed) onRir(on ? null : v); else onComplete(v); }} accessibilityRole={s.completed ? 'radio' : 'button'} accessibilityLabel={s.completed ? `RIR ${v}` : `Completar con RIR ${v}`} accessibilityState={s.completed ? { checked: on } : { disabled: !ready }}
                  style={({ pressed }) => ({ flex: v === 0 ? 1.25 : 1, height: tight ? 48 : 56, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: on || goal ? C.gold : C.raised, backgroundColor: on || pressed ? C.gold : C.raised, opacity: ready ? 1 : 0.45 })}>
                  {({ pressed }) => <T v={v === 0 ? 'strong' : 'title'} c={on || pressed ? C.onBronze : goal ? C.gold : C.text} maxFontSizeMultiplier={1.1}>{t}</T>}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
      <Button small={tight} kind={s.completed ? 'done' : s.kind === 'warmup' ? 'primary' : 'secondary'} icon={IconCheck} disabled={!ready} onPress={() => onComplete()} title={!ready ? missing : s.completed ? `Guardar serie ${n}` : `Completar ${load}`} />
    </View>
  );
}
