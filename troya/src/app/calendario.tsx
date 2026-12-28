import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { addPlanDay, completeActivity, deletePlanDay, movePlanDay, planBetween, setPlanStatus, setRestDay } from '../db/plan';
import { listRoutines } from '../db/routines';
import { listWorkouts } from '../db/workouts';
import { streakWeeks, weekStatus, type PlanDay } from '../domain/adherence';
import { addDays, DAY_SHORT, dayName, longDate, MONTHS, shortDate, weekDates, weekStart } from '../domain/dates';
import { plural } from '../domain/format';
import { useStart } from '../features/HeroSession';
import { useUndo } from '../features/Undo';
import { useData, useQuery } from '../hooks/data';
import { IconBack, IconNext, IconPlay, IconPlus } from '../ui/icons';
import { Button, Card, Chip, Group, IconBtn, Note, Row, Screen, Section, Sheet, T, useDialog, Wrap } from '../ui/kit';
import { C, F, G, S } from '../ui/theme';

const monthOf = (d: string, n: number) => { const [y, m] = d.split('-').map(Number), t = y * 12 + m - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}-01`; };
export default function CalendarScreen() {
  const { db, today, settings, bump } = useData(), { start } = useStart(), { toast } = useDialog(), { offer } = useUndo();
  const [month, setMonth] = useState(today.slice(0, 8) + '01'), [sel, setSel] = useState(today), [move, setMove] = useState<PlanDay | null>(null), [add, setAdd] = useState(false);
  const first = weekStart(month), lastDay = addDays(monthOf(month, 1), -1), days: string[] = [];
  for (let d = first; d <= lastDay || days.length % 7; d = addDays(d, 1)) days.push(d);
  const { data } = useQuery(async (d) => ({ plan: await planBetween(d, days[0], days[days.length - 1]), workouts: await listWorkouts(d, { limit: 5000 }), routines: await listRoutines(d), week: await planBetween(d, weekDates(today)[0], weekDates(today)[6]) }), [month, today]);
  const plan = data?.plan ?? [], ws = data?.workouts ?? [], wDates = new Set(ws.map((w) => w.date));
  const st = data && weekStatus(today, data.week, ws.map((w) => w.date), settings.weekTarget), streak = streakWeeks(today, ws.map((w) => w.date), Math.max(1, settings.weekTarget - 1));
  const selPlan = plan.filter((p) => p.date === sel), selWs = ws.filter((w) => w.date === sel), moveDays = move ? weekDates(move.date).concat(weekDates(addDays(move.date, 7))).filter((d) => d >= today && d !== move.date) : [];
  const act = async (f: Promise<unknown>, msg?: string) => { await f; bump(); if (msg) toast(msg); };
  return (
    <Screen title="Calendario" right={<Button small kind="ghost" title="Semana tipo" onPress={() => router.push('/semana')} />}>
      <Card style={{ gap: S.sm, padding: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 6 }}><T v="heading" style={{ flex: 1 }}>{MONTHS[Number(month.slice(5, 7)) - 1].replace(/^./, (c) => c.toUpperCase())} {month.slice(0, 4)}</T><IconBtn icon={IconBack} label="Mes anterior" onPress={() => setMonth(monthOf(month, -1))} /><IconBtn icon={IconNext} label="Mes siguiente" onPress={() => setMonth(monthOf(month, 1))} /></View>
        <View style={{ flexDirection: 'row' }}>{DAY_SHORT.map((d) => <T key={d} v="small" center style={{ flex: 1 }}>{d}</T>)}</View>
        {Array.from({ length: days.length / 7 }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row' }}>
            {days.slice(r * 7, r * 7 + 7).map((d) => {
              const ps = plan.filter((p) => p.date === d), done = wDates.has(d), pend = ps.some((p) => p.kind === 'routine' && p.status === 'planned'), act2 = ps.some((p) => (p.kind === 'cardio' || p.kind === 'light') && p.status !== 'skipped'), on = d === sel;
              return (
                <Pressable key={d} onPress={() => setSel(d)} accessibilityRole="button" accessibilityLabel={`${longDate(d)}${done ? ', entrenado' : pend ? ', sesión pendiente' : ''}`} accessibilityState={{ selected: on }} style={{ flex: 1, height: 46, paddingHorizontal: 2, alignItems: 'center', justifyContent: 'center', opacity: d.slice(0, 7) === month.slice(0, 7) ? 1 : 0.35 }}>
                  <View style={{ width: '100%', maxWidth: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.ember : on || pend ? 'rgba(255,255,255,0.07)' : 'transparent', backgroundImage: done ? G.ember : undefined, borderWidth: on ? 2 : d === today ? 1.5 : 0, borderColor: on ? C.text : C.ember }}><T v="label" c={done ? C.onEmber : d === today ? C.emberText : pend ? C.text : C.muted} style={{ fontFamily: F.semi }}>{Number(d.slice(8))}</T></View>
                  {act2 && !done ? <View style={{ position: 'absolute', bottom: 1, width: 4, height: 4, borderRadius: 2, backgroundColor: C.mint }} /> : null}
                </Pressable>);
            })}
          </View>
        ))}
      </Card>
      <Section title={longDate(sel).replace(/^./, (c) => c.toUpperCase())} right={sel >= today ? <Button small kind="ghost" icon={IconPlus} title="Añadir" onPress={() => setAdd(true)} /> : undefined}>
        {!selPlan.length && !selWs.length && <T c={C.muted}>Nada previsto.</T>}
        {selWs.length > 0 && <Group>{selWs.map((w, i) => <Row key={w.id} first={!i} title={w.title} sub={`Completada · ${plural(w.sets, 'serie')}`} onPress={() => router.push(`/sesion/${w.id}`)} />)}</Group>}
        {selPlan.filter((p) => !(p.kind === 'routine' && p.status === 'done')).map((p) => (
          <Card key={p.id} style={{ gap: S.md }}>
            <View><T v="strong">{p.title}</T><T v="small">{p.status === 'skipped' ? 'Marcada como descanso' : p.status === 'done' ? 'Hecho' : p.kind === 'routine' ? (p.date < today ? 'Pendiente: puedes moverla cuando te venga bien' : 'Prevista') : 'Recuperación'}{p.movedFrom ? ` · movida desde el ${shortDate(p.movedFrom)}` : ''}</T></View>
            <Wrap>
              {p.kind === 'routine' && p.status === 'planned' && p.date <= today && <Chip icon={IconPlay} on label="Comenzar" onPress={() => start(p.routineId, p.id)} />}
              {p.kind === 'routine' && p.status !== 'done' && <Chip label="Mover" onPress={() => setMove(p)} />}
              {p.kind === 'routine' && p.status === 'planned' && <Chip label="Marcar descanso" onPress={() => act(p.date < today ? setPlanStatus(db, p.id, 'skipped') : setRestDay(db, p.id), 'Día marcado como descanso')} />}
              {p.status === 'skipped' && <Chip label="Recuperar" onPress={() => act(setPlanStatus(db, p.id, 'planned'))} />}
              {(p.kind === 'cardio' || p.kind === 'light') && p.date <= today && <Chip label={p.status === 'done' ? 'Desmarcar' : 'Marcar hecho'} on={p.status === 'done'} onPress={() => act(completeActivity(db, p.id, p.status !== 'done'))} />}
              {p.origin === 'extra' && p.status !== 'done' && <Chip label="Quitar" onPress={async () => { await act(deletePlanDay(db, p.id)); offer('Día quitado'); }} />}
            </Wrap>
          </Card>
        ))}
      </Section>
      {st && (
        <Section title="Esta semana">
          <T>{st.completed} de {st.target} sesiones. {st.completed >= st.target ? 'Semana cumplida.' : st.missed.length ? `${st.missed.map((m) => m.title).join(' y ')} ${st.missed.length === 1 ? 'sigue pendiente: aún puedes moverla' : 'siguen pendientes: aún puedes moverlas'}.` : `Quedan ${plural(st.pending.length, 'sesión', 'sesiones')} en ${plural(st.remainingDays, 'día')}.`}</T>
          {streak > 0 && <T v="small">{plural(streak, 'semana seguida', 'semanas seguidas')} con al menos {plural(Math.max(1, settings.weekTarget - 1), 'sesión', 'sesiones')}.</T>}
          {st.missed.length > 0 && st.missed[0].date < today && <Button small kind="secondary" title={`Reubicar ${st.missed[0].title}`} onPress={() => setMove(st.missed[0])} />}
        </Section>
      )}
      <Sheet open={!!move} onClose={() => setMove(null)} title={`Mover ${move?.title ?? ''}`}>
        <Group>{moveDays.map((d, i) => { const busy = plan.concat(data?.week ?? []).find((p) => p.date === d && p.kind === 'routine' && p.status === 'planned'); return <Row key={d} first={!i} chevron={false} title={`${dayName(d).replace(/^./, (c) => c.toUpperCase())} ${shortDate(d)}`} sub={busy ? `Ya tienes ${busy.title}` : undefined} onPress={async () => { const m = move!; setMove(null); await act(movePlanDay(db, m.id, d), `Movida al ${dayName(d)}`); setSel(d); }} />; })}</Group>
      </Sheet>
      <Sheet open={add} onClose={() => setAdd(false)} title={`Añadir el ${shortDate(sel)}`}>
        <Group>{(data?.routines ?? []).map((r, i) => <Row key={r.id} first={!i} chevron={false} title={r.name} onPress={() => { setAdd(false); void act(addPlanDay(db, sel, 'routine', r.id, r.name), 'Sesión añadida'); }} />)}<Row chevron={false} title="Cardio" onPress={() => { setAdd(false); void act(addPlanDay(db, sel, 'cardio', null, 'Cardio')); }} /><Row chevron={false} title="Descanso o recuperación" onPress={() => { setAdd(false); void act(addPlanDay(db, sel, 'rest', null, 'Descanso')); }} /></Group>
        <Note>Las sesiones extra cuentan en tu semana, pero no cambian la semana tipo.</Note>
      </Sheet>
    </Screen>
  );
}
