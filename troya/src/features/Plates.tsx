import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, G as SvgG, LinearGradient, Rect, Stop } from 'react-native-svg';
import { num } from '../domain/format';
import { BARS, groupPlates, platesFor, type PlateLoad } from '../domain/plates';
import { useData, useUnits } from '../hooks/data';
import { IconNext } from '../ui/icons';
import { Card, Note, Segmented, Sheet, T, Touch } from '../ui/kit';
import { C, S } from '../ui/theme';

/** Colores habituales de los discos de gimnasio, en tono con la app: [arriba, abajo, alto relativo, ancho]. */
const LOOK: Record<string, [string, string, number, number]> = {
  '25': ['#FF6B61', '#B32B34', 1, 15], '20': ['#5CA8FF', '#2559B4', 1, 13], '15': ['#FFD466', '#C0882A', 0.88, 12], '10': ['#5FDC9E', '#23875A', 0.74, 11], '5': ['#F2F1F7', '#A5A3B4', 0.56, 9], '2.5': ['#FF8B80', '#A8404A', 0.44, 7], '1.25': ['#B9B7C8', '#6F6D82', 0.36, 6],
  lb45: ['#5CA8FF', '#2559B4', 1, 15], lb35: ['#FFD466', '#C0882A', 0.88, 13], lb25: ['#5FDC9E', '#23875A', 0.76, 12], lb10: ['#F2F1F7', '#A5A3B4', 0.58, 10], lb5: ['#FF8B80', '#A8404A', 0.46, 8], 'lb2.5': ['#B9B7C8', '#6F6D82', 0.36, 6],
};
const look = (p: number, unit: string) => LOOK[(unit === 'lb' ? 'lb' : '') + p] ?? ['#8E8CA0', '#55536A', 0.28, 5];
/** Un lado de la barra visto de perfil, con los discos a escala. */
export function BarDrawing({ load, unit, height }: { load: PlateLoad; unit: 'kg' | 'lb'; height: number }) {
  const k = height / 100; let x = 34;
  const discs = load.side.map((p) => { const [a, b, h, w] = look(p, unit), at = x; x += w + 1.6; return { a, b, h: h * 100, w, at }; }), end = Math.max(x + 26, 120);
  return (
    <Svg width={end * k} height={height} viewBox={`0 0 ${end} 100`}>
      <Defs>
        <LinearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#D5D7E6" /><Stop offset="0.5" stopColor="#8D90A8" /><Stop offset="1" stopColor="#4A4D63" /></LinearGradient>
        {discs.map((d, i) => <LinearGradient key={i} id={`d${i}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={d.a} /><Stop offset="1" stopColor={d.b} /></LinearGradient>)}
      </Defs>
      <Rect x={0} y={47.5} width={28} height={5} fill="url(#bar)" /><Rect x={27} y={40} width={6} height={20} rx={2} fill="url(#bar)" /><Rect x={33} y={45} width={end - 34} height={10} rx={2} fill="url(#bar)" />
      <SvgG>{discs.map((d, i) => <Rect key={i} x={d.at} y={50 - d.h / 2} width={d.w} height={d.h} rx={3.2} fill={`url(#d${i})`} />)}</SvgG>
    </Svg>
  );
}
const useLoad = (weightKg: number | null) => {
  const u = useUnits(), { settings } = useData(), unit = u.w as 'kg' | 'lb', bars = BARS[unit], own = Math.round(u.toW(settings.barKg) * 4) / 4;
  // Una barra guardada en kilos se lleva a la más parecida en libras, y al revés.
  const bar = [...bars].sort((a, b) => Math.abs(a - own) - Math.abs(b - own))[0], total = weightKg == null ? null : Math.round(u.toW(weightKg) * 100) / 100;
  return { u, unit, bars, bar, total, load: total == null ? null : platesFor(total, bar, unit, Math.round(u.toW(settings.heavy.microKg) * 100) / 100) };
};
const words = (l: PlateLoad) => (l.side.length ? `${groupPlates(l.side).map(([p, n]) => (n > 1 ? `${n} × ${num(p, 2)}` : num(p, 2))).join(' + ')} por lado` : 'Solo la barra');
/** Lo que hay que poner a cada lado para el peso que marca la serie. Tocarlo abre el detalle. */
export function PlatesStrip({ weight, onPress }: { weight: number | null; onPress: () => void }) {
  const { load } = useLoad(weight), { u } = useLoad(weight);
  if (!load) return null;
  return (
    <Touch onPress={onPress} accessibilityRole="button" accessibilityLabel={`Discos: ${words(load)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 48, borderRadius: 16, paddingLeft: 10, paddingRight: 12, backgroundColor: 'rgba(255,255,255,0.045)' }}>
      <BarDrawing load={load} unit={u.w as 'kg' | 'lb'} height={36} />
      <T v="label" c={C.text} style={{ flex: 1 }} numberOfLines={1}>{words(load)}</T><IconNext size={16} color={C.faint} />
    </Touch>
  );
}
export function PlatesSheet({ open, onClose, weight }: { open: boolean; onClose: () => void; weight: number | null }) {
  const { setSetting } = useData(), { u, unit, bars, bar, total, load } = useLoad(weight), [w, setW] = useState(0);
  return (
    <Sheet open={open} onClose={onClose} title="Discos por lado">
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <Card style={{ alignItems: 'center', gap: S.md, overflow: 'hidden' }}>
          {load ? <><BarDrawing load={load} unit={unit} height={w < 300 ? 110 : 140} /><T v="heading" center>{words(load)}</T><T v="small" center>Barra de {num(bar, 2)} {unit} · total {num(total!, 2)} {unit}</T></> : <T c={C.muted} center>{total == null ? 'Indica el peso de la serie para ver los discos.' : `El peso es menor que la barra de ${num(bar, 2)} ${unit}.`}</T>}
        </Card>
      </View>
      {load && load.missing > 0 && <Note tone="warn">Con discos normales faltan {num(load.missing, 2)} {unit}. Redondea o usa microdiscos.</Note>}
      <View style={{ gap: S.sm }}><T v="label">Barra que usas</T><Segmented value={String(bar)} onChange={(v) => void setSetting('barKg', Math.round(u.fromW(Number(v)) * 100) / 100)} options={bars.map((b) => ({ id: String(b), label: `${b} ${unit}` }))} /></View>
      <T v="small">Los colores siguen el código más común de los discos; en tu gimnasio pueden ser otros.</T>
    </Sheet>
  );
}
