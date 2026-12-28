import { Pressable, useWindowDimensions, View } from 'react-native';
import type { WorkoutSet } from '../db/workouts';
import { mmss } from '../domain/format';
import type { LoadMode } from '../domain/types';
import { useUnits } from '../hooks/data';
import { rest, useRest } from '../services/restTimer';
import { tap } from '../ui/haptics';
import { IconCheck, IconPause, IconPlay, IconReset, IconSkip } from '../ui/icons';
import { Button, T } from '../ui/kit';
import { C, G, heat, R, S } from '../ui/theme';
import { rirText, setReady, useTight } from './SetEditor';

/** El descanso ocupa su propia franja en el panel inferior: ni tapa el ejercicio ni esconde el botón de completar. Empieza en frío y se calienta en los últimos segundos. */
export function RestPanel() {
  const r = useRest(), { width } = useWindowDimensions(), w = width < 350 ? 38 : 44;
  if (!r) return null;
  if (r.over) return (
    <Pressable onPress={rest.skip} accessibilityRole="button" accessibilityLabel="Descanso terminado. Cerrar" accessibilityLiveRegion="assertive" style={{ marginHorizontal: 10, marginTop: 10, borderRadius: 20, backgroundColor: C.mint, backgroundImage: G.mint, minHeight: 56, paddingHorizontal: S.lg, flexDirection: 'row', alignItems: 'center', gap: S.md }}>
      <IconCheck size={20} color={C.onMint} strokeWidth={3} /><View style={{ flex: 1 }}><T v="heading" c={C.onMint}>Descanso terminado</T></View><T v="strong" c={C.onMint}>Cerrar</T>
    </Pressable>
  );
  const soon = r.left <= 10, paused = r.pausedLeft != null, color = paused ? C.faint : soon ? C.emberText : C.ice, ratio = Math.min(1, r.left / Math.max(1, r.total));
  const B = ({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) => <Pressable onPress={() => { tap(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: w, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: R.md, backgroundColor: pressed ? 'rgba(255,255,255,0.14)' : 'transparent' })}>{children}</Pressable>;
  return (
    <View style={{ marginHorizontal: 10, marginTop: 10, borderRadius: 20, overflow: 'hidden', backgroundColor: soon ? C.emberDim : C.iceDim, borderWidth: 1, borderColor: soon ? 'rgba(255,122,80,0.35)' : 'rgba(130,211,255,0.22)' }}>
      <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${ratio * 100}%`, backgroundImage: soon ? 'linear-gradient(90deg, rgba(255,96,54,0.12) 0%, rgba(255,96,54,0.38) 100%)' : 'linear-gradient(90deg, rgba(96,186,250,0.08) 0%, rgba(96,186,250,0.32) 100%)', borderRightWidth: 2, borderColor: color }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 4, minHeight: 60 }}>
        <View style={{ flex: 1 }} accessible accessibilityLabel={`Descanso: quedan ${r.left} segundos`}><T v="clock" c={paused ? C.muted : C.text} maxFontSizeMultiplier={1.1} numberOfLines={1} style={width < 350 ? { fontSize: 32, lineHeight: 40 } : null}>{mmss(r.left)}</T></View>
        <B label="Quitar 15 segundos" onPress={() => rest.add(-15)}><T v="strong" c={C.muted}>−15</T></B>
        <B label="Añadir 15 segundos" onPress={() => rest.add(15)}><T v="strong" c={C.muted}>+15</T></B>
        <B label="Reiniciar descanso" onPress={rest.restart}><IconReset size={19} color={C.muted} /></B>
        {paused ? <B label="Reanudar descanso" onPress={rest.resume}><IconPlay size={21} color={C.text} /></B> : <B label="Pausar descanso" onPress={rest.pause}><IconPause size={21} color={C.text} /></B>}
        <B label="Omitir descanso" onPress={rest.skip}><IconSkip size={21} color={color} /></B>
      </View>
    </View>
  );
}

const RIR = ['Fallo', '1', '2', '3', '4', '5+'];
/** Acción principal de la sesión, siempre en el mismo sitio. Tocar las repeticiones que quedaban completa la serie de una vez. */
export function SetDock({ s, n, mode, onComplete, onRir }: { s: WorkoutSet; n: string; mode: LoadMode; onComplete: (rir?: number) => void; onRir: (rir: number | null) => void }) {
  const u = useUnits(), tight = useTight(), { width } = useWindowDimensions(), ready = setReady(s, mode), load = `${s.weight != null ? `${u.kg(s.weight)} × ` : ''}${s.reps}`;
  const missing = s.weight == null && mode !== 'bodyweight' ? 'Indica el peso' : 'Indica las repeticiones';
  return (
    <View style={{ gap: S.sm }}>
      {s.kind !== 'warmup' && (
        <View style={{ gap: 6 }}>
          <T v="small" c={C.text} numberOfLines={1}>{s.completed ? 'Repeticiones que te quedaban' : (tight || width < 400 ? '¿Cuántas te quedaban?' : '¿Cuántas te quedaban? Toca y serie hecha')}{s.rirMin != null ? <T v="small"> · objetivo {rirText(s)}</T> : null}</T>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {RIR.map((t, v) => {
              const on = s.completed && s.rir === v, goal = s.rirMin != null && v >= s.rirMin && v <= (s.rirMax ?? s.rirMin);
              return (
                <Pressable key={t} disabled={!ready} onPress={() => { tap(); if (s.completed) onRir(on ? null : v); else onComplete(v); }} accessibilityRole={s.completed ? 'radio' : 'button'} accessibilityLabel={s.completed ? `RIR ${v}` : `Completar con RIR ${v}`} accessibilityState={s.completed ? { checked: on } : { disabled: !ready }}
                  style={({ pressed }) => ({ flex: v === 0 ? 1.25 : 1, height: tight ? 48 : 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1.5, borderColor: on || pressed ? C.ember : goal ? 'rgba(255,122,80,0.75)' : 'transparent', backgroundColor: on || pressed ? C.ember : goal ? C.emberDim : C.raised, backgroundImage: on || pressed ? G.ember : undefined, opacity: ready ? 1 : 0.45 })}>
                  {({ pressed }) => <><T v={v === 0 ? 'strong' : 'mark'} c={on || pressed ? C.onEmber : goal ? C.text : C.muted} maxFontSizeMultiplier={1.1} numberOfLines={1} style={v === 0 ? { fontSize: 14 } : null}>{t}</T><View style={{ position: 'absolute', left: 12, right: 12, bottom: 5, height: 3, borderRadius: 2, backgroundColor: heat(1 - v * 0.17) }} /></>}
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
      <Button small={tight} kind={s.completed ? 'done' : 'primary'} icon={IconCheck} disabled={!ready} onPress={() => onComplete()} title={!ready ? missing : s.completed ? `Guardar serie ${n}` : `Completar ${load}`} />
    </View>
  );
}
