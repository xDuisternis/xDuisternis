import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { listExercises } from '../db/exercises';
import { normalize } from '../domain/format';
import { ALL_MUSCLES, EQUIPMENT_LABEL, MUSCLE_LABEL, type Exercise, type Muscle } from '../domain/types';
import { useQuery } from '../hooks/data';
import { IconNext, IconPlus, IconSearch, IconX } from '../ui/icons';
import { Button, Chip, IconBtn, T } from '../ui/kit';
import { MuscleThumb } from '../ui/BodyMap';
import { C, F, S } from '../ui/theme';
import { musclesText } from './ExerciseGuide';
import { ExerciseForm } from './ExerciseForm';
import { exerciseLevels } from './muscles';

export function ExerciseList({ onPick, prefer, header }: { onPick: (e: Exercise) => void; prefer?: Muscle[]; header?: React.ReactNode }) {
  const { data = [] } = useQuery(listExercises), [q, setQ] = useState(''), [m, setM] = useState<Muscle | null>(prefer?.[0] ?? null), [creating, setCreating] = useState(false);
  const rows = useMemo(() => {
    const ws = normalize(q).split(' ').filter(Boolean);
    return data.filter((e) => (ws.length ? true : !m || e.primary.includes(m)) && ws.every((w) => normalize(`${e.name} ${e.variant} ${EQUIPMENT_LABEL[e.equipment]} ${e.primary.map((x) => MUSCLE_LABEL[x]).join(' ')}`).includes(w)));
  }, [data, q, m]);
  return (
    <>
      <View style={{ gap: S.md, paddingBottom: S.sm }}>
        {header}
        <View style={{ marginHorizontal: S.lg, flexDirection: 'row', alignItems: 'center', gap: S.sm, backgroundColor: 'rgba(255,255,255,0.055)', borderWidth: 1, borderColor: C.edge, borderRadius: 18, paddingHorizontal: 14 }}>
          <IconSearch size={18} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Buscar ejercicio" accessibilityLabel="Buscar ejercicio" placeholderTextColor={C.faint} selectionColor="rgba(255,106,61,0.4)" cursorColor={C.ember} style={{ flex: 1, minHeight: 48, color: C.text, fontFamily: F.medium, fontSize: 16 }} />
          {q ? <IconBtn icon={IconX} label="Borrar búsqueda" size={18} onPress={() => setQ('')} /> : null}
        </View>
        {!q && <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: S.sm, paddingHorizontal: S.lg }}><Chip label="Todos" on={!m} onPress={() => setM(null)} />{ALL_MUSCLES.filter((x) => data.some((e) => e.primary.includes(x))).map((x) => <Chip key={x} label={MUSCLE_LABEL[x]} on={m === x} onPress={() => setM(x)} />)}</ScrollView>}
      </View>
      <FlatList data={rows} keyExtractor={(e) => e.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: S.xxl }}
        renderItem={({ item: e }) => (
          <Pressable onPress={() => onPick(e)} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingHorizontal: S.lg, minHeight: 74, backgroundColor: pressed ? C.raised : 'transparent' })}>
            <MuscleThumb levels={exerciseLevels(e)} focus={e.primary[0]} />
            <View style={{ flex: 1 }}><T v="strong" numberOfLines={2}>{e.name}</T><T v="small" numberOfLines={1}>{musclesText(e)} · {EQUIPMENT_LABEL[e.equipment]}</T></View>
            <IconNext size={18} color={C.faint} />
          </Pressable>
        )}
        ListEmptyComponent={<T c={C.muted} style={{ padding: S.lg }}>No hay ejercicios que coincidan. Puedes crear uno propio.</T>}
        ListFooterComponent={<View style={{ padding: S.lg }}><Button kind="secondary" icon={IconPlus} title="Crear ejercicio" onPress={() => setCreating(true)} /></View>} />
      <ExerciseForm open={creating} onClose={() => setCreating(false)} initialName={q} onSaved={(e) => { setCreating(false); onPick(e); }} />
    </>
  );
}
export function ExercisePicker({ open, title, onClose, onPick, prefer }: { open: boolean; title: string; onClose: () => void; onPick: (e: Exercise) => void; prefer?: Muscle[] }) {
  const i = useSafeAreaInsets();
  if (!open) return null;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: i.top }}>
        <ExerciseList onPick={onPick} prefer={prefer} header={<View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: S.lg, paddingRight: S.sm, minHeight: 56 }}><T v="heading" style={{ flex: 1 }}>{title}</T><IconBtn icon={IconX} label="Cerrar" onPress={onClose} /></View>} />
      </View>
    </Modal>
  );
}
