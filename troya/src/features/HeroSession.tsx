import { router } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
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
import { IconClock, IconFeather, IconLayers, IconPlay, IconTrain } from '../ui/icons';
import { box, Button, T, Tag, useDialog } from '../ui/kit';
import { C, G, S } from '../ui/theme';
import { Pulse } from './ActiveBar';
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
/** Lo que toca ahora, con sus músculos encendidos. */
export function HeroSession() {
  const { db, today, bump } = useData(); const { start, busy } = useStart(); const { toast } = useDialog();
  const { data } = useQuery(async (d) => {
    const active = await activeWorkout(d), s = await todaySession(d, today);
    const id = active ? active.routineId : s.plan?.routineId, full = id ? await getRoutine(d, id) : null, deload = active ? active.deload : !!(await activeDeload(d, today));
    const routine = full && deload ? { ...full, exercises: full.exercises.map((e) => ({ ...e, sets: deloadSets(e.sets, 2.5) })) } : full;
    return { active, s, routine, deload, levels: routine ? muscleLevels(routine.exercises, await exerciseMap(d)) : {} };
  }, [today]);
  const { width, height } = useWindowDimensions(), small = width < 350 || height < 660, tall = small ? 252 : 318;
  if (!data) return <View style={[box, { height: tall + 24 }]} />;
  const { active, s, routine, levels, deload } = data, p = s.plan;
  const now = !!active || s.when === 'today' || s.when === 'missed', side = bestSide(levels);
  const when = active ? 'En curso' : !p ? 'Sin sesiones pendientes' : s.when === 'today' ? 'Hoy' : s.when === 'missed' ? `Pendiente del ${dayName(p.date)}` : `${s.when === 'done' ? 'Hoy ya has entrenado. Siguiente' : 'Siguiente'}: ${diffDays(p.date, today) === 1 ? 'mañana' : diffDays(p.date, today) < 7 ? dayName(p.date) : relativeDay(p.date, today)}`;
  const tint = deload ? C.ice : C.emberText;
  return (
    <View style={[box, { borderRadius: 28, overflow: 'hidden', backgroundImage: deload ? G.heroIce : G.hero, borderColor: deload ? 'rgba(130,211,255,0.20)' : 'rgba(255,122,80,0.22)' }]}>
      {routine && (
        <View style={{ position: 'absolute', right: small ? -14 : -4, top: 14 }} pointerEvents="none">
          <BodyMap levels={levels} side={side} height={small ? 236 : 304} />
        </View>
      )}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: small ? 170 : 200, backgroundImage: 'linear-gradient(180deg, rgba(17,17,24,0) 0%, rgba(17,17,24,0.94) 82%, #111118 100%)' }} />
      <View style={{ padding: small ? S.lg : 20, gap: S.lg, minHeight: tall + 24, justifyContent: 'space-between' }}>
        <View style={{ width: '62%', gap: S.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>{now && <Pulse color={deload ? C.ice : C.ember} size={8} />}<T v="label" c={tint} style={{ flexShrink: 1 }}>{when}</T></View>
          <T v="title" style={{ fontSize: small ? 26 : 32, lineHeight: small ? 32 : 39, letterSpacing: -1 }}>{(active?.title ?? p?.title ?? 'Semana completa').replace(/ (\S{1,2})$/, '\u00a0$1')}</T>
          {routine && <View style={{ gap: 6 }}>
            {deload && <Tag icon={IconFeather} label="Descarga" color={C.ice} bg={C.iceDim} />}
            <Tag icon={IconClock} label={`${duration(estimateMinutes(routine))} aprox.`} color={C.text} /><Tag icon={IconTrain} label={plural(routine.exercises.length, 'ejercicio')} color={C.text} /><Tag icon={IconLayers} label={plural(countSets(routine), 'serie')} color={C.text} />
          </View>}
        </View>
        <View style={{ gap: S.xs }}>
          {active ? <Button title="Continuar entrenamiento" icon={IconPlay} onPress={() => router.push('/entrenamiento')} />
            : p ? <Button title={now ? 'Comenzar entrenamiento' : 'Adelantar a hoy'} kind={now ? 'primary' : 'secondary'} icon={IconPlay} loading={busy} onPress={() => start(p.routineId, p.id)} />
              : <Button title="Sesión libre" kind="secondary" icon={IconPlay} loading={busy} onPress={() => start(null)} />}
          {!active && p && s.when === 'missed' && s.slot && s.slot !== today && <Button small kind="ghost" title={`Pasarla al ${dayName(s.slot)}`} onPress={async () => { await movePlanDay(db, p.id, s.slot!); bump(); toast(`Sesión movida al ${dayName(s.slot!)}`); }} />}
        </View>
      </View>
    </View>
  );
}
