import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { exerciseMap } from '../../db/exercises';
import { countSets, estimateMinutes, listRoutines } from '../../db/routines';
import { listWorkouts, pendingAdvice } from '../../db/workouts';
import { relativeDay } from '../../domain/dates';
import { duration, joinEs, plural } from '../../domain/format';
import { MUSCLE_LABEL, type Muscle } from '../../domain/types';
import { AdviceList } from '../../features/Advice';
import { DateBadge } from '../../features/DateBadge';
import { DeloadCard } from '../../features/Deload';
import { HeroSession, useStart } from '../../features/HeroSession';
import { bestSide, muscleLevels } from '../../features/muscles';
import { useData, useQuery } from '../../hooks/data';
import { BodyMap } from '../../ui/BodyMap';
import { IconCalendar, IconChart, IconFlame, IconGauge, IconHistory, IconList, IconPlay, IconPlus } from '../../ui/icons';
import { tap } from '../../ui/haptics';
import { box, Button, Empty, Group, IconBtn, IconTile, Row, Screen, Section, T, Tile, Touch, useDialog, type Icon } from '../../ui/kit';
import { C, G, S } from '../../ui/theme';

export default function Train() {
  const { today, settings } = useData(), { start, busy } = useStart(), { confirm } = useDialog();
  const { data } = useQuery(async (db) => ({ routines: await listRoutines(db), exs: await exerciseMap(db), recent: await listWorkouts(db, { limit: 300 }), advice: await pendingAdvice(db) }));
  return (
    <Screen title="Entrenar" back={false} right={<IconBtn icon={IconCalendar} label="Calendario" bg={C.raised} onPress={() => router.push('/calendario')} />}>
      <View style={{ gap: S.md }}><HeroSession /><DeloadCard /></View>
      {data && data.advice.length > 0 && <Section title="Ajustes propuestos"><AdviceList items={data.advice} /></Section>}
      <Section title="Rutinas" right={<Button small kind="ghost" title="Gestionar" onPress={() => router.push('/rutinas')} />}>
        {data?.routines.map((r) => {
          const lv = muscleLevels(r.exercises, data.exs), last = data.recent.find((w) => w.routineId === r.id), top = (Object.keys(lv) as Muscle[]).sort((a, b) => (lv[b] ?? 0) - (lv[a] ?? 0)).slice(0, 3).map((m) => MUSCLE_LABEL[m]);
          return (
            <View key={r.id} style={[box, { flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }]}>
              <Pressable onPress={() => router.push(`/rutina/${r.id}`)} accessibilityRole="button" style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.md, paddingLeft: 6, minHeight: 108, backgroundColor: pressed ? 'rgba(255,255,255,0.04)' : 'transparent' })}>
                <View style={{ width: 66, alignSelf: 'stretch', minHeight: 108, overflow: 'hidden', alignItems: 'center', paddingTop: 10 }}><BodyMap levels={lv} side={bestSide(lv)} height={150} /></View>
                <View style={{ flex: 1, gap: 3, paddingVertical: 14 }}><T v="strong" style={{ fontSize: 16.5 }}>{r.name}</T>{top.length > 0 && <T v="small" c={C.emberText} numberOfLines={1}>{joinEs(top)}</T>}<T v="small">{plural(r.exercises.length, 'ejercicio')} · {plural(countSets(r), 'serie')} · {duration(estimateMinutes(r))}</T><T v="small" c={C.faint}>{last ? `Última vez ${relativeDay(last.date, today)}` : 'Sin hacer todavía'}</T></View>
              </Pressable>
              <View style={{ paddingHorizontal: S.md }}><Touch press={0.9} accessibilityRole="button" accessibilityLabel={`Comenzar ${r.name}`} onPress={async () => { tap(); if (!busy && (await confirm({ title: `Comenzar ${r.name}`, ok: 'Comenzar entrenamiento' }))) await start(r.id); }} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ember, backgroundImage: G.ember, boxShadow: '0 6px 16px rgba(255,82,52,0.32)' }}><IconPlay size={20} color={C.onEmber} strokeWidth={2.6} /></Touch></View>
            </View>
          );
        })}
        <Button kind="secondary" icon={IconPlus} title="Sesión libre" loading={busy} onPress={() => start(null)} />
      </Section>
      <Section title="Historial" right={<Button small kind="ghost" title="Ver todo" onPress={() => router.push('/historial')} />}>
        {data && (data.recent.length ? <Group>{data.recent.slice(0, 4).map((w, i) => <Row key={w.id} first={!i} left={<DateBadge date={w.date} />} title={w.title} sub={`${plural(w.exercises, 'ejercicio')} · ${plural(w.sets, 'serie')}`} onPress={() => router.push(`/sesion/${w.id}`)} />)}</Group> : <Empty text="Aquí aparecerán tus sesiones." />)}
      </Section>
      <Section title="Herramientas">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.md }}>
          <Tool icon={IconFlame} title="Plan Heavy" sub={settings.heavy.on ? 'Activo: pocas series, muy intensas' : 'Alta intensidad y bajo volumen'} on={settings.heavy.on} onPress={() => router.push('/heavy')} />
          <Tool icon={IconGauge} title="Volumen y fatiga" sub="Series útiles, reparto y recuperación" onPress={() => router.push('/volumen')} />
          <Tool icon={IconChart} title="Estadísticas" sub="Fuerza, frecuencia y récords" onPress={() => router.push('/estadisticas')} />
          <Tool icon={IconList} title="Biblioteca de ejercicios" sub="Técnica animada y músculos" onPress={() => router.push('/ejercicios')} />
        </View>
        <Group><Row first icon={IconHistory} title="Importar historial de Hevy" onPress={() => router.push('/ajustes/importar')} /></Group>
      </Section>
    </Screen>
  );
}
const Tool = ({ icon, title, sub, on, onPress }: { icon: Icon; title: string; sub: string; on?: boolean; onPress: () => void }) => (
  <Tile onPress={onPress} tone={on ? 'ember' : undefined} style={{ width: '47%', flexGrow: 1, minHeight: 132, padding: 14, justifyContent: 'space-between', gap: S.md }}><IconTile icon={icon} bg={on ? 'rgba(255,122,80,0.22)' : 'rgba(255,255,255,0.06)'} /><View style={{ gap: 2 }}><T v="strong">{title}</T><T v="small" numberOfLines={3}>{sub}</T></View></Tile>
);
