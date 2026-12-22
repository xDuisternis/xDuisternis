import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type { WorkoutSet } from '../db/workouts';
import { num, parseNum } from '../domain/format';
import { SET_KIND_LABEL, type LoadMode } from '../domain/types';
import { useUnits } from '../hooks/data';
import { tap } from '../ui/haptics';
import { IconCheck, IconDown, IconMinus, IconPlus } from '../ui/icons';
import { Button, T } from '../ui/kit';
import { C, F, R, S } from '../ui/theme';

/** Número grande con − y +, también editable con teclado. */
function Big({ label, value, onChange, step, decimals, unit, max }: { label: string; value: number | null; onChange: (n: number | null) => void; step: number; decimals: number; unit: string; max: number }) {
  const show = (n: number | null) => (n == null ? '' : num(n, decimals).replace(/\./g, ''));
  const [t, setT] = useState(show(value)), own = useRef(value);
  useEffect(() => { if (own.current !== value) { own.current = value; setT(show(value)); } }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (n: number | null) => { own.current = n; onChange(n); };
  const bump = (d: number) => { tap(); const n = Math.min(max, Math.max(0, Math.round(((value ?? 0) + d) * 100) / 100)); setT(show(n)); set(n); };
  // Los pesos largos (102,5 o 71,25) se reducen para caber enteros también en pantallas estrechas.
  const [room, setRoom] = useState(66);
  const ems = [...t].reduce((a, c) => a + (/\d/.test(c) ? 0.5 : 0.25), 0.1), size = Math.floor(Math.min(36, room / ems / 1.1));
  const Btn = ({ d }: { d: number }) => <Pressable onPress={() => bump(d)} accessibilityRole="button" accessibilityLabel={`${d > 0 ? 'Subir' : 'Bajar'} ${label}`} style={({ pressed }) => ({ width: 38, height: 60, alignItems: 'center', justifyContent: 'center', borderRadius: R.md, backgroundColor: pressed ? C.line : 'transparent' })}>{d > 0 ? <IconPlus size={22} color={C.text} /> : <IconMinus size={22} color={C.text} />}</Pressable>;
  return (
    <View style={{ flex: 1, backgroundColor: C.raised, borderRadius: R.md, paddingVertical: S.sm }}>
      <T v="small" center>{unit}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Btn d={-step} />
        <TextInput accessibilityLabel={label} value={t} placeholder="—" placeholderTextColor={C.faint} keyboardType="decimal-pad" selectTextOnFocus selectionColor={C.bronze} maxFontSizeMultiplier={1.1} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
          onChangeText={(s) => { const c = s.replace(decimals ? /[^\d.,]/g : /\D/g, '').slice(0, 6); setT(c); const n = parseNum(c); set(n == null ? null : Math.min(max, n)); }}
          style={{ flex: 1, minWidth: 0, height: 60, padding: 0, textAlign: 'center', color: C.text, fontFamily: F.display, fontSize: size, fontVariant: ['tabular-nums'] }} />
        <Btn d={step} />
      </View>
    </View>
  );
}
const LOAD: Record<LoadMode, string> = { total: '', per_hand: ' por mano', bodyweight: ' de lastre' };
export const RirPicker = ({ value, onChange }: { value: number | null; onChange: (n: number | null) => void }) => (
  <View style={{ flexDirection: 'row', gap: 6 }}>
    {[0, 1, 2, 3, 4, 5].map((n) => { const on = value === n; return (
      <Pressable key={n} onPress={() => { tap(); onChange(on ? null : n); }} accessibilityRole="radio" accessibilityLabel={`RIR ${n}`} accessibilityState={{ checked: on }} style={{ flex: 1, height: 46, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.gold : C.raised }}><T v="heading" c={on ? C.onBronze : C.text}>{n}{n === 5 ? '+' : ''}</T></Pressable>); })}
  </View>
);
export const targetText = (s: WorkoutSet, w: (kg: number) => string) =>
  [s.targetWeight == null ? null : w(s.targetWeight), s.repMin == null ? null : `${s.repMin === s.repMax ? s.repMin : `${s.repMin}–${s.repMax}`} reps`, s.kind === 'warmup' || s.rirMin == null ? null : `RIR\u00a0${s.rirMin === s.rirMax ? s.rirMin : `${s.rirMin}\u2060–\u2060${s.rirMax}`}`].filter(Boolean).join(' · ');

export function SetEditor({ s, n, total, stepKg, mode, onChange, onComplete, onKind }: { s: WorkoutSet; n: string; total: number; stepKg: number; mode: LoadMode; onChange: (s: WorkoutSet) => void; onComplete: () => void; onKind: () => void }) {
  const u = useUnits();
  const step = u.w === 'lb' ? (stepKg >= 2 ? 5 : 2.5) : stepKg;
  const ready = s.reps != null && s.reps > 0 && (s.weight != null || mode === 'bodyweight');
  const target = targetText(s, u.kg);
  return (
    <View style={{ backgroundColor: C.surface, borderRadius: R.lg, padding: S.md, gap: S.md, borderWidth: 1, borderColor: C.bronzeDim }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
        <View style={{ flex: 1 }}><T v="heading">{s.kind === 'warmup' ? 'Calentamiento' : `Serie ${n} de ${total}`}</T>{target ? <T v="small">Objetivo: {target}</T> : null}</View>
        <Pressable onPress={onKind} accessibilityRole="button" accessibilityLabel={`Tipo de serie: ${SET_KIND_LABEL[s.kind]}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: S.sm }}><T v="label" c={C.gold}>{SET_KIND_LABEL[s.kind]}</T><IconDown size={16} color={C.gold} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: S.sm }}>
        <Big label="peso" unit={`${u.w}${LOAD[mode]}`} value={s.weight == null ? null : Math.round(u.toW(s.weight) * 100) / 100} onChange={(v) => onChange({ ...s, weight: v == null ? null : u.fromW(v) })} step={step} decimals={2} max={1000} />
        <Big label="repeticiones" unit="repeticiones" value={s.reps} onChange={(v) => onChange({ ...s, reps: v == null ? null : Math.round(v) })} step={1} decimals={0} max={200} />
      </View>
      {s.kind !== 'warmup' && <View style={{ gap: 6 }}><T v="small">RIR: ¿cuántas repeticiones te quedaban?</T><RirPicker value={s.rir} onChange={(rir) => onChange({ ...s, rir })} /></View>}
      <Button icon={IconCheck} disabled={!ready} onPress={onComplete} title={s.completed ? 'Guardar cambios' : ready ? `Completar ${s.weight != null ? `${u.kg(s.weight)} × ` : ''}${s.reps}` : s.weight == null && mode !== 'bodyweight' ? 'Indica el peso' : 'Indica las repeticiones'} />
    </View>
  );
}
