import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { latestWeight } from '../../db/body';
import { exerciseMap, listMachines } from '../../db/exercises';
import { deleteSet, deleteWorkout, editClosedWorkout, getWorkout, listWorkouts, saveSet, setFacts, updateWorkoutMeta, workoutAdvice, type WorkoutSet } from '../../db/workouts';
import { longDate, shortDate } from '../../domain/dates';
import { sessionKcal } from '../../domain/energy';
import { duration, num, plural, signed } from '../../domain/format';
import { scoreSets, totals, volumeRules } from '../../domain/volume';
import { bestE1rm, personalRecords, RECORD_LABEL, setsToText, setVolume } from '../../domain/stats';
import { SET_KIND_LABEL, type SetFact } from '../../domain/types';
import { SetRow, setStateOf } from '../../features/SetRow';
import { useUndo } from '../../features/Undo';
import { AdviceList } from '../../features/Advice';
import { exerciseLevels, muscleLevels } from '../../features/muscles';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { BodyMap, MuscleThumb } from '../../ui/BodyMap';
import { IconFeather, IconFlame, IconGauge, IconTrain, IconTrash, IconTrophy } from '../../ui/icons';
import { box, Button, Card, Field, IconBtn, IconTile, Loading, Note, NumField, Rise, Screen, Section, Sheet, Stepper, T, Tag, useCount, useDialog } from '../../ui/kit';
import { C, G, S } from '../../ui/theme';

const ORIGIN = { app: null, seed: 'Registro parcial de Hevy con el que se configuró la app.', hevy_csv: 'Importado de Hevy.', hevy_api: 'Importado de Hevy.' };
export default function SessionScreen() {
  const { id, nueva } = useLocalSearchParams<{ id: string; nueva?: string }>(), { db, bump, settings } = useData(), u = useUnits(), { confirm } = useDialog(), { offer } = useUndo(), [edit, setEdit] = useState(false), [fix, setFix] = useState<WorkoutSet | null>(null), { width } = useWindowDimensions();
  const { data } = useQuery(async (d) => {
    const w = await getWorkout(d, id); if (!w) return null;
    const facts = await setFacts(d), mine = facts.filter((f) => f.workoutId === id);
    // Solo se compara con la última sesión de la misma rutina.
    const prev = w.routineId ? (await listWorkouts(d, { routineId: w.routineId })).find((x) => x.id !== id && !x.deload && (x.date < w.date || (x.date === w.date && (x.startedAt ?? '') < (w.startedAt ?? '')))) : undefined;
    return { kg: await latestWeight(d), w, mine, prev, prevFacts: prev ? facts.filter((f) => f.workoutId === prev.id) : [], facts, records: personalRecords(facts).filter((r) => r.workoutId === id), advice: await workoutAdvice(d, id), exs: await exerciseMap(d), machines: new Map((await listMachines(d)).map((m) => [m.id, m.name])) };
  }, [id]);
  if (data === undefined) return <Loading />;
  if (!data) return <Screen title="Sesión"><T c={C.muted}>Esta sesión ya no existe.</T></Screen>;
  const { kg, w, mine, prev, prevFacts, facts, records, advice, exs, machines } = data;
  const vol = (fs: SetFact[]) => fs.filter((f) => f.kind !== 'warmup').reduce((a, f) => a + setVolume(f.load, f.reps, f.loadMode), 0);
  const sets = (fs: SetFact[]) => fs.filter((f) => f.kind !== 'warmup').length, reps = (fs: SetFact[]) => fs.filter((f) => f.kind !== 'warmup').reduce((a, f) => a + f.reps, 0);
  const mins = (x: { startedAt: string | null; endedAt: string | null }) => (x.startedAt && x.endedAt ? (new Date(x.endedAt).getTime() - new Date(x.startedAt).getTime()) / 60000 : null);
  const m = mins(w), kcal = kg && sessionKcal(kg, { minutes: m, sets: mine.length, effort: w.effort });
  const levels = muscleLevels(w.exercises, exs);
  const useful = totals(scoreSets(mine, volumeRules(settings.heavy.on)));
  const cmp = prev && !w.deload && [
    { l: 'Volumen', a: `${num(u.toW(vol(mine)), 0)} ${u.w}`, d: `${signed(u.toW(vol(mine) - vol(prevFacts)), 0)} ${u.w}` }, { l: 'Series', a: num(sets(mine), 0), d: signed(sets(mine) - sets(prevFacts), 0) }, { l: 'Repeticiones', a: num(reps(mine), 0), d: signed(reps(mine) - reps(prevFacts), 0) },
  ];
  /** Mejor sesión anterior del mismo ejercicio en el mismo equipo. */
  const lastOf = (ex: string, mc: string | null, slot: string | null) => { const p = facts.filter((f) => f.exerciseId === ex && f.machineId === mc && !f.deload && (!slot || !f.slot || f.slot === slot) && f.kind !== 'warmup' && f.workoutId !== id && f.date <= w.date); const wid = p[p.length - 1]?.workoutId; return p.filter((f) => f.workoutId === wid); };
  return (
    <Screen title={nueva ? 'Sesión completada' : w.title} right={nueva ? undefined : <IconBtn icon={IconTrash} label="Eliminar sesión" color={C.muted} onPress={async () => { if (await confirm({ title: 'Eliminar esta sesión', body: 'Desaparecerá del historial y de las estadísticas.', ok: 'Eliminar sesión', danger: true })) { await deleteWorkout(db, id); bump(); router.back(); offer('Sesión eliminada'); } }} />}
      footer={nueva ? <Button title="Volver al inicio" onPress={() => router.replace('/')} /> : undefined}>
      <View style={{ gap: S.md }}>
        <Rise><View style={[box, { borderRadius: 28, overflow: 'hidden', backgroundImage: w.deload ? G.heroIce : G.hero, borderColor: w.deload ? 'rgba(130,211,255,0.20)' : 'rgba(255,122,80,0.22)', flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingVertical: 18 }]}>
          <View style={{ flex: 1, gap: S.md }}>
            <View>{nueva ? <T v="heading">{w.title}</T> : null}<T v="label">{longDate(w.date).replace(/^./, (c) => c.toUpperCase())}</T></View>
            <View><T v="hero" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{m == null ? '—' : duration(m)}</T><T v="small">de entrenamiento</T></View>
            <View style={{ gap: 6 }}>
              {w.deload && <Tag icon={IconFeather} label="Sesión de descarga" color={C.ice} bg={C.iceDim} />}
              <Tag icon={IconTrain} label={plural(w.exercises.length, 'ejercicio')} color={C.text} />{w.effort ? <Tag icon={IconGauge} label={`Esfuerzo ${w.effort}/10`} color={C.text} /> : null}{kcal ? <Tag icon={IconFlame} label={`Unas ${num(Math.round(kcal / 10) * 10, 0)} kcal`} color={C.text} /> : null}
            </View>
          </View>
          <View style={{ flexDirection: 'row' }}><BodyMap levels={levels} side="front" height={204} />{width >= 350 && <View style={{ marginLeft: -20 }}><BodyMap levels={levels} side="back" height={204} /></View>}</View>
        </View></Rise>
        <Rise i={1}><View style={{ flexDirection: 'row', gap: S.md }}>
          <Stat n={u.toW(vol(mine))} unit={u.w} label="Volumen, sin calentar" /><Stat n={sets(mine)} label={sets(mine) === 1 ? 'Serie' : 'Series'} sub={w.deload ? undefined : `${num(useful.useful, 1)} ${useful.useful === 1 ? 'útil' : 'útiles'}${useful.junkTotal ? `, ${useful.junkTotal} de relleno` : ''}`} />
        </View></Rise>
      </View>
      {ORIGIN[w.source] && <Note>{ORIGIN[w.source]}</Note>}
      {records.length > 0 && <Section title="Récords personales"><Card tone="gold" style={{ gap: S.md }}>{records.map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}><IconTile icon={IconTrophy} color={C.gold} bg={C.goldDim} /><View style={{ flex: 1 }}><T v="strong">{r.exerciseName}</T><T v="small">{RECORD_LABEL[r.type]}. Antes: {r.type === 'reps' ? `${num(r.previous, 0)} reps` : u.kg(r.previous, 1)}</T></View><T v="heading" c={C.gold}>{r.type === 'reps' ? `${u.kg(r.weight)} × ${r.reps}` : u.kg(r.value, 1)}</T></View>)}</Card></Section>}
      {advice.length > 0 && w.source === 'app' && <Section title="Para la próxima sesión"><AdviceList items={advice} /></Section>}
      {cmp && <Section title={`Frente al ${shortDate(prev.date)}`}><Card style={{ gap: S.sm }}>{cmp.map((c) => <View key={c.l} style={{ flexDirection: 'row' }}><T v="label" style={{ flex: 1 }}>{c.l}</T><T v="strong" style={{ width: 96, textAlign: 'right' }}>{c.a}</T><T v="label" style={{ width: 88, textAlign: 'right' }}>{c.d}</T></View>)}</Card><T v="small">Más volumen no significa por sí solo más progreso: mira también el peso, las repeticiones y el RIR de cada ejercicio.</T></Section>}
      <Section title="Ejercicios">
        {w.exercises.map((e) => {
          const x = exs.get(e.exerciseId)!, before = lastOf(e.exerciseId, e.machineId, e.routineExerciseId), now = e.sets.filter((s) => s.completed), b1 = w.deload ? null : bestE1rm(mine.filter((f) => f.exerciseId === e.exerciseId && f.machineId === e.machineId)), b0 = bestE1rm(before);
          return (
            <View key={e.id} style={[box, { gap: 6, padding: S.md }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingBottom: 4 }}><MuscleThumb levels={exerciseLevels(x)} focus={x.primary[0]} size={44} /><T v="strong" style={{ flex: 1 }} onPress={() => router.push(`/ejercicio/${x.id}`)}>{x.name}</T>{b1 != null && b0 != null && <T v="label" c={b1 > b0 ? C.mint : C.muted}>{signed(((b1 - b0) / b0) * 100, 1)} %</T>}</View>
              {e.machineId && <T v="small">{machines.get(e.machineId)}</T>}
              {now.map((s) => {
                const n = s.kind === 'warmup' ? 'C' : String(now.filter((q) => q.kind !== 'warmup').indexOf(s) + 1), rec = s.kind !== 'warmup' && records.find((r) => r.exerciseId === e.exerciseId && r.machineId === e.machineId && r.weight === (s.weight ?? 0) && r.reps === s.reps);
                return <SetRow key={s.id} n={n} label={`Corregir serie ${n} de ${x.name}`} state={setStateOf(s, { record: !!rec })} load={`${s.weight == null ? '—' : u.kg(s.weight)} × ${s.reps}`} sub={rec ? RECORD_LABEL[rec.type] : s.kind !== 'normal' && s.kind !== 'warmup' ? SET_KIND_LABEL[s.kind] : ''} detail={s.kind === 'warmup' ? 'Calentamiento' : s.rir == null ? 'Sin RIR' : `RIR ${s.rir}`} onPress={() => setFix(s)} />;
              })}
              {before.length > 0 && <T v="small">Anterior ({shortDate(before[0].date)}): {setsToText(before, (k) => u.kg(k))}</T>}
              {e.notes ? <T v="small">Nota: {e.notes}</T> : null}
              {e.discomfort > 0 && <T v="small" c={C.rose}>Molestia {['', 'leve', 'moderada', 'fuerte'][e.discomfort]}{e.discomfortNote ? `: ${e.discomfortNote}` : ''}</T>}
              {e.technique === 'poor' && <T v="small">Técnica mejorable</T>}
            </View>
          );
        })}
        <T v="small">El porcentaje compara el 1RM estimado con la sesión anterior en el mismo equipo. Toca una serie para corregirla.</T>
      </Section>
      <Section title="Observaciones" right={<Button small kind="ghost" title="Editar" onPress={() => setEdit(true)} />}><T c={w.notes ? C.text : C.muted}>{w.notes || 'Sin observaciones.'}</T></Section>
      {fix && <FixSet key={fix.id} s={fix} onClose={() => setFix(null)}
        onSave={async (s) => { setFix(null); await editClosedWorkout(db, id, 'Serie corregida', (d) => saveSet(d, s)); bump(); offer('Serie corregida'); }}
        onDelete={async () => { setFix(null); await editClosedWorkout(db, id, 'Serie eliminada', (d) => deleteSet(d, fix.id)); bump(); offer('Serie eliminada'); }}
        last={w.exercises.reduce((n, e) => n + e.sets.length, 0) < 2} />}
      {edit && <EditMeta notes={w.notes} effort={w.effort} onClose={() => setEdit(false)} onSave={async (n, e) => { await updateWorkoutMeta(db, id, n, e); bump(); setEdit(false); }} />}
    </Screen>
  );
}
const Stat = ({ n, unit, label, sub }: { n: number; unit?: string; label: string; sub?: string }) => <Card style={{ flex: 1, padding: 14, gap: 1 }}><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><T v="figure">{num(useCount(n), 0)}</T>{unit ? <T v="label">{unit}</T> : null}</View><T v="small">{label}</T>{sub ? <T v="small" c={C.text}>{sub}</T> : null}</Card>;
function EditMeta({ notes, effort, onClose, onSave }: { notes: string; effort: number | null; onClose: () => void; onSave: (n: string, e: number | null) => void }) {
  const [n, setN] = useState(notes), [e, setE] = useState(effort ?? 0);
  return <Sheet open onClose={onClose} title="Editar sesión"><Stepper label="Esfuerzo" value={e} step={1} min={0} max={10} format={(x) => (x ? `${x}/10` : 'Sin valorar')} onChange={setE} /><Field label="Observaciones" value={n} onChangeText={setN} multiline maxLength={1000} /><Button title="Guardar" onPress={() => onSave(n.trim(), e || null)} /></Sheet>;
}
/** Corrige una serie de una sesión ya guardada. Las propuestas y los récords se recalculan. */
function FixSet({ s, last, onClose, onSave, onDelete }: { s: WorkoutSet; last: boolean; onClose: () => void; onSave: (s: WorkoutSet) => void; onDelete: () => void }) {
  const u = useUnits(), [kg, setKg] = useState(s.weight), [reps, setReps] = useState(s.reps), [rir, setRir] = useState<number | null>(s.rir);
  return (
    <Sheet open onClose={onClose} title="Corregir serie">
      <View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label={`Peso (${u.w})`} value={kg == null ? null : u.toW(kg)} onChange={(v) => setKg(v == null ? null : u.fromW(v))} /><NumField style={{ flex: 1 }} label="Repeticiones" decimals={0} value={reps} onChange={(v) => setReps(v == null ? null : Math.round(v))} /></View>
      {s.kind !== 'warmup' && <Stepper label="RIR" value={rir ?? -1} step={1} min={-1} max={5} format={(n) => (n < 0 ? 'Sin anotar' : n === 0 ? 'Fallo' : n === 5 ? '5 o más' : String(n))} onChange={(n) => setRir(n < 0 ? null : n)} />}
      <Button title="Guardar" disabled={!reps || reps > 200 || (kg ?? 0) > 1000} onPress={() => onSave({ ...s, weight: kg, reps, rir })} />
      {!last && <Button kind="danger" icon={IconTrash} title="Eliminar serie" onPress={onDelete} />}
    </Sheet>
  );
}
