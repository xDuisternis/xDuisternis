import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { allMetrics, listGoals, listPhotos } from '../../db/body';
import { RANGE_LABEL, RANGES, rangeStart, shortDate, type Range } from '../../domain/dates';
import { num, signed } from '../../domain/format';
import { goalProgress } from '../../domain/goals';
import { movingAverage, weeklyTrend } from '../../domain/stats';
import { BODY_METRICS, type BodyMetric } from '../../domain/types';
import { Photo } from '../../features/Photos';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { LineChart } from '../../ui/charts';
import { IconCamera, IconChart, IconCompare, IconList, IconLock, IconPlus, IconTarget } from '../../ui/icons';
import { Bar, Button, Card, Chip, Empty, Group, Row, Screen, Section, Segmented, T } from '../../ui/kit';
import { C, R, S } from '../../ui/theme';

export default function Evolution() {
  const { today, settings } = useData(), u = useUnits(), [m, setM] = useState<BodyMetric>('peso'), [range, setRange] = useState<Range>('3M');
  const { data } = useQuery(async (d) => ({ all: (await allMetrics(d)).reverse(), goals: await listGoals(d), photos: await listPhotos(d) }));
  const all = data?.all ?? [], def = BODY_METRICS.find((x) => x.id === m)!, kg = def.unit === 'kg', conv = kg ? u.toW : u.toL, unit = kg ? u.w : u.l;
  const full = all.filter((r) => r.metric === m), pts = full.filter((r) => r.date >= rangeStart(range, today)).map((r) => ({ date: r.date, value: conv(r.value) }));
  const goal = data?.goals.find((g) => g.status === 'active'), gms = all.filter((r) => r.metric === goal?.metric), gp = goal && goalProgress(goal, gms[gms.length - 1]?.value ?? null, gms, today, settings.lossRate);
  const trend = m === 'peso' ? weeklyTrend(full, today) : null, target = data?.goals.find((g) => g.metric === m && g.status === 'active');
  return (
    <Screen title="Mi evolución" back={false} right={<Button small kind="ghost" icon={IconPlus} title="Registrar" onPress={() => router.push(`/registrar?m=${m}`)} />}>
      <View style={{ gap: S.md }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.lg }} contentContainerStyle={{ gap: S.sm, paddingHorizontal: S.lg }}>{BODY_METRICS.map((x) => <Chip key={x.id} label={x.label} on={m === x.id} onPress={() => setM(x.id)} />)}</ScrollView>
        <Segmented value={range} onChange={setRange} options={RANGES.map((r) => ({ id: r, label: RANGE_LABEL[r] }))} />
        <Card>{pts.length ? <LineChart label={def.label} unit={unit} data={pts} smooth={m === 'peso' && pts.length > 2 ? movingAverage(pts) : undefined} reference={target ? { value: conv(target.targetValue), label: `Objetivo ${num(conv(target.targetValue), 1)}` } : undefined} /> : <Empty text={full.length ? 'No hay registros en este periodo.' : `Aún no has registrado ${def.label.toLowerCase()}. ${def.hint}`} action={`Registrar ${def.label.toLowerCase()}`} onPress={() => router.push(`/registrar?m=${m}`)} />}</Card>
        {m === 'peso' && <T v="small">{trend != null ? `Ritmo de las últimas 4 semanas: ${signed(u.toW(trend), 2)} ${u.w} por semana. Tu objetivo es perder entre ${num(u.toW(settings.lossRate[0]), 2)} y ${num(u.toW(settings.lossRate[1]), 2)}.` : 'El ritmo semanal aparecerá con 4 pesajes repartidos en al menos 10 días. Los registros sueltos se ven como puntos; la línea es la media de 7 días.'}</T>}
      </View>
      {goal && gp && (
        <Pressable onPress={() => router.push('/objetivos')} accessibilityRole="button"><Section title="Objetivo actual"><View style={{ flexDirection: 'row' }}><T v="strong" style={{ flex: 1 }}>{goal.title}</T><T v="strong" c={C.gold}>{num(gp.ratio * 100, 0)} %</T></View><Bar ratio={gp.ratio} />{goal.note ? <T v="small">{goal.note}</T> : null}</Section></Pressable>
      )}
      <Section title="Medidas" right={<Button small kind="ghost" title="Todos los registros" onPress={() => router.push('/medidas')} />}>
        <Group>{BODY_METRICS.map((x, i) => {
          const rs = all.filter((r) => r.metric === x.id), last = rs[rs.length - 1], f = (n: number) => (x.unit === 'kg' ? u.kg(n, 1) : u.cm(n)), d = last && rs.length > 1 ? last.value - rs[0].value : null;
          return <Row key={x.id} first={!i} title={x.label} sub={last ? (d == null ? shortDate(last.date) : `${signed(x.unit === 'kg' ? u.toW(d) : u.toL(d), 1)} ${x.unit === 'kg' ? u.w : u.l} desde el ${shortDate(rs[0].date)}`) : 'Sin registrar'} right={<T v="heading" c={last ? C.text : C.faint}>{last ? f(last.value) : '—'}</T>} chevron={false} onPress={() => (last ? setM(x.id) : router.push(`/registrar?m=${x.id}`))} />;
        })}</Group>
        <T v="small">El peso no lo dice todo. Si la cintura baja y la fuerza se mantiene, vas bien aunque la báscula se mueva poco.</T>
      </Section>
      <Section title="Fotos" right={<Button small kind="ghost" icon={IconCamera} title="Abrir" onPress={() => router.push('/fotos')} />}>
        {settings.lockPhotos ? <Pressable onPress={() => router.push('/fotos')} accessibilityRole="button" style={{ height: 96, borderRadius: R.md, backgroundColor: C.surface, flexDirection: 'row', gap: S.md, alignItems: 'center', justifyContent: 'center' }}><IconLock size={20} color={C.bronze} /><T c={C.muted}>Protegidas con huella o PIN</T></Pressable>
          : data?.photos.length ? <Pressable onPress={() => router.push('/fotos')} style={{ flexDirection: 'row', gap: S.sm }}>{data.photos.slice(0, 4).map((p) => <Photo key={p.id} file={p.fileName} style={{ width: '23%', aspectRatio: 0.75, borderRadius: R.sm }} label={`Foto ${p.pose} del ${shortDate(p.date)}`} />)}</Pressable>
            : <Empty text="Tres fotos iniciales te servirán de referencia. Se guardan solo en este teléfono." action="Añadir fotos" onPress={() => router.push('/fotos')} />}
      </Section>
      <Group>
        <Row first icon={IconCompare} title="Comparar dos fechas" sub="Antes y después con deslizador" onPress={() => router.push('/comparar')} />
        <Row icon={IconChart} title="Estadísticas de entrenamiento" sub="Fuerza, volumen, frecuencia y récords" onPress={() => router.push('/estadisticas')} />
        <Row icon={IconTarget} title="Objetivos y referencia" onPress={() => router.push('/objetivos')} />
        <Row icon={IconList} title="El Entrenador" sub="Análisis y preguntas sobre tus datos" onPress={() => router.push('/entrenador')} />
      </Group>
    </Screen>
  );
}
