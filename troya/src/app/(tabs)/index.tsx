import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { HeroSession } from '../../features/HeroSession';
import { WeekStrip } from '../../features/WeekStrip';
import { loadCoachData } from '../../db/coachData';
import { planBetween } from '../../db/plan';
import { headline } from '../../domain/coach';
import { longDate, weekDates } from '../../domain/dates';
import { stepsKm } from '../../domain/energy';
import { num, signed } from '../../domain/format';
import { goalProgress } from '../../domain/goals';
import { ZERO } from '../../domain/nutrition';
import { movingAverage, sessionPoints, weekOverWeek } from '../../domain/stats';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { LineChart } from '../../ui/charts';
import { IconCoach, IconPlus } from '../../ui/icons';
import { Bar, Button, Card, Empty, IconBtn, Screen, Section, Segmented, T } from '../../ui/kit';
import { C, S } from '../../ui/theme';

type Tab = 'peso' | 'cintura' | 'fuerza';
export default function Home() {
  const { today, settings } = useData(), u = useUnits(), [tab, setTab] = useState<Tab>('peso');
  const week = weekDates(today);
  const { data } = useQuery(async (db) => ({ d: await loadCoachData(db, today), plan: await planBetween(db, week[0], week[6]) }), [today]);
  const d = data?.d;
  const v = useMemo(() => {
    if (!d) return null;
    const goal = d.goals.find((g) => g.status === 'active') ?? null;
    const ms = goal?.metric === 'cintura' ? d.waists : d.weights;
    // Fuerza: el press de banca es la prioridad; si no hay datos, el ejercicio principal con más sesiones.
    const counts = new Map<string, number>();
    for (const f of d.facts) if (d.exercises.get(f.exerciseId)?.role === 'main') counts.set(`${f.exerciseId}|${f.machineId ?? ''}`, (counts.get(`${f.exerciseId}|${f.machineId ?? ''}`) ?? 0) + 1);
    const bench = [...counts.keys()].find((k) => k.startsWith('press-banca-barra|')), key = bench ?? [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const [ex, mc] = key?.split('|') ?? [];
    return {
      goal, gp: goal && goalProgress(goal, ms[ms.length - 1]?.value ?? null, ms, today, d.rate),
      wow: weekOverWeek(d.weights, today), waistWow: d.waists.length > 1 ? d.waists[d.waists.length - 1].value - d.waists[d.waists.length - 2].value : null,
      eaten: d.nutrition.find((n) => n.date === today)?.total ?? ZERO, head: headline(d),
      strength: ex ? { name: d.exercises.get(ex)!.name, pts: sessionPoints(d.facts, ex, mc || null).filter((p) => p.bestE1rm != null).map((p) => ({ date: p.date, value: u.toW(p.bestE1rm!) })) } : null,
    };
  }, [d, today, u]);
  const w = d?.weights[d.weights.length - 1]?.value, waist = d?.waists[d.waists.length - 1]?.value;
  return (
    <Screen title="TROYA" back={false} right={<IconBtn icon={IconCoach} label="El Entrenador" onPress={() => router.push('/entrenador')} />}>
      <View style={{ gap: S.lg, marginTop: -S.sm }}>
        <T v="label">{longDate(today).replace(/^./, (c) => c.toUpperCase())}</T>
        <HeroSession />
        {data && <WeekStrip dates={week} plan={data.plan} trained={data.d.workouts.map((w) => w.date)} today={today} />}
      </View>
      {d && v && (
        <>
          <Pressable onPress={() => router.push('/entrenador')} accessibilityRole="button" style={{ flexDirection: 'row', gap: S.md }}>
            <View style={{ width: 3, borderRadius: 2, backgroundColor: v.head.tone === 'warn' ? C.terracotta : v.head.tone === 'good' ? C.patina : C.bronze }} />
            <T style={{ flex: 1, fontSize: 17, lineHeight: 25 }}>{v.head.text}</T>
          </Pressable>

          <Section title="Cuerpo" right={<Button small kind="ghost" icon={IconPlus} title="Registrar" onPress={() => router.push('/registrar')} />}>
            <View style={{ flexDirection: 'row' }}>
              <Figure label="Peso" value={w == null ? '—' : num(u.toW(w), 1)} unit={u.w} sub={v.wow ? `${signed(u.toW(v.wow.delta), 1)} ${u.w} frente a la semana anterior` : 'Faltan pesajes de dos semanas para comparar'} good={v.wow ? v.wow.delta <= 0 : undefined} />
              <Figure label="Cintura" value={waist == null ? '—' : num(u.toL(waist), 1)} unit={u.l} sub={v.waistWow == null ? 'Mídela una vez por semana' : `${signed(u.toL(v.waistWow), 1)} ${u.l} desde la medición anterior`} good={v.waistWow == null ? undefined : v.waistWow <= 0} />
            </View>
            {v.goal && v.gp && (
              <Pressable onPress={() => router.push('/objetivos')} accessibilityRole="button" style={{ gap: S.sm, paddingTop: S.sm }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: S.md }}><T v="strong" style={{ flex: 1 }}>{v.goal.title}</T><T v="strong" c={C.gold}>{num(v.gp.ratio * 100, 0)} %</T></View>
                <Bar ratio={v.gp.ratio} />
                <T v="small">{v.gp.reached ? 'Objetivo alcanzado. Confírmalo para pasar al siguiente.' : `Quedan ${v.goal.metric === 'peso' ? u.kg(v.gp.left, 1) : u.cm(v.gp.left)}${v.gp.planWeeks ? ` · entre ${v.gp.planWeeks[0]} y ${v.gp.planWeeks[1]} semanas al ritmo previsto` : ''}`}</T>
              </Pressable>
            )}
          </Section>

          <Section title="Nutrición de hoy" right={<Button small kind="ghost" icon={IconPlus} title="Añadir" onPress={() => router.push('/alimentos')} />}>
            <Meter label="Calorías" value={v.eaten.kcal} target={settings.targets.kcal + d.energy.extra} unit="kcal" color={C.bronze} />
            <Meter label="Proteína" value={v.eaten.protein} target={settings.targets.protein} unit="g" color={C.chartB} />
          </Section>

          <Section title="Actividad de hoy" right={<Button small kind="ghost" title={d.energy.steps ? 'Ver detalle' : 'Añadir pasos'} onPress={() => router.push(d.energy.steps ? '/nutricion' : '/ajustes/actividad')} />}>
            <View style={{ flexDirection: 'row' }}>
              <Figure label="Pasos" value={d.energy.steps ? num(d.energy.steps.steps, 0) : '—'} unit="" sub={d.energy.steps ? `${num(stepsKm(d.energy.steps.steps, settings.profile.heightCm), 1)} km` : 'Sin datos de hoy'} />
              <Figure label="Ejercicio" value={d.energy.energy ? num(Math.round((d.energy.energy.training + d.energy.energy.walking) / 10) * 10, 0) : '—'} unit="kcal" sub="Entrenamiento y pasos, estimado" />
            </View>
          </Section>

          <Section title="Constancia semanal">
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm }}><T v="figure">{num(d.week.ratio * 100, 0)} %</T><T v="label" style={{ flex: 1 }}>{d.week.completed} de {d.week.target} sesiones</T></View>
            <View style={{ flexDirection: 'row', gap: S.xs }}>{Array.from({ length: Math.max(d.week.target, d.week.completed) }, (_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < d.week.completed ? C.bronze : C.line }} />)}</View>
          </Section>

          <Section title="Tendencia">
            <Segmented value={tab} onChange={setTab} options={[{ id: 'peso', label: 'Peso' }, { id: 'cintura', label: 'Cintura' }, { id: 'fuerza', label: 'Fuerza' }]} />
            <Card>
              {tab === 'peso' && (d.weights.length ? <LineChart label="Peso corporal" unit={u.w} data={d.weights.map((x) => ({ date: x.date, value: u.toW(x.value) }))} smooth={movingAverage(d.weights).map((x) => ({ date: x.date, value: u.toW(x.value) }))} reference={v.goal?.metric === 'peso' ? { value: u.toW(v.goal.targetValue), label: `Objetivo ${num(u.toW(v.goal.targetValue), 1)}` } : undefined} /> : <Empty text="Todavía no hay pesajes." action="Registrar peso" onPress={() => router.push('/registrar?m=peso')} />)}
              {tab === 'cintura' && (d.waists.length ? <LineChart label="Cintura" unit={u.l} data={d.waists.map((x) => ({ date: x.date, value: u.toL(x.value) }))} /> : <Empty text="Todavía no hay mediciones de cintura." action="Registrar cintura" onPress={() => router.push('/registrar?m=cintura')} />)}
              {tab === 'fuerza' && (v.strength?.pts.length ? <><T v="label" style={{ marginBottom: S.sm }}>{v.strength.name}: 1RM estimado</T><LineChart label={`Fuerza en ${v.strength.name}`} unit={u.w} data={v.strength.pts} /></> : <Empty text="La gráfica aparecerá al completar tu primer ejercicio principal." />)}
            </Card>
            <Button small kind="secondary" title="Ver todas las estadísticas" onPress={() => router.push('/estadisticas')} />
          </Section>
        </>
      )}
    </Screen>
  );
}
const Figure = ({ label, value, unit, sub, good }: { label: string; value: string; unit: string; sub: string; good?: boolean }) => (
  <View style={{ flex: 1, paddingRight: S.md, gap: 2 }}>
    <T v="label">{label}</T>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}><T v="hero" style={{ fontVariant: ['tabular-nums'] }}>{value}</T><T v="label">{unit}</T></View>
    <T v="small" c={good === undefined ? C.muted : good ? C.patina : C.text}>{sub}</T>
  </View>
);
const Meter = ({ label, value, target, unit, color }: { label: string; value: number; target: number; unit: string; color: string }) => (
  <Pressable onPress={() => router.push('/nutricion')} style={{ gap: S.sm }}>
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><T v="strong" style={{ flex: 1 }}>{label}</T><T v="heading" style={{ fontVariant: ['tabular-nums'] }}>{num(value, 0)}</T><T v="label">de {num(target, 0)} {unit}</T></View>
    <Bar ratio={target ? value / target : 0} color={color} />
  </Pressable>
);
