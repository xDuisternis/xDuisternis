import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { EnergyDay } from '../db/activity';
import { stepsKm } from '../domain/energy';
import { num, plural } from '../domain/format';
import { IconDown, IconFlame, IconUp } from '../ui/icons';
import { Button, Group, IconTile, Row, T } from '../ui/kit';
import { C, S } from '../ui/theme';

const r10 = (n: number) => Math.round(n / 10) * 10;
/** Qué se ha gastado y qué supone frente a lo que se come. Va aparte de «te quedan»: son cosas distintas. */
export function EnergyCard({ e, isToday, eaten, target, heightCm }: { e: EnergyDay; isToday: boolean; eaten: number; target: number; heightCm: number }) {
  const [open, setOpen] = useState(false), title = isToday ? 'Gasto de hoy' : 'Gasto del día';
  if (!e.energy) return <Group><Row first title={title} sub="Registra tu peso para calcularlo" onPress={() => router.push('/registrar')} /></Group>;
  const { base, training, walking, total } = e.energy;
  const bal = (isToday ? target : eaten) - total;
  return (
    <Group>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`${title}: ${num(r10(total), 0)} kcal`} aria-expanded={open} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingLeft: S.md, paddingRight: S.lg, minHeight: 66, backgroundColor: pressed ? 'rgba(255,255,255,0.05)' : 'transparent' })}>
        <View style={{ marginRight: 4 }}><IconTile icon={IconFlame} /></View><T v="strong" style={{ flex: 1 }}>{title}</T><T v="heading" style={{ fontVariant: ['tabular-nums'] }}>{num(r10(total), 0)}</T><T v="small">kcal est.</T>{open ? <IconUp size={18} color={C.faint} /> : <IconDown size={18} color={C.faint} />}
      </Pressable>
      {open && (
        <View style={{ gap: S.md, paddingHorizontal: S.lg, paddingBottom: S.lg }}>
          <View style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', gap: 3, height: 10, marginBottom: 4 }}>{([[base, '#55576F'], [training, C.ember], [walking, C.ice]] as const).filter(([n]) => n > 0).map(([n, c]) => <View key={c} style={{ flex: n, minWidth: 4, borderRadius: 5, backgroundColor: c }} />)}</View>
            <Line color="#55576F" label="Cuerpo y vida diaria" kcal={base} />
            <Line color={C.ember} label="Entrenamiento" sub={e.sessions ? plural(e.sessions, 'sesión', 'sesiones') : 'sin sesión'} kcal={training} />
            <Line color={C.ice} label="Pasos" sub={e.steps ? `${num(e.steps.steps, 0)} · ${num(stepsKm(e.steps.steps, heightCm), 1)} km` : 'sin datos'} kcal={walking} />
          </View>
          <T v="small">{!e.steps ? 'Faltan tus pasos: el gasto real es mayor.'
            : !isToday && !eaten ? 'Sin comidas registradas no se puede comparar.'
            : `${isToday ? `Con lo que llevas hoy y comiendo ${num(target, 0)} kcal, ` : `Comiste ${num(eaten, 0)} kcal: `}${Math.abs(bal) < 100 ? 'quedas casi en equilibrio.' : `${bal < 0 ? 'déficit' : 'superávit'} de unas ${num(r10(Math.abs(bal)), 0)} kcal.`}${isToday ? ' El gasto sube según caminas y entrenas.' : ''}`}</T>
          <View style={{ alignItems: 'flex-start' }}><Button small kind="secondary" title={e.steps ? 'Pasos y cálculo' : 'Añadir mis pasos'} onPress={() => router.push('/ajustes/actividad')} /></View>
        </View>
      )}
    </Group>
  );
}
const Line = ({ label, sub, kcal, color }: { color: string; label: string; sub?: string; kcal: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm }}>
    <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: color }} /><T v="label" c={C.text} style={{ flex: 1 }}>{label}{sub ? <T v="small">  {sub}</T> : null}</T>
    <T v="strong" style={{ fontVariant: ['tabular-nums'] }}>{num(r10(kcal), 0)}</T>
  </View>
);
