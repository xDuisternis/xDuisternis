import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import type { WorkoutSet } from '../db/workouts';
import { num, parseNum } from '../domain/format';
import { SET_KIND_LABEL, type LoadMode } from '../domain/types';
import { useUnits } from '../hooks/data';
import { tap } from '../ui/haptics';
import { IconDown, IconMinus, IconPlus, IconTrash, IconUndo } from '../ui/icons';
import { Button, T } from '../ui/kit';
import { C, F, G, S } from '../ui/theme';

/** Pantallas bajas: todo un poco más ceñido para que peso y repeticiones se vean a la vez que el descanso. */
export const useTight = () => useWindowDimensions().height < 660;
/** Cifra muy grande, editable con teclado, con − y + debajo. Mantener pulsado sigue sumando. */
function Dial({ label, value, onChange, step, decimals, unit, max, grow = 1 }: { label: string; value: number | null; onChange: (n: number | null) => void; step: number; decimals: number; unit: string; max: number; grow?: number }) {
  const show = (n: number | null) => (n == null ? '' : num(n, decimals).replace(/\./g, ''));
  const [t, setT] = useState(show(value)), own = useRef(value), [focus, setFocus] = useState(false), hold = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => { if (own.current !== value) { own.current = value; setT(show(value)); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const release = () => { if (hold.current) clearInterval(hold.current); hold.current = null; };
  useEffect(() => release, []);
  const set = (n: number | null) => { own.current = n; onChange(n); };
  const bump = (d: number) => { tap(); const n = Math.min(max, Math.max(0, Math.round(((own.current ?? 0) + d) * 100) / 100)); setT(show(n)); set(n); };
  // Los pesos largos (102,5 o 172,25) se reducen lo justo para caber enteros también en pantallas estrechas.
  const [room, setRoom] = useState(130), tight = useTight(), field = useRef<ComponentRef<typeof TextInput>>(null);
  const ems = [...t].reduce((a, c) => a + (/\d/.test(c) ? 0.62 : 0.28), 0.12), size = Math.floor(Math.min(tight ? 42 : 52, room / ems / 1.06));
  const Btn = ({ d }: { d: number }) => <Pressable onPress={() => bump(d)} delayLongPress={350} onLongPress={() => { release(); hold.current = setInterval(() => bump(d), 120); }} onPressOut={release} accessibilityRole="button" accessibilityLabel={`${d > 0 ? 'Subir' : 'Bajar'} ${label}`} style={({ pressed }) => ({ flex: 1, height: tight ? 48 : 56, alignItems: 'center', justifyContent: 'center', borderRadius: 16, backgroundColor: pressed ? C.ember : 'rgba(255,255,255,0.09)' })}>{d > 0 ? <IconPlus size={25} color={C.text} strokeWidth={2.5} /> : <IconMinus size={25} color={C.text} strokeWidth={2.5} />}</Pressable>;
  return (
    <View style={{ flex: grow, minWidth: 0, borderRadius: 22, padding: 6, backgroundColor: 'rgba(8,8,13,0.55)', borderWidth: 1, borderColor: focus ? C.ember : 'rgba(255,255,255,0.05)' }}>
      <Pressable accessible={false} onPress={() => field.current?.focus()} style={{ paddingTop: tight ? 0 : 4, paddingBottom: tight ? 5 : 9 }}>
        {/* Sin foco no recibe el dedo: si no, Android se queda el gesto y no se puede deslizar a otro ejercicio desde la cifra. */}
        <View pointerEvents={focus ? 'auto' : 'none'}><TextInput ref={field} accessibilityLabel={label} value={t} placeholder="—" placeholderTextColor={C.faint} keyboardType="decimal-pad" selectTextOnFocus selectionColor="rgba(255,106,61,0.4)" cursorColor={C.ember} maxFontSizeMultiplier={1} onLayout={(e) => setRoom(e.nativeEvent.layout.width)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          onChangeText={(s) => { const c = s.replace(decimals ? /[^\d.,]/g : /\D/g, '').slice(0, 6); setT(c); const n = parseNum(c); set(n == null ? null : Math.min(max, n)); }}
          style={{ height: tight ? 46 : 62, padding: 0, textAlign: 'center', color: C.text, fontFamily: F.display, fontSize: size, fontVariant: ['tabular-nums'] }} /></View>
        <T v="small" center numberOfLines={1} style={{ marginTop: tight ? -5 : -3 }}>{unit}</T>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 6 }}><Btn d={-step} /><Btn d={step} /></View>
    </View>
  );
}
const LOAD: Record<LoadMode, string> = { total: '', per_hand: ' por mano', bodyweight: ' de lastre' };
export const targetText = (s: WorkoutSet, w: (kg: number) => string) =>
  [s.targetWeight == null ? null : w(s.targetWeight), s.repMin == null ? null : `${s.repMin === s.repMax ? s.repMin : `${s.repMin}–${s.repMax}`} reps`, s.kind === 'warmup' || s.rirMin == null ? null : `RIR\u00a0${rirText(s)}`].filter(Boolean).join(' · ');
export const rirText = (s: Pick<WorkoutSet, 'rirMin' | 'rirMax'>) => (s.rirMin === s.rirMax ? `${s.rirMin}` : `${s.rirMin}\u2060–\u2060${s.rirMax}`);
export const setReady = (s: WorkoutSet, mode: LoadMode) => s.reps != null && s.reps > 0 && (s.weight != null || mode === 'bodyweight');

/** Serie en curso, o una ya hecha que se está corrigiendo. Se completa desde el panel de abajo. */
export function SetEditor({ s, n, total, stepKg, mode, deload, onChange, onKind, onReopen, onDelete, children }: { s: WorkoutSet; n: string; total: number; stepKg: number; mode: LoadMode; deload: boolean; onChange: (p: Partial<WorkoutSet>) => void; onKind: () => void; onReopen: () => void; onDelete: () => void; children?: ReactNode }) {
  const u = useUnits(), step = u.w === 'lb' ? (stepKg >= 2 ? 5 : 2.5) : stepKg, target = targetText(s, u.kg), tight = useTight(), { width } = useWindowDimensions();
  return (
    <View style={{ borderRadius: 28, padding: tight ? 10 : 12, paddingTop: tight ? 2 : 6, gap: tight ? 6 : 10, borderWidth: 1.5, borderColor: deload ? 'rgba(130,211,255,0.55)' : 'rgba(255,112,68,0.62)', backgroundColor: C.surface, backgroundImage: deload ? G.heroIce : G.hero, boxShadow: deload ? '0 10px 34px rgba(80,170,240,0.16)' : '0 10px 34px rgba(255,82,52,0.18)' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingLeft: 6 }}>
        <View style={{ flex: 1 }}><T v="heading" numberOfLines={1}>{s.completed ? `Corregir serie ${n}` : s.kind === 'warmup' ? 'Calentamiento' : `Serie ${n} de ${total}`}</T>{target ? <T v="small" numberOfLines={1}>{width < 400 ? '' : 'Objetivo: '}{width < 350 ? target.replace(' reps', '') : target}</T> : null}</View>
        <Pressable onPress={onKind} accessibilityRole="button" accessibilityLabel={`Tipo de serie: ${SET_KIND_LABEL[s.kind]}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, paddingHorizontal: S.sm }}><T v="label" c={deload ? C.ice : C.emberText}>{SET_KIND_LABEL[s.kind]}</T><IconDown size={16} color={deload ? C.ice : C.emberText} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Dial grow={1.12} label="peso" unit={`${u.w}${LOAD[mode]}`} value={s.weight == null ? null : Math.round(u.toW(s.weight) * 100) / 100} onChange={(v) => onChange({ weight: v == null ? null : u.fromW(v) })} step={step} decimals={2} max={1000} />
        <Dial label="repeticiones" unit="repeticiones" value={s.reps} onChange={(v) => onChange({ reps: v == null ? null : Math.round(v) })} step={1} decimals={0} max={200} />
      </View>
      {children}
      {s.completed && <View style={{ flexDirection: 'row', gap: S.sm }}><Button small kind="secondary" icon={IconUndo} title="Desmarcar" style={{ flex: 1 }} onPress={onReopen} /><Button small kind="danger" icon={IconTrash} title="Eliminar" style={{ flex: 1 }} onPress={onDelete} /></View>}
    </View>
  );
}
