import { useMemo, useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import { scaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';
import Svg, { Circle, Line as SvgLine, Path, Text as SvgText } from 'react-native-svg';
import { diffDays, shortDate } from '../domain/dates';
import { num } from '../domain/format';
import { T } from './kit';
import { C, F, S } from './theme';

export interface Pt { date: string; value: number }
const PAD = { l: 44, r: 14, t: 14, b: 24 };
const tick = { fontFamily: F.body, fontSize: 12, fill: C.muted } as const;

/**
 * Serie temporal con escala de fechas real: dos registros separados por un mes se ven separados.
 * Al deslizar el dedo se lee cada punto. `smooth` dibuja la media móvil y deja los registros sueltos como puntos.
 */
export function LineChart({ data, smooth, unit, decimals = 1, height = 190, reference, label, color = C.chartA }: { data: Pt[]; smooth?: Pt[]; unit: string; decimals?: number; height?: number; reference?: { value: number; label: string }; label: string; color?: string }) {
  const [w, setW] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const g = useMemo(() => {
    if (!w || !data.length) return null;
    const first = data[0].date, span = Math.max(1, diffDays(data[data.length - 1].date, first));
    const x = (d: string) => (data.length === 1 ? (PAD.l + w - PAD.r) / 2 : PAD.l + (diffDays(d, first) / span) * (w - PAD.l - PAD.r));
    const vs = [...data, ...(smooth ?? [])].map((p) => p.value);
    let lo = Math.min(...vs), hi = Math.max(...vs);
    // La referencia solo entra en la escala si no aplasta los datos.
    const near = reference && reference.value >= lo - (hi - lo || 1) * 3 && reference.value <= hi + (hi - lo || 1) * 3;
    if (near) { lo = Math.min(lo, reference.value); hi = Math.max(hi, reference.value); }
    const m = (hi - lo) * 0.12 || Math.max(1, hi * 0.02);
    const y = scaleLinear().domain([Math.max(0, lo - m), hi + m]).range([height - PAD.b, PAD.t]).nice(4);
    const main = smooth ?? data;
    return {
      x, y, ticks: y.ticks(4), near,
      path: line<Pt>().x((p) => x(p.date)).y((p) => y(p.value)).curve(curveMonotoneX)(main) ?? '',
      fill: area<Pt>().x((p) => x(p.date)).y0(height - PAD.b).y1((p) => y(p.value)).curve(curveMonotoneX)(main) ?? '',
    };
  }, [w, data, smooth, height, reference]);
  const pick = (e: GestureResponderEvent) => {
    if (!g) return;
    const px = e.nativeEvent.locationX; let best = 0;
    data.forEach((p, i) => { if (Math.abs(g.x(p.date) - px) < Math.abs(g.x(data[best].date) - px)) best = i; });
    setSel(best);
  };
  const last = data.length - 1, i = sel == null ? last : Math.min(sel, last), p = data[i];
  if (!data.length) return null;
  const f = (v: number) => `${num(v, decimals)}${unit ? ` ${unit}` : ''}`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${label}. ${data.length} registros. Primero, ${f(data[0].value)} el ${shortDate(data[0].date)}. Último, ${f(data[last].value)} el ${shortDate(data[last].date)}.`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm, marginBottom: S.xs }}>
        <T v="figure">{f(p.value)}</T>
        <T v="small">{shortDate(p.date)}{smooth ? ` · media 7 días ${num(smooth[i].value, decimals)}` : ''}</T>
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => true} onResponderGrant={pick} onResponderMove={pick} onResponderRelease={() => setSel(null)} onResponderTerminate={() => setSel(null)}>
        {g && (
          <Svg width={w} height={height} pointerEvents="none">
            {g.ticks.map((t) => [<SvgLine key={`l${t}`} x1={PAD.l} x2={w - PAD.r} y1={g.y(t)} y2={g.y(t)} stroke={C.line} strokeWidth={1} />, <SvgText key={`t${t}`} x={PAD.l - 8} y={g.y(t) + 4} textAnchor="end" {...tick}>{num(t, 1)}</SvgText>])}
            {data.length > 1 && <Path d={g.fill} fill={color} opacity={0.1} />}
            {reference && g.near && [<SvgLine key="rl" x1={PAD.l} x2={w - PAD.r} y1={g.y(reference.value)} y2={g.y(reference.value)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="6 4" />, <SvgText key="rt" x={w - PAD.r} y={g.y(reference.value) - 6} textAnchor="end" {...tick}>{reference.label}</SvgText>]}
            {data.length > 1 && <Path d={g.path} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            {smooth && data.length < 60 && data.map((d) => <Circle key={d.date} cx={g.x(d.date)} cy={g.y(d.value)} r={2.5} fill={C.faint} />)}
            {sel != null && <SvgLine x1={g.x(p.date)} x2={g.x(p.date)} y1={PAD.t} y2={height - PAD.b} stroke={C.faint} strokeWidth={1} />}
            <Circle cx={g.x(p.date)} cy={g.y(p.value)} r={5} fill={color} stroke={C.surface} strokeWidth={2} />
            <SvgText x={data.length === 1 ? g.x(data[0].date) : PAD.l} y={height - 6} textAnchor={data.length === 1 ? 'middle' : 'start'} {...tick}>{shortDate(data[0].date)}</SvgText>
            {data.length > 1 && <SvgText x={w - PAD.r} y={height - 6} textAnchor="end" {...tick}>{shortDate(data[last].date)}</SvgText>}
          </Svg>
        )}
      </View>
    </View>
  );
}

/** Columnas para totales por periodo. Tocar una columna muestra su valor. */
export function BarChart({ data, unit, decimals = 0, height = 170, reference, label, color = C.chartA }: { data: { key: string; label: string; detail: string; value: number }[]; unit: string; decimals?: number; height?: number; reference?: { value: number; label: string }; label: string; color?: string }) {
  const [w, setW] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  if (!data.length) return null;
  const i = sel == null ? data.length - 1 : Math.min(sel, data.length - 1);
  const y = scaleLinear().domain([0, Math.max(1, reference?.value ?? 0, ...data.map((d) => d.value)) * 1.08]).range([height - PAD.b, PAD.t]).nice(4);
  const slot = (w - PAD.l - PAD.r) / data.length, bw = Math.min(24, Math.max(3, slot - 4)), base = height - PAD.b;
  const pick = (e: GestureResponderEvent) => setSel(Math.min(data.length - 1, Math.max(0, Math.floor((e.nativeEvent.locationX - PAD.l) / slot))));
  const every = Math.ceil(data.length / Math.max(1, Math.floor((w - PAD.l - PAD.r) / 48)));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${label}. ${data.slice(-6).map((d) => `${d.detail}: ${num(d.value, decimals)} ${unit}`).join('. ')}`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm, marginBottom: S.xs }}><T v="figure">{num(data[i].value, decimals)} {unit}</T><T v="small">{data[i].detail}</T></View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => true} onResponderGrant={pick} onResponderMove={pick}>
        {w > 0 && (
          <Svg width={w} height={height} pointerEvents="none">
            {y.ticks(4).filter((t) => decimals > 0 || Number.isInteger(t)).map((t) => [<SvgLine key={`l${t}`} x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} stroke={C.line} strokeWidth={1} />, <SvgText key={`t${t}`} x={PAD.l - 8} y={y(t) + 4} textAnchor="end" {...tick}>{t >= 10000 ? `${num(t / 1000, 1)}k` : num(t, 1)}</SvgText>])}
            {data.map((d, k) => {
              const x = PAD.l + slot * k + (slot - bw) / 2, top = y(d.value), h = base - top, r = Math.min(4, bw / 2, h);
              return h > 0 ? <Path key={d.key} d={`M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${base}Z`} fill={color} opacity={k === i ? 1 : 0.45} /> : null;
            })}
            {data.map((d, k) => ((data.length - 1 - k) % every === 0 ? <SvgText key={`x${d.key}`} x={PAD.l + slot * (k + 0.5)} y={height - 6} textAnchor="middle" {...tick}>{d.label}</SvgText> : null))}
            {reference && [<SvgLine key="rl" x1={PAD.l} x2={w - PAD.r} y1={y(reference.value)} y2={y(reference.value)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="6 4" />, <SvgText key="rt" x={w - PAD.r} y={y(reference.value) - 6} textAnchor="end" {...tick}>{reference.label}</SvgText>]}
          </Svg>
        )}
      </View>
    </View>
  );
}

/** Tendencia de un vistazo, sin ejes: los registros como puntos, la media como línea y la meta discontinua. Las cifras van al lado, en texto. */
export function MiniTrend({ data, smooth, target, height = 64, label, color = C.chartA }: { data: Pt[]; smooth?: Pt[]; target?: number; height?: number; label: string; color?: string }) {
  const [w, setW] = useState(0), main = smooth ?? data;
  const g = useMemo(() => {
    if (!w || data.length < 2) return null;
    const first = data[0].date, span = Math.max(1, diffDays(data[data.length - 1].date, first)), x = (d: string) => 6 + (diffDays(d, first) / span) * (w - 12);
    const vs = [...data, ...main].map((p) => p.value); let lo = Math.min(...vs), hi = Math.max(...vs); const room = hi - lo || 1;
    const near = target != null && target >= lo - room * 2 && target <= hi + room * 2; if (near) { lo = Math.min(lo, target); hi = Math.max(hi, target); }
    const y = scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).range([height - 7, 7]);
    return { x, y, near, path: line<Pt>().x((p) => x(p.date)).y((p) => y(p.value)).curve(curveMonotoneX)(main) ?? '' };
  }, [w, data, main, target, height]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {g && (
        <Svg width={w} height={height}>
          {g.near && <SvgLine x1={0} x2={w} y1={g.y(target!)} y2={g.y(target!)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="5 4" />}
          {smooth && data.length < 60 && data.map((d) => <Circle key={d.date} cx={g.x(d.date)} cy={g.y(d.value)} r={2} fill={C.faint} />)}
          <Path d={g.path} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={g.x(main[main.length - 1].date)} cy={g.y(main[main.length - 1].value)} r={4.5} fill={color} stroke={C.surface} strokeWidth={2} />
        </Svg>
      )}
    </View>
  );
}
