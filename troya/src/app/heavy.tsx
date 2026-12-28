import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { exerciseMap } from '../db/exercises';
import { applyHeavy, previewHeavy, revertHeavy, type HeavyChange } from '../db/heavy';
import { getTemplate } from '../db/plan';
import { shortDate } from '../domain/dates';
import { num, plural } from '../domain/format';
import { plannedVolume, sameSets } from '../domain/heavy';
import { isWorking } from '../domain/stats';
import { MUSCLE_LABEL, TRACKED_MUSCLES, type PlanSet } from '../domain/types';
import { volumeRules } from '../domain/volume';
import { DeloadCard } from '../features/Deload';
import { useUndo } from '../features/Undo';
import { planText } from '../domain/planText';
import { useData, useQuery, useUnits } from '../hooks/data';
import { IconCheck, IconDown, IconFlame, IconNext, IconUp } from '../ui/icons';
import { Button, Card, Group, IconTile, Loading, Note, Screen, Section, Segmented, Stepper, T, useDialog } from '../ui/kit';
import { C, G, S } from '../ui/theme';

const RULES = [
  'Una serie principal cerca del fallo técnico y, como mucho, una back-off más ligera.',
  'Se progresa sumando repeticiones y, al llegar al tope del rango, peso.',
  'El fallo es opcional y solo en aislamientos. El hack squat conserva sus 2 repeticiones en reserva.',
  'Los pesos de tus series principales no cambian.',
];
const MICRO = [{ id: '0', label: 'No tengo' }, { id: '0.5', label: '0,5 kg' }, { id: '1', label: '1 kg' }, { id: '1.25', label: '1,25 kg' }] as const;
export default function HeavyScreen() {
  const { db, today, bump, settings: { heavy }, setSetting, reloadSettings } = useData(), u = useUnits(), { toast } = useDialog(), { offer } = useUndo(), [busy, setBusy] = useState(false), [open, setOpen] = useState<string | null>(null);
  const { data } = useQuery(async (d) => ({ p: await previewHeavy(d), exs: await exerciseMap(d), days: await getTemplate(d) }));
  if (!data) return <Loading />;
  const { p, exs, days } = data, run = async (f: () => Promise<unknown>, text: string) => { setBusy(true); try { await f(); await reloadSettings(); bump(); offer(text); } catch { toast('No se ha podido cambiar el plan. Todo sigue como estaba.'); } finally { setBusy(false); } };
  // Volumen de la semana tipo; si no hay ninguna, el de todas las rutinas.
  const ids = days.map((x) => x.routineId).filter((x): x is string => !!x), week = ids.length ? ids.flatMap((id) => p.routines.filter((r) => r.routine.id === id)) : p.routines;
  const vol = (k: 'before' | 'after') => plannedVolume(week.map((r) => r.changes.map((c) => ({ id: c.id, exerciseId: c.exercise.id, sets: c[k] }))), exs), a = vol('before'), b = vol('after');
  const sets = (k: 'before' | 'after') => week.flatMap((r) => r.changes).reduce((n, c) => n + c[k].filter((s) => isWorking(s.kind)).length, 0), [lo, hi] = volumeRules(true).week, pending = p.changed > 0;
  const loose = heavy.on && pending;
  return (
    <Screen title="Plan Heavy" footer={pending ? <Button icon={IconFlame} loading={busy} title={heavy.on ? `Ajustar ${plural(p.changed, 'ejercicio')}` : 'Activar plan Heavy'} onPress={() => run(() => applyHeavy(db, today), heavy.on ? 'Rutina ajustada' : 'Plan Heavy activado')} /> : undefined}>
      <Card tone={heavy.on ? 'ember' : undefined} style={{ gap: S.md, padding: 20, borderRadius: 28, ...(heavy.on ? null : { backgroundImage: G.hero }) }}>
        <IconTile icon={IconFlame} size={48} />
        <T v="title">{heavy.on ? 'Activo' : 'Menos series, más intensas'}</T>
        {heavy.on ? <T c={C.muted}>Desde el {shortDate(heavy.since ?? today, today)}.{loose ? ` ${plural(p.changed, 'ejercicio no sigue', 'ejercicios no siguen')} el plan: puedes ajustarlos abajo o dejarlos así.` : ' Toda tu rutina lo sigue.'}</T> : <T c={C.muted}>Es una propuesta para tu rutina actual. Nada cambia hasta que la actives, y puedes volver atrás cuando quieras.</T>}
        <View style={{ gap: S.sm }}>{RULES.map((r) => <View key={r} style={{ flexDirection: 'row', gap: S.md }}><View style={{ paddingTop: 3 }}><IconCheck size={16} color={C.ember} strokeWidth={2.6} /></View><T v="label" c={C.text} style={{ flex: 1, lineHeight: 20 }}>{r}</T></View>)}</View>
      </Card>

      <Section title={pending ? 'Qué cambia en tu semana' : 'Tu semana'}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm }}>{pending && <><T v="figure" c={C.muted}>{sets('before')}</T><IconNext size={18} color={C.faint} /></>}<T v="hero">{sets('after')}</T><T v="label">series de trabajo por semana</T></View>
        <Card style={{ gap: S.sm }}>
          <View style={{ flexDirection: 'row' }}><T v="small" style={{ flex: 1 }}>Series por músculo</T>{pending && <T v="small" style={{ width: 56, textAlign: 'right' }}>Antes</T>}<T v="small" style={{ width: 64, textAlign: 'right' }}>{pending ? 'Heavy' : 'Series'}</T></View>
          {TRACKED_MUSCLES.map((m) => { const after = b.get(m) ?? 0; return <View key={m} style={{ flexDirection: 'row', alignItems: 'baseline' }}><T v="label" c={C.text} style={{ flex: 1 }}>{MUSCLE_LABEL[m]}</T>{pending && <T v="label" style={{ width: 56, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{num(a.get(m) ?? 0, 1)}</T>}<T v="strong" c={after < lo ? C.rose : C.text} style={{ width: 64, textAlign: 'right', fontVariant: ['tabular-nums'] }}>{num(after, 1)}</T></View>; })}
        </Card>
        <T v="small">Referencia con esta intensidad: de {lo} a {hi} series útiles por músculo y semana. Las de ayuda valen media.{TRACKED_MUSCLES.some((m) => (b.get(m) ?? 0) < lo) ? ' En rojizo, los que se quedarían cortos: añade una serie si son prioritarios para ti.' : ''}</T>
      </Section>

      {pending && (
        <Section title="Ejercicio a ejercicio"><Group>
          {p.routines.filter((r) => r.changes.some((c) => !sameSets(c.before, c.after))).map((r, i) => { const on = open === r.routine.id, n = (k: 'before' | 'after') => r.changes.reduce((a, c) => a + c[k].filter((s) => isWorking(s.kind)).length, 0), I = on ? IconUp : IconDown; return (
            <View key={r.routine.id} style={{ borderTopWidth: i ? 1 : 0, borderColor: C.lineSoft }}>
              <Pressable onPress={() => setOpen(on ? null : r.routine.id)} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={`${r.routine.name}: de ${n('before')} a ${n('after')} series`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 60, paddingHorizontal: S.lg, paddingVertical: S.sm, backgroundColor: pressed ? C.raised : 'transparent' })}>
                <View style={{ flex: 1 }}><T v="strong">{r.routine.name}</T><T v="small">De {n('before')} a {n('after')} series</T></View><I size={18} color={C.muted} />
              </Pressable>
              {on && r.changes.map((c) => <Change key={c.id} c={c} kg={u.kg} />)}
            </View>); })}
        </Group></Section>
      )}

      <Section title="Microcarga">
        <T v="small">Salto total más pequeño que puedes añadir a una barra o máquina. Con pesos bajos, subir 2,5 kg de golpe es demasiado: las propuestas usarán estos discos.</T>
        <Segmented value={String(heavy.microKg)} onChange={(v) => setSetting('heavy', { ...heavy, microKg: Number(v) })} options={[...MICRO]} />
      </Section>
      <Section title="Descarga">
        <DeloadCard always />
        <Stepper label="Avisar tras estas semanas seguidas" value={heavy.deloadWeeks} step={1} min={4} max={12} format={(n) => String(n)} onChange={(n) => setSetting('heavy', { ...heavy, deloadWeeks: n })} />
      </Section>
      {heavy.on && <Section title="Volver atrás"><T v="small">Recupera las series que tenías, con los pesos a los que hayas llegado.</T><Button kind="secondary" title="Volver a mi plan anterior" loading={busy} onPress={() => run(() => revertHeavy(db), 'Plan anterior recuperado')} /></Section>}
      <Note>El plan se apoya en cómo registres el RIR. Si dudas entre dos números, anota el más alto.</Note>
    </Screen>
  );
}
const text = (sets: PlanSet[], kg: (n: number) => string) => planText(sets.filter((s) => isWorking(s.kind)), kg).replace(/ · peso por ajustar/g, '');
const Change = ({ c, kg }: { c: HeavyChange; kg: (n: number) => string }) => {
  const same = sameSets(c.before, c.after);
  return (
    <View style={{ padding: S.md, paddingHorizontal: S.lg, gap: 4, borderTopWidth: 1, borderColor: C.lineSoft }}>
      <T v="strong">{c.exercise.name}</T>
      {same ? <T v="small">Sin cambios</T> : <View style={{ flexDirection: 'row', gap: S.md }}><View style={{ flex: 1 }}><T v="small">Ahora</T><T v="small">{text(c.before, kg)}</T></View><View style={{ flex: 1.15 }}><T v="small" c={C.emberText}>Heavy</T><T v="small" c={C.text}>{text(c.after, kg)}</T></View></View>}
    </View>
  );
};
