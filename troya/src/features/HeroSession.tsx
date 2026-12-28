import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { activeDeload } from '../db/deloads';
import { exerciseMap } from '../db/exercises';
import { movePlanDay } from '../db/plan';
import { countSets, estimateMinutes, getRoutine } from '../db/routines';
import { activeWorkout, startWorkout, todaySession } from '../db/workouts';
import { dayName, diffDays, relativeDay } from '../domain/dates';
import { duration, plural } from '../domain/format';
import { deloadSets } from '../domain/heavy';
import { useData, useQuery } from '../hooks/data';
import { BodyMap } from '../ui/BodyMap';
import { IconFeather, IconPlay } from '../ui/icons';
import { Button, T, useDialog } from '../ui/kit';
import { C, R, S } from '../ui/theme';
import { bestSide, muscleLevels } from './muscles';

/** Empieza (o recupera) la sesión. Bloquea dobles toques para no lanzar dos arranques. */
export function useStart() {
  const { db, today, bump } = useData(); const { toast } = useDialog(); const [busy, setBusy] = useState(false);
  return {
    busy,
    start: async (routineId: string | null, planDayId?: string | null) => {
      if (busy) return;
      setBusy(true);
      try { await startWorkout(db, today, routineId, planDayId); bump(); router.push('/entrenamiento'); } catch { toast('No se ha podido iniciar la sesión.'); } finally { setBusy(false); }
    },
  };
}
/** Lo que toca ahora, con sus músculos encendidos en bronce. */
export function HeroSession() {
  const { db, today, bump } = useData(); const { start, busy } = useStart(); const { toast } = useDialog();
  const { data } = useQuery(async (d) => {
    const active = await activeWorkout(d), s = await todaySession(d, today);
    const id = active ? active.routineId : s.plan?.routineId, full = id ? await getRoutine(d, id) : null, deload = active ? active.deload : !!(await activeDeload(d, today));
    const routine = full && deload ? { ...full, exercises: full.exercises.map((e) => ({ ...e, sets: deloadSets(e.sets, 2.5) })) } : full;
    return { active, s, routine, deload, levels: routine ? muscleLevels(routine.exercises, await exerciseMap(d)) : {} };
  }, [today]);
  if (!data) return <View style={{ height: 308, borderRadius: R.lg, backgroundColor: C.surface }} />;
  const { active, s, routine, levels, deload } = data, p = s.plan;
  const now = !!active || s.when === 'today' || s.when === 'missed';
  const when = active ? 'En curso' : !p ? 'Sin sesiones pendientes' : s.when === 'today' ? 'Hoy' : s.when === 'missed' ? `Pendiente del ${dayName(p.date)}` : `${s.when === 'done' ? 'Hoy ya has entrenado. Siguiente' : 'Siguiente'}: ${diffDays(p.date, today) === 1 ? 'mañana' : diffDays(p.date, today) < 7 ? dayName(p.date) : relativeDay(p.date, today)}`;
  return (
    <View style={{ borderRadius: R.lg, backgroundColor: C.surface, overflow: 'hidden' }}>
      {routine && (
        <View style={{ position: 'absolute', right: -18, top: 10 }} pointerEvents="none">
          <BodyMap levels={levels} side={bestSide(levels)} height={270} />
          <Svg style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} width="100%" height={150}><Defs><LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.surface} stopOpacity={0} /><Stop offset="0.75" stopColor={C.surface} stopOpacity={1} /></LinearGradient></Defs><Rect width="100%" height={150} fill="url(#fade)" /></Svg>
        </View>
      )}
      <View style={{ padding: S.lg, gap: S.lg, minHeight: 308, justifyContent: 'space-between' }}>
        <View style={{ width: '64%', gap: S.sm }}>
          <T v="label" c={C.gold}>{when}</T>
          {deload && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><IconFeather size={15} color={C.steel} /><T v="label" c={C.steel}>Descarga</T></View>}
          <T v="title" style={{ fontSize: 32, lineHeight: 39 }}>{(active?.title ?? p?.title ?? 'Semana completa').replace(/ (\S{1,2})$/, '\u00a0$1')}</T>
          {routine && <T v="label" style={{ lineHeight: 22 }}>{duration(estimateMinutes(routine))} aprox.{'\n'}{plural(routine.exercises.length, 'ejercicio')}{'\n'}{plural(countSets(routine), 'serie')}</T>}
        </View>
        <View style={{ gap: S.sm }}>
          {active ? <Button title="Continuar entrenamiento" icon={IconPlay} onPress={() => router.push('/entrenamiento')} />
            : p ? <Button title={now ? 'Comenzar entrenamiento' : 'Adelantar a hoy'} kind={now ? 'primary' : 'secondary'} icon={IconPlay} loading={busy} onPress={() => start(p.routineId, p.id)} />
              : <Button title="Sesión libre" kind="secondary" icon={IconPlay} loading={busy} onPress={() => start(null)} />}
          {!active && p && s.when === 'missed' && s.slot && s.slot !== today && <Button small kind="ghost" title={`Pasarla al ${dayName(s.slot)}`} onPress={async () => { await movePlanDay(db, p.id, s.slot!); bump(); toast(`Sesión movida al ${dayName(s.slot!)}`); }} />}
        </View>
      </View>
    </View>
  );
}
