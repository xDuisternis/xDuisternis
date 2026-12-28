import { router } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { AppState, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ensureMachine, exerciseMap, listMachines } from '../db/exercises';
import { getRoutine } from '../db/routines';
import { lastUndo, undoLast, type UndoStep } from '../db/undo';
import { activeWorkout, addSet, addWarmups, addWorkoutExercise, adviceFor, bestsBefore, deleteSet, discardWorkout, exerciseHistory, finishWorkout, getWorkout, progressionContext, progressionHistory, removeWorkoutExercise, saveSet, saveWorkoutExercise, swapWorkoutExercise, type Workout, type WorkoutExercise, type WorkoutSet } from '../db/workouts';
import { relativeDay } from '../domain/dates';
import { duration, num, plural } from '../domain/format';
import { warmupRamp } from '../domain/heavy';
import type { GroupAdvice } from '../domain/progression';
import { liveRecords, RECORD_LABEL, setsToText, type Bests, type NewRecord } from '../domain/stats';
import { SET_KIND_LABEL, type Exercise, type Machine, type SessionLog, type SetKind } from '../domain/types';
import { ExerciseGuide, musclesText } from '../features/ExerciseGuide';
import { ExercisePicker } from '../features/ExercisePicker';
import { RestPanel, SetDock } from '../features/LiveDock';
import { exerciseLevels } from '../features/muscles';
import { PlatesSheet, PlatesStrip } from '../features/Plates';
import { RecordBurst } from '../features/RecordBurst';
import { SetEditor, rirText, useTight } from '../features/SetEditor';
import { SetRow, setStateOf } from '../features/SetRow';
import { saveAutoCopy } from '../services/files';
import { useData, useUnits } from '../hooks/data';
import { rest } from '../services/restTimer';
import { MuscleThumb } from '../ui/BodyMap';
import { success, tap } from '../ui/haptics';
import { IconAlert, IconBack, IconBarbell, IconCheck, IconDown, IconFeather, IconInfo, IconMore, IconNext, IconNote, IconPlus, IconRamp, IconSwap, IconTrash, IconUndo, IconUp } from '../ui/icons';
import { box, Button, Chip, Field, Group, IconBtn, Loading, Note, Row, Segmented, Sheet, Stepper, T, useDialog, Wrap } from '../ui/kit';
import { C, G, glow, heat, S } from '../ui/theme';

interface Ctx { last: SessionLog | null; advice: GroupAdvice[]; machines: Machine[]; bests: Bests }
type SheetId = 'info' | 'plates' | 'machine' | 'note' | 'pain' | 'rest' | 'more' | 'kind' | 'finish' | null;
const PAIN = ['Ninguna', 'Leve', 'Moderada', 'Fuerte'];
const keyOf = (e: WorkoutExercise) => `${e.id}|${e.exerciseId}|${e.machineId}`;

/** Repeticiones propuestas como punto de partida; no se guardan hasta completar la serie. */
function withGoals(e: WorkoutExercise, c: Ctx, deload: boolean): WorkoutExercise {
  const seen = new Map<SetKind, number>(), past = c.last?.sets.filter((s) => s.kind !== 'warmup') ?? []; let k = -1;
  return { ...e, sets: e.sets.map((s) => {
    const n = seen.get(s.kind) ?? 0; seen.set(s.kind, n + 1); if (s.kind !== 'warmup') k++;
    if (s.completed || s.reps != null || s.kind === 'warmup') return s;
    const a = deload ? undefined : c.advice.find((x) => x.kind === s.kind);
    // Si se propone subir y se sigue con el peso de siempre, la meta es el tope del rango, no las repeticiones del peso nuevo.
    const goal = !a ? null : a.action === 'increase' && s.weight !== a.to ? s.repMax : a.repGoals[n];
    return { ...s, reps: goal ?? (deload ? null : past[k]?.reps) ?? s.repMin };
  }) };
}
const useKeyboard = () => {
  const [open, setOpen] = useState(false);
  useEffect(() => { const a = Keyboard.addListener('keyboardDidShow', () => setOpen(true)), b = Keyboard.addListener('keyboardDidHide', () => setOpen(false)); return () => { a.remove(); b.remove(); }; }, []);
  return open;
};

export default function LiveScreen() {
  // La pantalla no se apaga mientras se entrena.
  useEffect(() => { void activateKeepAwakeAsync('sesion').catch(() => undefined); return () => { void deactivateKeepAwake('sesion').catch(() => undefined); }; }, []);
  const { db, today, settings, bump } = useData(), u = useUnits(), { confirm, toast } = useDialog(), inset = useSafeAreaInsets(), typing = useKeyboard();
  const [w, render] = useState<Workout | null>(null), [exs, setExs] = useState<Map<string, Exercise>>(new Map());
  const [idx, setIdx] = useState(0), [openSet, setOpenSet] = useState<string | null>(null), [, drawCtx] = useState(0), [why, setWhy] = useState(false), [undo, setUndo] = useState<UndoStep | null>(null);
  const [sheet, setSheet] = useState<SheetId>(null), [picker, setPicker] = useState<'add' | 'swap' | null>(null), [kindOf, setKindOf] = useState<string | null>(null);
  const [burst, setBurst] = useState<{ id: string; title: string; detail: string } | null>(null), fresh = useRef<string | null>(null), { width } = useWindowDimensions(), still = useReducedMotion(), slide = useSharedValue(0), slid = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.abs(slide.value)) * 0.85, transform: [{ translateX: slide.value * 46 }] }));
  const tight = useTight(), [now, setNow] = useState(Date.now()), scroll = useRef<ComponentRef<typeof ScrollView>>(null), leaving = useRef(false), at = useRef({ list: 0, rows: new Map<string, number>() });

  // Las pulsaciones pueden llegar antes de que la pantalla se redibuje: todo cambio parte de `live`, nunca del último dibujo.
  const live = useRef<Workout | null>(null), linked = useRef<{ id: string; next: string[] } | null>(null), ctxs = useRef(new Map<string, Ctx>());
  /** Serie ya hecha que se está corrigiendo: cómo estaba y si ha cambiado. Se guarda de una vez para poder deshacerla entera. */
  const fixing = useRef<{ before: WorkoutSet; dirty: boolean } | null>(null);
  const setW = useCallback((f: Workout | null | ((c: Workout | null) => Workout | null)) => { live.current = typeof f === 'function' ? f(live.current) : f; render(live.current); }, []);
  const findSet = (id: string) => { const e = live.current?.exercises.find((x) => x.sets.some((y) => y.id === id)); return e ? { e, s: e.sets.find((y) => y.id === id)! } : null; };
  const refreshUndo = useCallback(async () => { const s = await lastUndo(db), from = live.current?.startedAt; setUndo(s && from && s.createdAt >= from ? s : null); }, [db]);

  const load = useCallback(async (first = false) => {
    const a = await activeWorkout(db), full = a && (await getWorkout(db, a.id));
    if (!full) { if (!leaving.current) router.replace('/entrenar'); return null; }
    setExs(await exerciseMap(db));
    setW({ ...full, exercises: full.exercises.map((e) => { const c = ctxs.current.get(keyOf(e)); return c ? withGoals(e, c, full.deload) : e; }) });
    if (first) setIdx(Math.max(0, full.exercises.findIndex((e) => e.sets.some((s) => !s.completed))));
    await refreshUndo();
    return full;
  }, [db, setW, refreshUndo]);
  useEffect(() => { void load(true); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);

  const i = w ? Math.min(idx, Math.max(0, w.exercises.length - 1)) : 0, we = w?.exercises[i] ?? null, ex = we ? exs.get(we.exerciseId) ?? null : null;
  const key = we ? keyOf(we) : '', ctx = ctxs.current.get(key) ?? null;
  // Contexto del ejercicio: última sesión en ESTE hueco y equipo, propuesta del motor, marcas a batir y equipos conocidos.
  useEffect(() => {
    if (!we || !w) return;
    let on = true;
    void (async () => {
      const slot = we.routineExerciseId, own = { limit: 1, before: w.id };
      const [last] = slot ? await progressionHistory(db, { id: slot, exerciseId: we.exerciseId, machineId: we.machineId }, w.id) : await exerciseHistory(db, we.exerciseId, we.machineId, own);
      const re = w.routineId && !w.deload ? (await getRoutine(db, w.routineId))?.exercises.find((x) => x.id === slot) : null;
      const advice = re ? await adviceFor(db, { ...re, machineId: we.machineId }, today, await progressionContext(db, today)) : [];
      const c: Ctx = { last: last ?? null, advice, machines: await listMachines(db, we.exerciseId), bests: await bestsBefore(db, we.exerciseId, we.machineId, w.id) };
      if (!on) return;
      ctxs.current.set(key, c);
      setW((cur) => cur && { ...cur, exercises: cur.exercises.map((e) => (e.id === we.id ? withGoals(e, c, cur.deload) : e)) });
      drawCtx((n) => n + 1);
    })();
    return () => { on = false; };
  }, [key, we?.sets.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const fail = () => toast('No se ha podido guardar. Inténtalo de nuevo.', { top: true });
  const patchEx = (p: Partial<WorkoutExercise>) => {
    const cur = live.current?.exercises.find((e) => e.id === we?.id);
    if (!cur) return;
    setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === cur.id ? { ...e, ...p } : e)) });
    void saveWorkoutExercise(db, { ...cur, ...p }).catch(fail);
  };
  const patchSet = (id: string, p: Partial<WorkoutSet>, label?: string) => {
    const f = findSet(id);
    if (!f) return;
    if (f.s.completed && !label) { // corrección: se guarda al cerrar la serie
      if (fixing.current?.before.id !== id) fixing.current = { before: f.s, dirty: false };
      fixing.current.dirty = true;
      setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === f.e.id ? { ...e, sets: e.sets.map((x) => (x.id === id ? { ...x, ...p } : x)) } : e)) });
      return;
    }
    // Al cambiar el peso de una serie, las siguientes del mismo tipo que tenían el mismo la siguen. Se fijan al empezar a editar, no en cada tecla.
    const follow = 'weight' in p && p.weight !== f.s.weight;
    if (follow && linked.current?.id !== id) { const k0 = f.e.sets.indexOf(f.s); linked.current = { id, next: f.e.sets.filter((x, k) => k > k0 && !x.completed && x.kind === f.s.kind && x.weight === f.s.weight).map((x) => x.id) }; }
    const sets = f.e.sets.map((x) => (x.id === id ? { ...x, ...p } : follow && !x.completed && linked.current!.next.includes(x.id) ? { ...x, weight: p.weight! } : x));
    setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === f.e.id ? { ...e, sets } : e)) });
    // Las repeticiones propuestas de las series siguientes no se guardan hasta completarlas.
    sets.forEach((x, k) => { if (x !== f.e.sets[k]) void saveSet(db, x.id === id ? x : { ...x, reps: null }, x.id === id ? label : undefined).then(label ? refreshUndo : undefined).catch(fail); });
  };
  /** Guarda la corrección pendiente. Si la serie ha quedado sin datos, vuelve a como estaba. */
  const closeFix = useCallback(async () => {
    const f = fixing.current; fixing.current = null; if (!f?.dirty) return;
    const cur = live.current?.exercises.flatMap((e) => e.sets).find((s) => s.id === f.before.id); if (!cur) return;
    if (!cur.reps) { setW((c) => c && { ...c, exercises: c.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => (s.id === cur.id ? f.before : s)) })) }); return; }
    await saveSet(db, cur, 'Serie corregida').then(refreshUndo).catch(fail);
  }, [db, refreshUndo, setW]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') void closeFix(); }); return () => { sub.remove(); void closeFix(); }; }, [closeFix]);

  const working = useMemo(() => we?.sets.filter((s) => s.kind !== 'warmup') ?? [], [we]);
  const records = useMemo(() => (ctx && w && !w.deload ? liveRecords(ctx.bests, working.filter((s) => s.completed && s.id !== openSet).map((s) => ({ ...s, load: undefined }))) : new Map<string, NewRecord[]>()), [ctx, working, openSet, w]);
  const active = we?.sets.find((s) => s.id === openSet) ?? we?.sets.find((s) => !s.completed) ?? null, activeId = active?.id;
  // La serie en curso queda siempre a la vista, justo bajo el nombre del ejercicio.
  useEffect(() => {
    if (!activeId) return;
    const t = setTimeout(() => { const y = at.current.rows.get(activeId), first = we?.sets[0]?.id === activeId; if (y != null) scroll.current?.scrollTo({ y: first && !typing ? 0 : Math.max(0, at.current.list + y - S.sm), animated: true }); }, 80);
    return () => clearTimeout(t);
  }, [activeId, typing]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (id: string | null) => { void closeFix(); linked.current = null; setOpenSet(id); };
  const go = (n: number) => {
    if (!still && n !== i) { slide.value = n > i ? 1 : -1; slide.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }); }
    open(null); setIdx(n); setWhy(false); scroll.current?.scrollTo({ y: 0, animated: false });
  };
  // Una serie recién hecha que supera una marca se celebra una vez, sin tapar la siguiente.
  useEffect(() => {
    const id = fresh.current; if (!id || !records.has(id)) return;
    fresh.current = null; const r = records.get(id)![0], s = working.find((x) => x.id === id); success();
    setBurst({ id, title: '¡Récord!', detail: `${RECORD_LABEL[r.type]}${s?.weight != null ? `: ${u.kg(s.weight)} × ${s.reps}` : ''}` });
  }, [records]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!w) return <Loading />;
  const all = w.exercises.flatMap((e) => e.sets), done = all.filter((s) => s.completed).length;
  const minutes = w.startedAt ? Math.max(0, (now - new Date(w.startedAt).getTime()) / 60000) : 0;

  const complete = (id: string, rir?: number) => {
    const f = findSet(id);
    if (!we || !ex || !f) return;
    if (f.s.completed) { open(null); return; }
    linked.current = null;
    patchSet(id, { completed: true, completedAt: new Date().toISOString(), ...(rir != null ? { rir } : {}) }, 'Serie completada');
    fresh.current = id; setOpenSet(null);
    success();
    const left = findSet(id)!.e.sets.filter((x) => !x.completed), nextEx = w.exercises.slice(i + 1).find((e) => e.sets.some((x) => !x.completed)), n = left[0];
    // El drop set se encadena sin descanso y el rest-pause, con una pausa corta. Después de ellos sí se descansa.
    if (n?.kind === 'drop' || (!left.length && !nextEx)) rest.skip();
    else if (settings.timer.auto) {
      const name = left.length ? ex.name : exs.get(nextEx!.exerciseId)?.name ?? '';
      rest.start(n?.kind === 'rest_pause' ? 20 : f.s.kind === 'warmup' ? Math.min(60, we.restSeconds) : we.restSeconds, n ? `${name}${n.weight != null ? `: ${u.kg(n.weight)}` : ''}` : `Siguiente: ${name}`);
    }
  };
  const reopen = (id: string) => { fixing.current = null; patchSet(id, { completed: false, completedAt: null }, 'Serie desmarcada'); rest.skip(); setOpenSet(id); };
  const removeSet = async (id: string) => {
    fixing.current = null; open(null); setSheet(null);
    await deleteSet(db, id).catch(fail); await load();
    toast('Serie eliminada', { action: 'Deshacer', onPress: () => void undoIt(), top: true });
  };
  const undoIt = async () => {
    fixing.current = null;
    const step = await undoLast(db).catch(() => null); if (!step) return;
    if (step.label === 'Serie completada') rest.skip();
    setOpenSet(null); await load(); toast(`Deshecho: ${step.label.toLowerCase()}`, { top: true });
  };
  /** Usa hoy la carga propuesta en las series que faltan. La rutina solo cambia si se acepta al terminar. */
  const takeAdvice = (a: GroupAdvice) => {
    if (!we) return; let n = -1;
    const sets = live.current!.exercises.find((e) => e.id === we.id)!.sets.map((s) => { if (s.kind !== a.kind) return s; n++; return s.completed ? s : { ...s, weight: a.to, reps: a.repGoals[n] ?? s.repMin }; });
    setW((c) => c && { ...c, exercises: c.exercises.map((e) => (e.id === we.id ? { ...e, sets } : e)) });
    sets.forEach((s) => { if (s.kind === a.kind && !s.completed) void saveSet(db, { ...s, reps: null }).catch(fail); });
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
  const addOne = async (kind: SetKind) => { if (!we) return; const id = await addSet(db, we.id, kind); await load(); open(id); };
  const quit = async () => {
    if (done && !(await confirm({ title: 'Descartar la sesión', body: `Se quitarán ${plural(done, 'serie completada', 'series completadas')}. Si te equivocas, podrás deshacerlo.`, ok: 'Descartar sesión', danger: true, cancel: 'Seguir entrenando' }))) return;
    leaving.current = true; rest.skip(); await discardWorkout(db, w.id); bump(); router.replace('/entrenar');
    if (done) toast('Entrenamiento descartado', { action: 'Deshacer', onPress: async () => { await undoLast(db); bump(); router.push('/entrenamiento'); } });
  };
  const machine = ctx?.machines.find((m) => m.id === we?.machineId);
  const nextIdx = w.exercises.findIndex((e, k) => k > i && e.sets.some((s) => !s.completed)), anyLeft = w.exercises.findIndex((e) => e.sets.some((s) => !s.completed)), target = nextIdx >= 0 ? nextIdx : anyLeft;
  const top = working.find((s) => !s.completed), step = ex?.incrementKg ?? 2.5;
  const canRamp = !!top && !!ex?.compound && ex.loadMode !== 'bodyweight' && !working.some((s) => s.completed) && !we?.sets.some((s) => s.kind === 'warmup') && top.weight != null && warmupRamp(top.weight, step).length > 0;
  const offers = ctx?.advice.filter((a) => a.to != null && a.to !== a.from && a.action !== 'start' && working.some((s) => s.kind === a.kind && !s.completed && s.weight !== a.to)) ?? [];
  const reason = ctx?.advice.map((a) => a.reason).filter((r, k, xs) => xs.indexOf(r) === k).join(' ') ?? '';
  const barbell = ex?.equipment === 'barra' && ex.loadMode === 'total';
  const step1 = (d: number) => { const n = i + d; if (n >= 0 && n < w.exercises.length) { tap(); go(n); } };
  // Deslizar a los lados cambia de ejercicio; en vertical manda la lista.
  const swipe = Gesture.Pan().enabled(!typing).activeOffsetX([-28, 28]).failOffsetY([-14, 14]).onEnd((e) => { if (Math.abs(e.translationX) > 64 || Math.abs(e.velocityX) > 700) scheduleOnRN(step1, e.translationX < 0 ? 1 : -1); });
  const rowLabel = (s: WorkoutSet, n: string) => `Serie ${n}${s.completed ? ', completada' : ''}`;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior="padding" enabled={Platform.OS !== 'web'}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 360, backgroundImage: glow(w.deload ? 'ice' : 'ember', 0.2) }} />
      <View style={{ paddingTop: inset.top, borderBottomWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingRight: S.md, paddingLeft: S.xs }}>
          <IconBtn icon={IconDown} label="Minimizar entrenamiento" onPress={async () => { await closeFix(); bump(); if (router.canGoBack()) router.back(); else router.replace('/'); }} />
          <View style={{ flex: 1 }}><T v="strong" numberOfLines={1}>{w.title}</T><T v="small" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>{duration(minutes)} · {done} de {all.length} series</T></View>
          {undo && <IconBtn icon={IconUndo} label={`Deshacer: ${undo.label}`} color={C.emberText} onPress={undoIt} />}
          <Button small kind="secondary" title="Terminar" onPress={() => { open(null); setSheet('finish'); }} />
        </View>
        {w.exercises.length > 0 && !typing && (
          <View style={{ flexDirection: 'row', gap: 4, paddingHorizontal: S.lg }}>
            {w.exercises.map((e, k) => { const r = e.sets.length ? e.sets.filter((s) => s.completed).length / e.sets.length : 0; return (
              <Pressable key={e.id} onPress={() => go(k)} accessibilityRole="button" accessibilityLabel={`${exs.get(e.exerciseId)?.name}, ejercicio ${k + 1} de ${w.exercises.length}`} accessibilityState={{ selected: k === i }} style={{ flex: k === i ? 1.7 : 1, height: tight ? 20 : 26, justifyContent: 'center' }}>
                <View style={{ height: k === i ? 8 : 5, borderRadius: 5, backgroundColor: k === i ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.10)', overflow: 'hidden' }}><View style={{ width: `${r * 100}%`, height: 8, borderRadius: 5, backgroundColor: r === 1 ? C.mint : C.ember, backgroundImage: r === 1 ? G.mint : G.ember }} /></View>
              </Pressable>); })}
          </View>
        )}
        {we && ex && (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: S.lg, paddingRight: S.xs, paddingBottom: tight ? 2 : S.sm, gap: S.md }}>
            {!tight && width >= 350 && <Pressable accessible={false} onPress={() => setSheet('info')}><MuscleThumb levels={exerciseLevels(ex)} focus={ex.primary[0]} size={54} /></Pressable>}
            <Pressable onPress={() => setSheet('info')} accessibilityRole="button" accessibilityLabel={`${ex.name}. Ver técnica`} style={{ flex: 1, minHeight: 46, justifyContent: 'center' }}>
              <T v="title" style={{ fontSize: tight || ex.name.length > 22 ? 19 : 23, lineHeight: tight || ex.name.length > 22 ? 24 : 29 }} numberOfLines={2} maxFontSizeMultiplier={1.15}>{ex.name}</T>
              <View style={{ display: tight ? 'none' : 'flex', flexDirection: 'row', alignItems: 'center', gap: 5 }}><IconInfo size={13} color={C.emberText} /><T v="small" numberOfLines={1} style={{ flex: 1 }}>{[musclesText(ex), machine?.name, ex.variant].filter(Boolean).join(' · ')}</T></View>
            </Pressable>
            <View style={{ flexDirection: 'row' }}>
              <IconBtn icon={IconBack} label="Ejercicio anterior" color={i ? C.text : '#45455A'} onPress={() => i && go(i - 1)} />
              <IconBtn icon={IconNext} label="Ejercicio siguiente" color={i < w.exercises.length - 1 ? C.text : '#45455A'} onPress={() => i < w.exercises.length - 1 && go(i + 1)} />
            </View>
          </View>
        )}
      </View>

      <GestureDetector gesture={swipe} touchAction="pan-y">
      <Animated.View collapsable={false} style={[{ flex: 1 }, slid]}>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: S.lg, paddingTop: tight ? S.sm : S.md, paddingBottom: S.xl, gap: tight ? S.sm : S.md }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {!we || !ex ? <View style={{ paddingTop: S.xl, gap: S.lg }}><T c={C.muted}>Añade el primer ejercicio para empezar.</T><Button title="Añadir ejercicio" icon={IconPlus} onPress={() => setPicker('add')} /></View> : (
          <>
            {w.deload && <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: C.iceDim, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(130,211,255,0.2)', padding: S.md }}><IconFeather size={18} color={C.ice} /><T v="label" c={C.ice} style={{ flex: 1 }}>Semana de descarga: menos series, menos peso y lejos del fallo.</T></View>}
            <View style={{ gap: S.sm }}>
              <View style={[box, { flexDirection: 'row', borderRadius: 18 }]}>
                <View style={{ flex: 1, paddingHorizontal: tight ? 11 : 14, paddingVertical: tight ? 7 : 10 }}>
                  <T v="small" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.82}>{ctx?.last && width < 380 ? `Última: ${relativeDay(ctx.last.date, today)}` : `Última vez${ctx?.last ? `, ${relativeDay(ctx.last.date, today)}` : ''}`}</T>
                  <T v="strong" style={tight ? { fontSize: 13.5, lineHeight: 18 } : { lineHeight: 21 }}>{!ctx ? ' ' : ctx.last ? setsToText(ctx.last.sets.filter((s) => s.kind !== 'warmup'), (kg) => u.kg(kg)) : 'Sin registros en este equipo'}</T>
                </View>
                <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginVertical: 10 }} />
                <View style={{ flex: 1, paddingHorizontal: tight ? 11 : 14, paddingVertical: tight ? 7 : 10 }}>
                  <T v="small" c={w.deload ? C.ice : C.emberText}>Hoy</T>
                  <T v="strong" style={tight ? { fontSize: 13.5, lineHeight: 18 } : { lineHeight: 21 }}>{setsToText(working.map((s) => ({ kind: s.kind, weight: s.targetWeight ?? s.weight, reps: null, rir: null })), (kg) => u.kg(kg)).replace(/—( \/ —)*/g, (m) => { const n = m.split('/').length; return `${n} ${n === 1 ? 'serie' : 'series'}`; }).replace(/^— × /, 'Peso por ajustar × ').replace(/ · /g, '\n')}</T>
                </View>
              </View>
              {offers.map((a) => (
                <Pressable key={a.kind} onPress={() => { tap(); takeAdvice(a); }} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 50, borderRadius: 18, paddingHorizontal: 14, borderWidth: 1, borderColor: 'rgba(255,122,80,0.32)', backgroundColor: pressed ? C.raised : C.emberDim, backgroundImage: pressed ? undefined : 'linear-gradient(100deg, #45200F 0%, #1D141A 100%)' })}>
                  {a.to! > (a.from ?? 0) ? <IconUp size={20} color={C.emberText} /> : <IconDown size={20} color={C.emberText} />}<T v="strong" c={C.emberText} style={{ flex: 1 }}>Usar hoy {u.kg(a.to!)} × {a.repGoals[0]}</T>{a.kind !== 'normal' && <T v="small">{SET_KIND_LABEL[a.kind]}</T>}
                </Pressable>
              ))}
              {reason ? <Pressable onPress={() => setWhy(!why)} accessibilityRole="button" accessibilityLabel={why ? 'Mostrar menos' : 'Por qué se propone esto'}><T v="small" numberOfLines={why ? undefined : tight ? 1 : 2}>{reason}</T></Pressable> : null}
            </View>

            <View style={{ gap: 6 }} onLayout={(e) => { at.current.list = e.nativeEvent.layout.y; }}>
              {we.sets.map((s) => {
                const n = s.kind === 'warmup' ? 'C' : String(working.indexOf(s) + 1), rec = records.get(s.id), kind = s.kind !== 'normal' && s.kind !== 'warmup' ? SET_KIND_LABEL[s.kind] : '';
                return (
                  <View key={s.id} onLayout={(e) => { at.current.rows.set(s.id, e.nativeEvent.layout.y); }}>
                    {s.id === active?.id
                      ? <SetEditor s={s} n={n} total={working.length} mode={ex.loadMode} stepKg={ex.incrementKg} deload={w.deload} onChange={(p) => patchSet(s.id, p)} onKind={() => { setKindOf(s.id); setSheet('kind'); }} onReopen={() => reopen(s.id)} onDelete={() => void removeSet(s.id)}>{barbell && !tight && !typing ? <PlatesStrip weight={s.weight} onPress={() => setSheet('plates')} /> : null}</SetEditor>
                      : <SetRow n={n} label={rowLabel(s, n)} state={setStateOf(s, { record: !!rec, deload: w.deload })} onPress={() => open(s.id)} load={`${s.weight == null ? '—' : u.kg(s.weight)} × ${s.completed ? s.reps : s.repMin == null ? s.reps ?? '—' : `${s.repMin}–${s.repMax}`}`}
                          sub={rec ? (rec[0].type === 'reps' ? 'Más reps con ese peso' : RECORD_LABEL[rec[0].type]) : kind} detail={s.kind === 'warmup' ? 'Calentamiento' : s.completed ? (s.rir == null ? 'Sin RIR' : `RIR ${s.rir}`) : s.rirMin == null ? undefined : `RIR ${rirText(s)}`} />}
                  </View>
                );
              })}
            </View>
            {canRamp && <Button small kind="secondary" icon={IconRamp} title={`Aproximación: ${warmupRamp(top!.weight!, step).map((x) => num(u.toW(x.weight), 1)).join(' · ')} ${u.w}`} onPress={async () => { await addWarmups(db, we.id, top!.weight!, step).catch(fail); open(null); await load(); }} />}
            <View style={{ flexDirection: 'row', gap: S.sm }}><Button small kind="secondary" icon={IconPlus} title="Serie" style={{ flex: 1 }} onPress={() => addOne('normal')} /><Button small kind="secondary" icon={IconPlus} title="Calentamiento" style={{ flex: 1.4 }} onPress={() => addOne('warmup')} /></View>

            <Wrap>
              {barbell && <Chip icon={IconBarbell} label="Discos" onPress={() => setSheet('plates')} />}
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
          </>
        )}
      </ScrollView>
      </Animated.View>
      </GestureDetector>

      {we && ex && (typing
        ? <View style={{ paddingHorizontal: S.lg, paddingVertical: S.xs, backgroundColor: C.surface }}><Button small kind="secondary" title="Listo" onPress={() => Keyboard.dismiss()} /></View>
        : (
          <View style={{ paddingBottom: inset.bottom, backgroundColor: '#101017', borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.08)', boxShadow: '0 -14px 34px rgba(0,0,0,0.5)' }}>
            <RestPanel />
            <View style={{ paddingHorizontal: S.lg, paddingTop: 10, paddingBottom: S.sm }}>
              {active ? <SetDock s={active} n={active.kind === 'warmup' ? 'C' : String(working.indexOf(active) + 1)} mode={ex.loadMode} onRir={(rir) => patchSet(active.id, { rir })} onComplete={(rir) => complete(active.id, rir)} />
                : target >= 0 ? <Button title={`Siguiente: ${exs.get(w.exercises[target].exerciseId)?.name}`} icon={IconNext} onPress={() => go(target)} />
                  : <Button title="Terminar entrenamiento" icon={IconCheck} onPress={() => setSheet('finish')} />}
            </View>
          </View>
        ))}

      {burst && <RecordBurst key={burst.id} title={burst.title} detail={burst.detail} top={inset.top + 6} onDone={() => setBurst(null)} />}
      {we && ex && (
        <>
          <PlatesSheet open={sheet === 'plates'} onClose={() => setSheet(null)} weight={active?.weight ?? working[working.length - 1]?.weight ?? null} />
          <Sheet open={sheet === 'info'} onClose={() => setSheet(null)} title={ex.name}>{ex.variant ? <T v="small">{ex.variant}</T> : null}<ExerciseGuide e={ex} /></Sheet>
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
                await removeWorkoutExercise(db, we.id); await load(); go(Math.max(0, i - 1)); toast(`${ex.name} quitado`, { action: 'Deshacer', onPress: () => void undoIt(), top: true });
              }} />
              <Row icon={IconTrash} danger title="Descartar la sesión entera" chevron={false} onPress={() => { setSheet(null); void quit(); }} />
            </Group>
          </Sheet>
          <Sheet open={sheet === 'kind'} onClose={() => setSheet(null)} title="Tipo de serie">
            {(() => { const s = we.sets.find((x) => x.id === kindOf); return s && (
              <>
                <Wrap>{(Object.keys(SET_KIND_LABEL) as SetKind[]).map((k) => <Chip key={k} label={SET_KIND_LABEL[k]} on={s.kind === k} onPress={() => { patchSet(s.id, { kind: k }); setSheet(null); }} />)}</Wrap>
                <T v="small">El calentamiento no cuenta en el volumen ni en los récords.</T>
                <Button kind="danger" icon={IconTrash} title="Eliminar esta serie" onPress={() => void removeSet(s.id)} />
              </>); })()}
          </Sheet>
        </>
      )}
      <FinishSheet open={sheet === 'finish'} onClose={() => setSheet(null)} done={done} left={all.length - done} onDiscard={() => { setSheet(null); void quit(); }} onFinish={async (effort, notes) => {
        const id = w.id;
        try {
          await closeFix(); const r = await finishWorkout(db, id, { effort, notes });
          if (!r.saved) return toast('Completa al menos una serie antes de terminar.');
          leaving.current = true; rest.skip(); setSheet(null); bump(); if (settings.autoBackup) void saveAutoCopy(db).catch(() => undefined); router.replace(`/sesion/${id}?nueva=1`);
        } catch { toast('No se ha podido cerrar la sesión. Tus series siguen guardadas.'); }
      }} />
      <ExercisePicker open={!!picker} title={picker === 'swap' ? 'Cambiar por…' : 'Añadir ejercicio'} prefer={picker === 'swap' ? ex?.primary : undefined} onClose={() => setPicker(null)} onPick={async (e) => {
        const mode = picker; setPicker(null);
        open(null);
        if (mode === 'swap' && we) { const id = await swapWorkoutExercise(db, we.id, e), f = await load(); if (f) go(Math.max(0, f.exercises.findIndex((x) => x.id === id))); } else { await addWorkoutExercise(db, w.id, e); const f = await load(); if (f) go(f.exercises.length - 1); }
      }} />
    </KeyboardAvoidingView>
  );
}

function MachineSheet({ open, onClose, machines, value, onPick, onCreate }: { open: boolean; onClose: () => void; machines: Machine[]; value: string | null; onPick: (id: string | null) => void; onCreate: (name: string) => void }) {
  const [name, setName] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="¿En qué equipo?">
      <T v="small">Dos máquinas distintas no son comparables: cada una lleva su propio historial de pesos.</T>
      <Group><Row first title="Sin especificar" chevron={false} right={value == null ? <IconCheck size={18} color={C.emberText} /> : null} onPress={() => onPick(null)} />{machines.map((m) => <Row key={m.id} title={m.name} chevron={false} right={value === m.id ? <IconCheck size={18} color={C.emberText} /> : null} onPress={() => onPick(m.id)} />)}</Group>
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
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{Array.from({ length: 10 }, (_, k) => k + 1).map((n) => <Pressable key={n} onPress={() => setEffort(effort === n ? null : n)} accessibilityRole="radio" accessibilityLabel={`Esfuerzo ${n} de 10`} accessibilityState={{ checked: effort === n }} style={{ width: '18%', flexGrow: 1, height: 50, borderRadius: 15, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: effort === n ? C.ember : C.raised, backgroundImage: effort === n ? G.ember : undefined }}><T v="heading" c={effort === n ? C.onEmber : C.text}>{n}</T><View style={{ position: 'absolute', left: 14, right: 14, bottom: 4, height: 3, borderRadius: 2, backgroundColor: heat(n / 10) }} /></Pressable>)}</View>
      </View>
      <Field label="Observaciones" value={notes} onChangeText={setNotes} multiline maxLength={1000} placeholder="Sueño, energía, molestias…" />
      <Button title="Guardar entrenamiento" icon={IconCheck} disabled={done === 0} onPress={() => onFinish(effort, notes.trim())} />
      <Button title="Descartar sesión" kind="ghost" onPress={onDiscard} />
    </Sheet>
  );
}
