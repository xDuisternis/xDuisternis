import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { latestWeight } from '../../db/body';
import { loadCoachData } from '../../db/coachData';
import { today as now } from '../../domain/dates';
import { num } from '../../domain/format';
import { bmr, macrosMismatch } from '../../domain/nutrition';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { Button, Field, Note, NumField, Screen, Section, Segmented, T, useDialog } from '../../ui/kit';
import { S } from '../../ui/theme';

export default function ProfileData() {
  const { settings: s, setSetting, bump, today } = useData(), u = useUnits(), { toast } = useDialog(), { data } = useQuery(async (d) => ({ w: await latestWeight(d), cal: (await loadCoachData(d, today)).calories }), [today]);
  const [p, setP] = useState(s.profile), [t, setT] = useState<{ kcal: number | null; protein: number | null; fat: number | null; carbs: number | null }>(s.targets), [r, setR] = useState<[number | null, number | null]>(s.lossRate);
  const full = t.kcal && t.protein != null && t.fat != null && t.carbs != null ? { kcal: t.kcal, protein: t.protein, fat: t.fat, carbs: t.carbs } : null, mis = full && macrosMismatch(full);
  const basal = data?.w ? bmr({ sex: p.sex, age: p.age, heightCm: p.heightCm, weightKg: data.w }) : null, ok = full && p.age >= 14 && p.age <= 100 && p.heightCm >= 120 && p.heightCm <= 230 && r[0] != null && r[1] != null && r[0] <= r[1];
  return (
    <Screen title="Datos y objetivos diarios" footer={<Button title="Guardar" disabled={!ok} onPress={async () => { await setSetting('profile', { ...p, ageAsOf: p.age === s.profile.age ? p.ageAsOf : now() }); await setSetting('targets', full!); await setSetting('lossRate', r as [number, number]); bump(); toast('Datos guardados'); router.back(); }} />}>
      <Section title="Nutrición diaria">
        <View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label="Calorías" suffix="kcal" decimals={0} value={t.kcal} onChange={(kcal) => setT({ ...t, kcal })} /><NumField style={{ flex: 1 }} label="Proteína" suffix="g" decimals={0} value={t.protein} onChange={(protein) => setT({ ...t, protein })} /></View>
        <View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label="Grasas" suffix="g" decimals={0} value={t.fat} onChange={(fat) => setT({ ...t, fat })} /><NumField style={{ flex: 1 }} label="Carbohidratos" suffix="g" decimals={0} value={t.carbs} onChange={(carbs) => setT({ ...t, carbs })} /></View>
        {mis ? <Note>Esos macros suman unas {num(mis, 0)} kcal, no {num(t.kcal!, 0)}.</Note> : null}
        {basal && t.kcal && t.kcal < basal * 0.9 ? <Note tone="warn">Estás por debajo de tu gasto en reposo estimado ({num(basal, 0)} kcal). Un déficit así dificulta conservar músculo; consúltalo con un profesional antes de mantenerlo.</Note> : null}
        {data?.cal && <T v="small">{data.cal.reason}{data.cal.deltaKcal ? ` Propuesta: ${num(s.targets.kcal + data.cal.deltaKcal, 0)} kcal.` : ''}</T>}
        {data?.cal.deltaKcal ? <Button small kind="secondary" title={`Usar ${num(s.targets.kcal + data.cal.deltaKcal, 0)} kcal`} onPress={() => setT({ ...t, kcal: s.targets.kcal + data.cal.deltaKcal, carbs: Math.max(0, Math.round((t.carbs ?? 0) + data.cal.deltaKcal / 4)) })} /> : null}
      </Section>
      <Section title="Ritmo de pérdida"><View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label="Mínimo semanal" suffix={u.w} value={r[0] == null ? null : u.toW(r[0])} onChange={(v) => setR([v == null ? null : u.fromW(v), r[1]])} /><NumField style={{ flex: 1 }} label="Máximo semanal" suffix={u.w} value={r[1] == null ? null : u.toW(r[1])} onChange={(v) => setR([r[0], v == null ? null : u.fromW(v)])} /></View></Section>
      <Section title="Sobre ti">
        <View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label="Edad" suffix="años" decimals={0} value={p.age} onChange={(v) => setP({ ...p, age: v ?? 0 })} /><NumField style={{ flex: 1 }} label="Altura" suffix={u.l} value={u.toL(p.heightCm)} onChange={(v) => setP({ ...p, heightCm: v == null ? 0 : u.fromL(v) })} /></View>
        <Segmented value={p.sex} onChange={(sex) => setP({ ...p, sex })} options={[{ id: 'hombre', label: 'Hombre' }, { id: 'mujer', label: 'Mujer' }]} />
        <Field label="Experiencia" value={p.experience} onChangeText={(experience) => setP({ ...p, experience })} maxLength={80} /><Field label="Meta" value={p.goal} onChangeText={(goal) => setP({ ...p, goal })} multiline maxLength={200} />
      </Section>
    </Screen>
  );
}
