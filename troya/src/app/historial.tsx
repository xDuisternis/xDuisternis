import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList } from 'react-native';
import { workoutsCsv } from '../db/backup';
import { listWorkouts, type WorkoutListItem } from '../db/workouts';
import { dayName, MONTHS } from '../domain/dates';
import { normalize, plural } from '../domain/format';
import { DateBadge } from '../features/DateBadge';
import { useData, useQuery } from '../hooks/data';
import { shareText } from '../services/files';
import { IconHistory, IconSearch, IconShare } from '../ui/icons';
import { Empty, Field, IconBtn, Row, Screen, T, useDialog } from '../ui/kit';
import { C, S } from '../ui/theme';

export default function History() {
  const { db, today } = useData(), { toast } = useDialog(), { data } = useQuery((d) => listWorkouts(d, { limit: 5000 })), [q, setQ] = useState(''), [find, setFind] = useState(false);
  const sections = useMemo(() => {
    const out = new Map<string, WorkoutListItem[]>(), ws = normalize(q).split(' ').filter(Boolean);
    for (const w of data ?? []) if (ws.every((x) => normalize(`${w.title} ${w.names}`).includes(x))) { const k = w.date.slice(0, 7); out.set(k, [...(out.get(k) ?? []), w]); }
    return [...out.entries()].map(([k, rows]) => ({ key: k, title: `${MONTHS[Number(k.slice(5)) - 1]} ${k.slice(0, 4)}`.replace(/^./, (c) => c.toUpperCase()), data: rows }));
  }, [data, q]);
  return (
    <Screen title="Historial" mood={null} scroll={false} pad={false} right={<><IconBtn icon={IconSearch} label="Buscar" onPress={() => { setFind(!find); setQ(''); }} /><IconBtn icon={IconShare} label="Exportar historial en CSV" onPress={async () => { try { await shareText(`troya-entrenamientos-${today}.csv`, await workoutsCsv(db), 'text/csv'); } catch { toast('No se ha podido exportar.'); } }} /></>}>
      {find && <Field label="Sesión o ejercicio" value={q} onChangeText={setQ} autoFocus style={{ paddingHorizontal: S.lg, paddingBottom: S.sm }} />}
      <SectionList sections={sections} keyExtractor={(w) => w.id} stickySectionHeadersEnabled contentContainerStyle={{ paddingBottom: S.xxl }}
        renderSectionHeader={({ section }) => <T v="heading" style={{ backgroundColor: C.bg, paddingHorizontal: S.lg, paddingVertical: S.sm }}>{section.title} <T v="label">{plural(section.data.length, 'sesión', 'sesiones')}</T></T>}
        renderItem={({ item: w, index }) => <Row first={!index} left={<DateBadge date={w.date} />} title={w.title} sub={`${dayName(w.date).replace(/^./, (c) => c.toUpperCase())} · ${plural(w.sets, 'serie')}\n${w.names}`} lines={3} onPress={() => router.push(`/sesion/${w.id}`)} />}
        ListEmptyComponent={data ? <Empty icon={q ? IconSearch : IconHistory} text={q ? 'Ninguna sesión coincide con la búsqueda.' : 'Aún no hay sesiones. Puedes importar las de Hevy desde Perfil.'} /> : undefined} />
    </Screen>
  );
}
