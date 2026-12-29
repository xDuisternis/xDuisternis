import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { HeroSession } from '../../features/HeroSession';
import { WeekStrip } from '../../features/WeekStrip';
import { loadCoachData } from '../../db/coachData';
import { planBetween } from '../../db/plan';
import { headline } from '../../domain/coach';
import { longDate, weekDates } from '../../domain/dates';
import { stepsKm } from '../../domain/energy';
import { num } from '../../domain/format';
import { ZERO } from '../../domain/nutrition';
import { movingAverage, sessionPoints } from '../../domain/stats';
import { DeloadCard } from '../../features/Deload';
import { InsightCard } from '../../features/Insight';
import { goalOf, Recomposition } from '../../features/Recomposition';
import { RecoveryCard } from '../../features/Recovery';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { HeatCalendar, LineChart, Ring } from '../../ui/charts';
import { IconCoach, IconFlame, IconPlus, IconSteps } from '../../ui/icons';
import { Bar, Button, Card, Empty, IconBtn, IconTile, Rise, Screen, Section, Segmented, T, Tile, useCount, type Icon } from '../../ui/kit';
import { C, S } from '../../ui/theme';

type Tab = 'peso' | 'cintura' | 'fuerza';
export default function Home() {
  const { width } = useWindowDimensions(), { today, settings } = useData(), u = useUnits(), [tab, setTab] = useState<Tab>('peso');
  const week = weekDates(today);
  const { data } = useQuery(async (db) => ({ d: await loadCoachData(db, today), plan: await planBetween(db, week[0], week[6]) }), [today]);
  const d = data?.d;
  const v = useMemo(() => {
    if (!d) return null;
    // Fuerza: el press de banca es la prioridad; si no hay datos, el ejercicio principal con más sesiones.
    const counts = new Map<string, number>();
    for (const f of d.facts) if (d.exercises.get(f.exerciseId)?.role === 'main') counts.set(`${f.exerciseId}|${f.machineId ?? ''}`, (counts.get(`${f.exerciseId}|${f.machineId ?? ''}`) ?? 0) + 1);
    const bench = [...counts.keys()].find((k) => k.startsWith('press-banca-barra|')), key = bench ?? [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const [ex, mc] = key?.split('|') ?? [];
    return {
      goal: goalOf(d.goals, 'peso'), waistGoal: goalOf(d.goals, 'cintura'),
      eaten: d.nutrition.find((n) => n.date === today)?.total ?? ZERO, head: headline(d),
      strength: ex ? { name: d.exercises.get(ex)!.name, pts: sessionPoints(d.facts, ex, mc || null).filter((p) => p.bestE1rm != null).map((p) => ({ date: p.date, value: u.toW(p.bestE1rm!) })) } : null,
    };
  }, [d, today, u]);
  // Lo que queda por debajo de la primera pantalla se monta justo después, para que Inicio aparezca antes al abrir la app.
  const [below, setBelow] = useState(false), ready = !!d;
  useEffect(() => { if (!ready) return; const id = setTimeout(() => setBelow(true), 60); return () => clearTimeout(id); }, [ready]);
  const left = d ? settings.targets.kcal + d.energy.extra - (v?.eaten.kcal ?? 0) : 0;
  const days = useMemo(() => { const m = new Map<string, number>(); for (const f of d?.facts ?? []) if (f.kind !== 'warmup') m.set(f.date, (m.get(f.date) ?? 0) + 1); return m; }, [d]);
  return (
    <Screen title="TROYA" eyebrow={longDate(today).replace(/^./, (c) => c.toUpperCase())} back={false} right={<IconBtn icon={IconCoach} label="El Entrenador" bg={C.raised} onPress={() => router.push('/entrenador')} />}>
      <View style={{ gap: S.md }}>
        <Rise><HeroSession /></Rise>
        {data && (
          <Rise i={1}><Card style={{ padding: 12, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: 4, gap: S.sm }}><T v="strong" style={{ flex: 1 }} numberOfLines={1}>Constancia semanal</T><T v="label"><T v="strong" c={C.emberText}>{data.d.week.completed}</T> de {data.d.week.target}{width < 350 ? '' : ' sesiones'}</T></View>
            <WeekStrip dates={week} plan={data.plan} trained={data.d.workouts.map((w) => w.date)} today={today} />
          </Card></Rise>
        )}
        {v && <Rise i={2}><InsightCard tone={v.head.tone} body={v.head.text} onPress={() => router.push('/entrenador')} /></Rise>}
        {d && <DeloadCard dueOnly />}
      </View>
      {d && v && below && (
        <>
          <Section title="Nutrición de hoy" right={<Button small kind="ghost" icon={IconPlus} title="Añadir" onPress={() => router.push('/alimentos')} />}>
            <Tile onPress={() => router.push('/nutricion')} label={`Nutrición de hoy: ${num(v.eaten.kcal, 0)} de ${num(settings.targets.kcal + d.energy.extra, 0)} kcal`} style={{ flexDirection: 'row', alignItems: 'center', gap: S.lg }}>
              <Ring size={116} width={11} ratio={v.eaten.kcal / (settings.targets.kcal + d.energy.extra)} from="#FFB054" to="#FF4458" delay={250}>
                <Kcal n={Math.abs(left)} /><T v="small" style={{ marginTop: -3 }}>{left < 0 ? 'kcal de más' : 'kcal quedan'}</T>
              </Ring>
              <View style={{ flex: 1, gap: 10 }}>{([['protein', 'Proteína', C.mint], ['carbs', 'Carbos', C.gold], ['fat', 'Grasas', C.ice]] as const).map(([k, l, c]) => <View key={k} style={{ gap: 5 }}><View style={{ flexDirection: 'row', alignItems: 'baseline' }}><T v="small" c={C.text} style={{ flex: 1 }} numberOfLines={1}>{l}</T><T v="small">{num(v.eaten[k], 0)} / {num(settings.targets[k], 0)} g</T></View><Bar ratio={v.eaten[k] / settings.targets[k]} color={c} height={6} /></View>)}</View>
            </Tile>
          </Section>

          <Section title="Actividad de hoy" right={<Button small kind="ghost" title={d.energy.steps ? 'Ver detalle' : 'Añadir pasos'} onPress={() => router.push(d.energy.steps ? '/nutricion' : '/ajustes/actividad')} />}>
            <View style={{ flexDirection: 'row', gap: S.md }}>
              <Figure icon={IconSteps} color={C.ice} bg={C.iceDim} label="Pasos" value={d.energy.steps ? num(d.energy.steps.steps, 0) : '—'} unit="" sub={d.energy.steps ? `${num(stepsKm(d.energy.steps.steps, settings.profile.heightCm), 1)} km` : 'Sin datos de hoy'} />
              <Figure icon={IconFlame} color={C.emberText} bg={C.emberDim} label="Ejercicio" value={d.energy.energy ? num(Math.round((d.energy.energy.training + d.energy.energy.walking) / 10) * 10, 0) : '—'} unit="kcal" sub="Entreno y pasos, estimado" />
            </View>
          </Section>

          <Section title="Recuperación"><RecoveryCard facts={d.facts} today={today} /></Section>

          <Section title="Recomposición" right={<Button small kind="ghost" icon={IconPlus} title="Registrar" onPress={() => router.push('/registrar')} />}><Recomposition d={d} compact /></Section>

          <Section title="Tendencia">
            <Segmented value={tab} onChange={setTab} options={[{ id: 'peso', label: 'Peso' }, { id: 'cintura', label: 'Cintura' }, { id: 'fuerza', label: 'Fuerza' }]} />
            <Card>
              {tab === 'peso' && (d.weights.length ? <LineChart key="p" label="Peso corporal" unit={u.w} data={d.weights.map((x) => ({ date: x.date, value: u.toW(x.value) }))} smooth={movingAverage(d.weights).map((x) => ({ date: x.date, value: u.toW(x.value) }))} reference={v.goal ? { value: u.toW(v.goal.targetValue), label: `Objetivo ${num(u.toW(v.goal.targetValue), 1)}` } : undefined} /> : <Empty text="Todavía no hay pesajes." action="Registrar peso" onPress={() => router.push('/registrar?m=peso')} />)}
              {tab === 'cintura' && (d.waists.length ? <LineChart key="c" label="Cintura" unit={u.l} data={d.waists.map((x) => ({ date: x.date, value: u.toL(x.value) }))} color={C.chartB} reference={v.waistGoal ? { value: u.toL(v.waistGoal.targetValue), label: `Objetivo ${num(u.toL(v.waistGoal.targetValue), 1)}` } : undefined} /> : <Empty text="Todavía no hay mediciones de cintura." action="Registrar cintura" onPress={() => router.push('/registrar?m=cintura')} />)}
              {tab === 'fuerza' && (v.strength?.pts.length ? <><T v="label" style={{ marginBottom: S.sm }}>{v.strength.name}: 1RM estimado</T><LineChart key="f" label={`Fuerza en ${v.strength.name}`} unit={u.w} data={v.strength.pts} /></> : <Empty text="La gráfica aparecerá al completar tu primer ejercicio principal." />)}
            </Card>
          </Section>

          <Section title="Tu historial en calor" right={<Button small kind="ghost" title="Estadísticas" onPress={() => router.push('/estadisticas')} />}><Card><HeatCalendar days={days} today={today} label="Constancia" /></Card></Section>
        </>
      )}
    </Screen>
  );
}
const Kcal = ({ n }: { n: number }) => <T v="figure" maxFontSizeMultiplier={1.1}>{num(useCount(n), 0)}</T>;
const Figure = ({ icon, color, bg, label, value, unit, sub }: { icon: Icon; color: string; bg: string; label: string; value: string; unit: string; sub: string }) => (
  <Card style={{ flex: 1, padding: 14, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}><IconTile icon={icon} color={color} bg={bg} size={32} /><T v="label" style={{ flex: 1 }} numberOfLines={1}>{label}</T></View>
    <View><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><T v="figure">{value}</T><T v="small">{unit}</T></View><T v="small">{sub}</T></View>
  </Card>
);
