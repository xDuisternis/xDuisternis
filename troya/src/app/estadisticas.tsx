import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { exerciseMap, listMachines } from '../db/exercises';
import { listWorkouts, setFacts } from '../db/workouts';
import { addDays, diffDays, RANGE_LABEL, RANGES, rangeStart, shortDate, weekStart, type Range } from '../domain/dates';
import { num, plural, signed } from '../domain/format';
import { personalRecords, RECORD_LABEL, sessionPoints, weeklySummary } from '../domain/stats';
import { ALL_MUSCLES, MUSCLE_LABEL } from '../domain/types';
import { scoreSets, volumeRules } from '../domain/volume';
import { useData, useQuery, useUnits } from '../hooks/data';
import { BarChart, HeatCalendar, LineChart } from '../ui/charts';
import { IconChart, IconTrophy } from '../ui/icons';
import { Card, Chip, Empty, Group, IconTile, Loading, Note, Row, Screen, Section, Segmented, T } from '../ui/kit';
import { C, S } from '../ui/theme';

type Tab = 'fuerza' | 'volumen' | 'frecuencia' | 'records';
/** Orden en que se ofrecen los ejercicios de referencia. */
const KEY = ['press-banca-barra', 'jalon-pecho', 'remo', 'hack-squat', 'press-hombro', 'press-militar', 'elevacion-lateral'];
export default function Stats() {
  const { today, settings } = useData(), u = useUnits(), [tab, setTab] = useState<Tab>('fuerza'), [range, setRange] = useState<Range>('3M'), [sel, setSel] = useState<string | null>(null), [met, setMet] = useState<'e1rm' | 'peso' | 'reps'>('e1rm'), [vm, setVm] = useState<'useful' | 'sets' | 'volume' | 'reps'>('useful');
  const { data } = useQuery(async (d) => ({ facts: await setFacts(d), exs: await exerciseMap(d), machines: new Map((await listMachines(d)).map((m) => [m.id, m.name])), ws: await listWorkouts(d, { limit: 5000 }) }));
  const from = rangeStart(range, today), start = data?.ws[data.ws.length - 1]?.date ?? today, realFrom = from > start ? from : start;
  const v = useMemo(() => {
    if (!data) return null;
    const keys = new Map<string, { ex: string; mc: string | null; n: Set<string> }>();
    for (const f of data.facts) { const k = `${f.exerciseId}|${f.machineId ?? ''}`; const x = keys.get(k) ?? { ex: f.exerciseId, mc: f.machineId, n: new Set<string>() }; x.n.add(f.workoutId); keys.set(k, x); }
    const rank = (id: string) => { const i = KEY.findIndex((k) => id.startsWith(k)); return i < 0 ? 99 : i; };
    const lifts = [...keys.entries()].map(([k, x]) => ({ k, ...x, name: `${data.exs.get(x.ex)!.name}${x.mc ? ` · ${data.machines.get(x.mc)}` : ''}` })).sort((a, b) => rank(a.ex) - rank(b.ex) || b.n.size - a.n.size);
    const weeks = Math.min(52, Math.max(1, Math.ceil((diffDays(today, weekStart(realFrom)) + 1) / 7)));
    const useful = new Map<string, number>();
    for (const s of scoreSets(data.facts, volumeRules(settings.heavy.on))) { const k = weekStart(s.f.date); useful.set(k, (useful.get(k) ?? 0) + s.value); }
    const byDay = new Map<string, number>(); for (const f of data.facts) if (f.kind !== 'warmup') byDay.set(f.date, (byDay.get(f.date) ?? 0) + 1);
    return { byDay, lifts, weeks, summary: weeklySummary(data.facts, data.ws, today, weeks).map((s) => ({ ...s, useful: useful.get(s.week) ?? 0 })), records: personalRecords(data.facts).filter((r) => r.date >= from).reverse(), workouts: data.ws.filter((w) => w.date >= from) };
  }, [data, from, realFrom, today, settings.heavy.on]);
  if (!data || !v) return <Loading />;
  const lift = v.lifts.find((l) => l.k === sel) ?? v.lifts[0], pts = lift ? sessionPoints(data.facts, lift.ex, lift.mc).filter((p) => p.date >= from) : [];
  const series = pts.flatMap((p) => { const x = met === 'e1rm' ? p.bestE1rm : met === 'peso' ? p.topWeight : p.reps; return x == null ? [] : [{ date: p.date, value: met === 'reps' ? x : u.toW(x) }]; });
  const wk = v.summary.map((s) => ({ key: s.week, label: shortDate(s.week).split(' ').slice(0, 2).join(' '), detail: `semana del ${shortDate(s.week)}`, value: vm === 'volume' ? u.toW(s.volume) : s[vm] }));
  const wks = Math.max(1, v.weeks);
  const days = Object.fromEntries(ALL_MUSCLES.map((m) => [m, new Set(data.facts.filter((f) => f.date >= from && f.kind !== 'warmup' && f.primary.includes(m)).map((f) => f.date)).size]));
  const none = !data.facts.length;
  return (
    <Screen title="Estadísticas">
      <View style={{ gap: S.sm }}>
        <Segmented value={tab} onChange={setTab} options={[{ id: 'fuerza', label: 'Fuerza' }, { id: 'volumen', label: 'Volumen' }, { id: 'frecuencia', label: 'Frecuencia' }, { id: 'records', label: 'Récords' }]} />
        <Segmented value={range} onChange={setRange} options={RANGES.map((r) => ({ id: r, label: RANGE_LABEL[r] }))} />
      </View>
      {none && <Empty icon={IconChart} text="Completa una sesión o importa tu historial de Hevy para ver tus estadísticas." action="Importar de Hevy" onPress={() => router.push('/ajustes/importar')} />}
      {!none && tab === 'fuerza' && (
        <>
          <View style={{ gap: S.md }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ gap: S.sm, paddingHorizontal: S.lg }}>{v.lifts.map((l) => <Chip key={l.k} label={l.name} on={l.k === lift?.k} onPress={() => setSel(l.k)} />)}</ScrollView>
            <Segmented value={met} onChange={setMet} options={[{ id: 'e1rm', label: '1RM estimado' }, { id: 'peso', label: 'Peso máximo' }, { id: 'reps', label: 'Repeticiones' }]} />
            <Card>{series.length ? <LineChart label={lift.name} data={series} unit={met === 'reps' ? 'reps' : u.w} decimals={met === 'reps' ? 0 : 1} /> : <Empty text="No hay sesiones de este ejercicio en el periodo." />}</Card>
            {series.length > 1 && <T v="label"><T v="strong">{signed(((series[series.length - 1].value - series[0].value) / series[0].value) * 100, 1)} %</T> entre la primera y la última sesión del periodo.</T>}
            <T v="small">{met === 'e1rm' ? 'Rendimiento: combina peso y repeticiones de tu mejor serie. Es una estimación.' : met === 'peso' ? 'El peso más alto de cada sesión, sin tener en cuenta las repeticiones.' : 'Repeticiones totales de cada sesión, sin calentamiento.'}</T>
          </View>
          {lift && <Group><Row first title={`Ver ${data.exs.get(lift.ex)!.name}`} sub="Historial completo, técnica y ajustes" onPress={() => router.push(`/ejercicio/${lift.ex}${lift.mc ? `?equipo=${lift.mc}` : ''}`)} /></Group>}
        </>
      )}
      {!none && tab === 'volumen' && (
        <>
          <View style={{ gap: S.md }}>
            <Segmented value={vm} onChange={setVm} options={[{ id: 'useful', label: 'Útiles' }, { id: 'sets', label: 'Series' }, { id: 'volume', label: 'Peso' }, { id: 'reps', label: 'Reps' }]} />
            <Card><BarChart label="Trabajo semanal" data={wk} unit={vm === 'volume' ? u.w : vm === 'sets' ? 'series' : vm === 'useful' ? 'útiles' : 'reps'} /></Card>
            <Note>Hacer más volumen no equivale a progresar. Compáralo con la pestaña Fuerza antes de sacar conclusiones. El calentamiento no cuenta, y en los ejercicios con el propio peso se suma el del cuerpo.</Note>
          </View>
          <Group><Row first title="Volumen y fatiga" sub="Series útiles por músculo, reparto y recuperación" onPress={() => router.push('/volumen')} /></Group>
        </>
      )}
      {!none && tab === 'frecuencia' && (
        <>
          <View style={{ gap: S.md }}>
            <Card style={{ gap: S.md }}><T v="figure">{num(v.workouts.length / wks, 1)} <T v="label">sesiones por semana de media</T></T><HeatCalendar days={v.byDay} today={today} label="Constancia" /></Card>
            <Card><BarChart label="Sesiones por semana" data={v.summary.map((s) => ({ key: s.week, label: shortDate(s.week).split(' ').slice(0, 2).join(' '), detail: `semana del ${shortDate(s.week)}`, value: s.workouts }))} unit="sesiones" reference={{ value: settings.weekTarget, label: 'Objetivo' }} /></Card>
            <T v="small">{plural(v.workouts.length, 'sesión', 'sesiones')} desde el {shortDate(realFrom)}.{settings.hevyReference && !data.ws.some((w) => w.source.startsWith('hevy')) ? ` Tu cuenta de Hevy tiene unas ${settings.hevyReference.total}: impórtalas para verlas aquí.` : ''}</T>
          </View>
          <Section title="Días entrenados por músculo"><Group>{ALL_MUSCLES.filter((m) => days[m] > 0).sort((a, b) => days[b] - days[a]).map((m, i) => <Row key={m} first={!i} title={MUSCLE_LABEL[m]} right={<T v="label" c={C.text}>{num(days[m] / wks, 1)} por semana</T>} />)}</Group></Section>
        </>
      )}
      {!none && tab === 'records' && (v.records.length ? <Group>{v.records.slice(0, 100).map((r, i) => <Row key={i} first={!i} title={r.exerciseName} sub={`${RECORD_LABEL[r.type]} · ${shortDate(r.date)}${r.machineId ? ` · ${data.machines.get(r.machineId)}` : ''}`} left={<IconTile icon={IconTrophy} color={C.gold} bg={C.goldDim} />} right={<T v="heading" c={C.gold}>{r.type === 'reps' ? `${u.kg(r.weight)} × ${r.reps}` : u.kg(r.value, 1)}</T>} chevron={false} onPress={() => router.push(`/sesion/${r.workoutId}`)} />)}</Group> : <Empty text="No hay récords en este periodo. Hace falta una marca previa para poder superarla." />)}
      {none ? null : <T v="small">Datos hasta hoy, {shortDate(addDays(today, 0))}.</T>}
    </Screen>
  );
}
