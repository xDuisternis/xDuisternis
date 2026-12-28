import { router } from 'expo-router';
import { View } from 'react-native';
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
import { Bar, Button, T, Tile, useCount } from '../ui/kit';
import { C, S } from '../ui/theme';
import { InsightCard } from './Insight';

const TONE: Record<RecompState, 'good' | 'warn' | 'info'> = { no_data: 'info', on_track: 'good', recomp: 'good', too_fast: 'warn', losing_strength: 'warn', gaining: 'warn', stalled: 'info' };
export const goalOf = (goals: Goal[], metric: Goal['metric']) => goals.find((g) => g.metric === metric && g.status === 'active') ?? goals.find((g) => g.metric === metric && g.status === 'pending') ?? null;

/** Lectura conjunta de peso, cintura y fuerza. `compact` deja solo las cifras y la meta. */
export function Recomposition({ d, compact = false }: { d: CoachData; compact?: boolean }) {
  const { db, bump, settings: { profile } } = useData(), u = useUnits(), r = recompOf(d), tone = TONE[r.state];
  const waistGoal = goalOf(d.goals, 'cintura'), waist = level(d.waists, 'cintura', d.today), aim = suggestedWaist(profile.heightCm);
  return (
    <View style={{ gap: S.md }}>
      <InsightCard tone={tone} title={r.title} body={r.body} evidence={compact ? undefined : r.evidence || undefined} onPress={compact ? () => router.push('/evolucion') : undefined} />
      <View style={compact ? { flexDirection: 'row', gap: S.md } : { gap: S.md }}>
        <Metric name="Peso" metric="peso" ms={d.weights} goal={goalOf(d.goals, 'peso')} d={d} compact={compact} to={u.toW} unit={u.w} sub="Media de 7 días" />
        <Metric name="Cintura" metric="cintura" ms={d.waists} goal={waistGoal} d={d} compact={compact} to={u.toL} unit={u.l} sub="Media de las dos últimas" />
      </View>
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
  const open = () => router.push(l ? '/objetivos' : `/registrar?m=${metric}`), color = metric === 'peso' ? C.chartA : C.chartB, n = useCount(last ? to(last.value) : 0);
  const chart = <MiniTrend data={pts} smooth={metric === 'peso' && pts.length > 2 ? movingAverage(pts) : undefined} target={goal ? to(goal.targetValue) : undefined} color={color} height={compact ? 48 : 84} label={`Tendencia de ${name.toLowerCase()}: ${trend}`} />;
  return (
    <Tile onPress={open} label={`${name}: ${l ? `${num(to(last.value), 1)} ${unit}` : 'sin registros'}. ${trend}${left ? `. ${left}` : ''}`} style={{ gap: S.sm, padding: compact ? 14 : S.lg, ...(compact ? { flex: 1, minWidth: 0 } : null) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} /><T v="label" style={{ flex: 1 }}>{name}</T>{!compact && <T v="label" c={l?.perWeek != null ? C.text : C.muted}>{trend}</T>}</View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}><T v={compact ? 'figure' : 'hero'} style={{ fontVariant: ['tabular-nums'] }}>{last ? num(n, 1) : '—'}</T><T v="label">{unit}</T></View>
      {pts.length > 1 ? chart : null}
      {compact ? <T v="small" c={l?.perWeek != null ? C.text : C.muted}>{trend}</T> : avg ? <T v="small">{avg}</T> : null}
      {p && <View style={{ gap: 6, marginTop: compact ? 'auto' : 0 }}><Bar ratio={p.ratio} color={p.reached ? C.mint : C.ember} height={compact ? 5 : 7} /><T v="small">{compact ? `${num(p.ratio * 100, 0)} % · ${p.reached ? 'meta alcanzada' : `faltan ${num(to(p.left), 1)} ${unit}`}` : `${num(p.ratio * 100, 0)} % · ${left}`}</T></View>}
    </Tile>
  );
}
