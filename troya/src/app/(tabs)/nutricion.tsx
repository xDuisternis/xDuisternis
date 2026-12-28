import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { energyOn } from '../../db/activity';
import { copyMeals, dayTotals, deleteEntry, entriesOf, saveEntry, type MealEntry } from '../../db/nutrition';
import { addDays, longDate, relativeDay, shortDate, DAY_SHORT, weekday } from '../../domain/dates';
import { num, plural } from '../../domain/format';
import { MEALS, portion, remaining, sumMacros, type MealId } from '../../domain/nutrition';
import { EnergyCard } from '../../features/EnergyCard';
import { useUndo } from '../../features/Undo';
import { useData, useQuery } from '../../hooks/data';
import { BarChart } from '../../ui/charts';
import { IconBack, IconCopy, IconNext, IconPlus, IconSettings, IconTrash } from '../../ui/icons';
import { Bar, Button, Card, IconBtn, NumField, Screen, Section, Segmented, Sheet, T, useDialog } from '../../ui/kit';
import { C, S } from '../../ui/theme';

export default function Nutrition() {
  const { db, today, settings, bump } = useData(), { toast } = useDialog(), { offer } = useUndo();
  const [date, setDate] = useState(today), [ed, setEd] = useState<MealEntry | null>(null), [m, setM] = useState<'kcal' | 'protein'>('kcal'), [days, setDays] = useState<'7' | '30'>('7');
  const { data } = useQuery(async (d) => ({ es: await entriesOf(d, date), yest: await entriesOf(d, addDays(date, -1)), hist: await dayTotals(d, addDays(today, -29), today), en: await energyOn(d, date, settings) }), [date, today, settings.energy.eatBack]);
  // El extra por ejercicio, si está activado, va a los carbohidratos.
  const extra = data?.en.extra ?? 0, t = { ...settings.targets, kcal: settings.targets.kcal + extra, carbs: settings.targets.carbs + extra / 4 };
  const es = data?.es ?? [], eaten = sumMacros(es), left = remaining(t, eaten), over = left.kcal < 0;
  const n = Number(days), bars = Array.from({ length: n }, (_, i) => { const d = addDays(today, i - n + 1), v = data?.hist.find((h) => h.date === d)?.total; return { key: d, label: n === 7 ? DAY_SHORT[weekday(d) - 1] : String(Number(d.slice(8))), detail: shortDate(d), value: v ? v[m] : 0 }; });
  const logged = bars.filter((b) => b.value > 0);
  return (
    <Screen title="Nutrición" back={false} right={<IconBtn icon={IconSettings} label="Objetivos nutricionales" onPress={() => router.push('/ajustes/datos')} />}>
      <View style={{ gap: S.lg, marginTop: -S.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}><IconBtn icon={IconBack} label="Día anterior" onPress={() => setDate(addDays(date, -1))} /><Pressable style={{ flex: 1 }} onPress={() => setDate(today)}><T v="strong" center>{date === today ? 'Hoy' : relativeDay(date, today).replace(/^./, (c) => c.toUpperCase())}</T><T v="small" center>{longDate(date)}</T></Pressable><IconBtn icon={IconNext} label="Día siguiente" color={date < today ? C.text : C.line} onPress={() => date < today && setDate(addDays(date, 1))} /></View>
        <Card style={{ gap: S.lg }}>
          <View style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <View style={{ flex: 1 }}><T v="label">{over ? 'Por encima del objetivo' : 'Te quedan'}</T><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><T v="hero" style={{ fontSize: 46, lineHeight: 56, fontVariant: ['tabular-nums'] }}>{num(Math.abs(left.kcal), 0)}</T><T v="label">kcal</T></View></View>
              <T v="label" style={{ textAlign: 'right', paddingBottom: 6 }}>{num(eaten.kcal, 0)} de{'\n'}{num(t.kcal, 0)} kcal</T>
            </View>
            <Bar ratio={eaten.kcal / t.kcal} height={8} color={over ? C.terracotta : C.bronze} />
            {data && (extra > 0 || data.en.sessions > 0) ? <T v="small">{extra > 0 ? `Incluye ${num(extra, 0)} kcal por tu ejercicio.` : 'Es lo que te queda por comer. Entrenar no lo cambia: tu objetivo ya cuenta con ello.'}</T> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: S.md }}>{([['protein', 'Proteína'], ['carbs', 'Carbohidratos'], ['fat', 'Grasas']] as const).map(([k, l]) => <View key={k} style={{ flex: 1, gap: 4 }}><T v="small" numberOfLines={1}>{l}</T><T v="heading" style={{ fontVariant: ['tabular-nums'] }}>{num(eaten[k], 0)}<T v="small"> / {num(t[k], 0)} g</T></T><Bar ratio={eaten[k] / t[k]} height={4} color={k === 'protein' ? C.chartB : C.muted} /><T v="small">{left[k] >= 0 ? `faltan ${num(left[k], 0)}` : `+${num(-left[k], 0)}`}</T></View>)}</View>
        </Card>
        {data && <EnergyCard e={data.en} isToday={date === today} eaten={eaten.kcal} target={t.kcal} heightCm={settings.profile.heightCm} />}
      </View>
      <View style={{ gap: S.xl }}>
        {MEALS.map((meal) => { const xs = es.filter((e) => e.meal === meal.id), y = (data?.yest ?? []).filter((e) => e.meal === meal.id); return (
          <View key={meal.id} style={{ gap: S.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><T v="heading" style={{ flex: 1 }}>{meal.label}{xs.length ? <T v="label">  {num(sumMacros(xs).kcal, 0)} kcal · {num(sumMacros(xs).protein, 0)} g prot.</T> : null}</T><IconBtn icon={IconPlus} label={`Añadir a ${meal.label}`} color={C.gold} onPress={() => router.push(`/alimentos?comida=${meal.id}&fecha=${date}`)} /></View>
            {xs.map((e) => <Pressable key={e.id} onPress={() => setEd(e)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: S.md, borderTopWidth: 1, borderColor: C.lineSoft, opacity: pressed ? 0.6 : 1 })}><View style={{ flex: 1 }}><T numberOfLines={1}>{e.name}</T><T v="small">{e.grams ? `${num(e.grams, 0)} g · ` : ''}P {num(e.protein, 0)} · C {num(e.carbs, 0)} · G {num(e.fat, 0)}</T></View><T v="strong" style={{ fontVariant: ['tabular-nums'] }}>{num(e.kcal, 0)}</T></Pressable>)}
            {!xs.length && y.length > 0 && <View style={{ alignItems: 'flex-start' }}><Button small kind="secondary" icon={IconCopy} title={`Repetir el día anterior (${num(sumMacros(y).kcal, 0)} kcal)`} onPress={async () => { await copyMeals(db, addDays(date, -1), date, meal.id); bump(); toast(`${meal.label} copiada`); }} /></View>}
          </View>); })}
      </View>
      <Section title="Evolución diaria">
        <View style={{ flexDirection: 'row', gap: S.sm }}><View style={{ flex: 1.3 }}><Segmented value={m} onChange={setM} options={[{ id: 'kcal', label: 'Calorías' }, { id: 'protein', label: 'Proteína' }]} /></View><View style={{ flex: 1 }}><Segmented value={days} onChange={setDays} options={[{ id: '7', label: '7 días' }, { id: '30', label: '30 días' }]} /></View></View>
        <Card><BarChart label={m === 'kcal' ? 'Calorías por día' : 'Proteína por día'} data={bars} unit={m === 'kcal' ? 'kcal' : 'g'} color={m === 'kcal' ? C.chartA : C.chartB} reference={{ value: settings.targets[m], label: 'Objetivo' }} /></Card>
        <T v="small">{logged.length ? `Media de los ${plural(logged.length, 'día registrado', 'días registrados')}: ${num(logged.reduce((a, b) => a + b.value, 0) / logged.length, 0)} ${m === 'kcal' ? 'kcal' : 'g'}. Los días sin registro no cuentan.` : 'Registra comidas para ver tu media.'}</T>
      </Section>
      {ed && <EditEntry key={ed.id} e={ed} onClose={() => setEd(null)} onDelete={async () => { await deleteEntry(db, ed.id); setEd(null); bump(); offer('Comida eliminada'); }} onSave={async (x) => { await saveEntry(db, x); setEd(null); bump(); }} />}
    </Screen>
  );
}
function EditEntry({ e, onClose, onSave, onDelete }: { e: MealEntry; onClose: () => void; onSave: (e: MealEntry) => void; onDelete: () => void }) {
  const [g, setG] = useState<number | null>(e.grams), [meal, setMeal] = useState<MealId>(e.meal);
  const k = e.grams && g ? g / e.grams : 1, p = portion(e, k * 100);
  return (
    <Sheet open onClose={onClose} title={e.name}>
      {e.grams ? <NumField label="Cantidad" suffix="g" decimals={0} value={g} onChange={setG} /> : null}
      <T v="label" c={C.text}>{num(p.kcal, 0)} kcal · P {num(p.protein, 1)} · C {num(p.carbs, 1)} · G {num(p.fat, 1)}</T>
      <Segmented value={meal} onChange={setMeal} options={MEALS.map((x) => ({ id: x.id, label: x.label }))} />
      <Button title="Guardar cambios" disabled={!!e.grams && !g} onPress={() => onSave({ ...e, ...p, grams: e.grams ? g : null, meal })} />
      <Button kind="danger" icon={IconTrash} title="Eliminar" onPress={onDelete} />
    </Sheet>
  );
}
