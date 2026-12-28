import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import type { WorkoutSet } from '../db/workouts';
import { num, parseNum } from '../domain/format';
import { SET_KIND_LABEL, type LoadMode } from '../domain/types';
import { useUnits } from '../hooks/data';
import { tap } from '../ui/haptics';
import { IconDown, IconMinus, IconPlus, IconTrash, IconUndo } from '../ui/icons';
import { Button, T } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';

const SIDE = 60;
/** Pantallas bajas: todo un poco más ceñido para que peso y repeticiones se vean a la vez que el descanso. */
export const useTight = () => useWindowDimensions().height < 660;
/** Número muy grande con − y + a los lados, de 60 px, y editable con teclado. */
function Big({ label, value, onChange, step, decimals, unit, max }: { label: string; value: number | null; onChange: (n: number | null) => void; step: number; decimals: number; unit: string; max: number }) {
  const show = (n: number | null) => (n == null ? '' : num(n, decimals).replace(/\./g, ''));
  const [t, setT] = useState(show(value)), own = useRef(value);
  useEffect(() => { if (own.current !== value) { own.current = value; setT(show(value)); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (n: number | null) => { own.current = n; onChange(n); };
  const bump = (d: number) => { tap(); const n = Math.min(max, Math.max(0, Math.round(((own.current ?? 0) + d) * 100) / 100)); setT(show(n)); set(n); };
  // Los pesos largos (102,5 o 172,25) se reducen lo justo para caber enteros también en pantallas estrechas.
  const [room, setRoom] = useState(150), tight = useTight(), field = useRef<ComponentRef<typeof TextInput>>(null);
  const ems = [...t].reduce((a, c) => a + (/\d/.test(c) ? 0.5 : 0.25), 0.1), size = Math.floor(Math.min(tight ? 38 : 52, room / ems / 1.1));
  const Btn = ({ d }: { d: number }) => <Pressable onPress={() => bump(d)} accessibilityRole="button" accessibilityLabel={`${d > 0 ? 'Subir' : 'Bajar'} ${label}`} style={({ pressed }) => ({ width: SIDE, height: tight ? 50 : 64, alignItems: 'center', justifyContent: 'center', borderRadius: R.md, backgroundColor: pressed ? C.bronze : C.line })}>{d > 0 ? <IconPlus size={26} color={C.text} strokeWidth={2.4} /> : <IconMinus size={26} color={C.text} strokeWidth={2.4} />}</Pressable>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.xs }}>
      <Btn d={-step} />
      <Pressable accessible={false} onPress={() => field.current?.focus()} style={{ flex: 1, minWidth: 0 }}>
        <TextInput ref={field} accessibilityLabel={label} value={t} placeholder="—" placeholderTextColor={C.faint} keyboardType="decimal-pad" selectTextOnFocus selectionColor={C.bronze} maxFontSizeMultiplier={1} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
          onChangeText={(s) => { const c = s.replace(decimals ? /[^\d.,]/g : /\D/g, '').slice(0, 6); setT(c); const n = parseNum(c); set(n == null ? null : Math.min(max, n)); }}
          style={{ height: tight ? 40 : 56, padding: 0, textAlign: 'center', color: C.text, fontFamily: F.display, fontSize: size, fontVariant: ['tabular-nums'] }} />
        <T v="small" center style={{ marginTop: tight ? -7 : -4 }}>{unit}</T>
      </Pressable>
      <Btn d={step} />
    </View>
  );
}
const LOAD: Record<LoadMode, string> = { total: '', per_hand: ' por mano', bodyweight: ' de lastre' };
export const targetText = (s: WorkoutSet, w: (kg: number) => string) =>
  [s.targetWeight == null ? null : w(s.targetWeight), s.repMin == null ? null : `${s.repMin === s.repMax ? s.repMin : `${s.repMin}–${s.repMax}`} reps`, s.kind === 'warmup' || s.rirMin == null ? null : `RIR\u00a0${rirText(s)}`].filter(Boolean).join(' · ');
export const rirText = (s: Pick<WorkoutSet, 'rirMin' | 'rirMax'>) => (s.rirMin === s.rirMax ? `${s.rirMin}` : `${s.rirMin}\u2060–\u2060${s.rirMax}`);
export const setReady = (s: WorkoutSet, mode: LoadMode) => s.reps != null && s.reps > 0 && (s.weight != null || mode === 'bodyweight');

/** Serie en curso, o una ya hecha que se está corrigiendo. Se completa desde el panel de abajo. */
export function SetEditor({ s, n, total, stepKg, mode, deload, onChange, onKind, onReopen, onDelete }: { s: WorkoutSet; n: string; total: number; stepKg: number; mode: LoadMode; deload: boolean; onChange: (p: Partial<WorkoutSet>) => void; onKind: () => void; onReopen: () => void; onDelete: () => void }) {
  const u = useUnits(), step = u.w === 'lb' ? (stepKg >= 2 ? 5 : 2.5) : stepKg, target = targetText(s, u.kg), tight = useTight();
  return (
    <View style={{ backgroundColor: C.surface, borderRadius: R.lg, padding: S.md, paddingTop: tight ? S.xs : S.md, gap: S.sm, borderWidth: 2, borderColor: deload ? C.steel : C.bronze }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
        <View style={{ flex: 1 }}><T v="heading">{s.completed ? `Corregir serie ${n}` : s.kind === 'warmup' ? 'Calentamiento' : `Serie ${n} de ${total}`}</T>{target ? <T v="small" numberOfLines={1}>{tight ? '' : 'Objetivo: '}{target}</T> : null}</View>
        <Pressable onPress={onKind} accessibilityRole="button" accessibilityLabel={`Tipo de serie: ${SET_KIND_LABEL[s.kind]}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, paddingHorizontal: S.sm }}><T v="label" c={C.gold}>{SET_KIND_LABEL[s.kind]}</T><IconDown size={16} color={C.gold} /></Pressable>
      </View>
      <Big label="peso" unit={`${u.w}${LOAD[mode]}`} value={s.weight == null ? null : Math.round(u.toW(s.weight) * 100) / 100} onChange={(v) => onChange({ weight: v == null ? null : u.fromW(v) })} step={step} decimals={2} max={1000} />
      <Big label="repeticiones" unit="repeticiones" value={s.reps} onChange={(v) => onChange({ reps: v == null ? null : Math.round(v) })} step={1} decimals={0} max={200} />
      {s.completed && <View style={{ flexDirection: 'row', gap: S.sm }}><Button small kind="secondary" icon={IconUndo} title="Desmarcar" style={{ flex: 1 }} onPress={onReopen} /><Button small kind="danger" icon={IconTrash} title="Eliminar" style={{ flex: 1 }} onPress={onDelete} /></View>}
    </View>
  );
}
