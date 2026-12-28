import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ensureMachine, exerciseMap, listMachines } from '../../db/exercises';
import { addRoutineExercise, countSets, estimateMinutes, getRoutine, moveRoutineExercise, removeRoutineExercise, renameRoutine, replaceRoutineExercise, saveRoutineSets, updateRoutineExercise, type RoutineExercise } from '../../db/routines';
import { duration, plural } from '../../domain/format';
import { planText } from '../../domain/planText';
import { SET_KIND_LABEL, type Exercise, type Machine, type PlanSet, type SetKind } from '../../domain/types';
import { ExercisePicker } from '../../features/ExercisePicker';
import { useStart } from '../../features/HeroSession';
import { musclesText } from '../../features/ExerciseGuide';
import { exerciseLevels } from '../../features/muscles';
import { useUndo } from '../../features/Undo';
import { useData, useQuery, useUnits } from '../../hooks/data';
import { IconDown, IconEdit, IconPlay, IconPlus, IconSwap, IconTrash, IconUp } from '../../ui/icons';
import { box, Button, Chip, Field, IconBtn, Loading, NumField, Screen, Section, Sheet, Stepper, T, useDialog, Wrap } from '../../ui/kit';
import { MuscleThumb } from '../../ui/BodyMap';
import { C, S } from '../../ui/theme';

export default function RoutineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(), { db, bump } = useData(), u = useUnits(), { confirm } = useDialog(), { start, busy } = useStart(), { offer } = useUndo();
  const { data } = useQuery(async (d) => ({ r: await getRoutine(d, id), exs: await exerciseMap(d), machines: await listMachines(d) }), [id]);
  const [pick, setPick] = useState<'add' | string | null>(null), [ed, setEd] = useState<string | null>(null), [name, setName] = useState<string | null>(null);
  if (!data) return <Loading />;
  const { r, exs, machines } = data;
  if (!r) return <Screen title="Rutina"><T c={C.muted}>Esta rutina ya no existe.</T></Screen>;
  const cur = r.exercises.find((e) => e.id === ed);
  return (
    <Screen title={r.name} right={<IconBtn icon={IconEdit} label="Cambiar nombre" size={19} color={C.muted} onPress={() => setName(r.name)} />} footer={<Button title="Comenzar entrenamiento" icon={IconPlay} loading={busy} disabled={!r.exercises.length} onPress={() => start(r.id)} />}>
      <T v="label">{plural(r.exercises.length, 'ejercicio')} · {plural(countSets(r), 'serie')} · {duration(estimateMinutes(r))} aprox.</T>
      <View style={{ gap: S.sm, marginTop: -S.sm }}>
        {r.exercises.map((e, i) => { const x = exs.get(e.exerciseId)!, m = machines.find((q) => q.id === e.machineId); return (
          <View key={e.id} style={[box, { flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }]}>
            <Pressable onPress={() => setEd(e.id)} accessibilityRole="button" accessibilityLabel={`Editar ${x.name}`} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', gap: S.md, padding: S.md, alignItems: 'center', backgroundColor: pressed ? C.raised : 'transparent' })}>
              <MuscleThumb levels={exerciseLevels(x)} focus={x.primary[0]} size={58} />
              <View style={{ flex: 1, gap: 2 }}><T v="strong">{x.name}</T><T v="small" c={C.text}>{planText(e.sets, u.kg)}</T><T v="small">{m ? `${m.name} · ` : ''}descanso {e.restSeconds} s</T></View>
            </Pressable>
            <View><IconBtn icon={IconUp} label={`Subir ${x.name}`} size={18} color={i ? C.muted : C.line} onPress={async () => { if (i) { await moveRoutineExercise(db, r.id, e.id, -1); bump(); } }} /><IconBtn icon={IconDown} label={`Bajar ${x.name}`} size={18} color={i < r.exercises.length - 1 ? C.muted : C.line} onPress={async () => { if (i < r.exercises.length - 1) { await moveRoutineExercise(db, r.id, e.id, 1); bump(); } }} /></View>
          </View>); })}
        <Button kind="secondary" icon={IconPlus} title="Añadir ejercicio" onPress={() => setPick('add')} />
      </View>
      {cur && <EditExercise key={cur.id} re={cur} ex={exs.get(cur.exerciseId)!} machines={machines.filter((m) => m.exerciseId === cur.exerciseId)} onClose={() => setEd(null)}
        onSwap={() => { setEd(null); setPick(cur.id); }} onRemove={async () => { setEd(null); if (await confirm({ title: `Quitar ${exs.get(cur.exerciseId)!.name}`, body: 'Solo se quita de la rutina. Su historial se conserva.', ok: 'Quitar ejercicio', danger: true })) { await removeRoutineExercise(db, cur.id); bump(); offer('Ejercicio quitado'); } }}
        onSave={async (p, sets, machine) => { const machineId = machine.name ? await ensureMachine(db, cur.exerciseId, machine.name) : machine.id; await updateRoutineExercise(db, cur.id, { ...p, machineId }); await saveRoutineSets(db, cur.id, sets); setEd(null); bump(); }} />}
      <Sheet open={name != null} onClose={() => setName(null)} title="Nombre de la rutina"><Field label="Nombre" value={name ?? ''} onChangeText={setName} maxLength={50} /><Button title="Guardar nombre" disabled={!name?.trim()} onPress={async () => { await renameRoutine(db, r.id, name!); setName(null); bump(); }} /></Sheet>
      <ExercisePicker open={!!pick} title={pick === 'add' ? 'Añadir ejercicio' : 'Cambiar por…'} prefer={pick && pick !== 'add' ? exs.get(r.exercises.find((e) => e.id === pick)?.exerciseId ?? '')?.primary : undefined} onClose={() => setPick(null)} onPick={async (x) => {
        const p = pick; setPick(null);
        if (p === 'add') { const s: PlanSet = { kind: 'normal', repMin: 8, repMax: 12, weight: null, rirMin: x.rirMin, rirMax: x.rirMax }; setEd(await addRoutineExercise(db, r.id, x.id, x.restSeconds, [s, s, s])); } else if (p) { await replaceRoutineExercise(db, p, x.id); offer('Ejercicio cambiado'); }
        bump();
      }} />
    </Screen>
  );
}
function EditExercise({ re, ex, machines, onClose, onSave, onSwap, onRemove }: { re: RoutineExercise; ex: Exercise; machines: Machine[]; onClose: () => void; onSwap: () => void; onRemove: () => void; onSave: (p: { restSeconds: number; notes: string }, sets: PlanSet[], m: { id: string | null; name: string }) => void }) {
  const u = useUnits();
  const [sets, setSets] = useState<PlanSet[]>(re.sets.map(({ kind, repMin, repMax, weight, rirMin, rirMax }) => ({ kind, repMin, repMax, weight, rirMin, rirMax }))), [secs, setSecs] = useState(re.restSeconds), [notes, setNotes] = useState(re.notes), [mc, setMc] = useState(re.machineId), [mn, setMn] = useState(''), [kindAt, setKindAt] = useState<number | null>(null);
  const put = (i: number, p: Partial<PlanSet>) => setSets(sets.map((s, k) => (k === i ? { ...s, ...p } : s)));
  const bad = sets.some((s) => !s.repMin || !s.repMax || s.repMin > s.repMax) || !sets.length;
  return (
    <Sheet open onClose={onClose} title={ex.name}>
      <T v="small">{musclesText(ex)}</T>
      <Section gap={S.md}>
        {sets.map((s, i) => (
          <View key={i} style={{ gap: S.sm, paddingBottom: S.md, borderBottomWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><T v="strong" style={{ flex: 1 }}>Serie {i + 1}</T><Chip label={SET_KIND_LABEL[s.kind]} on={s.kind !== 'normal'} onPress={() => setKindAt(kindAt === i ? null : i)} /><IconBtn icon={IconTrash} label={`Quitar serie ${i + 1}`} size={18} color={C.muted} onPress={() => setSets(sets.filter((_, k) => k !== i))} /></View>
            {kindAt === i && <Wrap>{(Object.keys(SET_KIND_LABEL) as SetKind[]).map((k) => <Chip key={k} label={SET_KIND_LABEL[k]} on={s.kind === k} onPress={() => { put(i, { kind: k }); setKindAt(null); }} />)}</Wrap>}
            <View style={{ flexDirection: 'row', gap: S.sm }}>
              <NumField style={{ flex: 1.3 }} label={`Peso (${u.w})`} placeholder="—" value={s.weight == null ? null : u.toW(s.weight)} onChange={(v) => put(i, { weight: v == null ? null : u.fromW(v) })} />
              <NumField style={{ flex: 1 }} label="Reps mín." decimals={0} value={s.repMin} onChange={(v) => put(i, { repMin: Math.round(v ?? 0) })} />
              <NumField style={{ flex: 1 }} label="Reps máx." decimals={0} value={s.repMax} onChange={(v) => put(i, { repMax: Math.round(v ?? 0) })} />
            </View>
          </View>
        ))}
        <Button small kind="secondary" icon={IconPlus} title="Añadir serie" onPress={() => setSets([...sets, sets[sets.length - 1] ?? { kind: 'normal', repMin: 8, repMax: 12, weight: null, rirMin: ex.rirMin, rirMax: ex.rirMax }])} />
      </Section>
      <View>
        {[...new Set(sets.filter((s) => s.kind !== 'warmup').map((s) => s.kind))].map((k, _, ks) => {
          const at = sets.find((s) => s.kind === k)!, name = ks.length > 1 ? ` · ${SET_KIND_LABEL[k].toLowerCase()}` : '', all = (p: (s: PlanSet) => Partial<PlanSet>) => setSets(sets.map((s) => (s.kind === k ? { ...s, ...p(s) } : s)));
          return (
            <View key={k}>
              <Stepper label={`RIR mínimo${name}`} value={at.rirMin} step={1} max={5} onChange={(n) => all((s) => ({ rirMin: n, rirMax: Math.max(n, s.rirMax) }))} />
              <Stepper label={`RIR máximo${name}`} value={at.rirMax} step={1} max={5} onChange={(n) => all((s) => ({ rirMax: n, rirMin: Math.min(n, s.rirMin) }))} />
            </View>
          );
        })}
        <Stepper label="Descanso" value={secs} step={15} min={15} max={600} format={(n) => `${n} s`} onChange={setSecs} />
      </View>
      <View style={{ gap: S.sm }}><T v="label">Equipo</T>{machines.length > 0 && <Wrap><Chip label="Sin especificar" on={!mc && !mn} onPress={() => { setMc(null); setMn(''); }} />{machines.map((m) => <Chip key={m.id} label={m.name} on={mc === m.id && !mn} onPress={() => { setMc(m.id); setMn(''); }} />)}</Wrap>}<Field label="Otro equipo" value={mn} onChangeText={setMn} placeholder="Marca o zona del gimnasio" maxLength={40} /></View>
      <Field label="Notas" value={notes} onChangeText={setNotes} multiline maxLength={300} />
      {bad && <T v="small" c={C.rose}>Revisa las repeticiones: el mínimo no puede superar al máximo.</T>}
      <Button title="Guardar cambios" disabled={bad} onPress={() => onSave({ restSeconds: secs, notes }, sets, { id: mc, name: mn.trim() })} />
      <View style={{ flexDirection: 'row', gap: S.sm }}><Button small kind="secondary" icon={IconSwap} title="Cambiar" style={{ flex: 1 }} onPress={onSwap} /><Button small kind="danger" icon={IconTrash} title="Quitar" style={{ flex: 1 }} onPress={onRemove} /></View>
    </Sheet>
  );
}
