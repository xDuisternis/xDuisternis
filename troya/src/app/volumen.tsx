import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { planBetween } from '../db/plan';
import { listWorkouts, setFacts } from '../db/workouts';
import { addDays, weekStart } from '../domain/dates';
import { num, plural } from '../domain/format';
import { ALL_MUSCLES, MUSCLE_LABEL, TRACKED_MUSCLES } from '../domain/types';
import { balance, fatigueLoad, JUNK_LABEL, muscleLoad, scoreSets, sessionVolumes, totals, volumeRules, type Junk } from '../domain/volume';
import { DateBadge } from '../features/DateBadge';
import { normalizeLevels } from '../features/muscles';
import { RecoveryCard } from '../features/Recovery';
import { useData, useQuery, useUnits } from '../hooks/data';
import { BodyMap } from '../ui/BodyMap';
import { Ring } from '../ui/charts';
import { IconAlert, IconCheck, IconDown, IconGauge, IconUp } from '../ui/icons';
import { Card, Empty, Group, Loading, Row, Screen, Section, Segmented, T } from '../ui/kit';
import { C, G, S } from '../ui/theme';

type Span = 'week' | 'month';
type Total = 'mes' | 'ano' | 'todo';
const BALANCE = { even: 'Reparto equilibrado.', legs_short: 'La pierna se queda corta: debería llevarse al menos un tercio.', upper_short: 'El tren superior se queda corto.', none: '' };
/** Volumen útil, series que sobran, reparto y fatiga: por músculo, por sesión y en total. */
export default function VolumeScreen() {
  const { today, settings: { heavy } } = useData(), u = useUnits(), [chosen, setSpan] = useState<Span | null>(null), [tot, setTot] = useState<Total>('mes');
  const { data } = useQuery(async (d) => ({ facts: await setFacts(d), left: (await planBetween(d, today, addDays(weekStart(today), 6))).some((p) => p.kind === 'routine' && p.status === 'planned'), ws: new Map((await listWorkouts(d, { limit: 5000 })).map((w) => [w.id, w])) }));
  // El lunes la semana está vacía: se abre con la media, que ya dice algo.
  const span: Span = chosen ?? (data && !data.facts.some((f) => f.date >= weekStart(today)) ? 'month' : 'week');
  const v = useMemo(() => {
    if (!data) return null;
    const rules = volumeRules(heavy.on), monday = weekStart(today), from = span === 'week' ? monday : addDays(monday, -28), to = span === 'week' ? today : addDays(monday, -1);
    const facts = data.facts.filter((f) => f.date >= from && f.date <= to), weeks = span === 'week' ? 1 : Math.max(1, new Set(facts.map((f) => weekStart(f.date))).size);
    const since = { mes: `${today.slice(0, 7)}-01`, ano: `${today.slice(0, 4)}-01-01`, todo: '0000-01-01' }[tot];
    return {
      rules, weeks, t: totals(scoreSets(facts, rules)), load: muscleLoad(data.facts, from, to, rules), sessions: sessionVolumes(scoreSets(data.facts.filter((f) => f.date >= addDays(today, -45)), rules)).reverse().slice(0, 8),
      fatigue: fatigueLoad(data.facts, today), hot: ALL_MUSCLES.filter((m) => fatigueLoad(data.facts, today, m)?.state === 'high'), all: totals(scoreSets(data.facts.filter((f) => f.date >= since), rules)),
    };
  }, [data, heavy.on, span, today, tot]);
  if (!data || !v) return <Loading />;
  if (!data.facts.length) return <Screen title="Volumen y fatiga"><Empty icon={IconGauge} text="Completa una sesión para ver cuántas de tus series cuentan de verdad." action="Entrenar" onPress={() => router.push('/entrenar')} /></Screen>;
  const { t, rules, weeks, load, fatigue } = v, [lo, hi] = rules.week, b = balance(t.regions), early = span === 'week' && data.left, per = (n: number) => num(n / weeks, weeks > 1 ? 1 : n % 1 ? 1 : 0);
  const rows = ALL_MUSCLES.map((m) => ({ m, n: (load.get(m)?.effective ?? 0) / weeks, l: load.get(m) })).sort((x, y) => y.n - x.n), main = rows.filter((x) => TRACKED_MUSCLES.includes(x.m)), rest = rows.filter((x) => !TRACKED_MUSCLES.includes(x.m) && x.n >= 0.5), max = Math.max(hi * 1.25, ...rows.map((x) => x.n));
  const levels = normalizeLevels(Object.fromEntries(rows.map((x) => [x.m, x.n])));
  const status = (n: number) => (n > hi ? { t: 'De sobra', c: C.rose, I: IconUp } : n >= lo ? { t: 'En rango', c: C.mint, I: IconCheck } : span === 'week' ? { t: `Faltan ${num(Math.ceil(lo - n), 0)}`, c: C.muted, I: null } : { t: 'Corto', c: C.emberText, I: IconDown });
  const f = !fatigue ? null : { high: { t: 'Más dura de lo habitual', b: 'No añadas series y cuida el descanso los próximos días.', c: C.rose }, normal: { t: 'En tu línea habitual', b: 'Puedes seguir con el plan.', c: C.mint }, low: { t: 'Más suave de lo habitual', b: 'Tienes margen de recuperación.', c: C.ice } }[fatigue.state];
  return (
    <Screen title="Volumen y fatiga">
      <View style={{ gap: S.lg }}>
        <Segmented value={span} onChange={setSpan} options={[{ id: 'week', label: 'Esta semana' }, { id: 'month', label: 'Media de 4 semanas' }]} />
        <Card tone="ember" style={{ gap: S.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.lg }}>
            <Ring size={104} width={11} ratio={t.sets ? t.useful / t.sets : 0} from="#FFB054" to="#FF4458"><T v="figure" maxFontSizeMultiplier={1.1}>{per(t.useful)}</T></Ring>
            <View style={{ flex: 1 }}><T v="heading">series útiles de {per(t.sets)}</T><T v="small">{span === 'week' ? 'Lo que llevas esta semana' : 'Media semanal de las últimas cuatro'}</T></View>
          </View>
          {t.junkTotal > 0 ? <View style={{ flexDirection: 'row', gap: S.sm }}><View style={{ paddingTop: 2 }}><IconAlert size={16} color={C.rose} /></View><T v="label" c={C.text} style={{ flex: 1 }}>{plural(t.junkTotal, 'serie sobra', 'series sobran')}{(() => { const ks = (Object.keys(t.junk) as Junk[]).filter((k) => t.junk[k]); return ks.length === 1 ? ` por ${JUNK_LABEL[ks[0]]}` : `: ${ks.map((k) => `${t.junk[k]} por ${JUNK_LABEL[k]}`).join(', ')}`; })()}{weeks > 1 ? `, en ${weeks} semanas` : ''}.</T></View> : t.sets > 0 ? <T v="label">Ninguna serie de relleno.</T> : <T v="label">Todavía no has entrenado en este periodo.</T>}
          {t.noRir > 0 && <T v="small">{plural(t.noRir, 'serie', 'series')} sin RIR: se dan por buenas, pero no puedo valorar su intensidad.</T>}
        </Card>
      </View>

      <Section title="Recuperación"><RecoveryCard full facts={data.facts} today={today} /></Section>

      {b.lower != null && (
        <Section title="Tren superior y pierna">
          <Card style={{ gap: S.md }}><View accessible accessibilityLabel={`Tren superior ${num((1 - b.lower) * 100, 0)} %, pierna ${num(b.lower * 100, 0)} %`} style={{ gap: S.sm }}>
            <View style={{ flexDirection: 'row', gap: 3, height: 18 }}><View style={{ flex: Math.max(0.001, 1 - b.lower), backgroundColor: C.chartA, borderRadius: 6 }} /><View style={{ flex: Math.max(0.001, b.lower), backgroundColor: C.chartB, borderRadius: 6 }} /></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Key color={C.chartA} name="Superior" n={per(t.regions.upper)} pct={1 - b.lower} /><Key color={C.chartB} name="Pierna" n={per(t.regions.lower)} pct={b.lower} /></View>
          </View>
          <T v="label" c={b.state === 'even' || early ? C.muted : C.text}>{early ? 'Aún te quedan sesiones esta semana. El reparto se valora al completarla.' : BALANCE[b.state]}</T></Card>
        </Section>
      )}

      <Section title="Por grupo muscular">
        <T v="small">La franja clara marca la referencia{heavy.on ? ' con el plan Heavy' : ''}: de {lo} a {hi} series útiles por semana. Las series en las que un músculo ayuda valen media.</T>
        <Card style={{ gap: S.lg }}><View style={{ flexDirection: 'row', justifyContent: 'center' }}><BodyMap levels={levels} side="front" height={236} /><BodyMap levels={levels} side="back" height={236} /></View>
        {main.map(({ m, n, l }) => { const s = status(n); return (
          <View key={m} style={{ gap: 5 }} accessible accessibilityLabel={`${MUSCLE_LABEL[m]}: ${num(n, 1)} series útiles. ${s.t}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}><T v="strong" style={{ flex: 1 }}>{MUSCLE_LABEL[m]}</T>{s.I && <s.I size={15} color={s.c} strokeWidth={2.6} />}<T v="small" c={s.c}>{s.t}</T><T v="heading" style={{ width: 44, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{num(n, 1)}</T></View>
            <View style={{ height: 14, borderRadius: 7, backgroundColor: 'rgba(255,255,255,0.05)', overflow: 'hidden', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', left: `${(lo / max) * 100}%`, width: `${((hi - lo) / max) * 100}%`, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.13)' }} />
              <View style={{ width: `${(n / max) * 100}%`, height: 14, borderRadius: 7, opacity: 0.95, backgroundColor: C.ember, backgroundImage: G.ember }} />
            </View>
            {l && l.junk > 0 && <T v="small">{plural(l.junk, 'serie de relleno', 'series de relleno')} en el periodo</T>}
          </View>); })}</Card>
        {rest.length > 0 && <T v="small">También trabajan: {rest.map((x) => `${MUSCLE_LABEL[x.m].toLowerCase()} ${num(x.n, 1)}`).join(' · ')}.</T>}
      </Section>

      <Section title="Fatiga">
        {fatigue && f ? (
          <Card style={{ gap: S.sm }}>
            <T v="heading" c={f.c}>{f.t}</T>
            <T v="label" c={C.text}>Últimos 7 días: {num(fatigue.ratio * 100, 0)} % de tu semana media. {f.b}</T>
            {v.hot.length > 0 && <T v="label">Más cargados: {v.hot.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}.</T>}
          </Card>
        ) : <T c={C.muted}>Con dos semanas de entrenamientos podré comparar tu carga con la habitual.</T>}
        <T v="small">Cada serie pesa más cuanto más cerca del fallo y más músculos mueve. Solo sirve para compararte contigo.</T>
      </Section>

      <Section title="Por sesión">
        {v.sessions.length ? <Group>{v.sessions.map((s, i) => { const w = data.ws.get(s.workoutId), over = s.useful > rules.session; return (
          <Row key={s.workoutId} first={!i} left={<DateBadge date={s.date} color={s.deload ? C.ice : undefined} />} title={w?.title ?? 'Sesión'} sub={`${num(u.toW(s.tonnage), 0)} ${u.w}${s.deload ? ' · descarga' : ''}${s.junkTotal ? ` · ${s.junkTotal} de relleno` : ''}${over ? ' · muy larga' : ''}`} onPress={() => router.push(`/sesion/${s.workoutId}`)} chevron={false}
            right={<View style={{ alignItems: 'flex-end' }}><T v="heading" c={s.deload ? C.ice : over ? C.rose : C.text}>{s.deload ? s.sets : num(s.useful, 1)}</T><T v="small">{s.deload ? 'series' : `de ${s.sets}`}</T></View>} />); })}</Group> : <Empty text="No hay sesiones en las últimas seis semanas." />}
        <T v="small">Más de {rules.session} series útiles en una sesión suelen perder calidad.</T>
      </Section>

      <Section title="Total acumulado">
        <Segmented value={tot} onChange={setTot} options={[{ id: 'mes', label: 'Este mes' }, { id: 'ano', label: 'Este año' }, { id: 'todo', label: 'Todo' }]} />
        <Card style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: S.lg }}>
          {[[num(v.all.useful, 0), 'series útiles'], [num(v.all.sets, 0), 'series de trabajo'], [num(u.toW(v.all.tonnage) / 1000, 1), u.w === 'kg' ? 'toneladas' : 'miles de lb'], [num(v.all.reps, 0), 'repeticiones'], [num(v.all.failure, 0), 'al fallo'], [num(v.all.junkTotal, 0), 'de relleno']].map(([n, l]) => <View key={l} style={{ width: '33.3%', paddingRight: S.sm }}><T v="figure" numberOfLines={1} adjustsFontSizeToFit>{n}</T><T v="small">{l}</T></View>)}
        </Card>
        <T v="small">Más volumen no significa por sí solo más progreso. Compáralo con tu fuerza en Estadísticas.</T>
      </Section>
    </Screen>
  );
}
const Key = ({ color, name, n, pct }: { color: string; name: string; n: string; pct: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: color }} /><T v="label" c={C.text}>{name} {num(pct * 100, 0)} %</T><T v="small">{n}</T></View>
);
