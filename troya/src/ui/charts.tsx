import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';
import Svg, { Circle, Defs, Line as SvgLine, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { addDays, diffDays, longDate, MONTHS, shortDate, weekStart } from '../domain/dates';
import { num } from '../domain/format';
import { T } from './kit';
import { C, F, heat, S } from './theme';

const ACircle = Animated.createAnimatedComponent(Circle);
const uid = (s: string) => s.replace(/\W/g, '');

export interface Pt { date: string; value: number }
const PAD = { l: 42, r: 12, t: 16, b: 24 };
const tick = { fontFamily: F.body, fontSize: 11.5, fill: C.faint } as const;
/** Descubre el trazo de izquierda a derecha al aparecer. */
function Wipe({ w, children }: { w: number; children: ReactNode }) {
  const still = useReducedMotion(), v = useSharedValue(still ? 1 : 0);
  useEffect(() => { v.value = still ? 1 : withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }); }, [still, v]);
  const a = useAnimatedStyle(() => ({ width: v.value * w }), [w]);
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, overflow: 'hidden' }, a]}><View style={{ width: w }}>{children}</View></Animated.View>;
}

/**
 * Serie temporal con escala de fechas real: dos registros separados por un mes se ven separados.
 * Al deslizar el dedo se lee cada punto. `smooth` dibuja la media móvil y deja los registros sueltos como puntos.
 */
/** Dos sesiones el mismo día darían una línea vertical: se dibuja la mejor. */
const perDay = (rows: Pt[]) => rows.reduce<Pt[]>((out, p) => { const l = out[out.length - 1]; if (l?.date !== p.date) out.push(p); else if (p.value > l.value) out[out.length - 1] = p; return out; }, []);
export function LineChart({ data: raw, smooth, unit, decimals = 1, height = 190, reference, label, color = C.chartA }: { data: Pt[]; smooth?: Pt[]; unit: string; decimals?: number; height?: number; reference?: { value: number; label: string }; label: string; color?: string }) {
  const data = useMemo(() => perDay(raw), [raw]);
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
  const last = data.length - 1, i = sel == null ? last : Math.min(sel, last), p = data[i], id = uid(useId());
  if (!data.length) return null;
  const f = (v: number) => `${num(v, decimals)}${unit ? ` ${unit}` : ''}`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${label}. ${data.length} registros. Primero, ${f(data[0].value)} el ${shortDate(data[0].date)}. Último, ${f(data[last].value)} el ${shortDate(data[last].date)}.`}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S.sm, marginBottom: S.xs }}>
        <T v="figure">{f(p.value)}</T>
        <T v="small" style={{ flexShrink: 1 }}>{shortDate(p.date)}{smooth ? ` · media 7 días ${num(smooth[i].value, decimals)}` : ''}</T>
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => true} onResponderGrant={pick} onResponderMove={pick} onResponderRelease={() => setSel(null)} onResponderTerminate={() => setSel(null)}>
        {g && (
          <>
            <Svg width={w} height={height} pointerEvents="none">
              {g.ticks.map((t) => [<SvgLine key={`l${t}`} x1={PAD.l} x2={w - PAD.r} y1={g.y(t)} y2={g.y(t)} stroke="#FFFFFF" strokeOpacity={0.06} strokeWidth={1} />, <SvgText key={`t${t}`} x={PAD.l - 8} y={g.y(t) + 4} textAnchor="end" {...tick}>{num(t, 1)}</SvgText>])}
              {reference && g.near && [<SvgLine key="rl" x1={PAD.l} x2={w - PAD.r} y1={g.y(reference.value)} y2={g.y(reference.value)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" />, <SvgText key="rt" x={w - PAD.r} y={g.y(reference.value) - 7} textAnchor="end" {...tick} fill={C.muted}>{reference.label}</SvgText>]}
              <SvgText x={data.length === 1 ? g.x(data[0].date) : PAD.l} y={height - 5} textAnchor={data.length === 1 ? 'middle' : 'start'} {...tick}>{shortDate(data[0].date)}</SvgText>
              {data.length > 1 && <SvgText x={w - PAD.r} y={height - 5} textAnchor="end" {...tick}>{shortDate(data[last].date)}</SvgText>}
            </Svg>
            <Wipe w={w}>
              <Svg width={w} height={height}>
                <Defs><LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={PAD.t} x2="0" y2={height - PAD.b}><Stop offset="0" stopColor={color} stopOpacity={0.34} /><Stop offset="1" stopColor={color} stopOpacity={0} /></LinearGradient></Defs>
                {data.length > 1 && <Path d={g.fill} fill={`url(#${id})`} />}
                {data.length > 1 && <Path d={g.path} stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
                {smooth && data.length < 60 && data.map((d) => <Circle key={d.date} cx={g.x(d.date)} cy={g.y(d.value)} r={2.3} fill={C.muted} fillOpacity={0.7} />)}
                {sel != null && <SvgLine x1={g.x(p.date)} x2={g.x(p.date)} y1={PAD.t} y2={height - PAD.b} stroke={C.text} strokeOpacity={0.35} strokeWidth={1} />}
                <Circle cx={g.x(p.date)} cy={g.y(p.value)} r={11} fill={color} fillOpacity={0.2} />
                <Circle cx={g.x(p.date)} cy={g.y(p.value)} r={5} fill={C.text} stroke={color} strokeWidth={2.5} />
              </Svg>
            </Wipe>
          </>
        )}
      </View>
    </View>
  );
}

/** Columnas para totales por periodo. Tocar una columna muestra su valor. */
export function BarChart({ data, unit, decimals = 0, height = 170, reference, label, color = C.chartA }: { data: { key: string; label: string; detail: string; value: number }[]; unit: string; decimals?: number; height?: number; reference?: { value: number; label: string }; label: string; color?: string }) {
  const [w, setW] = useState(0), [sel, setSel] = useState<number | null>(null), id = uid(useId());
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
            <Defs><LinearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={PAD.t} x2="0" y2={base}><Stop offset="0" stopColor={color} /><Stop offset="1" stopColor={color} stopOpacity={0.55} /></LinearGradient></Defs>
            {y.ticks(4).filter((t) => decimals > 0 || Number.isInteger(t)).map((t) => [<SvgLine key={`l${t}`} x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)} stroke="#FFFFFF" strokeOpacity={0.06} strokeWidth={1} />, <SvgText key={`t${t}`} x={PAD.l - 8} y={y(t) + 4} textAnchor="end" {...tick}>{t >= 10000 ? `${num(t / 1000, 1)}k` : num(t, 1)}</SvgText>])}
            {data.map((d, k) => {
              const x = PAD.l + slot * k + (slot - bw) / 2, top = y(d.value), h = base - top, r = Math.min(5, bw / 2, h);
              return h > 0 ? <Path key={d.key} d={`M${x} ${base}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${base}Z`} fill={k === i ? color : `url(#${id})`} opacity={k === i ? 1 : 0.5} /> : null;
            })}
            {data.map((d, k) => ((data.length - 1 - k) % every === 0 ? <SvgText key={`x${d.key}`} x={PAD.l + slot * (k + 0.5)} y={height - 6} textAnchor="middle" {...tick}>{d.label}</SvgText> : null))}
            {reference && [<SvgLine key="rl" x1={PAD.l} x2={w - PAD.r} y1={y(reference.value)} y2={y(reference.value)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" />, <SvgText key="rt" x={w - PAD.r} y={y(reference.value) - 7} textAnchor="end" {...tick} fill={C.muted}>{reference.label}</SvgText>]}
          </Svg>
        )}
      </View>
    </View>
  );
}

/** Tendencia de un vistazo, sin ejes: los registros como puntos, la media como línea y la meta discontinua. Las cifras van al lado, en texto. */
export function MiniTrend({ data, smooth, target, height = 64, label, color = C.chartA }: { data: Pt[]; smooth?: Pt[]; target?: number; height?: number; label: string; color?: string }) {
  const [w, setW] = useState(0), main = smooth ?? data, id = uid(useId());
  const g = useMemo(() => {
    if (!w || data.length < 2) return null;
    const first = data[0].date, span = Math.max(1, diffDays(data[data.length - 1].date, first)), x = (d: string) => 6 + (diffDays(d, first) / span) * (w - 12);
    const vs = [...data, ...main].map((p) => p.value); let lo = Math.min(...vs), hi = Math.max(...vs); const room = hi - lo || 1;
    const near = target != null && target >= lo - room * 2 && target <= hi + room * 2; if (near) { lo = Math.min(lo, target); hi = Math.max(hi, target); }
    const y = scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).range([height - 7, 7]);
    return { x, y, near, path: line<Pt>().x((p) => x(p.date)).y((p) => y(p.value)).curve(curveMonotoneX)(main) ?? '', fill: area<Pt>().x((p) => x(p.date)).y0(height).y1((p) => y(p.value)).curve(curveMonotoneX)(main) ?? '' };
  }, [w, data, main, target, height]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {g && (
        <Wipe w={w}>
          <Svg width={w} height={height}>
            <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity={0.32} /><Stop offset="1" stopColor={color} stopOpacity={0} /></LinearGradient></Defs>
            <Path d={g.fill} fill={`url(#${id})`} />
            {g.near && <SvgLine x1={2} x2={w - 2} y1={g.y(target!)} y2={g.y(target!)} stroke={C.muted} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" />}
            <Path d={g.path} stroke={color} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx={g.x(main[main.length - 1].date)} cy={g.y(main[main.length - 1].value)} r={4.2} fill={C.text} stroke={color} strokeWidth={2.2} />
          </Svg>
        </Wipe>
      )}
    </View>
  );
}

/** Anillo de avance. Se llena al aparecer y, si se pasa del objetivo, se queda completo: la cifra lo dice al lado. */
export function Ring({ ratio, size, width = 10, from, to, children, track = 'rgba(255,255,255,0.08)', delay = 0, label }: { ratio: number; size: number; width?: number; from: string; to: string; children?: ReactNode; track?: string; delay?: number; label?: string }) {
  const id = uid(useId()), r = (size - width) / 2, len = 2 * Math.PI * r, v = Math.min(1, Math.max(0, ratio || 0)), still = useReducedMotion(), s = useSharedValue(still ? v : 0);
  useEffect(() => { s.value = still ? v : withDelay(delay, withTiming(v, { duration: 900, easing: Easing.out(Easing.cubic) })); }, [v, still, s, delay]);
  const ap = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - s.value), strokeOpacity: s.value > 0.004 ? 1 : 0 }), [len]);
  return (
    <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={from} /><Stop offset="1" stopColor={to} /></LinearGradient></Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={width} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke={`url(#${id})`} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={ap} />
      </Svg>
      {children}
    </View>
  );
}

/** Contorno redondeado del día (semana k, fila r) en el calendario de calor. */
const tile = (k: number, r: number, s: number, gap: number) => { const q = s * 0.28, a = s - 2 * q, n = (x: number) => +x.toFixed(2), arc = (x: number, y: number) => `a${n(q)} ${n(q)} 0 0 1 ${n(x)} ${n(y)}`; return `M${n(k * (s + gap) + q)} ${n(18 + r * (s + gap))}h${n(a)}${arc(q, q)}v${n(a)}${arc(-q, q)}h${n(-a)}${arc(-q, -q)}v${n(-a)}${arc(q, -q)}z`; };
/** Semanas en columnas y días en filas. Cuanto más caliente la celda, más series se hicieron ese día. */
export function HeatCalendar({ days, today, label }: { days: Map<string, number>; today: string; label: string }) {
  const [w, setW] = useState(0), gap = 3, cell = 14, weeks = w ? Math.max(4, Math.floor((w + gap) / (cell + gap))) : 0, first = addDays(weekStart(today), -7 * (weeks - 1)), size = w ? (w + gap) / weeks - gap : 0;
  const max = Math.max(12, ...days.values()), [sel, setSel] = useState<string | null>(null);
  const cols = Array.from({ length: weeks }, (_, k) => addDays(first, k * 7)), n = [...days.keys()].filter((d) => d >= first).length;
  // Los días del mismo color comparten trazo: suelto, cada día sería una vista nativa y son más de cien.
  const cells = useMemo(() => { const by = new Map<string, string>(); if (size) for (let k = 0; k < weeks; k++) for (let r = 0; r < 7; r++) { const d = addDays(first, k * 7 + r); if (d > today) break; const v = days.get(d) ?? 0, f = v ? heat(0.3 + 0.7 * Math.min(1, v / max)) : ''; by.set(f, (by.get(f) ?? '') + tile(k, r, size, gap)); } return [...by]; }, [days, today, first, weeks, size, max]);
  const pick = (e: GestureResponderEvent) => { const c = Math.floor(e.nativeEvent.locationX / (size + gap)), r = Math.floor((e.nativeEvent.locationY - 18) / (size + gap)); if (c < 0 || r < 0 || c >= weeks || r > 6) return; const d = addDays(cols[c], r); setSel(d > today || d === sel ? null : d); };
  return (
    <View style={{ gap: S.sm }}>
      <View accessible accessibilityRole="image" accessibilityLabel={`${label}: ${n} días entrenados en las últimas ${weeks} semanas`} onLayout={(e) => setW(e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onResponderTerminationRequest={() => true} onResponderRelease={pick} style={{ height: 18 + 7 * ((size || cell) + gap) }}>
        {w > 0 && (
          <Svg width={w} height={18 + 7 * (size + gap)} pointerEvents="none">
            {cols.map((c, k) => { const m = c.slice(5, 7), show = k === 0 ? cols[2]?.slice(5, 7) === m : m !== cols[k - 1].slice(5, 7); return show && k < weeks - 1 ? <SvgText key={c} x={k * (size + gap)} y={11} {...tick}>{MONTHS[Number(m) - 1].slice(0, 3)}</SvgText> : null; })}
            {cells.map(([fill, d]) => <Path key={fill} d={d} fill={fill || '#FFFFFF'} fillOpacity={fill ? 1 : 0.06} />)}
            {[today, sel].map((d, i) => { const k = d ? Math.floor(diffDays(d, first) / 7) : -1; return d && k >= 0 && k < weeks && (i || d !== sel) ? <Path key={i} d={tile(k, diffDays(d, cols[k]), size, gap)} fill="none" stroke={i ? C.text : C.muted} strokeWidth={1.5} /> : null; })}
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <T v="small" style={{ flex: 1 }} numberOfLines={1}>{sel ? `${longDate(sel).replace(/^./, (x) => x.toUpperCase())}: ${days.get(sel) ? `${days.get(sel)} series` : 'sin entrenar'}` : `${n} días en ${weeks} semanas`}</T>
        <T v="small">Menos</T>{[0, 0.3, 0.55, 0.8, 1].map((x) => <View key={x} style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: x ? heat(x) : 'rgba(255,255,255,0.08)' }} />)}<T v="small">Más</T>
      </View>
    </View>
  );
}
