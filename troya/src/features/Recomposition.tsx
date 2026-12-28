import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { saveGoal } from '../db/body';
import type { CoachData } from '../domain/coach';
import { recompOf } from '../domain/coach';
import { shortDate } from '../domain/dates';
import { num, signed } from '../domain/format';
import { goalProgress } from '../domain/goals';
import { level, suggestedWaist, waistToHeight, type RecompState } from '../domain/recomp';
import { movingAverage } from '../domain/stats';
import type { Goal, Measurement } from '../domain/types';
import { useData, useUnits } from '../hooks/data';
import { MiniTrend } from '../ui/charts';
import { IconAlert, IconCheck, IconInfo } from '../ui/icons';
import { Bar, Button, Card, T } from '../ui/kit';
import { C, S } from '../ui/theme';

const TONE: Record<RecompState, 'good' | 'warn' | 'info'> = { no_data: 'info', on_track: 'good', recomp: 'good', too_fast: 'warn', losing_strength: 'warn', gaining: 'warn', stalled: 'info' };
export const goalOf = (goals: Goal[], metric: Goal['metric']) => goals.find((g) => g.metric === metric && g.status === 'active') ?? goals.find((g) => g.metric === metric && g.status === 'pending') ?? null;

/** Lectura conjunta de peso, cintura y fuerza. `compact` deja solo las cifras y la meta. */
export function Recomposition({ d, compact = false }: { d: CoachData; compact?: boolean }) {
  const { db, bump, settings: { profile } } = useData(), u = useUnits(), r = recompOf(d), tone = TONE[r.state], I = tone === 'good' ? IconCheck : tone === 'warn' ? IconAlert : IconInfo, color = tone === 'good' ? C.patina : tone === 'warn' ? C.terracotta : C.muted;
  const waistGoal = goalOf(d.goals, 'cintura'), waist = level(d.waists, 'cintura', d.today), aim = suggestedWaist(profile.heightCm);
  return (
    <View style={{ gap: S.lg }}>
      <View style={{ flexDirection: 'row', gap: S.md }}>
        <View style={{ paddingTop: 2 }}><I size={20} color={color} strokeWidth={2.4} /></View>
        <View style={{ flex: 1, gap: 2 }}><T v="strong">{r.title}</T><T v="small">{r.body}</T>{r.evidence && !compact ? <T v="small" c={C.text}>{r.evidence}</T> : null}</View>
      </View>
      <Metric name="Peso" metric="peso" ms={d.weights} goal={goalOf(d.goals, 'peso')} d={d} compact={compact} to={u.toW} unit={u.w} sub="Media de 7 días" />
      <Metric name="Cintura" metric="cintura" ms={d.waists} goal={waistGoal} d={d} compact={compact} to={u.toL} unit={u.l} sub="Media de las dos últimas" />
      {!compact && waist && <T v="small">Cintura entre altura: {waistToHeight(waist.value, profile.heightCm).toFixed(2).replace('.', ',')}. Por debajo de 0,50 se asocia a menor riesgo cardiometabólico; es orientativo.</T>}
      {!waistGoal && waist && waist.value > aim && <Button small kind="secondary" title={`Fijar meta de cintura: ${u.cm(aim, 0)}`} onPress={async () => { await saveGoal(db, { title: `Cintura en ${num(aim, 0)} cm`, metric: 'cintura', startValue: d.waists[0].value, targetValue: aim, note: 'La mitad de tu altura.' }); bump(); }} />}
    </View>
  );
}
function Metric({ name, metric, ms, goal, d, compact, to, unit, sub }: { name: string; metric: 'peso' | 'cintura'; ms: Measurement[]; goal: Goal | null; d: CoachData; compact: boolean; to: (n: number) => number; unit: string; sub: string }) {
  // En grande, lo último que has registrado; la media, que es la que decide el ritmo y la meta, va al lado.
  const l = level(ms, metric, d.today), last = ms[ms.length - 1], avg = l && Math.abs(l.value - last.value) >= 0.05 ? `${sub}: ${num(to(l.value), 1)}` : null, p = goal && goalProgress(goal, ms, d.today, metric === 'peso' ? d.rate : undefined), pts = ms.slice(-60).map((m) => ({ date: m.date, value: to(m.value) }));
  const trend = l?.perWeek == null ? (metric === 'peso' ? 'Faltan pesajes para ver el ritmo' : 'Mídela una vez por semana') : Math.abs(l.perWeek) < 0.05 ? 'Estable' : `${signed(to(l.perWeek), 2)} ${unit} por semana`;
  const left = !p ? null : p.reached ? 'Meta alcanzada. Confírmala en Objetivos' : p.almost ? 'La rozas: confírmalo con otra medición' : `Quedan ${num(to(p.left), 1)} ${unit} hasta ${num(to(goal!.targetValue), 1)}${p.etaDate ? ` · a tu ritmo, el ${shortDate(p.etaDate, d.today)}` : p.planWeeks ? ` · ${p.planWeeks[0]}–${p.planWeeks[1]} semanas al ritmo previsto` : ''}`;
  const body = (
    <View style={{ gap: S.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: S.md }}>
        <View style={{ flex: compact ? 1 : undefined, minWidth: 118 }}>
          <T v="label">{name}</T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}><T v="hero" style={{ fontVariant: ['tabular-nums'] }}>{last ? num(to(last.value), 1) : '—'}</T><T v="label">{unit}</T></View>
        </View>
        {compact ? <View style={{ flex: 1.3, alignItems: 'flex-end', paddingBottom: 4 }}><T v="label" c={l?.perWeek != null ? C.text : C.muted} style={{ textAlign: 'right' }}>{trend}</T>{avg && <T v="small" style={{ textAlign: 'right' }}>{avg}</T>}</View> : <View style={{ flex: 1 }}><MiniTrend data={pts} smooth={metric === 'peso' && pts.length > 2 ? movingAverage(pts) : undefined} target={goal ? to(goal.targetValue) : undefined} color={metric === 'peso' ? C.chartA : C.chartB} label={`Tendencia de ${name.toLowerCase()}: ${trend}`} /></View>}
      </View>
      {!compact && <T v="label" c={C.text}>{trend}{avg ? <T v="small"> · {avg.toLowerCase()}</T> : null}</T>}
      {p && <><Bar ratio={p.ratio} color={p.reached ? C.patina : C.bronze} /><T v="small">{num(p.ratio * 100, 0)} % · {left}</T></>}
    </View>
  );
  const open = () => router.push(l ? '/objetivos' : `/registrar?m=${metric}`);
  return <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`${name}: ${l ? `${num(to(last.value), 1)} ${unit}` : 'sin registros'}. ${trend}${left ? `. ${left}` : ''}`}>{compact ? body : <Card>{body}</Card>}</Pressable>;
}
