import { useState } from 'react';
import { Image, View } from 'react-native';
import { achieveGoal, activateGoal, allMetrics, deleteGoal, listGoals, saveGoal } from '../db/body';
import { uid } from '../db/types';
import { shortDate } from '../domain/dates';
import { num } from '../domain/format';
import { goalProgress } from '../domain/goals';
import { BODY_METRICS, type BodyMetric, type Goal } from '../domain/types';
import { pickImage } from '../features/Photos';
import { useUndo } from '../features/Undo';
import { useData, useQuery, useUnits } from '../hooks/data';
import { photoUri, removePhoto, storePhoto } from '../services/files';
import { BodyMap } from '../ui/BodyMap';
import { IconPlus } from '../ui/icons';
import { Bar, Button, Card, Chip, Field, NumField, Screen, Section, Sheet, T, useDialog, Wrap } from '../ui/kit';
import { C, R, S } from '../ui/theme';

const TRAITS = ['Hombros redondeados', 'Espalda en V', 'Pecho desarrollado', 'Brazos definidos', 'Abdomen marcado', 'Piernas proporcionadas', 'Cintura más estrecha'];
export default function Goals() {
  const { db, today, settings, setSetting, bump } = useData(), u = useUnits(), { confirm, toast } = useDialog(), { data } = useQuery(async (d) => ({ goals: await listGoals(d), ms: (await allMetrics(d)).reverse() })), [ed, setEd] = useState<Partial<Goal> | null>(null);
  const f = (m: BodyMetric, v: number) => (m === 'peso' ? u.kg(v, 1) : u.cm(v));
  const { offer } = useUndo(), act = async (p: Promise<unknown>, text?: string) => { await p; bump(); if (text) offer(text); };
  return (
    <Screen title="Objetivos" right={<Button small kind="ghost" icon={IconPlus} title="Añadir" onPress={() => setEd({ metric: 'peso' })} />}>
      <View style={{ gap: S.md }}>
        {data?.goals.map((g) => {
          const ms = data.ms.filter((x) => x.metric === g.metric), p = goalProgress(g, ms, today, g.metric === 'peso' ? settings.lossRate : undefined), on = g.status === 'active', track = on || (g.metric === 'cintura' && g.status === 'pending');
          return (
            <Card key={g.id} tone={on ? 'ember' : undefined} style={{ gap: S.md }}>
              <View><T v="small" c={on ? C.emberText : C.muted}>{on ? 'Objetivo actual' : track ? 'En paralelo' : g.status === 'achieved' ? `Conseguido el ${shortDate(g.achievedAt!)}` : 'Más adelante'}</T><T v="heading">{g.title}</T><T v="small">{f(g.metric, g.startValue)} → {f(g.metric, g.targetValue)}</T></View>
              {track && <><Bar ratio={p.ratio} color={p.reached ? C.mint : C.ember} /><T v="label">{num(p.ratio * 100, 0)} % · {p.reached ? 'alcanzado' : p.almost ? 'lo rozas: confírmalo con otra medición' : `quedan ${f(g.metric, p.left)}`}{p.left > 0 && p.etaDate ? ` · a tu ritmo actual, hacia el ${shortDate(p.etaDate)}` : p.left > 0 && p.planWeeks ? ` · entre ${p.planWeeks[0]} y ${p.planWeeks[1]} semanas al ritmo previsto` : ''}</T></>}
              {g.note ? <T v="small">{g.note}</T> : null}
              <Wrap>
                {track && p.reached && <Chip on label={on ? 'Confirmar y pasar al siguiente' : 'Confirmar objetivo'} onPress={() => act(achieveGoal(db, g.id, today), 'Objetivo cumplido')} />}
                {!on && <Chip label="Activar" onPress={() => act(activateGoal(db, g.id), 'Objetivo activado')} />}
                <Chip label="Editar" onPress={() => setEd(g)} />
                {!on && <Chip label="Eliminar" onPress={async () => { if (await confirm({ title: `Eliminar «${g.title}»`, ok: 'Eliminar objetivo', danger: true })) await act(deleteGoal(db, g.id), 'Objetivo eliminado'); }} />}
              </Wrap>
            </Card>);
        })}
      </View>
      <Section title="Referencia estética">
        <T c={C.muted}>Un físico atlético y proporcionado, en la línea del Aquiles de «Troya», sin volumen extremo.</T>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          {settings.referencePhoto ? <Image source={{ uri: photoUri(settings.referencePhoto) }} accessibilityLabel="Tu imagen de referencia" resizeMode="cover" style={{ width: 132, height: 210, borderRadius: R.md, backgroundColor: C.surface }} />
            : <BodyMap side="front" height={230} levels={{ hombro: 1, pecho: 0.8, abdomen: 0.8, oblicuo: 0.5, biceps: 0.6, triceps: 0.5, cuadriceps: 0.6, trapecio: 0.3 }} />}
          <View style={{ flex: 1, gap: 6 }}>{TRAITS.map((t) => <T key={t} v="label" c={C.text}>{t}</T>)}</View>
        </Card>
        <T v="small">Es una inspiración, no una promesa. La genética, la estructura ósea y las condiciones de un rodaje hacen que ningún plan pueda reproducir el cuerpo de un actor. Tu referencia real son tus propias fotos y marcas.</T>
        <Wrap>
          <Chip label={settings.referencePhoto ? 'Cambiar imagen' : 'Poner mi propia imagen'} onPress={async () => { try { const uri = await pickImage('library'); if (!uri || uri === 'denied') return; const old = settings.referencePhoto, name = await storePhoto(uri, `referencia-${uid()}`); await setSetting('referencePhoto', name); if (old) removePhoto(old); } catch { toast('No se ha podido guardar la imagen.'); } }} />
          {settings.referencePhoto && <Chip label="Quitar" onPress={async () => { const old = settings.referencePhoto!; await setSetting('referencePhoto', null); removePhoto(old); }} />}
        </Wrap>
      </Section>
      {ed && <GoalForm key={ed.id ?? 'n'} g={ed} last={(m) => { const x = data?.ms.filter((r) => r.metric === m); return x?.[x.length - 1]?.value ?? null; }} onClose={() => setEd(null)} onSave={async (g) => { await act(saveGoal(db, g)); setEd(null); }} />}
    </Screen>
  );
}
function GoalForm({ g, last, onClose, onSave }: { g: Partial<Goal>; last: (m: BodyMetric) => number | null; onClose: () => void; onSave: (g: { id?: string; title: string; metric: BodyMetric; startValue: number; targetValue: number; note: string }) => void }) {
  const u = useUnits(), [m, setM] = useState<BodyMetric>(g.metric ?? 'peso'), [title, setTitle] = useState(g.title ?? ''), [a, setA] = useState<number | null>(g.startValue ?? last(m)), [b, setB] = useState<number | null>(g.targetValue ?? null), [note, setNote] = useState(g.note ?? '');
  const kg = m === 'peso', to = kg ? u.toW : u.toL, from = kg ? u.fromW : u.fromL, unit = kg ? u.w : u.l, def = BODY_METRICS.find((x) => x.id === m)!;
  return (
    <Sheet open onClose={onClose} title={g.id ? 'Editar objetivo' : 'Nuevo objetivo'}>
      <Wrap>{BODY_METRICS.map((x) => <Chip key={x.id} label={x.label} on={m === x.id} onPress={() => { setM(x.id); setA(last(x.id)); setB(null); }} />)}</Wrap>
      <View style={{ flexDirection: 'row', gap: S.sm }}><NumField key={`a${m}`} style={{ flex: 1 }} label="Desde" suffix={unit} value={a == null ? null : to(a)} onChange={(v) => setA(v == null ? null : from(v))} /><NumField key={`b${m}`} style={{ flex: 1 }} label="Hasta" suffix={unit} value={b == null ? null : to(b)} onChange={(v) => setB(v == null ? null : from(v))} /></View>
      <Field label="Nombre" value={title} onChangeText={setTitle} placeholder={b == null ? def.label : `${def.label}: ${num(to(b), 1)} ${unit}`} maxLength={60} /><Field label="Nota (opcional)" value={note} onChangeText={setNote} multiline maxLength={200} />
      <Button title="Guardar objetivo" disabled={a == null || b == null || a === b || b < def.min || b > def.max} onPress={() => onSave({ id: g.id, metric: m, title: title.trim() || `${def.label}: ${num(to(b!), 1)} ${unit}`, startValue: a!, targetValue: b!, note: note.trim() })} />
    </Sheet>
  );
}
