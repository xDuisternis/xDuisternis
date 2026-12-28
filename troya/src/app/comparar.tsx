import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { listPhotos, metricSeries, POSES, type Photo as P, type PhotoPose } from '../db/body';
import { diffDays, shortDate } from '../domain/dates';
import { num, plural, signed } from '../domain/format';
import { Photo, PhotoGate } from '../features/Photos';
import { useQuery, useUnits } from '../hooks/data';
import { IconCompare } from '../ui/icons';
import { Chip, Empty, Screen, Segmented, T, Wrap } from '../ui/kit';
import { C, R, S } from '../ui/theme';

export default function Compare() {
  const u = useUnits(), { data } = useQuery(async (d) => ({ photos: await listPhotos(d), waists: await metricSeries(d, 'cintura') }));
  const [pose, setPose] = useState<PhotoPose | null>(null), [a, setA] = useState<string | null>(null), [b, setB] = useState<string | null>(null), [mode, setMode] = useState<'deslizar' | 'lado'>('deslizar');
  const have = POSES.filter((p) => (data?.photos.filter((x) => x.pose === p.id).length ?? 0) > 1), cur = pose ?? have[0]?.id ?? 'frontal';
  const rows = (data?.photos ?? []).filter((p) => p.pose === cur).reverse(), before = rows.find((p) => p.id === a) ?? rows[0], after = rows.find((p) => p.id === b) ?? rows[rows.length - 1];
  const waistAt = (d: string) => { const w = data?.waists.filter((x) => Math.abs(diffDays(x.date, d)) <= 10).sort((x, y) => Math.abs(diffDays(x.date, d)) - Math.abs(diffDays(y.date, d)))[0]; return w?.value ?? null; };
  if (data && !have.length) return <Screen title="Comparar"><Empty icon={IconCompare} text="Necesitas al menos dos fotos de la misma vista en fechas distintas." /></Screen>;
  if (!data || !before || !after) return <Screen title="Comparar">{null}</Screen>;
  const wa = waistAt(before.date), wb = waistAt(after.date);
  const Cap = ({ p, right, waist }: { p: P; right?: boolean; waist: number | null }) => <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}><T v="strong">{shortDate(p.date)}</T><T v="small">{[p.weight ? u.kg(p.weight, 1) : null, waist ? u.cm(waist) : null].filter(Boolean).join(' · ') || 'Sin medidas'}</T></View>;
  return (
    <Screen title="Comparar">
      <PhotoGate>
        <View style={{ gap: S.md }}>
          <Segmented value={mode} onChange={setMode} options={[{ id: 'deslizar', label: 'Antes y después' }, { id: 'lado', label: 'Lado a lado' }]} />
          {have.length > 1 && <Wrap>{have.map((p) => <Chip key={p.id} label={p.label} on={cur === p.id} onPress={() => { setPose(p.id); setA(null); setB(null); }} />)}</Wrap>}
          {mode === 'deslizar' ? <Slider before={before} after={after} /> : <View style={{ flexDirection: 'row', gap: 3 }}>{[before, after].map((p, i) => <Photo key={i} file={p.fileName} style={{ flex: 1, aspectRatio: 0.6, borderRadius: R.sm }} label={`${i ? 'Después' : 'Antes'}: ${shortDate(p.date)}`} />)}</View>}
          <View style={{ flexDirection: 'row' }}><Cap p={before} waist={wa} /><Cap p={after} waist={wb} right /></View>
          <T v="small">{plural(Math.abs(diffDays(after.date, before.date)), 'día')} entre las dos fotos{before.weight && after.weight ? ` · peso ${signed(u.toW(after.weight - before.weight), 1)} ${u.w}` : ''}{wa && wb ? ` · cintura ${signed(u.toL(wb - wa), 1)} ${u.l}` : ''}.</T>
        </View>
        {([['Antes', before, setA], ['Después', after, setB]] as const).map(([l, sel, set]) => <View key={l} style={{ gap: S.sm }}><T v="label">{l}</T><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: S.sm }}>{rows.map((p) => <Pressable key={p.id} onPress={() => set(p.id)} accessibilityRole="button" accessibilityLabel={`${l}: ${shortDate(p.date)}`} accessibilityState={{ selected: sel.id === p.id }} style={{ gap: 3 }}><Photo file={p.fileName} style={{ width: 62, height: 82, borderRadius: R.sm, borderWidth: 2, borderColor: sel.id === p.id ? C.emberText : C.bg }} label="" /><T v="small" center>{shortDate(p.date).slice(0, 6)}</T></Pressable>)}</ScrollView></View>)}
      </PhotoGate>
    </Screen>
  );
}
/** Desliza la línea para descubrir la foto anterior sobre la posterior. */
function Slider({ before, after }: { before: P; after: P }) {
  const [w, setW] = useState(0), [x, setX] = useState(0);
  useEffect(() => setX(w / 2), [w]);
  const move = (px: number) => setX(Math.min(w, Math.max(0, px)));
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="adjustable" accessibilityLabel="Comparador antes y después" accessibilityValue={{ min: 0, max: 100, now: w ? Math.round((x / w) * 100) : 50, text: `${num(w ? (x / w) * 100 : 50, 0)} %` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => move(x + (e.nativeEvent.actionName === 'increment' ? w / 10 : -w / 10))}
      style={{ aspectRatio: 3 / 4, borderRadius: R.md, overflow: 'hidden', backgroundColor: C.surface }}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderTerminationRequest={() => false} onResponderGrant={(e) => move(e.nativeEvent.locationX)} onResponderMove={(e) => move(e.nativeEvent.locationX)}>
      {w > 0 && (
        <View pointerEvents="none" style={{ flex: 1 }}>
          <Photo file={after.fileName} style={{ position: 'absolute', width: w, height: (w * 4) / 3 }} label="Después" />
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: x, overflow: 'hidden' }}><Photo file={before.fileName} style={{ width: w, height: (w * 4) / 3 }} label="Antes" /></View>
          <View style={{ position: 'absolute', left: x - 1, top: 0, bottom: 0, width: 2, backgroundColor: C.emberText }} />
          <View style={{ position: 'absolute', left: x - 20, top: (w * 4) / 6 - 20, width: 40, height: 40, borderRadius: 20, backgroundColor: C.emberText, alignItems: 'center', justifyContent: 'center' }}><IconCompare size={20} color={C.onEmber} /></View>
          <View style={{ position: 'absolute', left: S.sm, bottom: S.sm, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}><T v="small" c={C.text}>Antes</T></View><View style={{ position: 'absolute', right: S.sm, bottom: S.sm, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}><T v="small" c={C.text}>Después</T></View>
        </View>
      )}
    </View>
  );
}
