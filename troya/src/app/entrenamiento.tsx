import { router } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ensureMachine, exerciseMap, listMachines } from '../db/exercises';
import { getRoutine } from '../db/routines';
import { activeWorkout, addSet, addWorkoutExercise, adviceFor, currentFatigue, deleteSet, discardWorkout, exerciseHistory, finishWorkout, getWorkout, removeWorkoutExercise, saveSet, saveWorkoutExercise, swapWorkoutExercise, type Workout, type WorkoutExercise, type WorkoutSet } from '../db/workouts';
import { relativeDay } from '../domain/dates';
import { duration, num, plural } from '../domain/format';
import type { GroupAdvice } from '../domain/progression';
import { setsToText } from '../domain/stats';
import { SET_KIND_LABEL, type Exercise, type Machine, type SessionLog, type SetKind } from '../domain/types';
import { ExerciseGuide, musclesText } from '../features/ExerciseGuide';
import { ExercisePicker } from '../features/ExercisePicker';
import { RestBar } from '../features/RestBar';
import { SetEditor } from '../features/SetEditor';
import { useData, useUnits } from '../hooks/data';
import { rest } from '../services/restTimer';
import { success } from '../ui/haptics';
import { IconAlert, IconBack, IconCheck, IconDown, IconInfo, IconMore, IconNext, IconNote, IconPlus, IconSwap, IconTrash } from '../ui/icons';
import { Button, CheckMark, Chip, Field, Group, IconBtn, Loading, Note, Row, Segmented, Sheet, Stepper, T, useDialog, Wrap } from '../ui/kit';
import { PoseView } from '../ui/PoseView';
import { C, R, S } from '../ui/theme';

interface Ctx { key: string; last: SessionLog | null; advice: GroupAdvice[]; machines: Machine[] }
type SheetId = 'info' | 'machine' | 'note' | 'pain' | 'rest' | 'more' | 'kind' | 'finish' | null;
const PAIN = ['Ninguna', 'Leve', 'Moderada', 'Fuerte'];

export default function LiveScreen() {
  // La pantalla no se apaga mientras se entrena.
  useEffect(() => { void activateKeepAwakeAsync('sesion').catch(() => undefined); return () => { void deactivateKeepAwake('sesion').catch(() => undefined); }; }, []);
  const { db, today, settings, bump } = useData(), u = useUnits(), { confirm, toast } = useDialog(), inset = useSafeAreaInsets();
  const [w, render] = useState<Workout | null>(null), [exs, setExs] = useState<Map<string, Exercise>>(new Map());
  const [idx, setIdx] = useState(0), [openSet, setOpenSet] = useState<string | null>(null), [ctx, setCtx] = useState<Ctx | null>(null);
  const [sheet, setSheet] = useState<SheetId>(null), [picker, setPicker] = useState<'add' | 'swap' | null>(null), [kindOf, setKindOf] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now()), scroll = useRef<ComponentRef<typeof ScrollView>>(null), leaving = useRef(false);

  // Las pulsaciones pueden llegar antes de que la pantalla se redibuje: todo cambio parte de `live`, nunca del último dibujo.
  const live = useRef<Workout | null>(null), linked = useRef<{ id: string; next: string[] } | null>(null);
  const setW = useCallback((f: Workout | null | ((c: Workout | null) => Workout | null)) => { live.current = typeof f === 'function' ? f(live.current) : f; render(live.current); }, []);
  const findSet = (id: string) => { const e = live.current?.exercises.find((x) => x.sets.some((y) => y.id === id)); return e ? { e, s: e.sets.find((y) => y.id === id)! } : null; };

  const load = useCallback(async (first = false) => {
    const a = await activeWorkout(db), full = a && (await getWorkout(db, a.id));
    if (!full) { if (!leaving.current) router.replace('/entrenar'); return null; }
    setExs(await exerciseMap(db)); setW(full);
    if (first) setIdx(Math.max(0, full.exercises.findIndex((e) => e.sets.some((s) => !s.completed))));
    return full;
  }, [db, setW]);
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);

  const i = w ? Math.min(idx, Math.max(0, w.exercises.length - 1)) : 0, we = w?.exercises[i] ?? null, ex = we ? exs.get(we.exerciseId) ?? null : null;
  const key = we ? `${we.id}|${we.exerciseId}|${we.machineId}` : '';
  // Contexto del ejercicio: última sesión en ESTE equipo, propuesta del motor y equipos conocidos.
  useEffect(() => {
    if (!we || !w) return;
    let on = true;
    void (async () => {
      const [last] = await exerciseHistory(db, we.exerciseId, we.machineId, { limit: 1, before: w.id });
      const routine = w.routineId ? await getRoutine(db, w.routineId) : null, re = routine?.exercises.find((x) => x.id === we.routineExerciseId);
      const advice = re ? await adviceFor(db, { ...re, machineId: we.machineId }, today, (await currentFatigue(db, today)).fatigued) : [];
      const machines = await listMachines(db, we.exerciseId);
      if (!on) return;
      // Repeticiones propuestas como punto de partida; no se guardan hasta completar la serie.
      setW((cur) => cur && { ...cur, exercises: cur.exercises.map((e) => {
        if (e.id !== we.id) return e;
        const seen = new Map<SetKind, number>();
        return { ...e, sets: e.sets.map((s, k) => { const n = seen.get(s.kind) ?? 0; seen.set(s.kind, n + 1); return s.completed || s.reps != null || s.kind === 'warmup' ? s : { ...s, reps: advice.find((a) => a.kind === s.kind)?.repGoals[n] ?? last?.sets[k]?.reps ?? s.repMin }; }) };
      }) });
      setCtx({ key, last: last ?? null, advice, machines });
    })();
    return () => { on = false; };
  }, [key, we?.sets.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const fail = () => toast('No se ha podido guardar. Inténtalo de nuevo.');
  const patchEx = (p: Partial<WorkoutExercise>) => {
    const cur = live.current?.exercises.find((e) => e.id === we?.id);
    if (!cur) return;
    setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === cur.id ? { ...e, ...p } : e)) });
    void saveWorkoutExercise(db, { ...cur, ...p }).catch(fail);
  };
  const patchSet = (id: string, p: Partial<WorkoutSet>) => {
    const f = findSet(id);
    if (!f) return;
    // Al cambiar el peso de una serie, las siguientes del mismo tipo que tenían el mismo la siguen. Se fijan al empezar a editar, no en cada tecla.
    const follow = 'weight' in p && p.weight !== f.s.weight;
    if (follow && linked.current?.id !== id) { const at = f.e.sets.indexOf(f.s); linked.current = { id, next: f.e.sets.filter((x, k) => k > at && !x.completed && x.kind === f.s.kind && x.weight === f.s.weight).map((x) => x.id) }; }
    const sets = f.e.sets.map((x) => (x.id === id ? { ...x, ...p } : follow && !x.completed && linked.current!.next.includes(x.id) ? { ...x, weight: p.weight! } : x));
    setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === f.e.id ? { ...e, sets } : e)) });
    // Las repeticiones propuestas de las series siguientes no se guardan hasta completarlas.
    sets.forEach((x, k) => { if (x !== f.e.sets[k]) void saveSet(db, x.id === id ? x : { ...x, reps: null }).catch(fail); });
  };
  const working = useMemo(() => we?.sets.filter((s) => s.kind !== 'warmup') ?? [], [we]);
  const active = we?.sets.find((s) => s.id === openSet) ?? we?.sets.find((s) => !s.completed) ?? null;
  const go = (n: number) => { setIdx(n); setOpenSet(null); scroll.current?.scrollTo({ y: 0, animated: false }); };

  if (!w) return <Loading />;
  const all = w.exercises.flatMap((e) => e.sets), done = all.filter((s) => s.completed).length;
  const minutes = w.startedAt ? Math.max(0, (now - new Date(w.startedAt).getTime()) / 60000) : 0;

  const complete = async (id: string) => {
    const s = findSet(id)?.s;
    if (!we || !ex || !s) return;
    const was = s.completed;
    linked.current = null;
    patchSet(id, { completed: true, completedAt: s.completedAt ?? new Date().toISOString() });
    setOpenSet(null);
    if (was) return;
    success();
    const left = findSet(id)!.e.sets.filter((x) => !x.completed && x.id !== s.id), nextEx = w.exercises.slice(i + 1).find((e) => e.sets.some((x) => !x.completed));
    if (settings.timer.auto && s.kind !== 'drop' && (left.length || nextEx)) {
      const n = left[0], name = left.length ? ex.name : exs.get(nextEx!.exerciseId)?.name ?? '';
      rest.start(s.kind === 'warmup' ? Math.min(60, we.restSeconds) : we.restSeconds, left.length ? `${name}${n.weight != null ? `: ${u.kg(n.weight)}` : ''}` : `Siguiente: ${name}`);
    }
  };
  const setMachine = async (id: string | null) => {
    if (!we || !ex) return;
    setSheet(null);
    const [prev] = await exerciseHistory(db, we.exerciseId, id, { limit: 1, before: w.id });
    // Los pesos de otro equipo no sirven de referencia: se toman los del elegido o se dejan en blanco.
    const past = prev?.sets.filter((s) => s.kind !== 'warmup') ?? [];
    let n = -1;
    const sets = we.sets.map((s) => { if (s.kind !== 'warmup') n++; return s.completed ? s : { ...s, weight: s.kind === 'warmup' ? null : past[Math.min(n, past.length - 1)]?.weight ?? null, targetWeight: null, reps: null }; });
    setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === we.id ? { ...e, machineId: id, sets } : e)) });
    await saveWorkoutExercise(db, { ...we, machineId: id }).catch(fail);
    for (const s of sets) if (!s.completed) await db.run('UPDATE workout_sets SET weight_kg = ?, target_weight = NULL WHERE id = ?', [s.weight, s.id]).catch(fail);
  };
  const addOne = async (kind: SetKind) => { if (!we) return; const id = await addSet(db, we.id, kind); await load(); setOpenSet(id); };
  const quit = async () => {
    if (done && !(await confirm({ title: 'Descartar la sesión', body: `Se perderán ${plural(done, 'serie completada', 'series completadas')}. No se puede deshacer.`, ok: 'Descartar sesión', danger: true, cancel: 'Seguir entrenando' }))) return;
    leaving.current = true; rest.skip(); await discardWorkout(db, w.id); bump(); router.replace('/entrenar');
  };
  const machine = ctx?.machines.find((m) => m.id === we?.machineId);
  const nextIdx = w.exercises.findIndex((e, k) => k > i && e.sets.some((s) => !s.completed)), anyLeft = w.exercises.findIndex((e) => e.sets.some((s) => !s.completed));
  const exDone = !!we && we.sets.length > 0 && we.sets.every((s) => s.completed);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior="padding" enabled={Platform.OS !== 'web'}>
      <View style={{ paddingTop: inset.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 54, paddingRight: S.md, paddingLeft: S.xs }}>
          <IconBtn icon={IconDown} label="Minimizar entrenamiento" onPress={() => { bump(); if (router.canGoBack()) router.back(); else router.replace('/'); }} />
          <View style={{ flex: 1 }}><T v="strong" numberOfLines={1}>{w.title}</T><T v="small" style={{ fontVariant: ['tabular-nums'] }}>{duration(minutes)} · {done} de {all.length} series</T></View>
          <Button small kind="secondary" title="Terminar" onPress={() => setSheet('finish')} />
        </View>
        {w.exercises.length > 0 && (
          <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: S.lg }}>
            {w.exercises.map((e, k) => { const r = e.sets.length ? e.sets.filter((s) => s.completed).length / e.sets.length : 0; return (
              <Pressable key={e.id} onPress={() => go(k)} accessibilityRole="button" accessibilityLabel={`${exs.get(e.exerciseId)?.name}, ejercicio ${k + 1} de ${w.exercises.length}`} accessibilityState={{ selected: k === i }} style={{ flex: 1, height: 30, justifyContent: 'center' }}>
                <View style={{ height: k === i ? 8 : 4, borderRadius: 4, backgroundColor: k === i ? '#4A4338' : C.line, overflow: 'hidden' }}><View style={{ width: `${r * 100}%`, height: 8, backgroundColor: r === 1 ? C.patina : C.bronze }} /></View>
              </Pressable>); })}
          </View>
        )}
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: S.lg, paddingBottom: S.xl, gap: S.md }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!we || !ex ? <View style={{ paddingTop: S.xl, gap: S.lg }}><T c={C.muted}>Añade el primer ejercicio para empezar.</T><Button title="Añadir ejercicio" icon={IconPlus} onPress={() => setPicker('add')} /></View> : (
          <>
            <Pressable onPress={() => setSheet('info')} accessibilityRole="button" accessibilityLabel={`${ex.name}. Ver técnica`} style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm }}>
              <View style={{ flex: 1, gap: 4 }}>
                <T v="title" style={{ fontSize: 27, lineHeight: 33 }}>{ex.name}</T>
                <T v="small">{[musclesText(ex), ex.variant].filter(Boolean).join(' · ')}</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 28 }}><IconInfo size={15} color={C.gold} /><T v="label" c={C.gold}>Ver técnica</T></View>
              </View>
              {ex.pose ? <View style={{ width: 136, alignItems: 'center' }}><PoseView pose={ex.pose} height={100} name={ex.name} /></View> : null}
            </Pressable>

            <View style={{ backgroundColor: C.surface, borderRadius: R.lg, overflow: 'hidden' }}>
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1, padding: S.md, gap: 2 }}>
                  <T v="small">Última vez{ctx?.last ? `, ${relativeDay(ctx.last.date, today)}` : ''}</T>
                  <T v="strong" style={{ lineHeight: 21 }}>{ctx?.key !== key ? ' ' : ctx.last ? setsToText(ctx.last.sets.filter((s) => s.kind !== 'warmup'), (kg) => u.kg(kg)) : 'Sin registros en este equipo'}</T>
                </View>
                <View style={{ width: 1, backgroundColor: C.line }} />
                <View style={{ flex: 1, padding: S.md, gap: 2 }}>
                  <T v="small" c={C.gold}>Hoy</T>
                  <T v="strong" style={{ lineHeight: 21 }}>{setsToText(working.map((s) => ({ kind: s.kind, weight: s.targetWeight ?? s.weight, reps: null, rir: null })), (kg) => u.kg(kg)).replace(/—( \/ —)*/g, (m) => { const n = m.split('/').length; return `${n} ${n === 1 ? 'serie' : 'series'}`; }).replace(/^— × /, 'Peso por ajustar × ')}</T>
                  {working[0]?.repMin != null && <T v="small">{[...new Set(working.map((s) => `${s.repMin}–${s.repMax}`))].join(' y ')} reps · RIR {working[0].rirMin === working[0].rirMax ? working[0].rirMin : `${working[0].rirMin}–${working[0].rirMax}`}</T>}
                </View>
              </View>
              {ctx?.key === key && ctx.advice.length > 0 && <View style={{ borderTopWidth: 1, borderColor: C.line, padding: S.md }}><T v="small">{ctx.advice.map((a) => a.reason).filter((r, k, xs) => xs.indexOf(r) === k).join(' ')}</T></View>}
            </View>

            <View style={{ gap: S.sm }}>
              {we.sets.map((s) => {
                const n = s.kind === 'warmup' ? 'C' : String(working.indexOf(s) + 1);
                if (s.id === active?.id) return <SetEditor key={s.id} s={s} n={n} total={working.length} mode={ex.loadMode} stepKg={ex.incrementKg} onChange={(p) => patchSet(s.id, p)} onComplete={() => complete(s.id)} onKind={() => { setKindOf(s.id); setSheet('kind'); }} />;
                return (
                  <Pressable key={s.id} onPress={() => setOpenSet(s.id)} accessibilityRole="button" accessibilityLabel={`Serie ${n}${s.completed ? ', completada' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 52, paddingHorizontal: S.md, borderRadius: R.md, backgroundColor: s.completed ? C.patinaDim : 'transparent' }}>
                    <T v="heading" c={C.muted} style={{ width: 18 }}>{n}</T>
                    <T v="strong" c={s.completed ? C.text : C.muted} style={{ flex: 1, fontVariant: ['tabular-nums'] }}>{s.weight == null ? '—' : u.kg(s.weight)} × {s.completed ? s.reps : s.repMin == null ? '—' : `${s.repMin}–${s.repMax}`}</T>
                    {s.kind !== 'normal' && s.kind !== 'warmup' && <T v="small">{SET_KIND_LABEL[s.kind]}</T>}
                    {s.completed && s.rir != null && <T v="label">RIR {s.rir}</T>}
                    <CheckMark on={s.completed} />
                  </Pressable>
                );
              })}
              <View style={{ flexDirection: 'row', gap: S.sm }}><Button small kind="secondary" icon={IconPlus} title="Serie" style={{ flex: 1 }} onPress={() => addOne('normal')} /><Button small kind="secondary" icon={IconPlus} title="Calentamiento" style={{ flex: 1.4 }} onPress={() => addOne('warmup')} /></View>
            </View>

            <Wrap>
              <Chip icon={IconSwap} label={machine?.name ?? (ctx?.machines.length ? 'Elegir equipo' : 'Equipo')} on={!!machine} onPress={() => setSheet('machine')} />
              <Chip label={`Descanso ${we.restSeconds} s`} onPress={() => setSheet('rest')} />
              <Chip icon={IconNote} label="Nota" on={!!we.notes} onPress={() => setSheet('note')} />
              <Chip icon={IconAlert} label={we.discomfort ? `Molestia ${PAIN[we.discomfort].toLowerCase()}` : 'Molestia'} on={we.discomfort > 0} onPress={() => setSheet('pain')} />
              <Chip icon={IconMore} label="Más" onPress={() => setSheet('more')} />
            </Wrap>
            {we.discomfort >= 2 && <Note tone="warn">Baja el peso, acorta el recorrido o cambia de ejercicio. Si el dolor continúa o aparece fuera del entrenamiento, consulta a un profesional sanitario.</Note>}

            {working.some((s) => s.completed) && (
              <View style={{ gap: S.sm }}><T v="label">¿Cómo ha sido la técnica?</T>
                <Segmented value={we.technique ?? 'none'} onChange={(t) => patchEx({ technique: t === 'none' ? null : t })} options={[{ id: 'good', label: 'Limpia' }, { id: 'poor', label: 'Mejorable' }, { id: 'none', label: 'Sin valorar' }]} />
              </View>
            )}
            {exDone && (nextIdx >= 0 || anyLeft >= 0
              ? <Button title={`Siguiente: ${exs.get(w.exercises[nextIdx >= 0 ? nextIdx : anyLeft].exerciseId)?.name}`} icon={IconNext} onPress={() => go(nextIdx >= 0 ? nextIdx : anyLeft)} />
              : <Button title="Terminar entrenamiento" icon={IconCheck} onPress={() => setSheet('finish')} />)}
          </>
        )}
      </ScrollView>

      <View style={{ paddingBottom: inset.bottom, backgroundColor: C.surface }}>
        <RestBar />
        {w.exercises.length > 1 && (
          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderTopWidth: 1, borderColor: C.lineSoft, minHeight: 50 }}>
            <IconBtn icon={IconBack} label="Ejercicio anterior" color={i ? C.text : C.line} onPress={() => i && go(i - 1)} />
            <T v="label" center style={{ flex: 1 }}>Ejercicio {i + 1} de {w.exercises.length}</T>
            <IconBtn icon={IconNext} label="Ejercicio siguiente" color={i < w.exercises.length - 1 ? C.text : C.line} onPress={() => i < w.exercises.length - 1 && go(i + 1)} />
          </View>
        )}
      </View>

      {we && ex && (
        <>
          <Sheet open={sheet === 'info'} onClose={() => setSheet(null)} title={ex.name}><ExerciseGuide e={ex} /></Sheet>
          <MachineSheet open={sheet === 'machine'} onClose={() => setSheet(null)} machines={ctx?.machines ?? []} value={we.machineId} onPick={setMachine} onCreate={async (name) => { const id = await ensureMachine(db, we.exerciseId, name); await setMachine(id); }} />
          <Sheet open={sheet === 'rest'} onClose={() => setSheet(null)} title="Descanso entre series">
            <Stepper label="Segundos" value={we.restSeconds} step={15} min={15} max={600} format={(n) => `${n} s`} onChange={(n) => patchEx({ restSeconds: n })} />
            <Button title="Iniciar descanso ahora" kind="secondary" onPress={() => { rest.start(we.restSeconds, ex.name); setSheet(null); }} />
            <T v="small">Vale para esta sesión. El valor habitual se cambia en la rutina.</T>
          </Sheet>
          <NoteSheet key={`n${we.id}`} open={sheet === 'note'} title="Nota del ejercicio" value={we.notes} onClose={() => setSheet(null)} onSave={(notes) => patchEx({ notes })} />
          <Sheet open={sheet === 'pain'} onClose={() => setSheet(null)} title="Molestia">
            <Wrap>{PAIN.map((p, k) => <Chip key={p} label={p} on={we.discomfort === k} onPress={() => patchEx({ discomfort: k })} />)}</Wrap>
            {we.discomfort > 0 && <Field label="Dónde y cuándo aparece" value={we.discomfortNote} onChangeText={(t) => patchEx({ discomfortNote: t })} multiline maxLength={300} />}
            <T v="small">Una molestia moderada o fuerte bloquea las subidas de peso en este ejercicio.</T>
            <Button title="Listo" onPress={() => setSheet(null)} />
          </Sheet>
          <Sheet open={sheet === 'more'} onClose={() => setSheet(null)} title="Opciones">
            <Group>
              <Row first icon={IconSwap} title="Cambiar este ejercicio" sub="Si la máquina está ocupada o notas molestias" onPress={() => { setSheet(null); setPicker('swap'); }} />
              <Row icon={IconPlus} title="Añadir otro ejercicio" onPress={() => { setSheet(null); setPicker('add'); }} />
              <Row icon={IconTrash} danger title="Quitar de esta sesión" chevron={false} onPress={async () => {
                setSheet(null);
                if (we.sets.some((s) => s.completed) && !(await confirm({ title: `Quitar ${ex.name}`, body: 'Se borrarán las series completadas de este ejercicio.', ok: 'Quitar ejercicio', danger: true }))) return;
                await removeWorkoutExercise(db, we.id); await load(); go(Math.max(0, i - 1));
              }} />
              <Row icon={IconTrash} danger title="Descartar la sesión entera" chevron={false} onPress={() => { setSheet(null); void quit(); }} />
            </Group>
          </Sheet>
          <Sheet open={sheet === 'kind'} onClose={() => setSheet(null)} title="Tipo de serie">
            {(() => { const s = we.sets.find((x) => x.id === kindOf); return s && (
              <>
                <Wrap>{(Object.keys(SET_KIND_LABEL) as SetKind[]).map((k) => <Chip key={k} label={SET_KIND_LABEL[k]} on={s.kind === k} onPress={() => { patchSet(s.id, { kind: k }); setSheet(null); }} />)}</Wrap>
                <T v="small">El calentamiento no cuenta en el volumen ni en los récords.</T>
                <Button kind="danger" icon={IconTrash} title="Eliminar esta serie" onPress={async () => { setSheet(null); await deleteSet(db, s.id); setOpenSet(null); await load(); }} />
              </>); })()}
          </Sheet>
        </>
      )}
      <FinishSheet open={sheet === 'finish'} onClose={() => setSheet(null)} done={done} left={all.length - done} onDiscard={() => { setSheet(null); void quit(); }} onFinish={async (effort, notes) => {
        const id = w.id;
        try {
          const r = await finishWorkout(db, id, { effort, notes });
          if (!r.saved) return toast('Completa al menos una serie antes de terminar.');
          leaving.current = true; rest.skip(); setSheet(null); bump(); router.replace(`/sesion/${id}?nueva=1`);
        } catch { toast('No se ha podido cerrar la sesión. Tus series siguen guardadas.'); }
      }} />
      <ExercisePicker open={!!picker} title={picker === 'swap' ? 'Cambiar por…' : 'Añadir ejercicio'} prefer={picker === 'swap' ? ex?.primary : undefined} onClose={() => setPicker(null)} onPick={async (e) => {
        const mode = picker; setPicker(null);
        if (mode === 'swap' && we) { await swapWorkoutExercise(db, we.id, e); await load(); setOpenSet(null); } else { await addWorkoutExercise(db, w.id, e); const f = await load(); if (f) go(f.exercises.length - 1); }
      }} />
    </KeyboardAvoidingView>
  );
}

function MachineSheet({ open, onClose, machines, value, onPick, onCreate }: { open: boolean; onClose: () => void; machines: Machine[]; value: string | null; onPick: (id: string | null) => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="¿En qué equipo?">
      <T v="small">Dos máquinas distintas no son comparables: cada una lleva su propio historial de pesos.</T>
      <Group><Row first title="Sin especificar" chevron={false} right={value == null ? <IconCheck size={18} color={C.gold} /> : null} onPress={() => onPick(null)} />{machines.map((m) => <Row key={m.id} title={m.name} chevron={false} right={value === m.id ? <IconCheck size={18} color={C.gold} /> : null} onPress={() => onPick(m.id)} />)}</Group>
      <Field label="Añadir otro equipo" value={name} onChangeText={setName} placeholder="Marca, zona del gimnasio…" maxLength={40} />
      <Button title="Usar este equipo" kind="secondary" disabled={!name.trim()} onPress={() => { onCreate(name); setName(''); }} />
    </Sheet>
  );
}
function NoteSheet({ open, title, value, onClose, onSave }: { open: boolean; title: string; value: string; onClose: () => void; onSave: (s: string) => void }) {
  const [t, setT] = useState(value);
  return <Sheet open={open} onClose={() => { onSave(t); onClose(); }} title={title}><Field label="Nota" value={t} onChangeText={setT} multiline maxLength={500} autoFocus /><Button title="Guardar nota" onPress={() => { onSave(t); onClose(); }} /></Sheet>;
}
const EFFORT = ['', 'Muy fácil', 'Muy fácil', 'Fácil', 'Fácil', 'Moderado', 'Moderado', 'Duro', 'Duro', 'Muy duro', 'Máximo'];
function FinishSheet({ open, onClose, done, left, onDiscard, onFinish }: { open: boolean; onClose: () => void; done: number; left: number; onDiscard: () => void; onFinish: (effort: number | null, notes: string) => void }) {
  const [effort, setEffort] = useState<number | null>(null), [notes, setNotes] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Terminar entrenamiento">
      {left > 0 && done > 0 && <Note>{left === 1 ? 'Queda 1 serie sin completar y no se guardará.' : `Quedan ${num(left, 0)} series sin completar y no se guardarán.`}</Note>}
      {done === 0 && <Note tone="warn">Todavía no has completado ninguna serie.</Note>}
      <View style={{ gap: S.sm }}>
        <T v="label">Esfuerzo de la sesión{effort ? `: ${EFFORT[effort].toLowerCase()}` : ''}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{Array.from({ length: 10 }, (_, k) => k + 1).map((n) => <Pressable key={n} onPress={() => setEffort(effort === n ? null : n)} accessibilityRole="radio" accessibilityLabel={`Esfuerzo ${n} de 10`} accessibilityState={{ checked: effort === n }} style={{ width: '18%', flexGrow: 1, height: 46, borderRadius: R.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: effort === n ? C.gold : C.raised }}><T v="heading" c={effort === n ? C.onBronze : C.text}>{n}</T></Pressable>)}</View>
      </View>
      <Field label="Observaciones" value={notes} onChangeText={setNotes} multiline maxLength={1000} placeholder="Sueño, energía, molestias…" />
      <Button title="Guardar entrenamiento" icon={IconCheck} disabled={done === 0} onPress={() => onFinish(effort, notes.trim())} />
      <Button title="Descartar sesión" kind="ghost" onPress={onDiscard} />
    </Sheet>
  );
}
