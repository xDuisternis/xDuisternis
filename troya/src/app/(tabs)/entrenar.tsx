import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { exerciseMap } from '../../db/exercises';
import { countSets, estimateMinutes, listRoutines } from '../../db/routines';
import { listWorkouts, pendingAdvice } from '../../db/workouts';
import { relativeDay, shortDate } from '../../domain/dates';
import { duration, plural } from '../../domain/format';
import { AdviceList } from '../../features/Advice';
import { DeloadCard } from '../../features/Deload';
import { HeroSession, useStart } from '../../features/HeroSession';
import { bestSide, muscleLevels } from '../../features/muscles';
import { useData, useQuery } from '../../hooks/data';

import { BodyMap } from '../../ui/BodyMap';
import { IconCalendar, IconChart, IconFlame, IconGauge, IconHistory, IconList, IconPlay, IconPlus } from '../../ui/icons';
import { Button, Empty, Group, IconBtn, Row, Screen, Section, T, useDialog } from '../../ui/kit';
import { C, R, S } from '../../ui/theme';

export default function Train() {
  const { today, settings } = useData(), { start, busy } = useStart(), { confirm } = useDialog();
  const { data } = useQuery(async (db) => ({ routines: await listRoutines(db), exs: await exerciseMap(db), recent: await listWorkouts(db, { limit: 300 }), advice: await pendingAdvice(db) }));
  return (
    <Screen title="Entrenar" back={false} right={<IconBtn icon={IconCalendar} label="Calendario" onPress={() => router.push('/calendario')} />}>
      <HeroSession />
      <DeloadCard />
      {data && data.advice.length > 0 && <Section title="Ajustes propuestos"><AdviceList items={data.advice} /></Section>}
      <Section title="Rutinas" right={<Button small kind="ghost" title="Gestionar" onPress={() => router.push('/rutinas')} />}>
        {data?.routines.map((r) => {
          const lv = muscleLevels(r.exercises, data.exs), last = data.recent.find((w) => w.routineId === r.id);
          return (
            <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.surface, borderRadius: R.lg, overflow: 'hidden' }}>
              <Pressable onPress={() => router.push(`/rutina/${r.id}`)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.sm, paddingLeft: S.sm, minHeight: 96, backgroundColor: pressed ? C.raised : 'transparent' })}>
                <View style={{ width: 58, height: 84, overflow: 'hidden', alignItems: 'center' }}><BodyMap levels={lv} side={bestSide(lv)} height={r.exercises.length ? 124 : 124} /></View>
                <View style={{ flex: 1, gap: 2 }}><T v="strong">{r.name}</T><T v="small">{plural(r.exercises.length, 'ejercicio')} · {plural(countSets(r), 'serie')} · {duration(estimateMinutes(r))}</T><T v="small">{last ? `Última vez ${relativeDay(last.date, today)}` : 'Sin hacer todavía'}</T></View>
              </Pressable>
              <View style={{ paddingHorizontal: S.sm }}><IconBtn icon={IconPlay} label={`Comenzar ${r.name}`} color={C.gold} bg={C.bronzeDim} onPress={async () => { if (!busy && (await confirm({ title: `Comenzar ${r.name}`, ok: 'Comenzar entrenamiento' }))) await start(r.id); }} /></View>
            </View>
          );
        })}
        <Button kind="secondary" icon={IconPlus} title="Sesión libre" loading={busy} onPress={() => start(null)} />
      </Section>
      <Section title="Historial" right={<Button small kind="ghost" title="Ver todo" onPress={() => router.push('/historial')} />}>
        {data && (data.recent.length ? <Group>{data.recent.slice(0, 4).map((w, i) => <Row key={w.id} first={!i} title={w.title} sub={`${shortDate(w.date)} · ${plural(w.exercises, 'ejercicio')} · ${plural(w.sets, 'serie')}`} onPress={() => router.push(`/sesion/${w.id}`)} />)}</Group> : <Empty text="Aquí aparecerán tus sesiones." />)}
      </Section>
      <Group>
        <Row first icon={IconFlame} title="Plan Heavy" sub={settings.heavy.on ? 'Activo: pocas series, muy intensas' : 'Propuesta de alta intensidad y bajo volumen'} onPress={() => router.push('/heavy')} />
        <Row icon={IconGauge} title="Volumen y fatiga" sub="Series útiles, reparto y recuperación" onPress={() => router.push('/volumen')} />
        <Row icon={IconChart} title="Estadísticas" sub="Fuerza, volumen, frecuencia y récords" onPress={() => router.push('/estadisticas')} />
        <Row icon={IconList} title="Biblioteca de ejercicios" onPress={() => router.push('/ejercicios')} />
        <Row icon={IconHistory} title="Importar historial de Hevy" onPress={() => router.push('/ajustes/importar')} />
      </Group>
    </Screen>
  );
}
