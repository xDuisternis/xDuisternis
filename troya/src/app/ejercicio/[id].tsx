import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { archiveExercise, getExercise, listMachines, updateExerciseParams } from '../../db/exercises';
import { exerciseHistory, setFacts } from '../../db/workouts';
import { RANGE_LABEL, RANGES, rangeStart, shortDate, type Range } from '../../domain/dates';
import { num } from '../../domain/format';
import { personalRecords, RECORD_LABEL, sessionPoints, setsToText } from '../../domain/stats';
import { ExerciseForm } from '../../features/ExerciseForm';
import { ExerciseGuide } from '../../features/ExerciseGuide';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { LineChart } from '../../ui/charts';
import { IconEdit, IconTrash } from '../../ui/icons';
import { Button, Card, Chip, Empty, Group, IconBtn, Loading, Row, Screen, Section, Segmented, Stepper, T, useDialog, Wrap } from '../../ui/kit';
import { C, S } from '../../ui/theme';

type Kind = 'e1rm' | 'peso' | 'volumen';
export default function ExerciseScreen() {
  const { id, equipo } = useLocalSearchParams<{ id: string; equipo?: string }>(), { db, today, bump } = useData(), u = useUnits(), { confirm } = useDialog();
  const [mc, setMc] = useState<string | null | undefined>(equipo ?? undefined), [range, setRange] = useState<Range>('6M'), [kind, setKind] = useState<Kind>('e1rm'), [edit, setEdit] = useState(false);
  const { data } = useQuery(async (d) => {
    const e = await getExercise(d, id), facts = (await setFacts(d)).filter((f) => f.exerciseId === id), names = await listMachines(d, id);
    const used = [...new Set(facts.map((f) => f.machineId))].map((m) => ({ id: m, name: m == null ? 'Sin especificar' : names.find((x) => x.id === m)?.name ?? '', n: new Set(facts.filter((f) => f.machineId === m).map((f) => f.workoutId)).size })).sort((a, b) => b.n - a.n);
    const cur = mc === undefined ? used[0]?.id ?? null : mc;
    return { e, facts, used, cur, history: await exerciseHistory(d, id, cur, { limit: 30 }), records: personalRecords(facts).filter((r) => r.machineId === cur) };
  }, [id, mc]);
  if (!data) return <Loading />;
  const { e, facts, used, cur, history, records } = data;
  if (!e) return <Screen title="Ejercicio"><T c={C.muted}>Este ejercicio ya no existe.</T></Screen>;
  const pts = sessionPoints(facts, id, cur).filter((p) => p.date >= rangeStart(range, today));
  const series = pts.flatMap((p) => { const v = kind === 'e1rm' ? p.bestE1rm : kind === 'peso' ? p.topWeight : p.volume; return v == null ? [] : [{ date: p.date, value: u.toW(v) }]; });
  const best = (['peso', 'e1rm', 'reps'] as const).flatMap((t) => { const r = records.filter((x) => x.type === t); return r.length ? [r[r.length - 1]] : []; });
  const save = async (p: Partial<typeof e>) => { await updateExerciseParams(db, id, { ...e, ...p }); bump(); };
  return (
    <Screen title={e.name} right={e.isCustom ? <><IconBtn icon={IconEdit} label="Editar ejercicio" size={19} onPress={() => setEdit(true)} /><IconBtn icon={IconTrash} label="Eliminar ejercicio" size={19} color={C.muted} onPress={async () => { if (await confirm({ title: `Eliminar ${e.name}`, body: 'Dejará de aparecer en la biblioteca. Su historial se conserva.', ok: 'Eliminar ejercicio', danger: true })) { await archiveExercise(db, id); bump(); router.back(); } }} /></> : undefined}>
      <ExerciseGuide e={e} />
      <Section title="Evolución">
        {used.length > 1 && <Wrap>{used.map((m) => <Chip key={m.id ?? '-'} label={m.name} on={m.id === cur} onPress={() => setMc(m.id)} />)}</Wrap>}
        {facts.length > 0 && <><Segmented value={kind} onChange={setKind} options={[{ id: 'e1rm', label: '1RM est.' }, { id: 'peso', label: 'Peso máx.' }, { id: 'volumen', label: 'Volumen' }]} /><Segmented value={range} onChange={setRange} options={RANGES.map((r) => ({ id: r, label: RANGE_LABEL[r] }))} /></>}
        <Card>{series.length ? <LineChart label={`Evolución de ${e.name}`} unit={u.w} decimals={kind === 'volumen' ? 0 : 1} data={series} /> : <Empty text={facts.length ? 'No hay sesiones en este periodo.' : 'Aún no has registrado este ejercicio.'} />}</Card>
        {kind === 'e1rm' && series.length > 0 && <T v="small">El 1RM estimado combina peso y repeticiones en una sola cifra. Es una estimación, no una marca real.</T>}
      </Section>
      {best.length > 0 && <Section title="Récords"><Group>{best.map((r, i) => <Row key={r.type} first={!i} title={RECORD_LABEL[r.type]} sub={shortDate(r.date)} right={<T v="heading" c={C.gold}>{r.type === 'reps' ? `${u.kg(r.weight)} × ${num(r.reps, 0)}` : u.kg(r.value, 1)}</T>} onPress={() => router.push(`/sesion/${r.workoutId}`)} chevron={false} />)}</Group></Section>}
      {history.length > 0 && <Section title="Sesiones"><Group>{history.map((h, i) => <Row key={h.workoutId + i} first={!i} title={setsToText(h.sets.filter((s) => s.kind !== 'warmup'), (k) => u.kg(k))} sub={shortDate(h.date)} onPress={() => router.push(`/sesion/${h.workoutId}`)} />)}</Group></Section>}
      <Section title="Progresión">
        <View>
          <Stepper label="Incremento mínimo" value={e.incrementKg} step={0.25} min={0.25} max={20} format={(n) => u.kg(n)} onChange={(n) => save({ incrementKg: n })} />
          <Stepper label="Descanso" value={e.restSeconds} step={15} min={15} max={600} format={(n) => `${n} s`} onChange={(n) => save({ restSeconds: n })} />
        </View>
        <T v="small">El incremento es el salto más pequeño que permite tu equipo. Las propuestas de subida lo respetan.</T>
      </Section>
      <ExerciseForm open={edit} edit={e} onClose={() => setEdit(false)} onSaved={() => setEdit(false)} />
      {!facts.length && <Button kind="secondary" title="Ver rutinas" onPress={() => router.push('/rutinas')} />}
    </Screen>
  );
}
