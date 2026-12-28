import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, TextInput, View } from 'react-native';
import { archiveFood, foodByBarcode, saveEntry, saveFood, searchFoods, toggleFavorite, type Food } from '../db/nutrition';
import { relativeDay } from '../domain/dates';
import { num } from '../domain/format';
import { macrosMismatch, MEALS, portion, type MealId } from '../domain/nutrition';
import { useData, useQuery } from '../hooks/data';
import { lookupBarcode, searchRemote, type RemoteFood } from '../services/openFoodFacts';
import { IconBarcode, IconEdit, IconPlus, IconSearch, IconStar, IconTrash } from '../ui/icons';
import { Button, Chip, Field, IconBtn, Note, NumField, Screen, Segmented, Sheet, T, useDialog, Wrap } from '../ui/kit';
import { C, F, S } from '../ui/theme';

type AnyFood = Food | RemoteFood;
type Draft = { id?: string; name: string; brand: string; kcal: number | null; protein: number | null; fat: number | null; carbs: number | null; servingG: number | null; barcode: string };
const EMPTY: Draft = { name: '', brand: '', kcal: null, protein: null, fat: null, carbs: null, servingG: null, barcode: '' };
const mealNow = (): MealId => { const h = new Date().getHours(); return h < 11 ? 'desayuno' : h < 16 ? 'comida' : h < 20 ? 'merienda' : 'cena'; };
const SOURCE = { usda: 'USDA', user: 'Tuyo', off: 'Open Food Facts' };

export default function Foods() {
  const p = useLocalSearchParams<{ comida?: string; fecha?: string }>(), { db, today, bump } = useData(), { toast, confirm } = useDialog();
  const date = p.fecha ?? today, [meal, setMeal] = useState<MealId>((MEALS.find((m) => m.id === p.comida)?.id) ?? mealNow()), [q, setQ] = useState('');
  const [remote, setRemote] = useState<RemoteFood[] | null>(null), [busy, setBusy] = useState(false), [pick, setPick] = useState<AnyFood | null>(null), [draft, setDraft] = useState<Draft | null>(null), [quick, setQuick] = useState(false), [code, setCode] = useState<string | null>(null);
  const { data = [] } = useQuery((d) => searchFoods(d, q), [q]);
  useEffect(() => setRemote(null), [q]);
  const online = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e) { toast(e instanceof Error ? e.message : 'Sin conexión.'); } finally { setBusy(false); } };
  const add = async (f: AnyFood, grams: number) => {
    // Un producto de internet se guarda en el teléfono: la próxima vez funciona sin conexión.
    const id = 'id' in f ? f.id : await saveFood(db, f);
    await saveEntry(db, { date, meal, foodId: id, name: f.brand ? `${f.name} (${f.brand})` : f.name, grams, ...portion(f, grams) });
    setPick(null); bump(); toast(`Añadido a ${MEALS.find((m) => m.id === meal)!.label.toLowerCase()}`);
  };
  const row = (f: AnyFood, key: string) => (
    <Pressable key={key} onPress={() => setPick(f)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.sm, minHeight: 60, paddingLeft: S.lg, paddingRight: S.xs, backgroundColor: pressed ? C.raised : 'transparent', borderTopWidth: 1, borderColor: C.lineSoft })}>
      <View style={{ flex: 1 }}><T v="strong" numberOfLines={1}>{f.name}</T><T v="small" numberOfLines={1}>{f.brand ? `${f.brand} · ` : ''}{num(f.kcal, 0)} kcal · P {num(f.protein, 1)} · C {num(f.carbs, 1)} · G {num(f.fat, 1)}</T></View>
      {'id' in f ? <IconBtn icon={IconStar} label={f.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'} size={18} color={f.favorite ? C.gold : '#4A4A60'} onPress={async () => { await toggleFavorite(db, f.id); bump(); }} /> : null}
    </Pressable>
  );
  return (
    <Screen title="Añadir alimento" mood="mint" scroll={false} pad={false} right={<IconBtn icon={IconBarcode} label="Buscar por código de barras" onPress={() => setCode('')} />}>
      <View style={{ paddingHorizontal: S.lg, gap: S.md, paddingBottom: S.md }}>
        <Segmented value={meal} onChange={setMeal} options={MEALS.map((m) => ({ id: m.id, label: m.label }))} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: 'rgba(255,255,255,0.055)', borderWidth: 1, borderColor: C.edge, borderRadius: 18, paddingHorizontal: 14 }}><IconSearch size={18} color={C.muted} /><TextInput value={q} onChangeText={setQ} placeholder="Buscar alimento" accessibilityLabel="Buscar alimento" placeholderTextColor={C.faint} selectionColor="rgba(255,106,61,0.4)" cursorColor={C.ember} returnKeyType="search" style={{ flex: 1, minHeight: 48, color: C.text, fontFamily: F.medium, fontSize: 16 }} /></View>
        <Wrap><Chip icon={IconPlus} label="Crear alimento" onPress={() => setDraft({ ...EMPTY, name: q })} /><Chip label="Calorías rápidas" onPress={() => setQuick(true)} /></Wrap>
        {date !== today && <T v="small">Se añadirá al registro de {relativeDay(date, today)}.</T>}
      </View>
      <FlatList data={data} keyExtractor={(f) => f.id} keyboardShouldPersistTaps="handled" renderItem={({ item }) => row(item, item.id)} contentContainerStyle={{ paddingBottom: S.xxl }}
        ListHeaderComponent={<T v="small" style={{ paddingHorizontal: S.lg, paddingBottom: S.sm }}>Valores por 100 g</T>}
        ListEmptyComponent={<T c={C.muted} style={{ padding: S.lg }}>No está en tu base de alimentos.</T>}
        ListFooterComponent={q.trim().length > 2 ? (
          <View style={{ paddingTop: S.lg }}>
            {remote ? <><T v="label" style={{ paddingHorizontal: S.lg, paddingBottom: S.sm }}>{remote.length ? 'Open Food Facts' : 'Sin resultados completos en Open Food Facts.'}</T>{remote.map((f, i) => row(f, `${f.barcode}${i}`))}</>
              : <View style={{ paddingHorizontal: S.lg, gap: S.sm }}><Button kind="secondary" loading={busy} title={`Buscar «${q.trim()}» en internet`} onPress={() => online(async () => setRemote(await searchRemote(q.trim())))} /><T v="small">Envía solo este texto a Open Food Facts, una base abierta de productos.</T></View>}
          </View>) : undefined} />
      {pick && <PortionSheet f={pick} onClose={() => setPick(null)} onAdd={(g) => add(pick, g)} onEdit={'id' in pick ? () => { const f = pick; setPick(null); setDraft({ id: f.id, name: f.name, brand: f.brand, kcal: f.kcal, protein: f.protein, fat: f.fat, carbs: f.carbs, servingG: f.servingG, barcode: f.barcode ?? '' }); } : undefined}
        onDelete={'id' in pick ? async () => { const f = pick; setPick(null); if (await confirm({ title: `Quitar ${f.name}`, body: 'Las comidas ya registradas no cambian.', ok: 'Quitar alimento', danger: true })) { await archiveFood(db, f.id); bump(); } } : undefined} />}
      {draft && <FoodForm d={draft} onClose={() => setDraft(null)} onSave={async (d) => {
        const base = { name: d.name.trim(), brand: d.brand.trim(), kcal: d.kcal!, protein: d.protein ?? 0, fat: d.fat ?? 0, carbs: d.carbs ?? 0, servingG: d.servingG, barcode: d.barcode.trim() || null };
        const id = await saveFood(db, { ...base, id: d.id, source: 'user', sourceRef: '' }); setDraft(null); bump(); setPick({ ...base, id, favorite: false, source: 'user', sourceRef: '' });
      }} />}
      {quick && <QuickSheet onClose={() => setQuick(false)} onSave={async (name, m) => { await saveEntry(db, { date, meal, foodId: null, name, grams: null, ...m }); setQuick(false); bump(); toast('Comida añadida'); }} />}
      <Sheet open={code != null} onClose={() => setCode(null)} title="Código de barras">
        <Field label="Número bajo el código" keyboardType="number-pad" value={code ?? ''} onChangeText={(t) => setCode(t.replace(/\D/g, ''))} maxLength={14} autoFocus />
        <Button title="Buscar producto" loading={busy} disabled={(code?.length ?? 0) < 8} onPress={() => online(async () => { const c = code!, f = (await foodByBarcode(db, c)) ?? (await lookupBarcode(c)); setCode(null); if (f) setPick(f); else { toast('Sin datos completos de ese producto. Puedes crearlo con la etiqueta.'); setDraft({ ...EMPTY, barcode: c }); } })} />
        <T v="small">Primero se busca en el teléfono y después en Open Food Facts.</T>
      </Sheet>
      {busy && !code && <View pointerEvents="none" style={{ position: 'absolute', right: S.lg, bottom: S.lg }}><ActivityIndicator color={C.ember} /></View>}
    </Screen>
  );
}
function PortionSheet({ f, onClose, onAdd, onEdit, onDelete }: { f: AnyFood; onClose: () => void; onAdd: (g: number) => void; onEdit?: () => void; onDelete?: () => void }) {
  const [g, setG] = useState<number | null>(f.servingG ?? 100), p = portion(f, g ?? 0);
  const quick = [...new Set([f.servingG, 50, 100, 150, 200, 250].filter((x): x is number => !!x))];
  return (
    <Sheet open onClose={onClose} title={f.name}>
      <NumField label="Cantidad" suffix="g" decimals={0} value={g} onChange={setG} selectTextOnFocus />
      <Wrap>{quick.map((x) => <Chip key={x} label={x === f.servingG ? `Ración · ${num(x, 0)} g` : `${x} g`} on={g === x} onPress={() => setG(x)} />)}</Wrap>
      <View style={{ flexDirection: 'row', gap: S.sm }}>{([['kcal', 'kcal', C.ember], ['protein', 'proteína', C.mint], ['carbs', 'carboh.', C.gold], ['fat', 'grasa', C.ice]] as const).map(([k, l, c]) => <View key={k} style={{ flex: 1, padding: 10, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)' }}><View style={{ width: 16, height: 4, borderRadius: 2, backgroundColor: c, marginBottom: 6 }} /><T v="heading">{num(p[k], k === 'kcal' ? 0 : 1)}</T><T v="small">{l}</T></View>)}</View>
      <Button title="Añadir" disabled={!g} onPress={() => onAdd(g!)} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><T v="small" style={{ flex: 1 }}>Fuente: {SOURCE[f.source]}{f.source === 'usda' ? ` · ${f.sourceRef}` : ''}</T>{onEdit && <IconBtn icon={IconEdit} label="Editar alimento" size={18} color={C.muted} onPress={onEdit} />}{onDelete && <IconBtn icon={IconTrash} label="Quitar alimento" size={18} color={C.muted} onPress={onDelete} />}</View>
    </Sheet>
  );
}
const Macros = ({ d, set }: { d: Pick<Draft, 'kcal' | 'protein' | 'fat' | 'carbs'>; set: (p: Partial<Draft>) => void }) => (
  <>
    <View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label="Calorías" suffix="kcal" value={d.kcal} onChange={(kcal) => set({ kcal })} /><NumField style={{ flex: 1 }} label="Proteína" suffix="g" value={d.protein} onChange={(protein) => set({ protein })} /></View>
    <View style={{ flexDirection: 'row', gap: S.sm }}><NumField style={{ flex: 1 }} label="Carbohidratos" suffix="g" value={d.carbs} onChange={(carbs) => set({ carbs })} /><NumField style={{ flex: 1 }} label="Grasas" suffix="g" value={d.fat} onChange={(fat) => set({ fat })} /></View>
  </>
);
function FoodForm({ d: init, onClose, onSave }: { d: Draft; onClose: () => void; onSave: (d: Draft) => void }) {
  const [d, setD] = useState(init), set = (p: Partial<Draft>) => setD({ ...d, ...p });
  const mis = d.kcal != null ? macrosMismatch({ kcal: d.kcal, protein: d.protein ?? 0, fat: d.fat ?? 0, carbs: d.carbs ?? 0 }) : null, bad = [d.protein, d.fat, d.carbs].some((x) => (x ?? 0) > 100) || (d.kcal ?? 0) > 950;
  return (
    <Sheet open onClose={onClose} title={d.id ? 'Editar alimento' : 'Crear alimento'}>
      <Field label="Nombre" value={d.name} onChangeText={(name) => set({ name })} maxLength={80} /><Field label="Marca (opcional)" value={d.brand} onChangeText={(brand) => set({ brand })} maxLength={40} />
      <T v="label">Copia los valores por 100 g de la etiqueta</T><Macros d={d} set={set} />
      {bad ? <Note tone="warn">Por 100 g no puede haber más de 100 g de un macronutriente ni más de 900 kcal.</Note> : mis != null ? <Note>Con esos macros saldrían unas {num(mis, 0)} kcal. Comprueba la etiqueta.</Note> : null}
      <NumField label="Ración habitual (opcional)" suffix="g" decimals={0} value={d.servingG} onChange={(servingG) => set({ servingG })} />
      <Button title="Guardar alimento" disabled={!d.name.trim() || d.kcal == null || bad} onPress={() => onSave(d)} />
    </Sheet>
  );
}
function QuickSheet({ onClose, onSave }: { onClose: () => void; onSave: (name: string, m: { kcal: number; protein: number; fat: number; carbs: number }) => void }) {
  const [d, setD] = useState<Draft>(EMPTY);
  return <Sheet open onClose={onClose} title="Calorías rápidas"><Field label="Nombre (opcional)" value={d.name} onChangeText={(name) => setD({ ...d, name })} maxLength={60} placeholder="Comida fuera de casa" /><Macros d={d} set={(p) => setD({ ...d, ...p })} /><Button title="Añadir" disabled={d.kcal == null} onPress={() => onSave(d.name.trim() || 'Calorías rápidas', { kcal: d.kcal!, protein: d.protein ?? 0, fat: d.fat ?? 0, carbs: d.carbs ?? 0 })} /></Sheet>;
}
