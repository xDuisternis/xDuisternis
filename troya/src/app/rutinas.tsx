import { router } from 'expo-router';
import { useState } from 'react';
import { archiveRoutine, countSets, createRoutine, listRoutines, type Routine } from '../db/routines';
import { exerciseMap } from '../db/exercises';
import { plural } from '../domain/format';
import type { Exercise, Muscle } from '../domain/types';
import { muscleLevels } from '../features/muscles';
import { useUndo } from '../features/Undo';
import { useData, useQuery } from '../hooks/data';
import { MuscleThumb } from '../ui/BodyMap';
import { IconCalendar, IconCopy, IconEdit, IconMore, IconPlus, IconTrash } from '../ui/icons';
import { Button, Field, Group, IconBtn, Row, Screen, Sheet, useDialog } from '../ui/kit';

function RoutineThumb({ r, exs }: { r: Routine; exs: Map<string, Exercise> }) {
  const lv = muscleLevels(r.exercises, exs), top = (Object.keys(lv) as Muscle[]).sort((a, b) => (lv[b] ?? 0) - (lv[a] ?? 0))[0];
  return <MuscleThumb levels={lv} focus={top} size={52} />;
}
export default function Routines() {
  const { db, today, bump } = useData(), { confirm } = useDialog(), { offer } = useUndo(), { data } = useQuery(async (d) => ({ rs: await listRoutines(d), exs: await exerciseMap(d) })), [menu, setMenu] = useState<Routine | null>(null), [creating, setCreating] = useState(false), [name, setName] = useState('');
  return (
    <Screen title="Rutinas" footer={<Button title="Crear rutina" icon={IconPlus} onPress={() => { setName(''); setCreating(true); }} />}>
      {data && <Group>{data.rs.map((r, i) => <Row key={r.id} first={!i} left={<RoutineThumb r={r} exs={data.exs} />} title={r.name} sub={`${plural(r.exercises.length, 'ejercicio')} · ${plural(countSets(r), 'serie')}`} chevron={false} right={<IconBtn icon={IconMore} label={`Opciones de ${r.name}`} onPress={() => setMenu(r)} />} onPress={() => router.push(`/rutina/${r.id}`)} />)}</Group>}
      <Group><Row first icon={IconCalendar} title="Semana tipo" sub="Qué rutina toca cada día" onPress={() => router.push('/semana')} /></Group>
      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name ?? ''}>
        <Group>
          <Row first icon={IconEdit} title="Editar" onPress={() => { const m = menu!; setMenu(null); router.push(`/rutina/${m.id}`); }} />
          <Row icon={IconCopy} title="Duplicar" chevron={false} onPress={async () => { const m = menu!; setMenu(null); const id = await createRoutine(db, `${m.name} (copia)`, m); bump(); router.push(`/rutina/${id}`); }} />
          <Row icon={IconTrash} danger title="Eliminar rutina" chevron={false} onPress={async () => { const m = menu!; setMenu(null); if (await confirm({ title: `Eliminar ${m.name}`, body: 'Se quitará de tu semana y del calendario. Las sesiones ya hechas se conservan en el historial.', ok: 'Eliminar rutina', danger: true })) { await archiveRoutine(db, m.id, today); bump(); offer('Rutina eliminada'); } }} />
        </Group>
      </Sheet>
      <Sheet open={creating} onClose={() => setCreating(false)} title="Crear rutina"><Field label="Nombre" value={name} onChangeText={setName} maxLength={50} autoFocus /><Button title="Crear rutina" disabled={!name.trim()} onPress={async () => { const id = await createRoutine(db, name); setCreating(false); bump(); router.push(`/rutina/${id}`); }} /></Sheet>
    </Screen>
  );
}
