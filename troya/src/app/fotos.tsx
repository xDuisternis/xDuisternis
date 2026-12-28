import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { deletePhotoRow, listPhotos, POSES, type Photo as P, type PhotoPose } from '../db/body';
import { diffDays, longDate, shortDate, weekStart } from '../domain/dates';
import { AddPhoto, Photo, PhotoGate, thumb } from '../features/Photos';
import { useData, useQuery, useUnits } from '../hooks/data';
import { removePhoto } from '../services/files';
import { IconCamera, IconCompare, IconPlus, IconTrash, IconX } from '../ui/icons';
import { Button, Chip, IconBtn, IconTile, Screen, Segmented, T, useDialog, Wrap } from '../ui/kit';
import { C, S } from '../ui/theme';

type Every = 'todas' | 'semana' | 'mes';
export default function Photos() {
  const { db, bump } = useData(), u = useUnits(), { confirm } = useDialog(), i = useSafeAreaInsets(), { data } = useQuery(listPhotos);
  const [add, setAdd] = useState(false), [pose, setPose] = useState<PhotoPose | null>(null), [every, setEvery] = useState<Every>('todas'), [view, setView] = useState<P | null>(null);
  const first = data?.[data.length - 1]?.date;
  const groups = useMemo(() => {
    const seen = new Set<string>(), g = new Map<string, P[]>();
    for (const p of data ?? []) {
      if (pose && p.pose !== pose) continue;
      const k = every === 'todas' ? p.id : `${p.pose}|${every === 'semana' ? weekStart(p.date) : p.date.slice(0, 7)}`;
      if (seen.has(k)) continue;
      seen.add(k); g.set(p.date, [...(g.get(p.date) ?? []), p]);
    }
    return [...g.entries()];
  }, [data, pose, every]);
  return (
    <Screen title="Fotos de evolución" mood="plum" right={(data?.length ?? 0) > 1 ? <IconBtn icon={IconCompare} label="Comparar fotos" onPress={() => router.push('/comparar')} /> : undefined} footer={<Button title="Añadir foto" icon={IconPlus} onPress={() => setAdd(true)} />}>
      <PhotoGate>
        {data && !data.length ? (
          <View style={{ gap: S.lg }}>
            <View style={{ flexDirection: 'row', gap: S.sm }}>{(['frontal', 'lateral', 'espalda'] as const).map((id) => (
              <Pressable key={id} onPress={() => { setPose(id); setAdd(true); }} accessibilityRole="button" accessibilityLabel={`Añadir foto ${id}`} style={({ pressed }) => ({ flex: 1, aspectRatio: 0.62, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: pressed ? C.ember : '#3A3A4C', backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', gap: S.sm })}>
                <IconTile icon={IconCamera} size={44} /><T v="label" c={C.text}>{POSES.find((p) => p.id === id)!.label}</T>
              </Pressable>))}</View>
            <T c={C.muted}>Empieza con tres fotos: frontal, lateral y espalda. Solo se guardan en este teléfono y no aparecen en la galería.</T>
          </View>
        ) : (
          <>
            <View style={{ gap: S.md }}><Segmented value={every} onChange={setEvery} options={[{ id: 'todas', label: 'Todas' }, { id: 'semana', label: 'Una por semana' }, { id: 'mes', label: 'Una por mes' }]} /><Wrap><Chip label="Todas las vistas" on={!pose} onPress={() => setPose(null)} />{POSES.map((p) => <Chip key={p.id} label={p.label} on={pose === p.id} onPress={() => setPose(p.id)} />)}</Wrap></View>
            {groups.map(([d, ps]) => (
              <View key={d} style={{ gap: S.sm }}>
                <View><T v="heading">{shortDate(d)}</T><T v="small">{d === first ? 'Fotos iniciales' : `Semana ${Math.floor(diffDays(d, first!) / 7) + 1}`}{ps[0].weight ? ` · ${u.kg(ps[0].weight, 1)}` : ''}</T></View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>{ps.map((p) => <Pressable key={p.id} onPress={() => setView(p)} accessibilityRole="button" style={{ width: '31.5%', gap: 4 }}><Photo file={p.fileName} style={thumb} label={`Foto ${p.pose} del ${shortDate(p.date)}`} /><T v="small">{POSES.find((x) => x.id === p.pose)!.label}</T></Pressable>)}</View>
              </View>
            ))}
          </>
        )}
      </PhotoGate>
      <AddPhoto open={add} onClose={() => setAdd(false)} pose={pose ?? 'frontal'} />
      {view && (
        <Modal visible animationType="fade" onRequestClose={() => setView(null)} statusBarTranslucent navigationBarTranslucent>
          <View style={{ flex: 1, backgroundColor: '#000', paddingTop: i.top, paddingBottom: i.bottom }}>
            <View style={{ flexDirection: 'row', padding: S.xs, justifyContent: 'space-between' }}><IconBtn icon={IconX} label="Cerrar" onPress={() => setView(null)} /><IconBtn icon={IconTrash} label="Eliminar foto" color={C.rose} onPress={async () => { const v = view; setView(null); if (await confirm({ title: 'Eliminar esta foto', body: 'Se borrará del teléfono. No se puede deshacer.', ok: 'Eliminar foto', danger: true })) { await deletePhotoRow(db, v.id); removePhoto(v.fileName); bump(); } }} /></View>
            <Photo file={view.fileName} style={{ flex: 1, resizeMode: 'contain', backgroundColor: '#000' }} label={`Foto ${view.pose}`} />
            <View style={{ padding: S.lg }}><T v="strong">{longDate(view.date).replace(/^./, (c) => c.toUpperCase())}</T><T v="small">{[POSES.find((x) => x.id === view.pose)!.label, view.weight ? u.kg(view.weight, 1) : null, view.note].filter(Boolean).join(' · ')}</T></View>
          </View>
        </Modal>
      )}
    </Screen>
  );
}
